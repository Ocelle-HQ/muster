/**
 * FR-003 red-first evidence for `scripts/check-rubric-citations.mjs` (issue #205):
 * the corpus check's `walk()` (scripts/check-rubric-citations.mjs:73) enumerates
 * directories with an unguarded `readdirSync` (:75). Tests that stage inputs with
 * `mkdtemp(join(process.cwd(), ...))` create temp dirs under the repo root while
 * this walker runs (cited pattern: tests/report/privacy.test.ts:103); when such a
 * directory vanishes between the parent listing and the recursion, `walk()` throws
 * ENOENT and crashes the corpus check — the release-gate flake this mission closes.
 *
 * Mechanism (FR-003; repo convention tests/integration/capped-record.test.ts:11-21):
 * a `vi.hoisted` mutable gate plus a `vi.mock("node:fs", importOriginal)`
 * `readdirSync` wrapper that deletes a fixture subdirectory after the parent
 * listing has been served. This file is also probe P1: the deletion can only
 * happen through the wrapper, and the wrapper only fires on the walk root's
 * listing, so the ENOENT failure below is itself the evidence that in-process
 * interception reaches the `.mjs` module graph. If the trigger never fires
 * instead, the probe failed (the R2-10 contingency applies — operator hand-back).
 *
 * The two deletion tests stay red until the ENOENT-only catch lands (mission
 * WP02): they must fail with `ENOENT ... scandir <staged-subdir>` from `walk()`'s
 * `readdirSync`, for the right reason. After the fix, the deletion runs equal the
 * no-deletion baseline on the same fabricated tree (SC-001); the baseline test
 * below is green before and after the fix. Staging is confined to tmpdir() — the
 * mission's premise is that the repo root stays quiet during the walk (FR-002).
 * During the WP01→WP02 window, never run the whole tests/scripts/ directory as a
 * green check — this file is deliberately red there (tasks.md orchestration rules).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BASE_EXCLUDES,
  checkRubricCorpus,
  walk,
} from "../../scripts/check-rubric-citations.mjs";

const race = vi.hoisted(() => ({ armed: false, fired: false, walkRoot: "", victim: "" }));

vi.mock("node:fs", async importOriginal => {
  const fs = await importOriginal<typeof import("node:fs")>();
  const realReaddirSync = fs.readdirSync as unknown as (
    path: string,
    ...args: unknown[]
  ) => unknown;
  return {
    ...fs,
    readdirSync: (target: string, ...rest: unknown[]): unknown => {
      const listed = realReaddirSync(target, ...rest);
      if (race.armed && target === race.walkRoot) {
        race.armed = false;
        race.fired = true;
        fs.rmSync(race.victim, { recursive: true, force: true });
      }
      return listed;
    },
  };
});

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  race.armed = false;
  race.fired = false;
  race.walkRoot = "";
  race.victim = "";
});

/**
 * Fabricate a tree shaped like the production race: a rubric corpus whose .md
 * file cites `src/target.ts`, plus a `staging/` sibling mimicking a test's
 * mkdtemp'd input dir under the repo root. Built under tmpdir() — the repo
 * root stays quiet (FR-002 premise).
 */
function fabricateTree(): string {
  const root = mkdtempSync(join(tmpdir(), "muster-walk-enoent-"));
  roots.push(root);
  mkdirSync(join(root, "docs", "rubric"), { recursive: true });
  mkdirSync(join(root, "src"));
  mkdirSync(join(root, "staging"));
  writeFileSync(join(root, "src", "target.ts"), "line1\nfunction real() {}\n");
  writeFileSync(join(root, "docs", "rubric", "index.md"), "# Index\n\n- `good.md`\n");
  writeFileSync(join(root, "docs", "rubric", "good.md"), "See `real` (`target.ts:2`).\n");
  writeFileSync(join(root, "staging", "vanish.txt"), "staged input vanishing mid-walk\n");
  return root;
}

function armRace(root: string): void {
  race.walkRoot = root;
  race.victim = join(root, "staging");
  race.armed = true;
}

const TRIGGER_MESSAGE =
  "deletion trigger never fired — vi.mock('node:fs') did not reach the .mjs module graph (P1 probe failure)";

describe("check-rubric-citations walk() ENOENT red evidence (FR-003, issue #205)", () => {
  it("baseline: the no-deletion run on the fabricated tree — walk() lists every file, corpus check clean", () => {
    const root = fabricateTree();

    expect(
      walk(root, BASE_EXCLUDES).map(file => relative(root, file).split(sep).join("/")),
    ).toEqual([
      "docs/rubric/good.md",
      "docs/rubric/index.md",
      "src/target.ts",
      "staging/vanish.txt",
    ]);
    const result = checkRubricCorpus(join(root, "docs", "rubric"), root);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("deletion: walk() skips a subdirectory that vanishes after the parent listing instead of throwing ENOENT mid-walk", () => {
    const root = fabricateTree();
    armRace(root);

    const files = walk(root, BASE_EXCLUDES);

    expect(race.fired, TRIGGER_MESSAGE).toBe(true);
    // FR-001: the vanished subtree is treated as empty — its file is absent.
    expect(files.map(file => relative(root, file).split(sep).join("/"))).toEqual([
      "docs/rubric/good.md",
      "docs/rubric/index.md",
      "src/target.ts",
    ]);
  });

  it("deletion: the corpus check under the same race equals the no-deletion baseline (SC-001)", () => {
    const baselineRoot = fabricateTree();
    const baseline = checkRubricCorpus(join(baselineRoot, "docs", "rubric"), baselineRoot);
    expect(baseline.ok).toBe(true);

    const root = fabricateTree();
    armRace(root);
    const result = checkRubricCorpus(join(root, "docs", "rubric"), root);

    expect(race.fired, TRIGGER_MESSAGE).toBe(true);
    // The vanished staging dir never matched a citation, so the corpus result
    // must equal the no-deletion baseline once the ENOENT-only catch lands.
    expect(result).toEqual(baseline);
  });
});
