import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { link, mkdir, mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Ajv } from "ajv";
import { stringify } from "yaml";
import { afterEach, expect, it } from "vitest";
import { matchesRulePackPath, parseRulePack } from "../../src/core/rule-pack/format.js";
import { loadRulePack } from "../../src/core/rule-pack/load.js";

const paths: string[] = [];
afterEach(async () => {
  await Promise.all(paths.splice(0).map(path => rm(path, { recursive: true, force: true })));
});

async function temporary(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "muster-rule-pack-"));
  paths.push(root);
  return realpath(root);
}

const rule = (pack = "team") => ({
  id: `org.${pack}/escalation`, layer: "markdown", target: { kind: "markdown", path: "**/AGENTS.md" },
  matcher: { kind: "required-section", heading: "Escalation" }, level: "error", citation: "Engineering policy §2",
});
const pack = (id = "team") => ({ schemaVersion: "1", id, rules: [rule(id)] });

const schema = new Ajv().compile(JSON.parse(readFileSync(new URL("../../schemas/rule-pack-v1.json", import.meta.url), "utf8")));

it("checks the format schema and parser against each malformed rule independently", () => {
  const { citation, ...uncited } = rule();
  expect(citation).toBeTruthy();
  const invalid = [
    uncited, { ...rule(), extra: true }, { ...rule(), id: "team/escalation" },
    { ...rule(), matcher: { kind: "unknown" } },
    { ...rule(), matcher: { kind: "front-matter-schema", schema: { type: "string", pattern: "sample" } } },
    { ...rule(), target: { ...rule().target, section: "Target" } },
  ];
  for (const candidate of invalid) {
    const source = { ...pack(), rules: [candidate] };
    expect(schema(source)).toBe(false);
    expect(() => parseRulePack(stringify(source))).toThrow(/rule (?:org\.team\/escalation|team\/escalation|1)/iu);
  }
  expect(schema(pack())).toBe(true);
  expect(parseRulePack(stringify(pack()))).toMatchObject(pack());
  expect(() => parseRulePack(stringify({ ...pack(), rules: [{ ...rule(), id: "org.other/escalation" }] })))
    .toThrow(/org\.other\/escalation/u);
  const unsafe = "line\n/mnt/synthetic/nonpublic";
  expect(() => parseRulePack(stringify({ ...pack(), rules: [{ ...rule(), id: unsafe }] }))).toThrow(/rule 1/iu);
});

it("accepts each matcher form, literal texts, front-matter selectors and authorized override shape", () => {
  const matchers = [
    { matcher: { kind: "required-section", heading: "Review" } },
    { matcher: { kind: "required-text", text: "[x] .*" } },
    { matcher: { kind: "forbidden-text", text: "R&D (draft)" } },
    { matcher: { kind: "max-length", length: 0 } },
    { matcher: { kind: "front-matter-schema", schema: { type: "object", requires: [] } }, invalid: true },
    { matcher: { kind: "front-matter-schema", schema: { type: "array", items: { type: "string" } } } },
  ];
  for (const { matcher, invalid } of matchers) {
    const source = { ...pack(), rules: [{ ...rule(), matcher }], overrides: [{ ruleId: "rfc1/§20.3.7", level: "warning" }] };
    expect(schema(source)).toBe(!invalid);
    if (invalid) {
      expect(() => parseRulePack(stringify(source))).toThrow(/front-matter schema/u);
    } else {
      expect(parseRulePack(stringify(source))).toMatchObject(source);
    }
  }
  expect(() => parseRulePack(stringify({ ...pack(), extends: null }))).toThrow(/extends/u);
});

it("rejects duplicated YAML keys, aliases, unsupported tags and extra documents", () => {
  for (const invalid of ["id: one\nid: two\n", "a: &local [1]\nb: *local\n", "d: !ignored hi\n", "a: b\n---\nc: d\n"]) {
    expect(() => parseRulePack(invalid)).toThrow(/YAML/u);
  }
});

it("rejects typed YAML mapping keys before they can collide during conversion", () => {
  const source = `schemaVersion: "1"
id: team
rules:
  - id: org.team/escalation
    layer: markdown
    target: { kind: markdown, path: AGENTS.md }
    matcher:
      kind: front-matter-schema
      schema:
        type: object
        properties:
          "1": { type: string }
    level: error
    citation: Engineering policy
`;
  expect(() => parseRulePack(source.replace('          "1":', '          1: { type: integer }\n          "1":')))
    .toThrow(/YAML/u);
  expect(parseRulePack(source).rules[0]?.matcher).toEqual({
    kind: "front-matter-schema", schema: { type: "object", properties: { "1": { type: "string" } } },
  });

  // Even a YAML 1.1 document cannot use a special merge key.
  const mergeKey = source.replace('          "1": { type: string }', '          <<: { "1": { type: string } }');
  expect(() => parseRulePack("%YAML 1.1\n---\n" + mergeKey)).toThrow(/YAML/u);
  const literalKey = source.replace('          "1":', '          "<<":');
  expect(parseRulePack("%YAML 1.1\n---\n" + literalKey).rules[0]?.matcher).toEqual({
    kind: "front-matter-schema", schema: { type: "object", properties: { "<<": { type: "string" } } },
  });
});

it("shares literal, shallow wildcard and recursive glob semantics with #147", () => {
  expect(matchesRulePackPath("**/AGENTS.md", "AGENTS.md")).toBe(true);
  expect(matchesRulePackPath("docs/?.md", "docs/😀.md")).toBe(true);
  expect(matchesRulePackPath("docs/?.md", "docs/nested/a.md")).toBe(false);
  expect(matchesRulePackPath("**/AGENTS.md", "../AGENTS.md")).toBe(false);
  expect(matchesRulePackPath("**/AGENTS.md", `${"a".repeat(1025)}/AGENTS.md`)).toBe(false);
  expect(() => parseRulePack(stringify({ ...pack(), rules: [{ ...rule(), target: { kind: "markdown", path: "../*.md" } }] })))
    .toThrow(/path glob/u);
});

it("loads an explicitly declared shared extension once and binds exact raw bytes", async () => {
  const root = await temporary();
  const shared = join(root, "shared.yaml");
  const sharedBytes = Buffer.from(stringify(pack("shared")).replaceAll("\n", "\r\n"));
  await writeFile(shared, sharedBytes);
  await writeFile(join(root, "unrelated.yaml"), "not a pack");
  await writeFile(join(root, "substitute.js"), "placeholder, never loaded");
  await writeFile(join(root, "parent.yml"), stringify({ ...pack("parent"), extends: ["shared.yaml"] }));
  const main = join(root, "main.yaml");
  await writeFile(main, stringify({ ...pack(), extends: ["parent.yml", "shared.yaml"] }));
  const observed: string[] = [];
  const result = await loadRulePack(main, (path, bytes) => {
    observed.push(path);
    if (path === shared) expect(bytes).toEqual(sharedBytes);
  });
  expect(observed).toEqual([main, join(root, "parent.yml"), shared]);
  expect(result.rules.map(item => item.rule.id)).toEqual(["org.parent/escalation", "org.shared/escalation", "org.team/escalation"]);
  expect(result.rules.find(item => item.rule.id === "org.shared/escalation")?.sha256)
    .toBe(createHash("sha256").update(sharedBytes).digest("hex"));
});

it("rejects extension formats, nonlocal paths, cycles, aliases and duplicate definitions", async () => {
  const root = await temporary();
  const main = join(root, "main.yaml");
  const parts = join(root, "parts");
  await mkdir(parts);
  await writeFile(join(parts, "other.yaml"), stringify(pack()));
  await symlink(parts, join(root, "alias"), process.platform === "win32" ? "junction" : "dir");
  await link(join(parts, "other.yaml"), join(root, "hard.yaml"));
  for (const [extension, diagnostic] of [
    ["other.js", /local YAML/u], ["../unrelated.yaml", /local YAML/u], ["https://example.invalid/x.yaml", /local YAML/u],
    ["main.yaml", /cycle/u], ["alias/other.yaml", /symbolic/u], ["hard.yaml", /without aliases/u],
  ] as const) {
    await writeFile(main, stringify({ ...pack(), extends: [extension] }));
    await expect(loadRulePack(main)).rejects.toThrow(diagnostic);
  }
  await rm(join(root, "hard.yaml"));
  await writeFile(main, stringify({ ...pack(), extends: ["parts/other.yaml"] }));
  await expect(loadRulePack(main)).rejects.toThrow(/duplicate pack id/u);

  await writeFile(main, stringify({ ...pack(), rules: [rule(), rule()] }));
  await expect(loadRulePack(main)).rejects.toThrow(/duplicate rule org\.team\/escalation/u);
  const override = { ruleId: "rfc1/§20.3.7", level: "warning" };
  await writeFile(main, stringify({ ...pack(), overrides: [override, { ...override }] }));
  await expect(loadRulePack(main)).rejects.toThrow(/duplicate override rfc1\/§20\.3\.7/u);
});

it("rejects empty effective packs, large files and invalid UTF-8 before observing them", async () => {
  const root = await temporary();
  const main = join(root, "main.yaml");
  await writeFile(main, stringify({ schemaVersion: "1", id: "empty" }));
  await expect(loadRulePack(main)).rejects.toThrow(/at least one/u);
  await writeFile(main, Buffer.alloc(1024 * 1024 + 1, 0x20));
  const observed: string[] = [];
  const observe = (path: string) => { observed.push(path); };
  await expect(loadRulePack(main, observe)).rejects.toThrow(/size limit/u);
  await writeFile(main, Buffer.from([0xff]));
  await expect(loadRulePack(main, observe)).rejects.toThrow(/UTF-8/u);
  expect(observed).toEqual([]);
});

it("checks depth through a shared descendant and bounds total files and definitions", async () => {
  const root = await temporary();
  const main = join(root, "main.yaml");
  await writeFile(join(root, "common.yaml"), stringify(pack("common")));
  for (let index = 1; index <= 16; index++) {
    await writeFile(join(root, `branch-${index}.yaml`), stringify({
      schemaVersion: "1", id: `branch-${index}`, extends: [index === 16 ? "common.yaml" : `branch-${index + 1}.yaml`],
    }));
  }
  await writeFile(main, stringify({ ...pack(), extends: ["common.yaml", "branch-1.yaml"] }));
  await expect(loadRulePack(main)).rejects.toThrow(/depth limit/u);
  const leaves = Array.from({ length: 64 }, (_, index) => `leaf-${index}`);
  await Promise.all(leaves.map(id => writeFile(join(root, `${id}.yaml`), stringify(pack(id)))));
  await writeFile(main, stringify({ ...pack(), extends: leaves.map(id => `${id}.yaml`) }));
  await expect(loadRulePack(main)).rejects.toThrow(/file count limit/u);
  const many = Array.from({ length: 1000 }, (_, index) => ({ ...rule(), id: `org.team/rule-${index}` }));
  await writeFile(main, stringify({ ...pack(), extends: ["common.yaml"], rules: many }));
  await expect(loadRulePack(main)).rejects.toThrow(/aggregate rule and override limit/u);
});
