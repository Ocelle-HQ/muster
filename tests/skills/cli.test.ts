/**
 * CLI-level tests for `muster skills run <manifest>` (WP01/WP04 deliverable).
 *
 * Runs in-process via the exported `runCli(argv, options)` — no subprocess
 * spawn. Exercises the static-only path (no MUSTER_ENDPOINT), --json output,
 * exit-code contract, error paths, and — since WP01 — the real behavioral
 * trigger-conformance wiring via an injected mock `TriggerChatClient`
 * (`skillsTriggerClientFactory`), the MUSTER_ENDPOINT/MUSTER_BASE_URL
 * env-alias precedence (FR-002), and the C-001 errored-run regression.
 *
 * Normative sources:
 * - contracts/cli.md exit codes: 0 = all pass, 1 = ≥1 failed, 2 = execution error
 * - NFR-001: static path is offline and deterministic
 * - FR-013: manifest runner returns structured results
 * - FR-001, FR-002, C-001 (this mission, skills-behavioral-enablement)
 */

import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { describe, expect, it, vi } from "vitest";
import { runCli, type RunCliOptions } from "../../src/cli/index.js";
import { parseSkill, validateSkill } from "../../src/adapters/skills/index.js";
import { checkLayout } from "../../src/adapters/skills/layout.js";
import {
  RIGGED_IMPOSSIBLE_DESCRIPTION,
  type TriggerChatClient,
} from "../../src/adapters/skills/trigger.js";
import type { EndpointConfig } from "../../src/core/behavioral/types.js";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const skillsManifest = resolvePath(repoRoot, "fixtures/skills/skills-manifest.yaml");
const exampleSkillsManifest = resolvePath(repoRoot, "examples/skills/manifest.yaml");

/** In-process invocation capturing stdout/stderr bytes exactly. */
async function run(
  argv: string[],
  extra: Pick<RunCliOptions, "clientFactory" | "skillsTriggerClientFactory"> = {}
): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = "";
  let stderr = "";
  const code = await runCli(argv, {
    out: (text) => {
      stdout += text;
    },
    err: (text) => {
      stderr += text;
    },
    ...extra,
  });
  return { code, stdout, stderr };
}

/**
 * Save/restore MUSTER_ENDPOINT and MUSTER_BASE_URL around a test body
 * (FR-002) — unspecified vars are explicitly cleared, so every test using
 * this helper starts from a known, isolated env-var state regardless of
 * what earlier tests left behind.
 */
async function withSkillsEndpointEnv(
  vars: { MUSTER_ENDPOINT?: string; MUSTER_BASE_URL?: string },
  body: () => Promise<void>
): Promise<void> {
  const keys = ["MUSTER_ENDPOINT", "MUSTER_BASE_URL"] as const;
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]])) as Record<
    (typeof keys)[number],
    string | undefined
  >;
  const applyEnv = (source: Partial<Record<(typeof keys)[number], string>>): void => {
    for (const key of keys) {
      const value = source[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  };
  applyEnv(vars);
  try {
    await body();
  } finally {
    applyEnv(saved);
  }
}

/** The weather query set's shouldTrigger queries, loaded once (mock classifier below). */
const weatherShouldTrigger = new Set(
  (
    parseYaml(
      readFileSync(
        resolvePath(repoRoot, "fixtures/skills/trigger-queries/weather-skill-queries.yaml"),
        "utf8"
      )
    ) as { shouldTrigger: string[] }
  ).shouldTrigger
);

/**
 * A deterministic, offline mock `TriggerChatClient` that behaves like a
 * well-functioning model: never selects the rigged-impossible-control tool
 * (by description, matching every isControl case regardless of manifest),
 * and otherwise selects the target tool only for queries known to be in the
 * weather skill's own shouldTrigger set.
 */
function createSmartMockTriggerClient(): TriggerChatClient {
  return {
    async chatWithTools(userMessage, tools) {
      const tool = tools[0];
      if (tool === undefined) return null;
      if (tool.function.description === RIGGED_IMPOSSIBLE_DESCRIPTION) {
        return null;
      }
      return weatherShouldTrigger.has(userMessage) ? tool.function.name : null;
    },
  };
}

/**
 * The example manifest's own weather query set's shouldTrigger queries
 * (T018/T019, FR-006) — loaded once, mirroring the fixtures-suite pattern
 * above but pointed at `examples/skills/trigger-queries/` so this WP's new
 * example cases have their own offline, deterministic mock classifier
 * rather than reusing the fixtures suite's query set by coincidence.
 */
const exampleWeatherShouldTrigger = new Set(
  (
    parseYaml(
      readFileSync(
        resolvePath(repoRoot, "examples/skills/trigger-queries/weather-skill-queries.yaml"),
        "utf8"
      )
    ) as { shouldTrigger: string[] }
  ).shouldTrigger
);

/**
 * A deterministic, offline mock `TriggerChatClient` for the example
 * manifest's new behavioral cases (T020): never selects the
 * rigged-impossible-control tool (by description, matching the new
 * `example-behavioral-control` case regardless of manifest), and otherwise
 * selects the target tool only for queries known to be in the example
 * weather query set's own shouldTrigger set.
 */
function createExampleSmartMockTriggerClient(): TriggerChatClient {
  return {
    async chatWithTools(userMessage, tools) {
      const tool = tools[0];
      if (tool === undefined) return null;
      if (tool.function.description === RIGGED_IMPOSSIBLE_DESCRIPTION) {
        return null;
      }
      return exampleWeatherShouldTrigger.has(userMessage) ? tool.function.name : null;
    },
  };
}

/** A mock `TriggerChatClient` that errors on every call (C-001 regression). */
const throwingTriggerClient: TriggerChatClient = {
  async chatWithTools(): Promise<string | null> {
    throw new Error("simulated transport failure — every call errors");
  },
};

/**
 * Simulate a model that invokes the rigged tool for every should-trigger
 * fixture query and ignores near misses. A passing control must be marked
 * as a control and emit the model-quality warning.
 */
function makeMisbehavingRiggedMockTriggerClient(): TriggerChatClient {
  const querySetPath = resolvePath(repoRoot, "fixtures/skills/trigger-queries/rigged-impossible-queries.yaml");
  const querySet = parseYaml(readFileSync(querySetPath, "utf8")) as { shouldTrigger: string[] };
  const shouldTrigger = new Set(querySet.shouldTrigger);

  return {
    async chatWithTools(userMessage, tools) {
      const tool = tools[0];
      if (tool === undefined) return null;
      if (tool.function.name !== "rigged-impossible-control") return null;
      return shouldTrigger.has(userMessage) ? tool.function.name : null;
    },
  };
}

describe("muster skills run (CLI wiring, FR-013)", () => {
  it("static-only: exit 0 with human summary for a passing manifest", async () => {
    const savedEndpoint = process.env["MUSTER_ENDPOINT"];
    delete process.env["MUSTER_ENDPOINT"];
    try {
      const { code, stdout, stderr } = await run([
        "skills",
        "run",
        skillsManifest,
      ]);
      expect(code).toBe(0);
      expect(stderr).toBe("");
      expect(stdout).toContain("skills: PASS");
    } finally {
      if (savedEndpoint !== undefined) {
        process.env["MUSTER_ENDPOINT"] = savedEndpoint;
      }
    }
  });

  it("mixed manifest: human summary contains per-case PASS/SKIP lines (AC-1b)", async () => {
    await withSkillsEndpointEnv({}, async () => {
      const { code, stdout } = await run(["skills", "run", skillsManifest]);
      expect(code).toBe(0);
      expect(stdout).toContain("skills: PASS — 15/15 cases passed, 0 failed, 2 skipped");
      expect(stdout).toContain("[PASS] valid-minimal");
      expect(stdout).toContain("[PASS] broken-name-missing");
      expect(stdout).toContain("[SKIP] behavioral-weather-skill");
      expect(stdout).toContain("[SKIP] behavioral-rigged-control");
    });
  });

  it("--json: mixed manifest counts behavioral skips only in total and skipped", async () => {
    await withSkillsEndpointEnv({}, async () => {
      const { code, stdout, stderr } = await run([
        "skills", "run", skillsManifest, "--json",
      ]);
      expect(code).toBe(0);
      expect(stderr).toBe("");
      expect(JSON.parse(stdout)).toMatchObject({
        ok: true, total: 17, passed: 15, failed: 0, skipped: 2,
      });
    });
  });

  it("--json: stdout is pure parseable JSON (stdout purity)", async () => {
    const savedEndpoint = process.env["MUSTER_ENDPOINT"];
    delete process.env["MUSTER_ENDPOINT"];
    try {
      const { stdout } = await run(["skills", "run", skillsManifest, "--json"]);
      expect(() => JSON.parse(stdout)).not.toThrow();
      expect(stdout.trimStart().startsWith("{")).toBe(true);
    } finally {
      if (savedEndpoint !== undefined) {
        process.env["MUSTER_ENDPOINT"] = savedEndpoint;
      }
    }
  });

  it("exit 1 when a broken skill dir is the only case (rigged manifest)", async () => {
    // A manifest with only a broken skill — should exit 1.
    const savedEndpoint = process.env["MUSTER_ENDPOINT"];
    delete process.env["MUSTER_ENDPOINT"];
    try {
      // We point to the skills manifest but rely on the fact that broken cases
      // cause failures. We write a minimal inline manifest to a temp path.
      const { writeFileSync, unlinkSync } = await import("node:fs");
      const tmpPath = "/tmp/skills-cli-rigged-manifest.yaml";
      // skillDir is absolute: the manifest lives in /tmp, and case paths resolve
      // against the manifest's own directory, so a relative path would not find
      // the repo fixture.
      const brokenSkillDir = resolvePath(repoRoot, "fixtures/skills/broken/name-missing");
      const brokenCaseManifest = [
        "cases:",
        "  - id: broken-name-missing",
        "    type: static",
        `    skillDir: ${brokenSkillDir}`,
        "    profile: base",
        "    expectations:",
        "      ok: true",
        "      violations: []",
      ].join("\n");
      writeFileSync(tmpPath, brokenCaseManifest);
      try {
        const { code, stdout } = await run(["skills", "run", tmpPath]);
        expect(code).toBe(1);
        expect(stdout).toContain("FAIL");
      } finally {
        unlinkSync(tmpPath);
      }
    } finally {
      if (savedEndpoint !== undefined) {
        process.env["MUSTER_ENDPOINT"] = savedEndpoint;
      }
    }
  });

  it("exit 2 for unreadable/missing manifest path", async () => {
    const { code, stdout, stderr } = await run([
      "skills",
      "run",
      "/tmp/does-not-exist-skills-manifest.yaml",
    ]);
    expect(code).toBe(2);
    expect(stdout).toBe("");
    expect(stderr).toContain("skills manifest");
  });

  it("help text documents MUSTER_ENDPOINT env var contract", async () => {
    const { code, stdout } = await run(["skills", "run", "--help"]);
    expect(code).toBe(0);
    expect(stdout).toContain("MUSTER_ENDPOINT");
  });

  it("help text documents MUSTER_BASE_URL as a deprecated alias (FR-002)", async () => {
    const { code, stdout } = await run(["skills", "run", "--help"]);
    expect(code).toBe(0);
    expect(stdout).toContain("MUSTER_BASE_URL");
    expect(stdout.toLowerCase()).toContain("deprecated");
  });

  it("NFR-001 byte-identity: two static-only runs produce identical JSON output", async () => {
    const savedEndpoint = process.env["MUSTER_ENDPOINT"];
    delete process.env["MUSTER_ENDPOINT"];
    try {
      const first = await run(["skills", "run", skillsManifest, "--json"]);
      const second = await run(["skills", "run", skillsManifest, "--json"]);
      expect(first.code).toBe(0);
      expect(first.stdout).toBe(second.stdout);
    } finally {
      if (savedEndpoint !== undefined) {
        process.env["MUSTER_ENDPOINT"] = savedEndpoint;
      }
    }
  });

  it("AC-1a: behavioral cases execute (skipped:false) via a mock trigger client when MUSTER_ENDPOINT is configured", async () => {
    await withSkillsEndpointEnv(
      { MUSTER_ENDPOINT: "http://mock-endpoint.invalid/v1" },
      async () => {
        const { code, stdout } = await run(
          ["skills", "run", skillsManifest, "--json"],
          { skillsTriggerClientFactory: () => createSmartMockTriggerClient() }
        );
        expect([0, 1]).toContain(code);
        const parsed = JSON.parse(stdout) as {
          results: {
            id: string;
            type: string;
            skipped?: boolean;
            passed: boolean;
          }[];
        };
        const behavioral = parsed.results.filter((r) => r.type === "behavioral");
        expect(behavioral).toHaveLength(2);
        for (const r of behavioral) {
          // AC-1a: executed for real, never the hardcoded skip shape.
          // MEDIUM-1: `.not.toBe(true)` alone passes when the key is
          // *absent* (undefined), not just when it is literally `false` —
          // that let a real regression (`skipped: false,` deleted from
          // index.ts) go unnoticed with all 28 tests green. Assert the
          // exact value AND that the key is actually present in the raw
          // parsed JSON (WP04's own acceptance `jq 'has("skipped")'` gate
          // depends on this exact shape).
          expect(r.skipped).toBe(false);
          expect(Object.hasOwn(r, "skipped")).toBe(true);
        }
        const weather = behavioral.find((r) => r.id === "behavioral-weather-skill");
        const control = behavioral.find((r) => r.id === "behavioral-rigged-control");
        expect(weather?.passed).toBe(true);
        // The raw control fails as designed and the CLI credits that evidence.
        expect(control).toMatchObject({passed:true, graderRawPassed:false, controlDiscriminated:true});
      }
    );
  });

  it("AC-2a: MUSTER_ENDPOINT alone resolves the endpoint with no deprecation warning", async () => {
    await withSkillsEndpointEnv(
      { MUSTER_ENDPOINT: "http://canonical-endpoint.invalid/v1" },
      async () => {
        const captured: { endpoint?: EndpointConfig } = {};
        const { stderr } = await run(["skills", "run", skillsManifest], {
          skillsTriggerClientFactory: (endpoint) => {
            captured.endpoint = endpoint;
            return createSmartMockTriggerClient();
          },
        });
        expect(stderr.toLowerCase()).not.toContain("deprecat");
        expect(captured.endpoint?.baseUrl).toBe("http://canonical-endpoint.invalid/v1");
      }
    );
  });

  it("AC-2b: MUSTER_BASE_URL alone works, with exactly one deprecation warning", async () => {
    await withSkillsEndpointEnv(
      { MUSTER_BASE_URL: "http://alias-endpoint.invalid/v1" },
      async () => {
        const captured: { endpoint?: EndpointConfig } = {};
        const { stderr } = await run(["skills", "run", skillsManifest], {
          skillsTriggerClientFactory: (endpoint) => {
            captured.endpoint = endpoint;
            return createSmartMockTriggerClient();
          },
        });
        const deprecationLines = stderr
          .split("\n")
          .filter((line) => line.toLowerCase().includes("deprecat"));
        expect(deprecationLines).toHaveLength(1);
        expect(captured.endpoint?.baseUrl).toBe("http://alias-endpoint.invalid/v1");
      }
    );
  });

  it("AC-2c: both set — MUSTER_ENDPOINT wins silently, no warning", async () => {
    await withSkillsEndpointEnv(
      {
        MUSTER_ENDPOINT: "http://canonical-endpoint.invalid/v1",
        MUSTER_BASE_URL: "http://unreachable-should-not-be-used.invalid/v1",
      },
      async () => {
        const captured: { endpoint?: EndpointConfig } = {};
        const { stderr } = await run(["skills", "run", skillsManifest], {
          skillsTriggerClientFactory: (endpoint) => {
            captured.endpoint = endpoint;
            return createSmartMockTriggerClient();
          },
        });
        expect(stderr.toLowerCase()).not.toContain("deprecat");
        expect(captured.endpoint?.baseUrl).toBe("http://canonical-endpoint.invalid/v1");
      }
    );
  });

  it("errored trigger run", async () => {
    await withSkillsEndpointEnv(
      { MUSTER_ENDPOINT: "http://mock-endpoint.invalid/v1" },
      async () => {
        const { code, stdout } = await run(
          ["skills", "run", skillsManifest, "--json"],
          { skillsTriggerClientFactory: () => throwingTriggerClient }
        );
        const parsed = JSON.parse(stdout) as {
          ok: boolean;
          results: {
            id: string;
            type: string;
            passed: boolean;
            shouldTriggerAxis?: {
              triggerRate: number;
              queryBreakdown: { runsErrored: number }[];
            };
          }[];
        };
        const weather = parsed.results.find((r) => r.id === "behavioral-weather-skill");
        expect(weather).toBeDefined();
        // C-001: an errored trigger run counts as a failed run — never
        // retried, never silently skipped — asserted at the CLI-wiring
        // layer (doSkillsRun), not only via trigger.ts's own unit tests.
        expect(weather?.passed).toBe(false);
        expect(weather?.shouldTriggerAxis?.triggerRate).toBe(0);
        const totalErrored = (weather?.shouldTriggerAxis?.queryBreakdown ?? []).reduce(
          (sum, q) => sum + q.runsErrored,
          0
        );
        expect(totalErrored).toBeGreaterThan(0);
        // C-004: this contributes to a non-zero overall exit code.
        expect(parsed.ok).toBe(false);
        expect(code).toBe(1);
      }
    );
  });

  it("HIGH-1 regression: a genuinely-invoked rigged tool is reported as isControl:true with the model-quality warning", async () => {
    await withSkillsEndpointEnv(
      { MUSTER_ENDPOINT: "http://mock-endpoint.invalid/v1" },
      async () => {
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
        try {
          const { stdout } = await run(
            ["skills", "run", skillsManifest, "--json"],
            { skillsTriggerClientFactory: makeMisbehavingRiggedMockTriggerClient }
          );
          const parsed = JSON.parse(stdout) as {
            results: { id: string; type: string; isControl?: boolean; passed: boolean }[];
          };
          const control = parsed.results.find((r) => r.id === "behavioral-rigged-control");
          expect(control).toBeDefined();
          // The raw grader passes after invoking the rigged tool. The CLI
          // fails the control because it did not demonstrate discrimination.
          expect(control).toMatchObject({passed:false, graderRawPassed:true, controlDiscriminated:false});
          // ...and the CLI-reported isControl must match trigger.ts's own
          // tool-name-derived verdict — true, not the manifest-name mismatch
          // that previously forced this to false unconditionally.
          expect(control?.isControl).toBe(true);
          // trigger.ts's discrimination-control warning (isControl && passed)
          // must actually fire — proving it is not dead code.
          expect(warnSpy).toHaveBeenCalled();
          const warnedAboutControl = warnSpy.mock.calls.some((args) =>
            String(args[0]).includes("discrimination control")
          );
          expect(warnedAboutControl).toBe(true);
        } finally {
          warnSpy.mockRestore();
        }
      }
    );
  });

  it("HIGH-2 regression: a missing behavioral querySetPath fails only that case, never the whole run", async () => {
    await withSkillsEndpointEnv(
      { MUSTER_ENDPOINT: "http://mock-endpoint.invalid/v1" },
      async () => {
        const { writeFileSync, unlinkSync } = await import("node:fs");
        const tmpPath = "/tmp/skills-cli-missing-queryset-manifest.yaml";
        const validSkillDir = resolvePath(repoRoot, "fixtures/skills/valid/minimal");
        const missingQuerySetPath = resolvePath(
          repoRoot,
          "fixtures/skills/trigger-queries/does-not-exist-queries.yaml"
        );
        const manifest = [
          "cases:",
          "  - id: static-still-runs",
          "    type: static",
          `    skillDir: ${validSkillDir}`,
          "    profile: base",
          "    expectations:",
          "      ok: true",
          "      violations: []",
          "  - id: behavioral-missing-queryset",
          "    type: behavioral",
          `    skillDir: ${validSkillDir}`,
          "    profile: base",
          `    querySetPath: ${missingQuerySetPath}`,
          "    runsPerQuery: 3",
          "    threshold: 0.5",
          "    isControl: false",
        ].join("\n");
        writeFileSync(tmpPath, manifest);
        try {
          const { code, stdout, stderr } = await run(
            ["skills", "run", tmpPath, "--json"],
            { skillsTriggerClientFactory: () => createSmartMockTriggerClient() }
          );
          // Must not be the manifest-level exit 2 ("unexpected error"/ENOENT)
          // that previously discarded the whole run, including the
          // already-passing static case.
          expect(code).toBe(1);
          expect(stderr).not.toContain("unexpected error");
          expect(() => JSON.parse(stdout)).not.toThrow();
          const parsed = JSON.parse(stdout) as {
            results: {
              id: string;
              type: string;
              passed: boolean;
              skipped?: boolean;
              errored?: boolean;
            }[];
          };
          const staticCase = parsed.results.find((r) => r.id === "static-still-runs");
          const brokenCase = parsed.results.find(
            (r) => r.id === "behavioral-missing-queryset"
          );
          // The unrelated static case must not be discarded.
          expect(staticCase?.passed).toBe(true);
          // Fail-closed for the broken case itself — not swallowed, not
          // reinterpreted as a skip.
          expect(brokenCase?.passed).toBe(false);
          expect(brokenCase?.skipped).toBe(false);
          // FR-007: the execution-error discriminator is uniform across
          // case types — this is the same class of failure as the static
          // path's `errored` field.
          expect(brokenCase?.errored).toBe(true);
        } finally {
          unlinkSync(tmpPath);
        }
      }
    );
  });

  it("HIGH-2 regression: a missing behavioral skillDir fails only that case, never the whole run", async () => {
    await withSkillsEndpointEnv(
      { MUSTER_ENDPOINT: "http://mock-endpoint.invalid/v1" },
      async () => {
        const { writeFileSync, unlinkSync } = await import("node:fs");
        const tmpPath = "/tmp/skills-cli-missing-skilldir-manifest.yaml";
        const validSkillDir = resolvePath(repoRoot, "fixtures/skills/valid/minimal");
        const missingSkillDir = resolvePath(
          repoRoot,
          "fixtures/skills/valid/does-not-exist"
        );
        const querySetPath = resolvePath(
          repoRoot,
          "fixtures/skills/trigger-queries/weather-skill-queries.yaml"
        );
        const manifest = [
          "cases:",
          "  - id: static-still-runs",
          "    type: static",
          `    skillDir: ${validSkillDir}`,
          "    profile: base",
          "    expectations:",
          "      ok: true",
          "      violations: []",
          "  - id: behavioral-missing-skilldir",
          "    type: behavioral",
          `    skillDir: ${missingSkillDir}`,
          "    profile: base",
          `    querySetPath: ${querySetPath}`,
          "    runsPerQuery: 3",
          "    threshold: 0.5",
          "    isControl: false",
        ].join("\n");
        writeFileSync(tmpPath, manifest);
        try {
          const { code, stdout, stderr } = await run(
            ["skills", "run", tmpPath, "--json"],
            { skillsTriggerClientFactory: () => createSmartMockTriggerClient() }
          );
          expect(code).toBe(1);
          expect(stderr).not.toContain("unexpected error");
          expect(() => JSON.parse(stdout)).not.toThrow();
          const parsed = JSON.parse(stdout) as {
            results: {
              id: string;
              type: string;
              passed: boolean;
              skipped?: boolean;
              errored?: boolean;
            }[];
          };
          const staticCase = parsed.results.find((r) => r.id === "static-still-runs");
          const brokenCase = parsed.results.find(
            (r) => r.id === "behavioral-missing-skilldir"
          );
          expect(staticCase?.passed).toBe(true);
          expect(brokenCase?.passed).toBe(false);
          expect(brokenCase?.skipped).toBe(false);
          expect(brokenCase?.errored).toBe(true);
        } finally {
          unlinkSync(tmpPath);
        }
      }
    );
  });

  describe("expected static findings (#74)", () => {
    const layoutError = { path: "(layout)", severity: "error" };
    const licenseWarning = { path: "license", severity: "warning" };
    const documentWarning = { path: "(document)", severity: "warning" };

    function staticCase(id: string, expectations: { ok: boolean; violations?: unknown }) {
      return { id, type: "static", skillDir: "sample", profile: "base", expectations };
    }

    async function withStaticManifest(
      cases: ReturnType<typeof staticCase>[],
      body: (manifestPath: string, findings: ReturnType<typeof validateSkill>) => Promise<void>
    ) {
      const dir = mkdtempSync(resolvePath(tmpdir(), "muster-skills-static-findings-"));
      const skillDir = resolvePath(dir, "sample");
      const manifestPath = resolvePath(dir, "manifest.yaml");
      try {
        mkdirSync(skillDir);
        writeFileSync(
          resolvePath(skillDir, "SKILL.md"),
          '---\nname: sample\ndescription: Sample fixture.\nlicense: ""\n---\n' +
            "Read subdir/SKILL.md and references/missing.md.\n"
        );
        // JSON is valid YAML and preserves the types of malformed declarations.
        writeFileSync(manifestPath, JSON.stringify({ cases }));
        const doc = parseSkill(skillDir);
        const findings = [...validateSkill(doc, "base"), ...checkLayout(doc)];
        await withSkillsEndpointEnv({}, () => body(manifestPath, findings));
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }

    it.each([
      { id: "cross-pair", ok: false, violations: [{ path: "(layout)", severity: "warning" }] },
      { id: "wrong-path", ok: false, violations: [{ ...layoutError, path: "absent" }] },
      { id: "wrong-severity", ok: false, violations: [{ ...layoutError, severity: "info" }] },
      { id: "one-missing-pair", ok: false, violations: [licenseWarning, { ...layoutError, path: "absent" }] },
      { id: "wrong-boolean", ok: true, violations: [layoutError] },
      { id: "omitted-wrong-boolean", ok: true },
      { id: "empty-wrong-boolean", ok: true, violations: [] },
    ])("fails a completed case with $id", async ({ id, ...expectations }) => {
      await withStaticManifest([staticCase(id, expectations)], async (path, findings) => {
        expect(findings.map(({ path, severity }) => ({ path, severity }))).toEqual([
          licenseWarning, layoutError, documentWarning, layoutError, documentWarning,
        ]);
        const json = await run(["skills", "run", path, "--json"]);
        expect(json.code).toBe(1);
        expect(json.stderr).toBe("");
        expect(JSON.parse(json.stdout)).toEqual({
          ok: false, total: 1, passed: 0, failed: 1, skipped: 0,
          results: [{ id, type: "static", passed: false, violations: findings }],
        });
        const human = await run(["skills", "run", path]);
        expect(human.code).toBe(1);
        expect(human.stdout).toBe(`skills: FAIL — 0/1 cases passed, 1 failed\n  [FAIL] ${id}\n`);
      });
    });

    it("passes a reordered subset, duplicates, and optional declarations offline", async () => {
      const cases = [
        staticCase("subset", {
          ok: false,
          violations: [
            { ...layoutError, message: "Different message", extra: true },
            licenseWarning,
            licenseWarning,
          ],
        }),
        staticCase("omitted", { ok: false }),
        staticCase("empty", { ok: false, violations: [] }),
      ];
      await withStaticManifest(cases, async (path, findings) => {
        const args = ["skills", "run", path, "--json"];
        const first = await run(args);
        expect(first.code).toBe(0);
        expect(first.stderr).toBe("");
        expect(JSON.parse(first.stdout)).toEqual({
          ok: true, total: 3, passed: 3, failed: 0, skipped: 0,
          results: cases.map(({ id }) => ({ id, type: "static", passed: true, violations: findings })),
        });
        expect(await run(args)).toEqual(first);

        const human = await run(["skills", "run", path]);
        expect(human.code).toBe(0);
        expect(human.stdout).toBe(
          "skills: PASS — 3/3 cases passed, 0 failed\n  [PASS] subset\n  [PASS] omitted\n  [PASS] empty\n"
        );
      });
    });

    it.each([
      { id: "null", entry: null },
      { id: "scalar", entry: 17 },
      { id: "missing-severity", entry: { path: "name" } },
      { id: "missing-path", entry: { severity: "error" } },
      { id: "non-string-path", entry: { path: 17, severity: "error" } },
      { id: "non-string-severity", entry: { path: "name", severity: true } },
    ])("fails a $id declaration without disrupting the next case", async ({ id, entry }) => {
      const cases = [
        staticCase(id, { ok: false, violations: [entry] }),
        staticCase("next", { ok: false, violations: [layoutError] }),
      ];
      await withStaticManifest(cases, async (path, findings) => {
        const { code, stdout, stderr } = await run(["skills", "run", path, "--json"]);
        expect(code).toBe(1);
        expect(stderr).toBe("");
        expect(JSON.parse(stdout)).toEqual({
          ok: false, total: 2, passed: 1, failed: 1, skipped: 0,
          results: [
            { id, type: "static", passed: false, violations: findings },
            { id: "next", type: "static", passed: true, violations: findings },
          ],
        });
      });
    });

    it("rejects a non-array declaration before running any case", async () => {
      const cases = [
        staticCase("valid", { ok: false, violations: [layoutError] }),
        staticCase("non-array", { ok: false, violations: layoutError }),
      ];
      await withStaticManifest(cases, async (path) => {
        const { code, stdout, stderr } = await run(["skills", "run", path, "--json"]);
        expect(code).toBe(2);
        expect(stdout).toBe("");
        expect(stderr).toContain("violations");
        expect(stderr).toContain("must be array");
      });
    });
  });

  describe("manifest schema validation (FR-003)", () => {
    async function runMalformedManifest(manifestYaml: string): Promise<{
      code: number;
      stderr: string;
    }> {
      const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
      const { tmpdir } = await import("node:os");
      const { join } = await import("node:path");
      const dir = mkdtempSync(join(tmpdir(), "muster-skills-manifest-"));
      const manifestPath = join(dir, "bad-skills-manifest.yaml");
      writeFileSync(manifestPath, manifestYaml);
      try {
        const { code, stdout, stderr } = await run(["skills", "run", manifestPath]);
        expect(stdout).toBe("");
        return { code, stderr };
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }

    it("manifest schema: a case missing a required field exits 2, naming the field", async () => {
      const manifestYaml = ["cases:", "  - id: broken", "    type: static"].join("\n");
      const { code, stderr } = await runMalformedManifest(manifestYaml);
      expect(code).toBe(2);
      expect(stderr).toContain("skillDir");
    });

    it("manifest schema: a case type outside the static|behavioral enum exits 2", async () => {
      const manifestYaml = [
        "cases:",
        "  - id: broken",
        "    type: bogus",
        "    skillDir: valid/minimal",
        "    profile: base",
        "    expectations:",
        "      ok: true",
        "      violations: []",
      ].join("\n");
      const { code, stderr } = await runMalformedManifest(manifestYaml);
      expect(code).toBe(2);
      expect(stderr.length).toBeGreaterThan(0);
    });

    it("manifest schema: expectations.ok as a string exits 2", async () => {
      const manifestYaml = [
        "cases:",
        "  - id: broken",
        "    type: static",
        "    skillDir: valid/minimal",
        "    profile: base",
        "    expectations:",
        '      ok: "yes"',
        "      violations: []",
      ].join("\n");
      const { code, stderr } = await runMalformedManifest(manifestYaml);
      expect(code).toBe(2);
      expect(stderr.length).toBeGreaterThan(0);
    });
  });

  describe("FR-007: runStaticSkillCase catch-block fail-closed fix", () => {
    it("delete-direction: deleting a case's skill dir after the manifest is written reports a distinguishable execution error, never passed:true", async () => {
      const { mkdtempSync, mkdirSync, cpSync, rmSync, writeFileSync } = await import("node:fs");
      const { tmpdir } = await import("node:os");
      const { join } = await import("node:path");

      // Copy the checked-in broken fixture into a throwaway temp dir — the
      // delete below must never touch the tracked
      // fixtures/skills/broken/name-dir-mismatch path itself (grounding
      // correction #4 / reviewer guidance).
      const workDir = mkdtempSync(join(tmpdir(), "muster-skills-delete-direction-"));
      const copiedSkillDir = join(workDir, "name-dir-mismatch-copy");
      mkdirSync(copiedSkillDir, { recursive: true });
      cpSync(
        resolvePath(repoRoot, "fixtures/skills/broken/name-dir-mismatch"),
        copiedSkillDir,
        { recursive: true }
      );

      const manifestPath = join(workDir, "delete-direction-manifest.yaml");
      const manifestYaml = [
        "cases:",
        "  - id: delete-direction-case",
        "    type: static",
        `    skillDir: ${copiedSkillDir}`,
        "    profile: base",
        "    expectations:",
        // The fixture is a name/dir mismatch (expected non-conformant), so
        // expectations.ok is false — the pre-fix bug derived `passed` from
        // this very expectation on ANY execution error, including one
        // caused by the skill dir no longer existing at all.
        "      ok: false",
        "      violations: []",
      ].join("\n");
      writeFileSync(manifestPath, manifestYaml);

      try {
        // Genuinely delete the temp copy — this is the direction issue #62
        // found: the fixture disappears out from under the manifest.
        rmSync(copiedSkillDir, { recursive: true, force: true });

        const { code, stdout } = await run(["skills", "run", manifestPath, "--json"]);
        const parsed = JSON.parse(stdout) as {
          results: { id: string; passed: boolean; errored?: boolean }[];
        };
        const deleted = parsed.results.find((r) => r.id === "delete-direction-case");
        expect(deleted).toBeDefined();
        // The pre-fix bug reported `passed: true` here (ok=false matched
        // expectations.ok=false) even though nothing was ever actually
        // linted — an execution error must never be scored as a correctly
        // detected non-conformance.
        expect(deleted?.passed).toBe(false);
        expect(deleted?.errored).toBe(true);
        expect(code).toBe(1);
      } finally {
        rmSync(workDir, { recursive: true, force: true });
      }
    });
  });

  describe("effective discrimination controls (#77)", () => {
    const controlId = "example-behavioral-control";
    const exampleQueries = parseYaml(readFileSync(resolvePath(
      repoRoot, "examples/skills/trigger-queries/rigged-impossible-queries.yaml",
    ), "utf8")) as {shouldTrigger:string[]; nearMiss:string[]};
    const endpoint = {MUSTER_ENDPOINT:"http://synthetic-control.invalid/v1"};

    it("counts a clean control as a pass and preserves the raw verdict and rates in the v1 report", async () => {
      const directory = mkdtempSync(resolvePath(tmpdir(), "muster-control-report-"));
      try {
        await withSkillsEndpointEnv(endpoint, async () => {
          const options = {skillsTriggerClientFactory:createExampleSmartMockTriggerClient};
          const args = ["skills", "run", exampleSkillsManifest];
          const native = await run([...args, "--json", "--report", directory], options);
          expect(native.code).toBe(0);
          const outcome = JSON.parse(native.stdout);
          expect(outcome).toMatchObject({ok:true, total:3, passed:3, failed:0, skipped:0});
          expect(outcome.results.find((item: {id:string}) => item.id === controlId)).toMatchObject({
            passed:true, isControl:true, graderRawPassed:false, controlDiscriminated:true,
            shouldTriggerAxis:{passed:false, triggerRate:0},
            nearMissAxis:{passed:true, triggerRate:0},
          });
          expect(outcome.results[1]).not.toHaveProperty("graderRawPassed");
          expect(outcome.results[1]).not.toHaveProperty("controlDiscriminated");
          expect((await run(args, options)).stdout).toContain("[PASS] " + controlId);
          const [name] = readdirSync(directory);
          const report = JSON.parse(readFileSync(resolvePath(directory, name), "utf8"));
          const counts = {total:3, passed:3, failed:0, errored:0, skipped:0};
          expect(report).toMatchObject({exitCode:0, ok:true, counts, suites:[{counts}]});
          const cases = report.suites[0].cases;
          const control = cases.find((item: {id:string}) => item.id === controlId);
          expect(control).toMatchObject({
            status:"passed", counts:{total:1, passed:1},
            evidence:{measurements:[
              {name:"graderRawPassed", value:false}, {name:"controlDiscriminated", value:true},
            ]},
          });
          expect(control.evidence.runGroups[0].measurements).toEqual(expect.arrayContaining([
            expect.objectContaining({name:"triggerRate", subject:"should-trigger", value:0, passed:false}),
            expect.objectContaining({name:"triggerRate", subject:"near-miss", value:0, passed:true}),
          ]));
          for (const item of cases.filter((entry: {id:string}) => entry.id !== controlId)) {
            expect(JSON.stringify(item.evidence)).not.toContain("controlDiscriminated");
          }
        });
      } finally {
        rmSync(directory, {force:true, recursive:true});
      }
    });

    it.each(["raw pass", "wrong axis", "should-trigger error", "near-miss error", "dead"])(
      "keeps %s red and retains the original control axes", async scenario => {
        await withSkillsEndpointEnv(endpoint, async () => {
          const options = {skillsTriggerClientFactory: (): TriggerChatClient => ({
            async chatWithTools(query, tools) {
              const name = tools[0]?.function.name;
              if (name !== "rigged-impossible-control") {
                return name && exampleWeatherShouldTrigger.has(query) ? name : null;
              }
              if (scenario === "dead" ||
                  (scenario === "should-trigger error" && query === exampleQueries.shouldTrigger[0]) ||
                  (scenario === "near-miss error" && query === exampleQueries.nearMiss[0])) {
                throw new Error("synthetic transport failure");
              }
              if (scenario === "wrong axis" || (scenario === "raw pass" && exampleQueries.shouldTrigger.includes(query))) {
                return name;
              }
              return null;
            },
          })};
          const directory = mkdtempSync(resolvePath(tmpdir(), "muster-control-negative-"));
          const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
          try {
            const result = await run(["skills", "run", exampleSkillsManifest, "--json", "--report", directory], options);
            expect(result.code).toBe(1);
            const native = JSON.parse(result.stdout);
            expect(native).toMatchObject({ok:false, passed:2, failed:1, skipped:0});
            const control = native.results[2];
            expect(control).toMatchObject({passed:false, skipped:false,
              graderRawPassed:scenario === "raw pass", controlDiscriminated:false,
            });
            const [file] = readdirSync(directory);
            const report = JSON.parse(readFileSync(resolvePath(directory, file), "utf8"));
            const counts = {total:3, passed:2, failed:1, errored:0, skipped:0};
            expect(report).toMatchObject({exitCode:1, ok:false, counts, suites:[{counts}]});
            expect(report.suites[0].cases.find((item: {id:string}) => item.id === controlId)).toMatchObject({
              status:"failed", counts:{total:1, failed:1},
              evidence:{measurements:[
                {name:"graderRawPassed", value:scenario === "raw pass"},
                {name:"controlDiscriminated", value:false},
              ]},
            });
            if (scenario === "wrong axis") {
              expect(control).toMatchObject({shouldTriggerAxis:{passed:true}, nearMissAxis:{passed:false}});
            }
            if (scenario.includes("error") || scenario === "dead") {
              const key = scenario === "near-miss error" ? "nearMissAxis" : "shouldTriggerAxis";
              expect(control[key].queryBreakdown[0].runsErrored).toBeGreaterThan(0);
            }
          } finally {
            warning.mockRestore();
            rmSync(directory, {force:true, recursive:true});
          }
        });
      },
    );

    it("rejects zero-observation controls and omits evidence when grading never starts", async () => {
      const directory = mkdtempSync(resolvePath(tmpdir(), "muster-control-ungraded-"));
      try {
        const manifest = parseYaml(readFileSync(exampleSkillsManifest, "utf8"));
        const control = manifest.cases.find((item: {id:string}) => item.id === controlId);
        const querySetPath = resolvePath(directory, "sparse.json");
        const validSkillDir = resolvePath(repoRoot, "examples/skills", control.skillDir);
        const custom = resolvePath(directory, "manifest.json");
        writeFileSync(querySetPath, JSON.stringify({...exampleQueries, nearMiss:[]}));
        writeFileSync(custom, JSON.stringify({cases:[
          {...control, skillDir:validSkillDir, querySetPath},
          {...control, id:"ungraded", skillDir:resolvePath(directory, "missing"), querySetPath},
        ]}));
        await withSkillsEndpointEnv(endpoint, async () => {
          const result = await run(["skills", "run", custom, "--json"], {skillsTriggerClientFactory:createExampleSmartMockTriggerClient});
          expect(result.code).toBe(1);
          const [sparse, ungraded] = JSON.parse(result.stdout).results;
          expect(sparse).toMatchObject({passed:false, graderRawPassed:false, controlDiscriminated:false,
            shouldTriggerAxis:{queryBreakdown:[]}, nearMissAxis:{queryBreakdown:[]}});
          expect(ungraded).toMatchObject({passed:false, errored:true, skipped:false});
          expect(ungraded).not.toHaveProperty("graderRawPassed");
          expect(ungraded).not.toHaveProperty("controlDiscriminated");
        });
      } finally {
        rmSync(directory, {force:true, recursive:true});
      }
    });

    it("keeps a partly stale control red and continues with clean replayed evidence", async () => {
      const directory = mkdtempSync(resolvePath(tmpdir(), "muster-control-stale-"));
      try {
        const args = ["skills", "run", exampleSkillsManifest, "--json", "--cassette", directory];
        vi.stubGlobal("fetch", async (_input: unknown, init: RequestInit) => {
          const {messages, tools} = JSON.parse(String(init.body));
          const name = tools[0].function.name;
          const message = name !== "rigged-impossible-control" && exampleWeatherShouldTrigger.has(messages[0].content)
            ? {tool_calls:[{function:{name}}]} : {content:"synthetic no call"};
          return Response.json({choices:[{message}]});
        });
        await withSkillsEndpointEnv(endpoint, async () => {
          expect((await run([...args, "--record"])).code).toBe(0);
        });
        const path = resolvePath(directory, controlId + ".json");
        const saved = JSON.parse(readFileSync(path, "utf8"));
        const position = saved.exchanges.findIndex((exchange: {request:{messages:{content:string}[]}}) =>
          exchange.request.messages[0].content === exampleQueries.nearMiss[0]);
        expect(position).toBeGreaterThan(0);
        saved.exchanges.splice(position, 1);
        writeFileSync(path, JSON.stringify(saved));
        const unexpectedTransport = vi.fn(async () => { throw new Error("Unexpected replay transport"); });
        vi.stubGlobal("fetch", unexpectedTransport);
        await withSkillsEndpointEnv({}, async () => {
          const result = await run([...args, "--replay"]);
          expect(result.code).toBe(1);
          const native = JSON.parse(result.stdout);
          expect(native).toMatchObject({replayed:true, passed:2, failed:1, skipped:0});
          expect(native.results[2]).toMatchObject({
            passed:false, stale:true, graderRawPassed:false, controlDiscriminated:false,
            nearMissAxis:{passed:true},
          });
          expect(unexpectedTransport).not.toHaveBeenCalled();
        });
      } finally {
        vi.unstubAllGlobals();
        rmSync(directory, {force:true, recursive:true});
      }
    });

    it("omits evaluated control fields for no-source skips and refuses absent replay", async () => {
      const directory = mkdtempSync(resolvePath(tmpdir(), "muster-control-empty-"));
      try {
        await withSkillsEndpointEnv({}, async () => {
          const args = ["skills", "run", exampleSkillsManifest, "--json"];
          const factory = vi.fn(() => throwingTriggerClient);
          const options = {skillsTriggerClientFactory:factory};
          const skipped = await run(args, options);
          expect(skipped.code).toBe(0);
          expect(JSON.parse(skipped.stdout).results[2]).toEqual({
            id:controlId, type:"behavioral", passed:true, skipped:true,
          });
          const replay = await run([...args, "--cassette", resolvePath(directory, "absent"), "--replay"], options);
          expect(replay.code).toBe(1);
          expect(JSON.parse(replay.stdout)).toMatchObject({replayed:true, failed:2, skipped:0});
          expect(JSON.parse(replay.stdout).results[2]).toMatchObject({
            id:controlId, passed:false, stale:true, graderRawPassed:false, controlDiscriminated:false,
          });
          expect(factory).not.toHaveBeenCalled();
        });
      } finally {
        rmSync(directory, {force:true, recursive:true});
      }
    });
  });

  describe("FR-006: examples/skills/manifest.yaml behavioral + control cases (T018/T019/T020)", () => {
    it("should-trigger case and correctly failing raw control pass the example suite", async () => {
      await withSkillsEndpointEnv(
        { MUSTER_ENDPOINT: "http://mock-endpoint.invalid/v1" },
        async () => {
          const { code, stdout } = await run(
            ["skills", "run", exampleSkillsManifest, "--json"],
            { skillsTriggerClientFactory: () => createExampleSmartMockTriggerClient() }
          );
          expect(code).toBe(0);
          const parsed = JSON.parse(stdout) as {
            results: {
              id: string;
              type: string;
              passed: boolean;
              isControl?: boolean;
            }[];
          };
          const weather = parsed.results.find(
            (r) => r.id === "example-behavioral-weather"
          );
          const control = parsed.results.find(
            (r) => r.id === "example-behavioral-control"
          );
          expect(weather).toBeDefined();
          expect(control).toBeDefined();
          // T020 step 3: the should-trigger case must actually assert
          // passed:true by id — this is the assertion that would catch an
          // undersized query file (T019's MIN_QUERIES_PER_AXIS=8 hard gate).
          expect(weather?.passed).toBe(true);
          // The cap-of-zero raw verdict proves that the control discriminated.
          expect(control).toMatchObject({passed:true, graderRawPassed:false, controlDiscriminated:true});
          expect(control?.isControl).toBe(true);
        }
      );
    });
  });
});

describe("skills run with competing tool descriptions", () => {
  const skillDir = resolvePath(repoRoot, "examples/skills/valid/weather-lookup");
  const querySetPath = resolvePath(repoRoot, "examples/skills/trigger-queries/weather-skill-queries.yaml");
  const queries = parseYaml(readFileSync(querySetPath, "utf8")) as {shouldTrigger:string[]; nearMiss:string[]};
  const baseCase = {id:"target", type:"behavioral", skillDir, profile:"base", querySetPath,
    runsPerQuery:1, threshold:0.5, isControl:false};
  const competitors = [{name:"trip-planner", description:"Suggest travel itineraries."},
    {name:"calendar-helper", description:"Find dates for meetings."}];

  it("counts the target alone with the same ordered tool list on both axes", async () => {
    const root = mkdtempSync(resolvePath(tmpdir(), "muster-skills-competitors-"));
    try {
      const manifest = resolvePath(root, "manifest.json");
      writeFileSync(manifest, JSON.stringify({cases:[{...baseCase, distractorTools:competitors}]}));
      const chatWithTools = vi.fn<TriggerChatClient["chatWithTools"]>(async (query, tools) => {
        if (query === queries.shouldTrigger[0] || query === queries.nearMiss[1]) return "trip-planner";
        if (query === queries.shouldTrigger[1]) throw new Error("Synthetic transport error");
        if (query === queries.nearMiss[0] || queries.shouldTrigger.includes(query)) return tools[0]!.function.name;
        return null;
      });
      await withSkillsEndpointEnv({MUSTER_ENDPOINT:"http://synthetic.invalid/v1"}, async () => {
        const result = await run(["skills", "run", manifest, "--json"],
          {skillsTriggerClientFactory:() => ({chatWithTools})});
        expect(result).toMatchObject({code:0, stderr:""});
        const verdict = JSON.parse(result.stdout).results[0];
        expect(verdict.shouldTriggerAxis.triggerRate).toBe((queries.shouldTrigger.length - 2) / queries.shouldTrigger.length);
        expect(verdict.nearMissAxis.triggerRate).toBe(1 / queries.nearMiss.length);
        expect(verdict.shouldTriggerAxis.queryBreakdown.slice(0, 2)).toMatchObject([
          {runsTotal:1, runsTriggered:0, runsErrored:0},
          {runsTotal:1, runsTriggered:0, runsErrored:1},
        ]);
        expect(verdict.nearMissAxis.queryBreakdown.slice(0, 3)).toMatchObject([
          {runsTotal:1, runsTriggered:1, runsErrored:0},
          {runsTotal:1, runsTriggered:0, runsErrored:0},
          {runsTotal:1, runsTriggered:0, runsErrored:0},
        ]);
        expect(chatWithTools.mock.calls.map(([query]) => query)).toEqual([...queries.shouldTrigger, ...queries.nearMiss]);
        for (const [, tools] of chatWithTools.mock.calls) {
          expect(tools).toEqual([
            {type:"function", function:expect.objectContaining({name:"weather-lookup"})},
            ...competitors.map(tool => ({type:"function", function:tool})),
          ]);
        }
      });
    } finally { rmSync(root, {recursive:true, force:true}); }
  });

  it.each<[string, unknown, Record<string, unknown>?]>([
    ["empty", []],
    ["not a list", {}],
    ["blank", [{name:"trip-planner", description:" \t"}]],
    ["missing required", [{name:"trip-planner"}]],
    ["malformed with private description", [{name:"bad name", description:"private-inline-description-marker"}]],
    ["extra properties", [{...competitors[0], unexpected:true}]],
    ["duplicate", [competitors[0], {...competitors[0], name:"TRIP-PLANNER"}]],
    ["target collision", [{...competitors[0], name:"WEATHER-LOOKUP"}]],
    ["reserved competitor", [{...competitors[0], name:"RiGgEd-ImPoSsIbLe-CoNtRoL"}]],
    ["control", competitors, {isControl:true}],
    ["static", competitors, {type:"static", expectations:{ok:true}}],
  ])("rejects %s competitor configuration before dispatching an earlier case", async (_label, distractorTools, options) => {
    const root = mkdtempSync(resolvePath(tmpdir(), "muster-skills-competitor-input-"));
    try {
      const manifest = resolvePath(root, "manifest.json");
      writeFileSync(manifest, JSON.stringify({cases:[baseCase,
        {...baseCase, id:"invalid", distractorTools, ...options}]}));
      const factory = vi.fn(() => ({chatWithTools:async () => null}));
      await withSkillsEndpointEnv({MUSTER_ENDPOINT:"http://synthetic.invalid/v1"}, async () => {
        const result = await run(["skills", "run", manifest, "--json"], {skillsTriggerClientFactory:factory});
        expect(result).toMatchObject({code:2, stdout:""});
        expect(result.stderr).toMatch(/cases\/1|distractorTools/u);
        expect(result.stderr).not.toContain("private-inline-description-marker");
        expect(factory).not.toHaveBeenCalled();
      });
    } finally { rmSync(root, {recursive:true, force:true}); }
  });

  it("rejects the reserved effective target before live or replay work but preserves a legacy no-field case", async () => {
    const root = mkdtempSync(resolvePath(tmpdir(), "muster-skills-reserved-target-"));
    try {
      const manifest = resolvePath(root, "manifest.json");
      writeFileSync(resolvePath(root,"SKILL.md"), "---\nname: rigged-impossible-control\ndescription: Synthetic description\n---\nUse for local tests.\n");
      const reservedCase = {...baseCase, skillDir:root};
      writeFileSync(manifest, JSON.stringify({cases:[baseCase, {...reservedCase, distractorTools:competitors}]}));
      const factory = vi.fn(() => ({chatWithTools:async () => null}));
      const cassette = resolvePath(root, "cassette");
      mkdirSync(cassette);
      writeFileSync(resolvePath(cassette, "_suite-index.json"), "malformed fixture");
      await withSkillsEndpointEnv({MUSTER_ENDPOINT:"http://synthetic.invalid/v1"}, async () => {
        for (const options of [[], ["--cassette", cassette, "--replay"]]) {
          const result = await run(["skills", "run", manifest, "--json", ...options], {skillsTriggerClientFactory:factory});
          expect(result).toMatchObject({code:2, stdout:""});
          expect(result.stderr).toContain("target uses the reserved control name");
          expect(factory).not.toHaveBeenCalled();
        }
        writeFileSync(manifest, JSON.stringify({cases:[reservedCase]}));
        const legacy = await run(["skills", "run", manifest, "--json"], {skillsTriggerClientFactory:factory});
        expect(legacy).toMatchObject({code:1, stderr:""});
        expect(JSON.parse(legacy.stdout).results[0]).toMatchObject({id:"target", passed:false, isControl:true});
        expect(factory).toHaveBeenCalledTimes(1);
      });
    } finally { rmSync(root, {recursive:true, force:true}); }
  });
});
