import { expect, it, vi } from "vitest";
import { createFieldTraceAdapter, rfc1Adapter } from "../../src/adapters/rfc1/index.js";
import type { FieldTrace } from "../../src/adapters/rfc1/field-trace.js";
import type { SoulDocument } from "../../src/core/adapter.js";

type Data = Record<string, unknown>;
const field = ["extensions", "example", "value"];
const value = (v: unknown) => ({ extensions: { example: { value: v } } });
const refs = (...names: string[]) => ({
  composition: { extends: names, mixins: [], merge_policy: "standard" },
});
function doc(path: string, data: Data): SoulDocument {
  return {
    path,
    kind: data.kind === "mixin" ? "mixin" : "soul",
    body: "",
    frontMatter: {
      soul_spec: "1.0.0-rc1",
      id: "org.example.minimal",
      name: "Minimal",
      locale: "en-US",
      composition: { extends: [], mixins: [], merge_policy: "standard" },
      profiles: ["default"],
      profile_overrides: {},
      values: { priorities: ["accuracy", "clarity", "safety", "speed"] },
      voice: { formality: 60, warmth: 30, verbosity: 50, jargon: 40, formatting: "minimal" },
      interaction: {
        clarifying_questions: "when_ambiguous",
        uncertainty: "explicit",
        disagreement: "neutral",
        confirmations: "implicit",
      },
      safety: { refusal_style: "brief", privacy: "strict", speculation: "mark" },
      extensions: {},
      ...data,
    },
  };
}
async function run(files: Record<string, Data>, traced = true, path = field, profile = "default") {
  let trace: FieldTrace | undefined;
  const calls: string[] = [];
  const adapter = traced
    ? createFieldTraceAdapter(path, (result) => {
        trace = result;
      })
    : rfc1Adapter;
  const outcome = await adapter.resolveDetailed!(
    doc("root", files.root!),
    { mode: "permissive", profile },
    async (ref) => {
      calls.push(ref);
      return doc(ref, files[ref]!);
    },
  );
  return { calls, outcome, rows: trace?.rows ?? [] };
}
it("loads each diamond occurrence once and records equal assignments with distinct routes", async () => {
  const files = {
    root: refs("left", "right"),
    left: refs("base"),
    right: refs("base"),
    base: value(55),
  };
  const [plain, traced] = await Promise.all([run(files, false), run(files)]);
  for (const result of [plain, traced])
    expect(result.calls).toEqual(["left", "base", "right", "base"]);
  expect(traced.outcome).toEqual(plain.outcome);
  expect(traced.rows.map((r) => [r.route, r.file, r.value])).toEqual([
    [["extends[0]", "extends[0]"], "base", 55],
    [["extends[1]", "extends[0]"], "base", 55],
  ]);
});
it.each([31, 32])("preserves the resolver depth bound for %i references", async (n) => {
  const files: Record<string, Data> = { root: refs("1") };
  for (let i = 1; i <= n; i++) files[String(i)] = i === n ? value(7) : refs(String(i + 1));
  const [a, b] = await Promise.all([run(files, false), run(files)]);
  expect(a.calls).toEqual(Array.from({ length: n }, (_, i) => String(i + 1)));
  expect(b.calls).toEqual(a.calls);
  expect(b.outcome).toEqual(a.outcome);
  if (n === 32) {
    expect(b.outcome.violations[0]?.message).toContain("depth exceeds 32");
    expect(b.rows).toEqual([]);
  } else expect(b.rows.at(-1)?.value).toBe(7);
});
const blocker = { extensions: { example: [] } };
it.each([
  ["open", true, false, [55]],
  ["open", false, false, []],
  ["blocked", true, false, [55, []]],
  ["restored", true, false, [55, 20]],
  ["blocked", true, true, [55, [], null]],
] as const)("imports %s branch, prior %s, restore %s", async (end, prior, restore, expected) => {
  const files = {
    root: { ...refs(...(prior ? ["prior"] : []), "child"), ...(restore ? value(null) : {}) },
    prior: value(55),
    before: value(35),
    erase: blocker,
    child: {
      ...refs("before", "erase"),
      ...(end === "open"
        ? { extensions: { example: { other: true } } }
        : end === "restored"
          ? value(20)
          : {}),
    },
  };
  const { rows } = await run(files);
  expect(rows.map((r) => r.value)).toEqual(expected);
  if (end === "blocked")
    expect(rows[1]).toMatchObject({ kind: "removal", file: "erase", path: field.slice(0, -1) });
});
it("projects the selected state leaf from its author after profile selection", async () => {
  const states = (entry: Data) => ({ state: { states: { night: entry } } });
  const files = {
    root: {
      ...refs("left", "right"),
      profiles: ["default", "chat"],
      profile_overrides: {
        chat: {
          state: { base: "night", states: { night: { extensions: { example: { third: 3 } } } } },
        },
      },
    },
    left: { state: { base: "day", states: { day: {}, night: value(10) } } },
    right: states({ extensions: { example: { sibling: 2 } }, state: { base: "ignored" } }),
  };
  const [a, b, c] = await Promise.all([
    run(files, true, field, "chat"),
    run(files, true, [...field.slice(0, -1), "third"], "chat"),
    run(files),
  ]);
  expect(a.outcome.state).toBe("night");
  expect(a.rows.at(-1)).toMatchObject({
    phase: "state",
    file: "left",
    path: ["state", "states", "night", ...field],
    value: 10,
  });
  expect(b.rows.at(-1)).toMatchObject({
    file: "root",
    path: ["profile_overrides", "chat", "state", "states", "night", ...field.slice(0, -1), "third"],
  });
  expect(c.outcome.state).toBe("day");
  expect(c.rows).toEqual([]);
});
it("delegates without evaluating thresholds during construction", () => {
  const getter = vi.spyOn(rfc1Adapter, "thresholds", "get");
  try {
    const adapter = createFieldTraceAdapter(field, () => {});
    expect(getter).not.toHaveBeenCalled();
    expect(adapter.parse).toBe(rfc1Adapter.parse);
  } finally {
    getter.mockRestore();
  }
});
it("applies ordered terminal mixins and treats a list assignment atomically", async () => {
  const files = {
    root: {
      composition: { extends: ["base"], mixins: ["first", "last"], merge_policy: "standard" },
    },
    base: value(0),
    first: { kind: "mixin", ...refs("unreachable"), ...value(null) },
    last: { kind: "mixin", ...value([1, 2]) },
  };
  const result = await run(files);
  expect(result.calls).toEqual(["base", "first", "last"]);
  expect(result.rows.map((r) => [r.route, r.value])).toEqual([
    [["extends[0]"], 0],
    [["mixins[0]"], null],
    [["mixins[1]"], [1, 2]],
  ]);
});

it("retains the state ancestor author across unrelated state updates", async () => {
  const files = {
    root: { ...refs("first", "replace", "sibling"), ...value(55) },
    first: { state: { states: { on: value(4) } } },
    replace: { state: { states: { on: blocker } } },
    sibling: { state: { states: { on: { extensions: { other: 8 } } } } },
  };
  const { rows } = await run(files);
  expect(rows.map((r) => [r.kind, r.file, r.path, r.value])).toEqual([
    ["assignment", "root", field, 55],
    ["removal", "replace", ["state", "states", "on", ...field.slice(0, -1)], []],
  ]);
});

it("does not project a forbidden nested state edit in permissive mode", async () => {
  const files = { root: { state: { base: "on", states: { on: { state: { base: "ignored" } } } } } };
  const result = await run(files, true, ["state", "base"]);
  expect(result.rows.map((r) => [r.phase, r.value])).toEqual([["local", "on"]]);
  expect(result.outcome.violations.some((v) => v.message.includes("ignored"))).toBe(true);
});
