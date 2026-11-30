import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { parse, parseDocument } from "yaml";
import { extractFrontMatter } from "../../src/adapters/rfc1/frontmatter.js";

const example = "examples/resolve-field-provenance";
const verbosity = "voice.verbosity";
const profileSoul = example + "/Soul.md";
const stateSoul = example + "/with-state/Soul.md";

function resolveSoul(soul: string, ...options: string[]): string {
  const result = spawnSync(process.execPath, ["dist/cli/index.js", "resolve", soul, ...options], {
    encoding: "utf8",
  });
  expect(result.error).toBeUndefined();
  expect({ status: result.status, stderr: result.stderr }).toEqual({ status: 0, stderr: "" });
  return result.stdout;
}

function authored(file: string, path: string): string {
  return JSON.stringify(resolve(file)) + "  " + path;
}

function expectAuthoredWinner(output: string, file: string, path: string, value: unknown) {
  const winner = output.split("\n").find((line) => line.endsWith("  winner"))!;
  expect(winner).toBeDefined();
  const source = /^(?:\S+ )?\S+  ("(?:[^"\\]|\\.)*")  (\S+)  (.+)  winner$/.exec(winner);
  expect(source).not.toBeNull();
  const [, printedFile, printedPath, printedValue] = source!;
  expect(JSON.parse(printedFile!)).toBe(resolve(file));
  expect(printedPath).toBe(path);
  expect(JSON.parse(printedValue!)).toEqual(value);

  const frontMatter = extractFrontMatter(readFileSync(JSON.parse(printedFile!), "utf8"), "strict");
  if (Array.isArray(frontMatter)) throw new Error("No front matter in " + printedFile);
  expect(parseDocument(frontMatter.yamlText).getIn(printedPath!.split("."))).toEqual(value);
}

it("explains the documented chat profile and locates the winning edit", () => {
  const output = resolveSoul(profileSoul, "--profile", "chat", "--explain", verbosity);
  expect(output.split("\n")).toEqual([
    'field voice.verbosity   profile "chat"   state none',
    "extends[0]  " + authored(example + "/base.md", verbosity) + "  55",
    "local  " + authored(profileSoul, verbosity) + "  35",
    "profile  " + authored(profileSoul, "profile_overrides.chat.voice.verbosity") + "  20  winner",
    "effective 20",
    "",
  ]);
  expectAuthoredWinner(output, profileSoul, "profile_overrides.chat.voice.verbosity", 20);

  const ordinary = resolveSoul(profileSoul, "--profile", "chat", "--output-format", "json");
  expect(JSON.parse(ordinary).voice.verbosity).toBe(20);
});

it("locates the default profile's local winner", () => {
  const output = resolveSoul(profileSoul, "--explain", verbosity);
  expect(output.split("\n")).toEqual([
    'field voice.verbosity   profile "default"   state none',
    "extends[0]  " + authored(example + "/base.md", verbosity) + "  55",
    "local  " + authored(profileSoul, verbosity) + "  35  winner",
    "effective 35",
    "",
  ]);
  expectAuthoredWinner(output, profileSoul, verbosity, 35);
});

it("locates the inherited quiet state in the file that authored it", () => {
  const author = example + "/with-state/states.md";
  const path = "state.states.quiet.voice.verbosity";
  const output = resolveSoul(stateSoul, "--state", "quiet", "--explain", verbosity);
  expect(output.split("\n")).toEqual([
    'field voice.verbosity   profile "default"   state "quiet"',
    "extends[0]  " + authored(author, verbosity) + "  55",
    "local  " + authored(stateSoul, verbosity) + "  35",
    "state extends[0]  " + authored(author, path) + "  10  winner",
    "effective 10",
    "",
  ]);
  expectAuthoredWinner(output, author, path, 10);
  expect(JSON.parse(resolveSoul(stateSoul, "--state", "quiet")).voice.verbosity).toBe(10);
});

const cases = [
  { fixture: "composition/order", path: "relationship.stance", value: "authoritative", options: [] },
  { fixture: "merge/scalar_replace", path: "voice.formality", value: 20, options: [] },
  { fixture: "profiles/overlay", path: verbosity, value: 15, options: ["--profile", "concise"] },
  { fixture: "state/base_explicit", path: "voice.warmth", value: 90, options: [] },
];

it.each(cases)("matches ordinary and explained values for CTS $fixture", ({ fixture, path, value, options }) => {
  const root = "cts/fixtures/" + fixture;
  const soul = root + "/Soul.md";
  const canonical = resolveSoul(soul, ...options);
  expect(canonical).toBe(readFileSync(root + "/expected.json", "utf8"));
  const ordinary = JSON.parse(canonical);
  const [section, key] = path.split(".") as [string, string];
  expect(ordinary[section][key]).toEqual(value);

  const expectedValue = JSON.stringify(value);
  const explanation = resolveSoul(soul, ...options, "--explain", path);
  expect(explanation.split("\n").filter((line) => line.endsWith("  winner"))).toEqual([
    expect.stringMatching(new RegExp("  " + expectedValue + "  winner$")),
  ]);
  expect(explanation.endsWith("effective " + expectedValue + "\n")).toBe(true);
});

it("preserves ordinary canonical bytes, pretty JSON, and YAML", () => {
  const dir = "cts/fixtures/merge/null_value";
  const soul = dir + "/Soul.md";
  const expected = readFileSync(dir + "/expected.json");
  expect(Buffer.from(resolveSoul(soul))).toEqual(expected);
  expect(Buffer.from(resolveSoul(soul, "--output-format", "canonical-json"))).toEqual(expected);
  expect(expected.at(-1)).toBe("}".charCodeAt(0));

  const effective = JSON.parse(expected.toString("utf8"));
  const pretty = resolveSoul(soul, "--output-format", "json");
  expect(pretty).toMatch(/^\{\n {2}"/);
  expect(JSON.parse(pretty)).toEqual(effective);
  const yaml = resolveSoul(soul, "--output-format", "yaml");
  expect(yaml).toMatch(/^soul_spec:/);
  expect(parse(yaml)).toEqual(effective);
});
