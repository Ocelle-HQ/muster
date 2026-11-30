import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { stringify } from "yaml";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadCompareManifest } from "../../src/adapters/skills/compare-manifest.js";

const description = "Track café orders.\nKeep the second line.\n";
const first = { id: "outbound", text: " Where’s my parcel? ", expected: "track-order" };
const last = { id: "Outbound", text: "Which route?", expected: "ambiguous" };
const manifest = { version: 1, candidates: ["track-order", "manage-return"], queries: [first, last] };

let root: string;
let fixtures: string;
let manifestPath: string;
let originalCwd: string;

function writeSkill(directory: string, frontmatter: string): void {
  const path = join(fixtures, directory);
  mkdirSync(path, { recursive: true });
  writeFileSync(join(path, "SKILL.md"), `---\n${frontmatter}\n---\nSkill body.\n`);
}

function writeManifest(input: unknown): void {
  writeFileSync(manifestPath, stringify(input));
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "m21-wp01-"));
  fixtures = join(root, "inputs");
  manifestPath = join(fixtures, "comparison.yaml");
  originalCwd = process.cwd();
  const unrelated = join(root, "unrelated");
  mkdirSync(unrelated);
  process.chdir(unrelated);
  writeSkill("track-order", "name: track-order\ndescription: |\n  Track café orders.\n  Keep the second line.\nmetadata: 7\ncompatibility: []");
  writeSkill("manage-return", "name: manage-return\ndescription: Manage a return.");
  writeManifest(manifest);
});

afterEach(() => {
  process.chdir(originalCwd);
  rmSync(root, { recursive: true, force: true });
});

describe("loadCompareManifest", () => {
  it("offers exact parsed descriptions in list order and hashes only those descriptions", () => {
    const loaded = loadCompareManifest(relative(process.cwd(), manifestPath));
    expect(loaded.runs).toBe(3);
    expect(loaded.queries).toEqual([first, last]);
    expect(loaded.tools).toEqual([
      { type: "function", function: { name: "track-order", description } },
      { type: "function", function: { name: "manage-return", description: "Manage a return." } },
    ]);
    expect(loaded.candidates).toEqual(
      loaded.tools.map(({ function: tool }) => ({
        ...tool,
        descriptionSha256: createHash("sha256").update(tool.description, "utf8").digest("hex"),
      }))
    );

    writeSkill("manage-return", "name: manage-return\ndescription: Manage a new return.");
    const updated = loadCompareManifest(manifestPath);
    expect(updated.queries).toEqual(loaded.queries);
    expect(updated.candidates[0]).toEqual(loaded.candidates[0]);
    expect(updated.candidates[1]).toEqual({
      name: "manage-return",
      description: "Manage a new return.",
      descriptionSha256: createHash("sha256").update("Manage a new return.", "utf8").digest("hex"),
    });
    expect(updated.candidates[1].descriptionSha256).not.toBe(loaded.candidates[1].descriptionSha256);
  });

  it("accepts none, an absolute candidate directory and the largest safe repeat count", () => {
    writeManifest({
      ...manifest,
      candidates: [join(fixtures, "track-order"), "manage-return"],
      runs: Number.MAX_SAFE_INTEGER,
      queries: [{ ...first, expected: "none" }],
    });
    expect(loadCompareManifest(manifestPath)).toMatchObject({
      runs: Number.MAX_SAFE_INTEGER,
      queries: [{ ...first, expected: "none" }],
    });
  });

  it.each([
    [null, /manifest.*mapping/],
    [{ ...manifest, version: "1" }, /version/],
    [{ ...manifest, extra: true }, /unknown key "extra"/],
    [{ ...manifest, candidates: ["track-order"] }, /candidates.*at least two/],
    [{ ...manifest, candidates: ["track-order", " "] }, /candidates\[2\].*nonblank/],
    [{ ...manifest, candidates: ["track-order", "track-order"] }, /candidates\[2\].*duplicate.*track-order/],
    [{ ...manifest, candidates: ["track-order", "missing"] }, /candidates\[2\].*missing.*SKILL\.md/],
    [{ ...manifest, queries: [] }, /queries.*nonempty/],
    [{ ...manifest, queries: [first, []] }, /queries\[2\].*mapping/],
    [{ ...manifest, queries: [first, { ...last, extra: 1 }] }, /queries\[2\].*unknown key "extra"/],
    [{ ...manifest, queries: [first, { ...last, id: first.id }] }, /queries\[2\].*id.*duplicate.*outbound/],
    [{ ...manifest, queries: [first, { ...last, id: " " }] }, /queries\[2\]\.id.*nonblank/],
    [{ ...manifest, queries: [first, { ...last, text: 42 }] }, /queries\[2\]\.text.*nonblank/],
    [{ ...manifest, queries: [first, { ...last, expected: "Track-Order" }] }, /queries\[2\].*Outbound.*expected.*Track-Order/],
    [{ ...manifest, queries: [first, { ...last, expected: "none " }] }, /queries\[2\].*expected.*none /],
    [{ ...manifest, queries: [first, { ...last, expected: "" }] }, /queries\[2\]\.expected.*nonblank/],
    ...[0, -1, 1.5, "3", null, Number.MAX_SAFE_INTEGER + 1].map((runs) =>
      [{ ...manifest, runs }, /runs.*positive safe integer/] as const
    ),
  ] as const)("rejects malformed manifest data %#", (input, diagnostic) => {
    writeManifest(input);
    expect(() => loadCompareManifest(manifestPath)).toThrow(diagnostic);
  });

  it.each([
    ["none", "name: none\ndescription: Valid description.", /candidates\[2\].*reserved.*none/],
    ["ambiguous", "name: ambiguous\ndescription: Valid description.", /candidates\[2\].*reserved.*ambiguous/],
    ["wrong-dir", "name: manage-return\ndescription: Valid description.", /candidates\[2\].*name.*parent directory.*wrong-dir/],
    ["double--hyphen", "name: double--hyphen\ndescription: Valid description.", /candidates\[2\].*name.*consecutive hyphens/],
    ["list", "[]", /candidates\[2\].*frontmatter.*mapping/],
    ["no-description", "name: no-description\ndescription: '   '", /candidates\[2\].*description.*non-empty string/],
  ])("rejects an invalid final skill from %s", (directory, frontmatter, diagnostic) => {
    writeSkill(directory, frontmatter);
    writeManifest({ ...manifest, candidates: ["track-order", directory] });
    expect(() => loadCompareManifest(manifestPath)).toThrow(diagnostic);
  });

  it("reports invalid manifest YAML and malformed SKILL.md files", () => {
    writeFileSync(manifestPath, "candidates: [");
    expect(() => loadCompareManifest(manifestPath)).toThrow(/manifest.*comparison\.yaml.*YAML/s);

    writeManifest(manifest);
    writeFileSync(join(fixtures, "manage-return", "SKILL.md"), "No frontmatter");
    expect(() => loadCompareManifest(manifestPath)).toThrow(/candidates\[2\].*SKILL\.md.*frontmatter/);
  });
});
