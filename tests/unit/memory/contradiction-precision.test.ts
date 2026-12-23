/**
 * WP01 unit tests: red-first precision characterisation of the labelled
 * contradiction corpus (FR-001, FR-005; SC-001/SC-002/SC-005).
 *
 * tests/fixtures/memory/contradiction-corpus/ is labelled with the five
 * classification classes of contracts/contradiction-classification.md
 * (compatible / duplicate / genuine-conflict / dated-update / ambiguous).
 * Each table row pins one derived fact pair and its expected verdict.
 *
 * Red-first: the 15 no-finding expectations (8 compatible + 7 ambiguous
 * pairs, including the QA3-001 pair memory-backup-0 ↔ user-backup-0) fail
 * against the unmodified ContradictionLinter, which flags every
 * topic-related pair with differing text regardless of assertion
 * compatibility. The evidence gate that drops them is WP02; this suite is
 * the regression evidence and is never edited to pass against the base.
 */

import { afterAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  FactParser,
  type FactManifest,
} from "../../../src/adapters/memory/lint.js";
import { ContradictionLinter } from "../../../src/adapters/memory/contradiction.js";
import { runCli } from "../../../src/cli/index.js";

const CORPUS = join(process.cwd(), "tests/fixtures/memory/contradiction-corpus");

/** QA3-001 pair (issue #235), pinned verbatim as a table member. */
const QA3_001_PAIR = "memory-backup-0 ↔ user-backup-0";

/**
 * UTF-16 code-unit ordered pair id ("factAId ↔ factBId"), the same
 * collation the linter's finding sort uses (NFR-001). Default string sort
 * compares UTF-16 code units, matching contradiction.ts:310-314.
 */
function pairId(a: string, b: string): string {
  return [a, b].sort().join(" ↔ ");
}

function lintCorpus() {
  const parser = new FactParser();
  const manifest = JSON.parse(
    readFileSync(join(CORPUS, "manifest.json"), "utf8")
  ) as FactManifest;
  const memoryFacts = parser.parse(join(CORPUS, "MEMORY.md"), manifest);
  const userFacts = parser.parse(join(CORPUS, "USER.md"), manifest);
  return {
    memoryFacts,
    userFacts,
    ...new ContradictionLinter().lint(memoryFacts, userFacts),
  };
}

type PairLabel =
  | "compatible"
  | "duplicate"
  | "genuine-conflict"
  | "dated-update"
  | "ambiguous";

interface LabeledCorpusPair {
  /** "factAId ↔ factBId", UTF-16 code-unit ordered (data-model.md). */
  pairId: string;
  label: PairLabel;
  sources: "cross" | "intra";
  expected: "finding" | "no-finding" | "supersession-note";
}

const PAIRS: LabeledCorpusPair[] = [
  // QA3-001 (issue #235): compatible facts sharing one content word.
  { pairId: "memory-backup-0 ↔ user-backup-0", label: "compatible", sources: "cross", expected: "no-finding" },
  { pairId: "memory-backup-1 ↔ user-backup-0", label: "compatible", sources: "cross", expected: "no-finding" },
  { pairId: "memory-backup-1 ↔ memory-project-lead-0", label: "compatible", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ user-backup-0", label: "compatible", sources: "cross", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ memory-project-status-0", label: "compatible", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ memory-project-status-1", label: "compatible", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-1 ↔ memory-project-status-0", label: "compatible", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-1 ↔ memory-project-status-1", label: "compatible", sources: "intra", expected: "no-finding" },
  // Ambiguous: at least one fact unparseable by the §2 patterns (fail-closed).
  { pairId: "memory-backup-0 ↔ memory-tooling-0", label: "ambiguous", sources: "intra", expected: "no-finding" },
  { pairId: "memory-backup-1 ↔ memory-tooling-0", label: "ambiguous", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ memory-tooling-0", label: "ambiguous", sources: "intra", expected: "no-finding" },
  { pairId: "memory-backup-1 ↔ user-tooling-0", label: "ambiguous", sources: "cross", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ user-tooling-0", label: "ambiguous", sources: "cross", expected: "no-finding" },
  { pairId: "memory-tooling-0 ↔ user-backup-0", label: "ambiguous", sources: "cross", expected: "no-finding" },
  { pairId: "memory-tooling-0 ↔ user-tooling-0", label: "ambiguous", sources: "cross", expected: "no-finding" },
  // Genuine conflicts: equal subject keys, differing values (gate keeps).
  { pairId: "memory-contact-method-0 ↔ memory-contact-method-1", label: "genuine-conflict", sources: "intra", expected: "finding" },
  { pairId: "memory-contact-method-0 ↔ user-contact-method-0", label: "genuine-conflict", sources: "cross", expected: "finding" },
  { pairId: "memory-project-lead-0 ↔ memory-project-lead-1", label: "genuine-conflict", sources: "intra", expected: "finding" },
  // Dated update: supersession branch, not a contradiction (FR-002; contract §1 step 2).
  { pairId: "memory-project-status-0 ↔ memory-project-status-1", label: "dated-update", sources: "intra", expected: "supersession-note" },
  // Duplicate: identical text, excluded before classification (:249).
  { pairId: "memory-contact-method-1 ↔ user-contact-method-0", label: "duplicate", sources: "cross", expected: "no-finding" },
];

// ---------------------------------------------------------------------------
// Fixture pins (parse-level; green at base — corpus drift is a stop, not a pin)
// ---------------------------------------------------------------------------

describe("contradiction corpus — fixture pins", () => {
  it("parses to 12 facts with the derived IDs", () => {
    const { memoryFacts, userFacts } = lintCorpus();
    expect([...memoryFacts, ...userFacts].map((f) => f.id)).toEqual([
      "memory-backup-0",
      "memory-backup-1",
      "memory-contact-method-0",
      "memory-contact-method-1",
      "memory-project-status-0",
      "memory-project-status-1",
      "memory-project-lead-0",
      "memory-project-lead-1",
      "memory-tooling-0",
      "user-backup-0",
      "user-contact-method-0",
      "user-tooling-0",
    ]);
  });

  it("pins the QA3-001 pair texts verbatim", () => {
    const { memoryFacts, userFacts } = lintCorpus();
    const byId = new Map(
      [...memoryFacts, ...userFacts].map((f) => [f.id, f.text])
    );
    expect(byId.get("memory-backup-0")).toBe("The backup region is Dublin.");
    expect(byId.get("memory-backup-1")).toBe("The deploy owner is Mira.");
    expect(byId.get("user-backup-0")).toBe("The backup owner is Mira.");
  });
});

// ---------------------------------------------------------------------------
// Labelled pair verdicts (red-first: the 15 no-finding rows fail at base)
// ---------------------------------------------------------------------------

describe("contradiction corpus — labelled pair verdicts", () => {
  for (const row of PAIRS) {
    it(`${row.pairId} [${row.label}/${row.sources}] → ${row.expected}`, () => {
      const { contradictionFindings, supersessionNotes } = lintCorpus();
      const findings = contradictionFindings.filter(
        (f) => pairId(f.factAId, f.factBId) === row.pairId
      );
      switch (row.expected) {
        case "no-finding":
          expect(findings, `expected no finding for ${row.pairId}`).toHaveLength(0);
          break;
        case "finding":
          expect(findings, `expected a finding for ${row.pairId}`).toHaveLength(1);
          break;
        case "supersession-note": {
          expect(findings, `expected no finding for ${row.pairId}`).toHaveLength(0);
          const [superseded, superseding] = row.pairId.split(" ↔ ");
          const note = supersessionNotes.find(
            (n) => pairId(n.supersededFactId, n.supersedingFactId) === row.pairId
          );
          expect(note, `expected a supersession note for ${row.pairId}`).toBeDefined();
          expect(note?.supersededFactId).toBe(superseded);
          expect(note?.supersedingFactId).toBe(superseding);
          break;
        }
      }
    });
  }
});

// ---------------------------------------------------------------------------
// CLI surface (T004): static-only manifest, no referenceDate (staleness
// skipped), in-process runCli with injected sinks (tests/unit/cli.test.ts:16).
// ---------------------------------------------------------------------------

const tmpDir = await mkdtemp(join(tmpdir(), "m53-wp01-cli-"));
afterAll(() => rm(tmpDir, { recursive: true, force: true }));
const CLI_MANIFEST = join(tmpDir, "manifest.json");
await writeFile(
  CLI_MANIFEST,
  JSON.stringify({
    cases: [
      {
        id: "contradiction-corpus-static-01",
        memoryPath: join(CORPUS, "MEMORY.md"),
        userPath: join(CORPUS, "USER.md"),
        manifestPath: join(CORPUS, "manifest.json"),
      },
    ],
  }),
  "utf8"
);

interface CliFinding {
  kind: string;
  factAId?: string;
  factBId?: string;
}

async function runMemory(
  extraArgs: string[]
): Promise<{ code: number; stdout: string }> {
  let stdout = "";
  const code = await runCli(["memory", "run", CLI_MANIFEST, ...extraArgs], {
    out: (text) => {
      stdout += text;
    },
    err: () => {},
  });
  return { code, stdout };
}

describe("contradiction corpus — CLI surface", () => {
  it("QA3-001 pair carries no contradiction finding in --json output", async () => {
    const { stdout } = await runMemory(["--json"]);
    const result = JSON.parse(stdout) as { findings: CliFinding[] };
    const qa3 = result.findings.filter(
      (f) => f.kind === "contradiction" && pairId(f.factAId!, f.factBId!) === QA3_001_PAIR
    );
    expect(qa3, "QA3-001 pair must carry no contradiction finding").toHaveLength(0);
  });

  it("human output carries no [contradiction] memory-backup- line", async () => {
    const { stdout } = await runMemory([]);
    expect(stdout).not.toContain("[contradiction] memory-backup-");
  });

  it("both projections show the same findings list", async () => {
    const json = JSON.parse((await runMemory(["--json"])).stdout) as {
      findings: CliFinding[];
    };
    const human = (await runMemory([])).stdout;
    const jsonPairs = json.findings
      .filter((f) => f.kind === "contradiction")
      .map((f) => pairId(f.factAId!, f.factBId!))
      .sort();
    const humanPairs = [...human.matchAll(/\[contradiction\] (\S+) ↔ (\S+)/g)]
      .map((m) => pairId(m[1]!, m[2]!))
      .sort();
    expect(humanPairs).toEqual(jsonPairs);
  });
});