/**
 * FR-004 docs-accuracy pin for `examples/README.md` (mission examples-docs-01MA8GBH).
 *
 * Docs-consistency class: unlike the repo-maintenance-script tests documented at
 * `tests/scripts/check-rubric-citations.test.ts:1-9`, this pin has no `scripts/*.mjs`
 * subject — it is the FIRST script-less resident of `tests/scripts/` (plan PD-2),
 * placed there for the docs-consistency class, not precedent-matched. It pins the
 * README's command-table completeness and live/static classification against the
 * `examples/` tree on disk, so README and tree cannot drift silently again (spec
 * Edge Cases; contract of record:
 * `kitty-specs/examples-docs-01MA8GBH/contracts/examples-readme-pin.md`).
 *
 * Offline and deterministic (NFR-001): `node:fs` + string parsing only — no
 * network, no endpoint, no child processes, no temp dirs, no `dist/`.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
const examplesDir = join(repoRoot, "examples");
const readmePath = join(examplesDir, "README.md");

/** E6 (spec baseline evidence): the live-capable example directories (5 of 20). */
const E6_LIVE_CAPABLE: readonly string[] = [
  "behave",
  "skills",
  "memory-utilization",
  "a2a",
  "skills-compare",
];

/** True when any cell of the row contains the `examples/<dir>/` token (any-cell scope). */
function rowNamesDir(row: readonly string[], dir: string): boolean {
  return row.some((cell) => cell.includes(`examples/${dir}/`));
}

/** Example directories shipped on disk (README.md is a file, not a directory; E1). */
function exampleDirsOnDisk(): string[] {
  return readdirSync(examplesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

interface CommandTable {
  /** Header cells of the table between `## Commands` and the next `##` heading. */
  header: readonly string[];
  /** Data rows (separator and header excluded), cells trimmed. */
  rows: readonly (readonly string[])[];
}

/** Isolates the command table and parses its rows (contract §Inputs). */
function commandTable(readme: string): CommandTable {
  const lines = readme.split("\n");
  const start = lines.findIndex((line) => line.trim() === "## Commands");
  if (start === -1) {
    throw new Error("examples/README.md has no `## Commands` heading");
  }
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      end = i;
      break;
    }
  }
  const tableLines = lines
    .slice(start + 1, end)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("|"))
    // Drop the `|---|---|` separator row: only pipes, dashes, colons, whitespace.
    .filter((line) => line.replace(/[\s|:-]/g, "") !== "");
  const parse = (line: string): string[] =>
    line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
  const [header, ...rows] = tableLines.map(parse);
  return { header: header ?? [], rows };
}

/** Splits the README into sentences: at `.`/`!`/`?` or line end (contract §Assertions 3). */
function sentences(readme: string): string[] {
  return readme
    .split(/[.!?]|\n/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

/** Classifies one live/static cell: "live", "static" or "unclassifiable". */
function classifyCell(cell: string): "live" | "static" | "unclassifiable" {
  const hasLive = /live/i.test(cell);
  const hasStatic = /static/i.test(cell);
  if (hasLive && !hasStatic) return "live";
  if (hasStatic && !hasLive) return "static";
  return "unclassifiable";
}

const dirs = exampleDirsOnDisk();
const readme = readFileSync(readmePath, "utf8");
const table = commandTable(readme);
/** Index of the live/static header cell (located by header, never by position; PD-3 risk note). */
const liveStaticIdx = table.header.findIndex((cell) => /live\s*\/\s*static/i.test(cell));

describe("examples/README.md docs-accuracy pin (FR-004)", () => {
  it("assertion 1: every example directory on disk appears in a command-table row", () => {
    const missing = dirs.filter((dir) => !table.rows.some((row) => rowNamesDir(row, dir)));
    expect(
      missing,
      `command table names ${dirs.length - missing.length}/${dirs.length} directories via the ` +
        `examples/<dir>/ token; missing: ${missing.join(", ")}`,
    ).toEqual([]);
  });

  it("assertion 2: the a2a row is not static-only and mentions both behavioral yamls", () => {
    const a2aRow = table.rows.find((row) => rowNamesDir(row, "a2a"));
    expect(a2aRow, "no command-table row names examples/a2a/").toBeDefined();
    if (a2aRow === undefined) return;
    const rowText = a2aRow.join(" | ");
    const problems: string[] = [];
    // PD-4/c87372a fold: the predicate is assertion 4's live/static column, NOT the
    // retained Mode cell (which still reads "static-only" on the unmodified README).
    if (liveStaticIdx === -1) {
      problems.push(
        "the a2a row carries no live/static classification: the command table has no " +
          "live/static column (the predicate is that column, not the retained Mode cell)",
      );
    } else if (classifyCell(a2aRow[liveStaticIdx] ?? "") === "static") {
      problems.push(
        `the a2a row's live/static cell reads "${a2aRow[liveStaticIdx]}" (static-only); ` +
          "expected live-capable (E4: two behavioral yamls ship)",
      );
    }
    if (!rowText.includes("examples/a2a/behavioral-explicit.yaml")) {
      problems.push("the a2a row does not mention examples/a2a/behavioral-explicit.yaml (E4)");
    }
    if (!rowText.includes("behavioral-persona.yaml")) {
      problems.push("the a2a row does not mention behavioral-persona.yaml (E4)");
    }
    expect(problems, problems.join("; ")).toEqual([]);
  });

  it("assertion 3: the memory-utilization exit-code claim is truthful", () => {
    const split = sentences(readme);
    // (a) Forbidden: no sentence with 'skip' + 'gracefully' + 'exit 0' unless it also
    // names memory-utilization (the M42 WP4 exception).
    const forbidden = split.filter((sentence) => {
      const lower = sentence.toLowerCase();
      return (
        lower.includes("skip") &&
        lower.includes("gracefully") &&
        lower.includes("exit 0") &&
        !lower.includes("memory-utilization")
      );
    });
    // (b) Required: a statement naming memory-utilization, stating exit 1 with no
    // graceful skip, and cross-referencing guide §3.
    const required = split.find((sentence) => {
      const lower = sentence.toLowerCase();
      return (
        lower.includes("memory-utilization") &&
        /\bexit(?:s|ed|ing)?\s*(?:with\s+)?(?:code\s+)?1\b/.test(lower) &&
        /\b(?:no|not|never|without)\b[^.!?]*\bskip(?:s|ped|ping)?\b/.test(lower) &&
        (/(?:§\s*3\b)/.test(sentence) || /\bsection\s+3\b/i.test(lower)) &&
        /\b(?:guide|conformance)\b/i.test(lower)
      );
    });
    const problems: string[] = [];
    if (forbidden.length > 0) {
      problems.push(
        `blanket graceful-skip sentence(s) without the memory-utilization exception (E5): ` +
          JSON.stringify(forbidden),
      );
    }
    if (required === undefined) {
      problems.push(
        "no statement names memory-utilization, states exit 1 with no graceful skip, and " +
          "cross-references guide §3 (E5)",
      );
    }
    expect(problems, problems.join("; ")).toEqual([]);
  });

  it("assertion 4: a live/static column exists and classifies exactly the E6 set", () => {
    expect(
      liveStaticIdx,
      `the command table has no live/static column (header cells: ${JSON.stringify(table.header)})`,
    ).toBeGreaterThanOrEqual(0);
    const problems: string[] = [];
    for (const dir of dirs) {
      const dirRows = table.rows.filter((row) => rowNamesDir(row, dir));
      if (dirRows.length === 0) {
        problems.push(`${dir}: no command-table row names it`);
        continue;
      }
      const cells = dirRows.map((row) => row[liveStaticIdx] ?? "");
      const classifications = cells.map(classifyCell);
      if (classifications.includes("unclassifiable")) {
        problems.push(`${dir}: live/static cell(s) ${JSON.stringify(cells)} are neither live nor static`);
        continue;
      }
      const actual = classifications.includes("live") ? "live-capable" : "static-only";
      const expected = E6_LIVE_CAPABLE.includes(dir) ? "live-capable" : "static-only";
      if (actual !== expected) {
        problems.push(`${dir}: classified ${actual} (cells ${JSON.stringify(cells)}), expected ${expected} (E6)`);
      }
    }
    expect(problems, problems.join("; ")).toEqual([]);
  });

  it("assertion 5: the README contains a pointer to fixtures/cassettes/", () => {
    expect(
      readme.includes("fixtures/cassettes/"),
      "examples/README.md contains no pointer to fixtures/cassettes/ (E7; FR-002)",
    ).toBe(true);
  });
});