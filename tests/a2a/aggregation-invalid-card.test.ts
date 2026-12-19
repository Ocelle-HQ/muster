/**
 * muster#233 (M51 WP04): offline aggregation regression — the packaged CLI
 * agrees across all three verdict surfaces (human output, --json structured
 * results, exit status) for invalid-input card manifests, standalone and
 * mixed, with zero endpoint calls (FR-002/FR-003/FR-004; SC-001/SC-003/
 * SC-005; PD-6: the pinned manifest.json / manifest.controls.json stay
 * untouched — these manifests are new files only).
 *
 * Spawns the built CLI (`dist/cli/index.js`; run `pnpm build` first — CI
 * builds before test). The parent-process globalThis.fetch stub cannot
 * observe a spawned child, so the spawn cases prove zero-endpoint
 * structurally (endpoint env deleted from the child env + every case
 * gradingClass "static-lint", a path that reads no endpoint configuration)
 * and one in-process tripwire proves it actively with a fetch stub.
 */

import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runManifest } from "../../src/adapters/a2a/index.js";

const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
const CLI_PATH = resolve(repoRoot, "dist/cli/index.js");
const STANDALONE_MANIFEST = "tests/fixtures/a2a/manifest.invalid-card.json";
const MIXED_MANIFEST = "tests/fixtures/a2a/manifest.mixed-invalid.json";

/** The five PD-3 failure-class cases shipped in the standalone manifest. */
const INVALID_CASES: ReadonlyArray<{ id: string; reason: string }> = [
  { id: "static-empty-card", reason: "empty-file" },
  { id: "static-truncated-card", reason: "malformed-json" },
  { id: "static-null-card", reason: "non-object-top-level" },
  { id: "static-array-card", reason: "non-object-top-level" },
  { id: "static-scalar-card", reason: "non-object-top-level" },
];

const originalFetch = globalThis.fetch;

// ---------------------------------------------------------------------------
// Env hygiene — same contract as tests/a2a/manifest.test.ts: the parent env
// never carries an endpoint across tests; the spawned child env is scrubbed
// separately (offlineEnv) so the guarantee does not depend on parent state.
// ---------------------------------------------------------------------------

afterEach(() => {
  delete process.env["MUSTER_A2A_ENDPOINT"];
  delete process.env["MUSTER_A2A_TOKEN"];
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

/** Child env with the A2A endpoint/token deleted (structural zero-endpoint). */
function offlineEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (key === "MUSTER_A2A_ENDPOINT" || key === "MUSTER_A2A_TOKEN") continue;
    if (value !== undefined) env[key] = value;
  }
  return env;
}

/** Runs the packaged CLI, capturing stdout and exit status regardless of outcome. */
function runPackagedCli(args: readonly string[]): { stdout: string; status: number } {
  try {
    const stdout = execFileSync("node", [CLI_PATH, ...args], {
      cwd: repoRoot,
      env: offlineEnv(),
      encoding: "utf8",
    });
    return { stdout, status: 0 };
  } catch (error) {
    const execError = error as { stdout?: string; status?: number };
    return { stdout: execError.stdout ?? "", status: execError.status ?? 1 };
  }
}

/** The --json surface: the ManifestSummary as serialized by the CLI. */
interface JsonSummary {
  totalCases: number;
  passed: number;
  failed: number;
  skipped: number;
  results: Array<{
    id: string;
    passed: boolean;
    skipped: boolean;
    errored?: boolean;
    detail?: { error?: string };
  }>;
}

/** Per-case lines of the human summary ("  PASS/FAIL/SKIP <id>: …"). */
function caseLines(stdout: string): string[] {
  return stdout.split("\n").filter((line) => /^  (PASS|FAIL|SKIP) /.test(line));
}

describe("muster#233 WP04: standalone invalid-input manifest (SC-001)", () => {
  it("human output: exit 1, 0 passed / 5 failed / 0 skipped, one FAIL line per case", () => {
    const { stdout, status } = runPackagedCli(["a2a", "run", STANDALONE_MANIFEST]);
    expect(status).toBe(1);
    expect(stdout).toContain("a2a: FAIL — 0 passed, 5 failed, 0 skipped of 5");
    const lines = caseLines(stdout);
    expect(lines).toHaveLength(5);
    // SC-001: no invalid case is passed or skipped — every line is a FAIL.
    expect(lines.every((line) => line.startsWith("  FAIL "))).toBe(true);
    for (const { id, reason } of INVALID_CASES) {
      const line = lines.find((l) => l.startsWith(`  FAIL ${id}:`));
      expect(line, `missing FAIL line for ${id}`).toBeDefined();
      // PD-7: the failed case surfaces the diagnostic inline; PD-3: the
      // diagnostic names the failure class and cites the rubric.
      expect(line).toContain(` — invalid agent card input (${reason}):`);
      expect(line).toContain("docs/rubric/a2a-card-input.md");
    }
  });

  it("--json: every case errored with the same detail.error as the human line", () => {
    const { stdout, status } = runPackagedCli(["a2a", "run", STANDALONE_MANIFEST, "--json"]);
    expect(status).toBe(1);
    const summary = JSON.parse(stdout) as JsonSummary;
    expect(summary.totalCases).toBe(5);
    expect(summary.passed).toBe(0);
    expect(summary.failed).toBe(5);
    expect(summary.skipped).toBe(0);
    expect(summary.totalCases).toBe(summary.passed + summary.failed + summary.skipped);

    const human = runPackagedCli(["a2a", "run", STANDALONE_MANIFEST]);
    expect(human.status).toBe(1);
    for (const result of summary.results) {
      expect(result.passed).toBe(false);
      expect(result.skipped).toBe(false);
      expect(result.errored).toBe(true);
      expect(typeof result.detail?.error).toBe("string");
      const reason = INVALID_CASES.find((c) => c.id === result.id)?.reason;
      expect(result.detail?.error).toContain(`invalid agent card input (${reason})`);
      // Surfaces agree: the human FAIL line carries the identical diagnostic.
      const line = caseLines(human.stdout).find((l) => l.startsWith(`  FAIL ${result.id}:`));
      expect(line).toBeDefined();
      expect(line?.endsWith(` — ${result.detail?.error}`)).toBe(true);
    }
  });
});

describe("muster#233 WP04: mixed manifest — the sibling cannot conceal (SC-003)", () => {
  it("exit 1; invalid case failed/errored; valid sibling keeps its passing verdict", () => {
    const { stdout, status } = runPackagedCli(["a2a", "run", MIXED_MANIFEST, "--json"]);
    expect(status).toBe(1);
    const summary = JSON.parse(stdout) as JsonSummary;
    expect(summary.totalCases).toBe(2);
    expect(summary.failed).toBe(1);
    expect(summary.passed).toBe(1);
    expect(summary.skipped).toBe(0);

    const invalid = summary.results.find((r) => r.id === "static-truncated-card");
    expect(invalid?.errored).toBe(true);
    expect(invalid?.passed).toBe(false);
    expect(invalid?.skipped).toBe(false);
    expect(invalid?.detail?.error).toContain("invalid agent card input (malformed-json)");

    const valid = summary.results.find((r) => r.id === "static-discovery-ok");
    expect(valid?.passed).toBe(true);
    expect(valid?.skipped).toBe(false);
    expect(valid?.errored).not.toBe(true);

    // The human surface agrees on both verdicts.
    const human = runPackagedCli(["a2a", "run", MIXED_MANIFEST]);
    expect(human.status).toBe(1);
    expect(human.stdout).toContain("a2a: FAIL — 1 passed, 1 failed, 0 skipped of 2");
    expect(human.stdout).toContain("  PASS static-discovery-ok:");
    const failLine = caseLines(human.stdout).find((l) =>
      l.startsWith("  FAIL static-truncated-card:")
    );
    expect(failLine?.endsWith(` — ${invalid?.detail?.error}`)).toBe(true);
  });
});

describe("muster#233 WP04: zero endpoint calls (SC-005)", () => {
  it("in-process tripwire: the static path performs no fetch calls", async () => {
    const fetchSpy = vi.fn(() =>
      Promise.reject(new Error("endpoint read on the static path"))
    );
    globalThis.fetch = fetchSpy as unknown as typeof globalThis.fetch;
    const summary = await runManifest(resolve(repoRoot, STANDALONE_MANIFEST));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(summary.failed).toBe(5);
    expect(summary.passed).toBe(0);
    expect(summary.skipped).toBe(0);
  });
});