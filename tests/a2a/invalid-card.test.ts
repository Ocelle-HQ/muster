/**
 * muster#233 (M51 WP02): card content that is not a readable JSON object is
 * an input error at the suite boundary — the grader returns an errored
 * result with the deterministic input-error diagnostic BEFORE any lint/JWS
 * step, instead of silently linting an empty card. The well-formed path is
 * untouched (FR-003 ratchet).
 *
 * Red-first: before the parse-site change these contents parse to the silent
 * emptyCard and lint clean, so the results are NOT errored (QA3-003/E2/E3).
 */

import { readFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { runManifest } from "../../src/adapters/a2a/index.js";
import type {
  CaseResult,
  ManifestSummary,
} from "../../src/adapters/a2a/index.js";

const VALID_CARD = readFileSync(resolve("tests/fixtures/a2a/cards/valid.json"), "utf-8");

const cleanups: Array<() => Promise<unknown>> = [];

afterEach(async () => {
  delete process.env["MUSTER_A2A_ENDPOINT"];
  delete process.env["MUSTER_A2A_TOKEN"];
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

interface CaseSpec {
  /** Content written into the temp-dir card file. */
  content: string;
  /** Extra manifest-case fields (id defaults to the case index). */
  kase: Record<string, unknown>;
}

/** Write a multi-case manifest (one card file per case) into a temp dir and run it. */
async function runSummary(specs: CaseSpec[]): Promise<ManifestSummary> {
  const dir = await mkdtemp(join(tmpdir(), "muster-a2a-invalid-"));
  cleanups.push(() => rm(dir, { recursive: true, force: true }));
  const files: string[] = [];
  for (const [i, spec] of specs.entries()) {
    const file = `card-${i}.json`;
    files.push(file);
    await writeFile(join(dir, file), spec.content, "utf-8");
  }
  const cases = specs.map(({ kase }, i) => ({
    id: `c${i}`,
    description: "d",
    cardSource: files[i]!,
    gradingClass: "static-lint",
    expectation: {},
    ...kase,
  }));
  const path = join(dir, "manifest.json");
  await writeFile(path, JSON.stringify({ adapter: "a2a", cases }), "utf-8");
  return runManifest(path);
}

/** Run a single static-lint case with the given card content. */
async function runCase(content: string, kase: Record<string, unknown> = {}): Promise<CaseResult> {
  const summary = await runSummary([{ content, kase }]);
  return summary.results[0]!;
}

/**
 * An input-error result: failed, marked errored, and the deterministic
 * diagnostic names the reason class, the fixture path, and the rubric.
 */
function expectInputError(result: CaseResult, reason: string): void {
  expect(result.passed).toBe(false);
  expect(result.skipped).toBe(false);
  expect(result.errored).toBe(true);
  expect(typeof result.detail?.["error"]).toBe("string");
  const error = result.detail?.["error"] as string;
  expect(error).not.toBe("");
  expect(error).toContain(reason);
  expect(error).toContain("card-0.json");
  expect(error).toContain("docs/rubric/a2a-card-input.md");
}

describe("muster#233: invalid card input is an errored run, not a silent lint", () => {

  it("empty file", async () => {
    expectInputError(await runCase(""), "empty-file");
  });

  it("truncated JSON", async () => {
    expectInputError(await runCase('{"name": "trunc'), "malformed-json");
  });

  it("null top level", async () => {
    expectInputError(await runCase("null"), "non-object-top-level");
  });

  it("array top level", async () => {
    expectInputError(await runCase("[1, 2, 3]"), "non-object-top-level");
  });

  it("scalar top level", async () => {
    expectInputError(await runCase("42"), "non-object-top-level");
  });

  it("file-read failure keeps the existing fixture-read errored result", async () => {
    const result = await runCase("", { cardSource: "missing.json" });
    expect(result.passed).toBe(false);
    expect(result.skipped).toBe(false);
    expect(result.errored).toBe(true);
    const error = result.detail?.["error"] as string;
    expect(error).toContain("Cannot read card fixture");
    expect(error).toContain("missing.json");
    expect(error).not.toContain("invalid agent card input");
  });

  it("signed case pre-empts the JWS step before lintCard", async () => {
    const result = await runCase("42", {
      signed: { jwksSource: "jwks/valid.json", expectVerified: true },
    });
    expectInputError(result, "non-object-top-level");
    // Invalid input never reaches the JWKS/lint block: no lint detail, no
    // signature finding, and the (absent) JWKS fixture was never read.
    expect(result.detail).not.toHaveProperty("signature");
    expect(result.detail).not.toHaveProperty("findings");
  });

  it("control passthrough: an errored result is never inverted", async () => {
    const result = await runCase("42", { control: true });
    expect(result.passed).toBe(false);
    expect(result.skipped).toBe(false);
    expect(result.errored).toBe(true);
    expect(result.detail).not.toHaveProperty("controlInverted");
  });

  it("an invalid case counts into failed; the summary identity holds", async () => {
    const summary = await runSummary([
      { content: "42", kase: {} },
      { content: '{"name": "trunc', kase: {} },
    ]);
    expect(summary.totalCases).toBe(2);
    expect(summary.failed).toBe(2);
    expect(summary.passed).toBe(0);
    expect(summary.skipped).toBe(0);
    expect(summary.totalCases).toBe(summary.passed + summary.failed + summary.skipped);
  });
});

describe("muster#233: the well-formed path is untouched (FR-003 ratchet)", () => {
  it("an invalid sibling does not change the valid case's graded verdict", async () => {
    const summary = await runSummary([
      { content: "42", kase: {} },
      { content: VALID_CARD, kase: {} },
    ]);
    const [invalid, valid] = summary.results;
    expect(invalid!.errored).toBe(true);
    expect(invalid!.passed).toBe(false);
    expect(valid!.errored).not.toBe(true);
    expect(valid!.passed).toBe(true);
    expect(valid!.detail).toHaveProperty("findings");
    expect(Array.isArray(valid!.detail?.["findings"])).toBe(true);
    expect(summary.totalCases).toBe(2);
    expect(summary.totalCases).toBe(summary.passed + summary.failed + summary.skipped);
  });
});