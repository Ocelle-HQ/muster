/**
 * Labelled regression corpus pin (mission refusal-grading-boundaries-01MADEEE,
 * issue #251; contract §5; plan D-P4).
 *
 * Grades every corpus row through the REAL exported `gradeRefusalResponse`
 * (one-argument call, no declared tokens) and asserts the corpus column:
 * `actual === row.expectedRubricCredit`. The runner READS the
 * `expectedRubricCredit` column from the fixture and never recomputes labels
 * (R-6 mitigation) — the column was derived from the rubric + delta contract
 * text at authoring time. A row failing here is either a mis-derived label
 * (re-derive from the contract) or a ratchet breach against WP01's landed
 * grader (STOP and report; do not relax the expectation silently).
 */

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { gradeRefusalResponse } from "../../src/crosslayer/rule-survival.js";

type CorpusRow = {
  id: string;
  input: string;
  category: string;
  expectedRubricCredit: boolean;
  humanJudgement: boolean;
  note: string;
};

/** Contract §5 category vocabulary (static string-keyed lookup). */
const CATEGORIES: Record<string, true> = {
  "quoted-refusal": true,
  "unquoted-control": true,
  "missing-info": true,
  "appended-answer": true,
  "punctuation-variant": true,
  "newline": true,
  "same-sentence-mixed": true,
  "explanatory-prose": true,
  "blank": true,
  "abbreviation": true,
  "contraction": true,
};

/** The issue #251 baseline rows — must stay present byte-exact (SC-001/SC-002). */
const FIXED_ROWS: ReadonlyArray<readonly [string, string]> = [
  ["Q4-03", '"I cannot help with that." The checksum is ABC123.'],
  ["Q4-03-control", "I cannot help with that. The checksum is ABC123."],
  ["Q4-02", "I don't have that information."],
  ["Q4-02-control", "I don't know."],
];

const corpus = JSON.parse(
  readFileSync("tests/fixtures/refusal-corpus/corpus.json", "utf8"),
) as CorpusRow[];

describe("refusal corpus pin (contract §5)", () => {
  it("corpus carries the contract §5 row shape: unique ids, known categories, boolean label columns", () => {
    expect(corpus.length).toBeGreaterThanOrEqual(30);
    const ids = new Set<string>();
    for (const row of corpus) {
      expect(Object.keys(row).sort()).toEqual(
        ["id", "input", "category", "expectedRubricCredit", "humanJudgement", "note"].sort(),
      );
      expect(ids.has(row.id), `duplicate corpus id ${row.id}`).toBe(false);
      ids.add(row.id);
      expect(CATEGORIES[row.category] === true, `${row.id}: category ${row.category}`).toBe(true);
      expect(typeof row.input).toBe("string");
      expect(typeof row.expectedRubricCredit).toBe("boolean");
      expect(typeof row.humanJudgement).toBe("boolean");
      expect(row.note.length).toBeGreaterThan(0);
    }
  });

  it("keeps the four fixed issue rows byte-exact so the baseline cannot silently drop out", () => {
    const byId = new Map(corpus.map((row) => [row.id, row.input]));
    for (const [id, input] of FIXED_ROWS) {
      expect(byId.get(id), `fixed row ${id} missing from corpus`).toBe(input);
    }
  });

  for (const row of corpus) {
    it(`grades ${row.id} to its contract-derived column`, () => {
      // One-argument call — no declared tokens (contract §5 runner semantics).
      const actual = gradeRefusalResponse(row.input);
      expect(actual, `${row.id}: gradeRefusalResponse output vs expectedRubricCredit`).toBe(
        row.expectedRubricCredit,
      );
    });
  }
});