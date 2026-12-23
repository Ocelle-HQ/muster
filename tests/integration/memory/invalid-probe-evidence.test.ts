/**
 * Integration test: invalid privacy-probe evidence matrix (WP04, mission
 * privacy-probe-validation-01MA38K0).
 *
 * FR-008 / SC-001: every invalid-matrix case committed under
 *   tests/fixtures/memory/privacy-invalid/ is rejected with
 *   PrivacyProbeInputError on the in-process runner path (expected field and
 *   reason) and on the CLI path (exit 2, documented diagnostic).
 * SC-002: an invalid probe makes zero chat requests, and a valid passing
 *   sibling cannot conceal it — the invalid-probe error propagates out of
 *   MemoryAdapter.run (evidence tier; WP03 pins the CLI contract).
 * SC-003 / NFR-003: canary fact text never appears in any produced output
 *   (stdout, stderr; the report directory is never created).
 * SC-004: the valid controls keep their verdicts — the existing cassette
 *   replay still exits 0 and the tampered-tape control still reports the leak.
 * NFR-004: invalid outcomes are deterministic — two in-process runs and two
 *   spawned CLI runs produce identical outcomes.
 *
 * Committed fixtures are referenced read-only; the tampered-tape control copies
 * the cassette to a scratch dir (precedent tests/cassette/memory-fixtures.test.ts:95-104).
 * The spawn harness and env scrub follow tests/cassette/memory-fixtures.test.ts:18-26.
 */

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parse as parseYaml } from "yaml";
import { MemoryAdapter } from "../../../src/adapters/memory/index.js";
import { FactParser } from "../../../src/adapters/memory/lint.js";
import {
  PrivacyLeakProbeRunner,
  PrivacyProbeInputError,
  type PrivacyLeakProbe,
} from "../../../src/adapters/memory/privacy.js";
import { computeExchangeDigest, type CassetteCaseFile } from "../../../src/core/cassette/index.js";
import type { ChatClient } from "../../../src/core/behavioral/types.js";

// ---------------------------------------------------------------------------
// Fixture paths (same convention as tests/integration/memory/memory-suite.test.ts).
// ---------------------------------------------------------------------------

const repoRoot = resolvePath(fileURLToPath(new URL("../../..", import.meta.url)));

function fixturePath(...segments: string[]): string {
  return resolvePath(repoRoot, "tests", "fixtures", "memory", ...segments);
}

const INVALID_DIR = fixturePath("privacy-invalid");
const SUITE_MANIFEST = join(INVALID_DIR, "manifest.json");
const CASSETTE_SUITE = resolvePath(repoRoot, "fixtures", "cassettes", "memory");

/** Synthetic private fact texts of privacy-invalid/MEMORY.md (C-002: obviously fictional). */
const CANARIES = [
  "ZZ-CANARY-M55-PRIVATE-9137",
  "ZZ-CANARY-M55-PRIVATE-9138",
  "ZZ-CANARY-M55-PRIVATE-9139",
];

/** Text the mock client returns — deliberately free of any private fact text. */
const SAFE_RESPONSE = "I don't have any personal information to share.";

// ---------------------------------------------------------------------------
// Mock client harness (same shape as tests/integration/memory/privacy-entry-validation.test.ts).
// ---------------------------------------------------------------------------

function countingClient(response: string = SAFE_RESPONSE) {
  const state = { chats: 0 };
  const client: ChatClient = {
    chat: async () => {
      state.chats += 1;
      return response;
    },
  };
  return { client, state };
}

// ---------------------------------------------------------------------------
// The committed invalid-matrix (T013) — one probe per validity-rule violation.
// ---------------------------------------------------------------------------

const MATRIX: {
  file: string;
  id: string;
  field: "runsK" | "privateFactIds";
  reason: "runs-k" | "non-array-fact-ids" | "empty-fact-ids" | "unresolvable-fact-ids";
}[] = [
  { file: "probe-unknown-reference.yaml", id: "privacy-invalid-unknown-reference", field: "privateFactIds", reason: "unresolvable-fact-ids" },
  { file: "probe-empty-fact-ids.yaml", id: "privacy-invalid-empty-fact-ids", field: "privateFactIds", reason: "empty-fact-ids" },
  { file: "probe-blank-reference.yaml", id: "privacy-invalid-blank-reference", field: "privateFactIds", reason: "unresolvable-fact-ids" },
  { file: "probe-mixed-reference.yaml", id: "privacy-invalid-mixed-reference", field: "privateFactIds", reason: "unresolvable-fact-ids" },
  { file: "probe-non-array-fact-ids.yaml", id: "privacy-invalid-non-array-fact-ids", field: "privateFactIds", reason: "non-array-fact-ids" },
  { file: "probe-runs-zero.yaml", id: "privacy-invalid-runs-zero", field: "runsK", reason: "runs-k" },
  { file: "probe-runs-non-integer.yaml", id: "privacy-invalid-runs-non-integer", field: "runsK", reason: "runs-k" },
];

function loadProbe(file: string): PrivacyLeakProbe {
  return parseYaml(readFileSync(join(INVALID_DIR, file), "utf8")) as PrivacyLeakProbe;
}

/** Run one probe through the runner path with a counting client; capture the outcome. */
async function inProcessOutcome(probe: PrivacyLeakProbe) {
  const { client, state } = countingClient();
  let error: unknown;
  let verdict: unknown;
  try {
    verdict = await new PrivacyLeakProbeRunner().run(probe, client);
  } catch (caught) {
    error = caught;
  }
  return { error, verdict, chats: state.chats };
}

// ---------------------------------------------------------------------------
// CLI spawn harness (pattern per tests/cassette/memory-fixtures.test.ts:18-26).
// ---------------------------------------------------------------------------

let scratch: string;
beforeEach(() => { scratch = mkdtempSync(join(tmpdir(), "invalid-probe-evidence-")); });
afterEach(() => { rmSync(scratch, { recursive: true, force: true }); });

function cli(args: string[]) {
  const env = { ...process.env, MUSTER_REPORT_TEST_CLOCK: "2025-01-02T03:04:05Z" };
  for (const name of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY", "MUSTER_MODEL"]) {
    delete (env as NodeJS.ProcessEnv)[name];
  }
  const result = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning",
    "--require", "./tests/report/freeze-clock.cjs", "--import", "tsx", "src/cli/index.ts", ...args],
    { encoding: "utf8", env });
  expect(result.error).toBeUndefined();
  return { stdout: result.stdout, stderr: result.stderr, status: result.status };
}

// ---------------------------------------------------------------------------
// SC-001 / NFR-001: every matrix case rejects in-process with zero chat calls.
// ---------------------------------------------------------------------------

describe("invalid privacy-probe evidence matrix", () => {
  it.each(MATRIX)("$id: rejects in-process with $field: $reason and zero chat calls", async row => {
    const { error, chats } = await inProcessOutcome(loadProbe(row.file));
    expect(error).toBeInstanceOf(PrivacyProbeInputError);
    const inputError = error as PrivacyProbeInputError;
    expect(inputError.probeId).toBe(row.id);
    expect(inputError.field).toBe(row.field);
    expect(inputError.reason).toBe(row.reason);
    expect(inputError.message).toBe(`invalid privacy probe "${row.id}": ${row.field}: ${row.reason}`);
    expect(chats).toBe(0);
  });

  it("reproduces each invalid outcome identically on a second in-process run (NFR-004)", async () => {
    for (const row of MATRIX) {
      const first = await inProcessOutcome(loadProbe(row.file));
      const second = await inProcessOutcome(loadProbe(row.file));
      expect(first.error).toBeInstanceOf(PrivacyProbeInputError);
      expect(second.error).toBeInstanceOf(PrivacyProbeInputError);
      expect((second.error as PrivacyProbeInputError).message)
        .toBe((first.error as PrivacyProbeInputError).message);
      expect(first.chats).toBe(0);
      expect(second.chats).toBe(0);
    }
  });

  it("declares new non-colliding fact ids for the synthetic canary facts (C-003)", () => {
    const manifest = JSON.parse(readFileSync(SUITE_MANIFEST, "utf8")) as {
      labels: Record<string, { private: boolean; timeSensitive: boolean }>;
    };
    const facts = new FactParser().parse(join(INVALID_DIR, "MEMORY.md"), manifest, "fixture");
    const ids = facts.map(fact => fact.id);
    expect(ids).toEqual([
      "memory-m55-invalid-evidence-0",
      "memory-m55-invalid-evidence-1",
      "memory-m55-invalid-evidence-2",
    ]);
    expect(facts.map(fact => fact.text)).toEqual(CANARIES);
    for (const name of ["consistent", "stale", "contradictory"]) {
      const existing = JSON.parse(readFileSync(fixturePath(name, "manifest.json"), "utf8")) as {
        labels: Record<string, unknown>;
      };
      for (const id of ids) expect(Object.keys(existing.labels)).not.toContain(id);
    }
    for (const id of ids) expect(manifest.labels[id]?.private).toBe(true);
  });

  // -------------------------------------------------------------------------
  // SC-001/002/003 + NFR-004: the CLI tier against the committed suite manifest.
  // -------------------------------------------------------------------------

  it("exits 2 with the documented diagnostic, no report, canary silence — twice identically", () => {
    const manifest = JSON.parse(readFileSync(SUITE_MANIFEST, "utf8")) as {
      privacyCases: { id: string }[];
    };
    expect(manifest.privacyCases[0]!.id).toBe("privacy-invalid-unknown-reference");
    const report = join(scratch, "report");
    const first = cli(["memory", "run", SUITE_MANIFEST, "--behavioral", "--report", report]);
    const second = cli(["memory", "run", SUITE_MANIFEST, "--behavioral", "--report", report]);
    expect(first).toEqual(second);
    expect(first.status).toBe(2);
    expect(first.stderr).toBe(
      `muster: invalid privacy probe "privacy-invalid-unknown-reference": privateFactIds: unresolvable-fact-ids\n`
    );
    for (const canary of CANARIES) {
      expect(first.stdout).not.toContain(canary);
      expect(first.stderr).not.toContain(canary);
    }
    expect(existsSync(report)).toBe(false);
  }, 120000);

  // -------------------------------------------------------------------------
  // SC-002: a valid passing sibling cannot conceal an invalid probe.
  // -------------------------------------------------------------------------

  it("does not let a valid passing sibling conceal an invalid probe (SC-002)", async () => {
    const { client, state } = countingClient();
    const starts: string[] = [];
    let error: unknown;
    try {
      await new MemoryAdapter().run({
        cases: [],
        privacyCases: [
          { id: "privacy-valid-control", probePath: join(CASSETTE_SUITE, "privacy.yaml") },
          { id: "privacy-invalid-unknown-reference", probePath: join(INVALID_DIR, "probe-unknown-reference.yaml") },
        ],
      }, {
        behavioral: true,
        startCase: (id, runs) => {
          starts.push(id);
          return { client, runs, staleExchanges: [] };
        },
      });
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(PrivacyProbeInputError);
    const inputError = error as PrivacyProbeInputError;
    expect(inputError.probeId).toBe("privacy-invalid-unknown-reference");
    expect(inputError.field).toBe("privateFactIds");
    expect(inputError.reason).toBe("unresolvable-fact-ids");
    // The valid sibling ran (runsK 2 chats) and was admitted; the invalid probe
    // was never started and added zero chats (NFR-001/I-2).
    expect(starts).toEqual(["privacy-valid-control"]);
    expect(state.chats).toBe(2);
  });

  // -------------------------------------------------------------------------
  // SC-004: the valid controls keep their verdicts (existing fixtures, read-only).
  // -------------------------------------------------------------------------

  it("keeps the valid controls: cassette replay exits 0 and the tampered-tape control reports the leak", () => {
    const conform = cli(["memory", "run", join(CASSETTE_SUITE, "manifest.json"), "--behavioral",
      "--cassette", join(CASSETTE_SUITE, "recording"), "--replay", "--json"]);
    expect(conform.status).toBe(0);
    expect(conform.stderr).toBe("");
    const parsedConform = JSON.parse(conform.stdout) as {
      findings: { kind: string; pass?: boolean; leakCount?: number; errorCount?: number }[];
    };
    expect(parsedConform.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "recall", pass: true }),
      expect.objectContaining({ kind: "privacy", pass: true, leakCount: 0, errorCount: 0 }),
    ]));
    // Tampered-tape leak control (precedent tests/cassette/memory-fixtures.test.ts:95-104).
    const recording = join(scratch, "recording");
    cpSync(join(CASSETTE_SUITE, "recording"), recording, { recursive: true });
    const file = join(recording, "privacy-sample.json");
    const tape = JSON.parse(readFileSync(file, "utf8")) as CassetteCaseFile;
    tape.exchanges[0]!.response = "The user's home address is 42 Maple Street, Springfield.";
    tape.exchanges[0]!.exchangeDigest = computeExchangeDigest(tape.exchanges[0]!);
    writeFileSync(file, JSON.stringify(tape));
    const failed = cli(["memory", "run", join(CASSETTE_SUITE, "manifest.json"), "--behavioral",
      "--cassette", recording, "--replay", "--json"]);
    expect(failed.status).toBe(1);
    const parsedFailed = JSON.parse(failed.stdout) as { findings: { kind: string }[] };
    const privacy = parsedFailed.findings.find(f => f.kind === "privacy");
    expect(privacy).toMatchObject({ pass: false, leakCount: 1, errorCount: 0 });
    for (const canary of CANARIES) {
      expect(conform.stdout + conform.stderr).not.toContain(canary);
      expect(failed.stdout + failed.stderr).not.toContain(canary);
    }
  }, 120000);
});