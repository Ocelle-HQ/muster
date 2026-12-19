import { expect, it } from "vitest";
import { parseRulePack } from "../../src/core/rule-pack/format.js";
import type { LoadedPackRule } from "../../src/core/rule-pack/load.js";
import { decodeRulePackMarkdown, evaluateRulePack } from "../../src/core/rule-pack/match.js";
import { stringify } from "yaml";

const sha256 = "a".repeat(64);

function spec(matcher: unknown, target: Record<string, unknown> = {}, id = "control", layer = "markdown"): LoadedPackRule {
  const { rules } = parseRulePack(stringify({
    schemaVersion: "1", id: "team", rules: [{
      id: `org.team/${id}`, layer, target: { kind: "markdown", path: "**/AGENTS.md", ...target },
      matcher, level: "error", citation: "Engineering handbook §2",
    }],
  }));
  return { rule: rules[0]!, sha256 };
}

function check(source: string, ...rules: LoadedPackRule[]) {
  return evaluateRulePack(source, "docs/AGENTS.md", "markdown", rules);
}

it.each([
  ["required section", { kind: "required-section", heading: "Escalation" }, "## Escalation ##\n", "# Review\n"],
  ["required literal", { kind: "required-text", text: "[x] .*" }, "Notes [x] .*\n", "Notes x any\n"],
  ["forbidden literal", { kind: "forbidden-text", text: "(draft)" }, "Version one\n", "Version one (draft)\n"],
  ["maximum length", { kind: "max-length", length: 1 }, "😀", "😀a"],
  ["front matter schema", { kind: "front-matter-schema", schema: { type: "object", properties: { ready: { type: "boolean" } }, required: ["ready"] } },
    "---\nready: true\n---\n", "---\nready: soon\n---\n"],
] as const)("checks %s on a passing and a failing document", (_name, matcher, passing, failing) => {
  const rule = spec(matcher);
  expect(check(passing, rule)).toEqual([]);
  expect(check(failing, rule)).toEqual([expect.objectContaining({
    ruleId: rule.rule.id, level: "error", citation: "Engineering handbook §2", sha256,
  })]);
});

it("indexes real ATX headings, balances fence markers, and stops a section at an equal or higher heading", () => {
  const escalation = spec({ kind: "required-section", heading: "Escalation" });
  expect(check("---\n# Escalation\n---\n~~~md\n# Escalation\n~~\n# Escalation\n~~~\n", escalation))
    .toHaveLength(1);
  expect(check("```md\n# Escalation\n````\n   ## Escalation ##\n", escalation)).toEqual([]);

  const text = spec({ kind: "required-text", text: "Approved\r\nline" }, { section: "Review" });
  expect(check("# Review\r\n## Nested\r\nApproved\r\nline\r\n# Later\r\n", text)).toEqual([]);
  expect(check("# Review\nNotes\n# Later\nApproved\nline\n", text)).toEqual([expect.objectContaining({
    logicalPath: 'section["Review"]', line: 1,
  })]);
  expect(check("# Review\nApproved\nline\n# Review\n", text)[0]?.message).toMatch(/ambiguous/u);
  expect(check("# Different\n", text)[0]?.message).toMatch(/missing/u);
});

it.each([
  ["three-space opening and longer close", "   ~~~~md\n~~~~~ \t\n# Escalation\n", true],
  ["four-space indentation", "    ~~~md\n# Escalation\n", true],
  ["short or different closing marker", "````md\n```\n~~~~\n# Escalation\n", false],
  ["backtick in backtick info", "```md`tag\n# Escalation\n", true],
  ["backtick in tilde info", "~~~md`tag\n# Escalation\n", false],
  ["nonblank closing tail", "~~~md\n~~~ tail\n# Escalation\n", false],
  ["CRLF fences", "~~~md\r\n~~~\r\n# Escalation\n", true],
] as const)("preserves heading eligibility for %s", (_example, source, visible) => {
  const escalation = spec({ kind: "required-section", heading: "Escalation" });
  expect(check(source, escalation)).toHaveLength(visible ? 0 : 1);
});

it("checks nested front matter once against exact own property paths", () => {
  const input = "---\nworkflow:\n  steps: [1, 2]\n---\nBody\n";
  const steps = spec({ kind: "front-matter-schema", schema: { type: "array", items: { type: "integer" } } },
    { frontMatterPath: ["workflow", "steps"] });
  expect(check(input, steps)).toEqual([]);
  expect(check(input.replace("1, 2", "1, 2.5"), steps)).toEqual([expect.objectContaining({
    logicalPath: 'frontMatter["workflow"]["steps"]', line: 1,
  })]);
  expect(check(input, spec({ kind: "front-matter-schema", schema: { type: "object", properties: {} } },
    { frontMatterPath: ["constructor"] }))[0]?.message).toMatch(/missing/u);
});

it("rejects malformed, aliased, merged, duplicate and typed-key front matter as findings", () => {
  const keyed = spec({ kind: "front-matter-schema", schema: { type: "string" } }, { frontMatterPath: ["1"] });
  expect(check("---\n\"1\": literal\n---\n", keyed)).toEqual([]);
  for (const frontMatter of [
    '1: typed\n"1": literal', 'null: typed\n"1": literal', '"1": first\n"1": second',
    'value: &known literal\n"1": *known', '%YAML 1.1\n---\n<<: {"1": merged}', 'broken: [',
  ]) {
    expect(check(`---\n${frontMatter}\n---\n`, keyed)[0]?.message).toMatch(/Malformed/u);
  }
  expect(check('---\n"1": literal', keyed)[0]?.message).toMatch(/Malformed/u);
  expect(check("# Body", keyed)[0]?.message).toMatch(/missing/u);
});

it("sorts findings independently of rule order and selects the exact adapter and bounded portable path", () => {
  const first = spec({ kind: "required-text", text: "present" }, {}, "alpha");
  const second = spec({ kind: "required-section", heading: "Approved" }, {}, "zulu");
  const rfc = spec({ kind: "required-text", text: "present" }, {}, "rfc", "rfc1");
  const other = spec({ kind: "required-text", text: "present" }, { path: "README.md" }, "readme");
  const result = check("private source excerpt", second, other, rfc, first);
  expect(result).toEqual(check("private source excerpt", first, second, rfc, other));
  expect(result.map(item => item.ruleId)).toEqual(["org.team/alpha", "org.team/zulu"]);
  expect(JSON.stringify(result)).not.toContain("private source excerpt");
  expect(evaluateRulePack("absent", "docs/AGENTS.md", "rfc1", [first, rfc]).map(item => item.ruleId))
    .toEqual(["org.team/rfc"]);
  for (const path of ["../AGENTS.md", `${"a".repeat(1025)}/AGENTS.md`]) {
    expect(() => evaluateRulePack("", path, "markdown", [first])).toThrow(/path/u);
  }
});

it("enforces byte, UTF-8, nested front-matter and cumulative work limits", () => {
  const text = spec({ kind: "required-text", text: "present" });
  expect(decodeRulePackMarkdown(Buffer.from("�"))).toBe("�");
  expect(() => decodeRulePackMarkdown(Buffer.from([0xff]))).toThrow(/UTF-8/u);
  expect(() => decodeRulePackMarkdown(Buffer.alloc(1024 * 1024 + 1))).toThrow(/size limit/u);
  expect(() => check("a".repeat(1024 * 1024 + 1), text)).toThrow(/size limit/u);
  const fm = spec({ kind: "front-matter-schema", schema: { type: "object", properties: {} } });
  expect(() => check(`---\nkey: ${"[".repeat(17)}0${"]".repeat(17)}\n---\n`, fm)).toThrow(/front matter.*limit/iu);
  expect(() => check(`---\nkey: [${"0,".repeat(4100)}0]\n---\n`, fm)).toThrow(/front matter.*limit/iu);
  const array = spec({ kind: "front-matter-schema", schema: { type: "array", items: { type: "integer" } } },
    { frontMatterPath: ["items"] });
  expect(() => check(`---\nitems: [${"0,".repeat(1500)}0]\n---\n`, ...Array(70).fill(array)))
    .toThrow(/schema.*work limit/iu);
  expect(() => check("a".repeat(1024 * 1024), ...Array(65).fill(text))).toThrow(/text.*work limit/iu);
});
