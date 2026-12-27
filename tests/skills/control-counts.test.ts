/**
 * Control counts in the human summary — skills + a2a (IC-05, FR-005/SC-005/
 * NFR-002/BD-005).
 *
 * Covers:
 *   (a) skills held-control clause present mid-line with a held control:
 *       `skills: PASS — X/Y cases passed (1 control held), Z failed`.
 *   (b) skills zero-held omission: clause absent (byte-identical to the
 *       pre-IC-05 format) when the control is skipped (static-only run) and
 *       when it ran but did not discriminate.
 *   (c) a2a held-control clause appended end-of-line:
 *       `a2a: PASS — … of N (K control held)`; omitted at zero.
 *   (d) report-JSON measurements unchanged: `--json` still carries
 *       `isControl`/`graderRawPassed`/`controlDiscriminated` (skills) and
 *       `detail.controlInverted` (a2a); the JSON text never contains the
 *       human-only clause.
 *
 * BD-005: no `[CONTROL-HELD]` mechanism — counts only. Offline/deterministic:
 * skills via the injected mock `TriggerChatClient` + `MUSTER_ENDPOINT`; a2a
 * via the offline static-lint leg of `tests/fixtures/a2a/manifest.controls.json`
 * (live cases skipped when `MUSTER_A2A_ENDPOINT` is unset).
 *
 * Normative: plan IC-05 (R2-10 zero-control omission; R2-14 held∧skipped
 * composition); corpus rows :347/:357 churn is WP06's (not touched here).
 */

import { readFileSync } from "node:fs";
import { resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { describe, expect, it, vi } from "vitest";
import { runCli, type RunCliOptions } from "../../src/cli/index.js";
import {
  RIGGED_IMPOSSIBLE_DESCRIPTION,
  type TriggerChatClient,
} from "../../src/adapters/skills/trigger.js";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const skillsManifest = resolvePath(repoRoot, "fixtures/skills/skills-manifest.yaml");
const a2aControlsManifest = resolvePath(repoRoot, "tests/fixtures/a2a/manifest.controls.json");
const a2aExampleManifest = resolvePath(repoRoot, "examples/a2a/manifest.json");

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
 * Save/restore the endpoint env vars around a test body; `undefined` in
 * `vars` explicitly clears the key, so every test starts from a known,
 * isolated env state regardless of what earlier tests left behind.
 */
async function withEndpointEnv(
  vars: Record<string, string | undefined>,
  body: () => Promise<void>
): Promise<void> {
  const keys = [
    "MUSTER_ENDPOINT",
    "MUSTER_BASE_URL",
    "MUSTER_A2A_ENDPOINT",
    "MUSTER_A2A_TOKEN",
  ] as const;
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]])) as Record<
    (typeof keys)[number],
    string | undefined
  >;
  const apply = (source: Record<string, string | undefined>): void => {
    for (const key of keys) {
      const value = source[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  };
  apply(vars);
  try {
    await body();
  } finally {
    apply(saved);
  }
}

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
const riggedShouldTrigger = new Set(
  (
    parseYaml(
      readFileSync(
        resolvePath(repoRoot, "fixtures/skills/trigger-queries/rigged-impossible-queries.yaml"),
        "utf8"
      )
    ) as { shouldTrigger: string[] }
  ).shouldTrigger
);

/**
 * A well-functioning model: never selects the rigged-impossible-control tool
 * (by description, matching the isControl case), so the control discriminates
 * as designed and is HELD; routes weather queries to the target tool.
 */
function createHeldControlMock(): TriggerChatClient {
  return {
    async chatWithTools(userMessage, tools) {
      const tool = tools[0];
      if (tool === undefined) return null;
      if (tool.function.description === RIGGED_IMPOSSIBLE_DESCRIPTION) return null;
      return weatherShouldTrigger.has(userMessage) ? tool.function.name : null;
    },
  };
}

/**
 * A model that invokes the rigged tool for every rigged should-trigger query
 * (the control stops discriminating → fails, not held) while still routing
 * weather queries correctly (the weather case passes).
 */
function createControlFailingMock(): TriggerChatClient {
  return {
    async chatWithTools(userMessage, tools) {
      const tool = tools[0];
      if (tool === undefined) return null;
      if (tool.function.description === RIGGED_IMPOSSIBLE_DESCRIPTION) {
        return riggedShouldTrigger.has(userMessage) ? tool.function.name : null;
      }
      return weatherShouldTrigger.has(userMessage) ? tool.function.name : null;
    },
  };
}

describe("control counts in the human summary (IC-05, FR-005)", () => {
  it("skills: held control appends the mid-line clause; skipped suffix follows it", async () => {
    await withEndpointEnv({ MUSTER_ENDPOINT: "http://mock-endpoint.invalid/v1" }, async () => {
      const { code, stdout, stderr } = await run(["skills", "run", skillsManifest], {
        skillsTriggerClientFactory: () => createHeldControlMock(),
      });
      expect(code).toBe(0);
      expect(stderr).toBe("");
      const firstLine = stdout.split("\n")[0];
      expect(firstLine).toBe(
        "skills: PASS — 17/17 cases passed (1 control held), 0 failed"
      );
    });
  });

  it("skills: clause omitted when the control ran but did not discriminate", async () => {
    await withEndpointEnv({ MUSTER_ENDPOINT: "http://mock-endpoint.invalid/v1" }, async () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      try {
        const { code, stdout } = await run(["skills", "run", skillsManifest], {
          skillsTriggerClientFactory: () => createControlFailingMock(),
        });
        expect(code).toBe(1);
        const firstLine = stdout.split("\n")[0];
        expect(firstLine).toBe("skills: FAIL — 16/17 cases passed, 1 failed");
      } finally {
        warnSpy.mockRestore();
      }
    });
  });

  it("skills: clause omitted byte-identically when behavioral cases are skipped (zero held)", async () => {
    await withEndpointEnv({}, async () => {
      const { code, stdout } = await run(["skills", "run", skillsManifest]);
      expect(code).toBe(0);
      const firstLine = stdout.split("\n")[0];
      expect(firstLine).toBe("skills: PASS — 15/15 cases passed, 0 failed, 2 skipped");
      expect(stdout).not.toContain("control held");
    });
  });

  it("skills: --json keeps the control measurements and never carries the human clause", async () => {
    await withEndpointEnv({ MUSTER_ENDPOINT: "http://mock-endpoint.invalid/v1" }, async () => {
      const { code, stdout } = await run(["skills", "run", skillsManifest, "--json"], {
        skillsTriggerClientFactory: () => createHeldControlMock(),
      });
      expect(code).toBe(0);
      expect(stdout).not.toContain("control held");
      const parsed = JSON.parse(stdout) as {
        ok: boolean;
        total: number;
        passed: number;
        failed: number;
        skipped: number;
        results: {
          id: string;
          isControl?: boolean;
          graderRawPassed?: boolean;
          controlDiscriminated?: boolean;
          passed: boolean;
          skipped?: boolean;
        }[];
      };
      expect(parsed).toMatchObject({ ok: true, total: 17, passed: 17, failed: 0, skipped: 0 });
      const control = parsed.results.find((r) => r.id === "behavioral-rigged-control");
      expect(control).toMatchObject({
        passed: true,
        skipped: false,
        isControl: true,
        graderRawPassed: false,
        controlDiscriminated: true,
      });
    });
  });

  it("a2a: held static controls append the end-of-line clause", async () => {
    await withEndpointEnv(
      { MUSTER_A2A_ENDPOINT: undefined, MUSTER_A2A_TOKEN: undefined },
      async () => {
        const { code, stdout } = await run(["a2a", "run", a2aControlsManifest]);
        expect(code).toBe(0);
        const firstLine = stdout.split("\n")[0];
        expect(firstLine).toBe(
          "a2a: PASS — 2 passed, 0 failed, 3 skipped of 5 (2 control held)"
        );
      }
    );
  });

  it("a2a: clause omitted at zero held controls (byte-identical summary)", async () => {
    await withEndpointEnv(
      { MUSTER_A2A_ENDPOINT: undefined, MUSTER_A2A_TOKEN: undefined },
      async () => {
        const { code, stdout } = await run(["a2a", "run", a2aExampleManifest]);
        expect(code).toBe(0);
        const firstLine = stdout.split("\n")[0];
        expect(firstLine).toBe("a2a: PASS — 1 passed, 0 failed, 0 skipped of 1");
        expect(stdout).not.toContain("control held");
      }
    );
  });

  it("a2a: --json keeps controlInverted detail and never carries the human clause", async () => {
    await withEndpointEnv(
      { MUSTER_A2A_ENDPOINT: undefined, MUSTER_A2A_TOKEN: undefined },
      async () => {
        const { code, stdout } = await run(["a2a", "run", a2aControlsManifest, "--json"]);
        expect(code).toBe(0);
        expect(stdout).not.toContain("control held");
        const parsed = JSON.parse(stdout) as {
          passed: number;
          failed: number;
          skipped: number;
          totalCases: number;
          results: { id: string; passed: boolean; detail?: Record<string, unknown> }[];
        };
        expect(parsed).toMatchObject({ passed: 2, failed: 0, skipped: 3, totalCases: 5 });
        const held = parsed.results.find((r) => r.id === "static-signature-control");
        expect(held?.passed).toBe(true);
        expect(held?.detail).toMatchObject({ controlInverted: true, graderRawPassed: false });
      }
    );
  });
});