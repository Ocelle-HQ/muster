/**
 * muster#233 (M51 WP03): both CLI surfaces reach the same verdict for an
 * unreadable card (IC-03).
 *
 * Spawn-based: the packaged CLI (`node dist/cli/index.js`) is the product
 * surface (charter Deployment Constraints), so exit codes and stdout are
 * asserted through a real spawn — precondition `pnpm build` (CI builds
 * before test).
 *
 * Coverage:
 *   (1) single-file `check <card> --adapter a2a` on a truncated card:
 *       exit 1 + the suite-path diagnostic string (same string, contract
 *       rule 4), no serialized lint report, no projection (E4 closure,
 *       PD-2 single-file half);
 *   (2) single-file ratchet: valid card → exit 0 + the serialized report
 *       byte-identical to before the change;
 *   (3) suite `a2a run` human summary: FAIL line for the invalid case
 *       carries ` — <diagnostic>` (PD-7); the valid sibling PASS line and
 *       the summary line stay byte-identical (zero-control clause);
 *   (4) the pre-existing file-read-failure FAIL line gains the same
 *       ` — <error>` suffix (PD-7);
 *   (5) `--json` suite summary: shape unchanged; `detail.error` present on
 *       the invalid case.
 *
 * Red-first: written before the guard/formatter edits. Red signature (before
 * WP03): case (1) exits 0 with a clean report on the truncated card; cases
 * (3)/(4) FAIL lines carry no suffix. Cases (2)/(5) pin unchanged behavior
 * and are green before and after.
 *
 * Offline only. No .skip/.only/.todo. Diagnostic wording is NOT duplicated
 * here — both FAIL-line expectations consume formatInvalidCardDiagnostic.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve as resolvePath } from "node:path";

import { formatInvalidCardDiagnostic } from "../../src/adapters/a2a/card.js";
import type { ManifestSummary } from "../../src/adapters/a2a/index.js";

const CLI_PATH = "dist/cli/index.js";
/** Repo-relative valid card fixture (ratchet input for case 2). */
const VALID_CARD = "tests/fixtures/a2a/cards/valid.json";

/** Truncated JSON — the `malformed-json` reason class (PD-3). */
const TRUNCATED_CONTENT = '{"name": "truncated"';

interface MusterRun {
  exit: number;
  out: string;
  err: string;
}

/** Spawn the packaged CLI; non-zero exits surface via the thrown error. */
function runMuster(args: string[], env: Record<string, string> = {}): MusterRun {
  try {
    const out = execFileSync("node", [CLI_PATH, ...args], {
      cwd: process.cwd(),
      encoding: "utf8",
      env: { ...process.env, ...env },
    });
    return { exit: 0, out, err: "" };
  } catch (error) {
    const failure = error as { status?: number | string; stdout?: string; stderr?: string };
    return {
      exit: typeof failure.status === "number" ? failure.status : -1,
      out: failure.stdout ?? "",
      err: failure.stderr ?? "",
    };
  }
}

let workDir: string;
let truncatedCard: string;
let missingCard: string;
let mixedManifest: string;
let validCardAbs: string;

beforeAll(() => {
  if (!existsSync(CLI_PATH)) {
    throw new Error(`packaged CLI missing (${CLI_PATH}): run pnpm build before the test suite.`);
  }
  workDir = mkdtempSync(join(tmpdir(), "muster-wp03-cli-surfaces-"));
  truncatedCard = join(workDir, "truncated-card.json");
  writeFileSync(truncatedCard, TRUNCATED_CONTENT, "utf8");
  missingCard = join(workDir, "no-such-card.json");
  validCardAbs = resolvePath(VALID_CARD);
  mixedManifest = join(workDir, "mixed-manifest.json");
  writeFileSync(
    mixedManifest,
    JSON.stringify({
      adapter: "a2a",
      cases: [
        {
          id: "invalid-case",
          description: "truncated card",
          cardSource: truncatedCard,
          gradingClass: "static-lint",
          expectation: {},
        },
        {
          id: "valid-sibling",
          description: "valid sibling card",
          cardSource: validCardAbs,
          gradingClass: "static-lint",
          expectation: {},
        },
        {
          id: "missing-card-case",
          description: "card file absent",
          cardSource: missingCard,
          gradingClass: "static-lint",
          expectation: {},
        },
      ],
    }),
    "utf8"
  );
});

afterAll(() => {
  rmSync(workDir, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// (1) single-file guard: invalid card → exit 1 + diagnostic, no report
// ---------------------------------------------------------------------------

describe("single-file check: invalid card (PD-2 single-file half, closes E4)", () => {
  it("exits 1 and prints the suite-path diagnostic with no lint report", () => {
    const diagnostic = formatInvalidCardDiagnostic("malformed-json", truncatedCard);
    const run = runMuster(["check", truncatedCard, "--adapter", "a2a"], {
      MUSTER_SOUL_ROOT: workDir,
    });
    expect(run.exit).toBe(1);
    // Same string as the suite path (contract rule 4) — names the reason
    // class, carries the fixture path, cites the rubric.
    expect(run.out).toContain(diagnostic);
    expect(run.out).toContain("docs/rubric/a2a-card-input.md");
    // No serialized lint report, no projection (contract §Single-file check).
    expect(run.out).not.toContain("schemaValidation");
    expect(run.out).not.toContain('"ok":');
  });
});

// ---------------------------------------------------------------------------
// (2) single-file ratchet: valid card → exit 0 + report as today
// ---------------------------------------------------------------------------

describe("single-file check: valid card ratchet (NFR-001)", () => {
  it("exits 0 and emits the serialized report byte-identical to before the change", () => {
    const run = runMuster(["check", VALID_CARD, "--adapter", "a2a"]);
    expect(run.exit).toBe(0);
    // canonicalJson (RFC 8785) shape pinned at HEAD before the WP03 edits.
    expect(run.out.trim()).toBe(
      `{"detail":{"schemaValidation":"delegated:a2a-tck"},"discoveredFrom":"${validCardAbs}","findings":[],"ok":true,"path":"${validCardAbs}","signature":"not-checked"}`
    );
  });
});

// ---------------------------------------------------------------------------
// (3)+(4) human summary: FAIL lines carry the detail.error suffix
// ---------------------------------------------------------------------------

describe("suite human summary: FAIL-line suffix (PD-7, NFR-001)", () => {
  it("appends ' — <diagnostic>' to the invalid case and ' — <error>' to the read-failure case; other lines unchanged", () => {
    const run = runMuster(["a2a", "run", mixedManifest]);
    expect(run.exit).toBe(1);
    const lines = run.out.trimEnd().split("\n");
    const diagnostic = formatInvalidCardDiagnostic("malformed-json", truncatedCard);
    // Summary line: byte-identical shape (zero-control clause, IC-05).
    expect(lines[0]).toBe("a2a: FAIL — 1 passed, 2 failed, 0 skipped of 3");
    // (3) invalid case FAIL line gains the suite-path diagnostic.
    expect(lines).toContain(`  FAIL invalid-case: truncated card — ${diagnostic}`);
    // (4) pre-existing file-read-failure class gains the same suffix.
    expect(lines).toContain(
      `  FAIL missing-card-case: card file absent — Cannot read card fixture: ${missingCard}`
    );
    // (3) the valid sibling stays bare — no suffix on non-FAIL lines.
    expect(lines).toContain("  PASS valid-sibling: valid sibling card");
    for (const line of lines.slice(1)) {
      if (!line.startsWith("  FAIL")) expect(line).not.toContain(" — ");
    }
  });
});

// ---------------------------------------------------------------------------
// (5) --json: shape unchanged, detail.error present
// ---------------------------------------------------------------------------

describe("suite --json: shape unchanged (FR-004 ratchet)", () => {
  it("emits the same ManifestSummary with detail.error on the invalid case", () => {
    const run = runMuster(["a2a", "run", "--json", mixedManifest]);
    expect(run.exit).toBe(1);
    const summary = JSON.parse(run.out) as ManifestSummary;
    expect(summary.totalCases).toBe(3);
    expect(summary.passed).toBe(1);
    expect(summary.failed).toBe(2);
    expect(summary.skipped).toBe(0);
    const byId = new Map(summary.results.map((r) => [r.id, r]));
    const invalid = byId.get("invalid-case");
    expect(invalid?.errored).toBe(true);
    expect(invalid?.detail?.["error"]).toBe(
      formatInvalidCardDiagnostic("malformed-json", truncatedCard)
    );
    const missing = byId.get("missing-card-case");
    expect(String(missing?.detail?.["error"])).toContain("Cannot read card fixture");
    const valid = byId.get("valid-sibling");
    expect(valid?.passed).toBe(true);
    expect(valid?.detail?.["error"]).toBeUndefined();
  });
});