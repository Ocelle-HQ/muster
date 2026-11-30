import { expect, it } from "vitest";
import { compareEvidence, type SplitAssignment } from "../../src/adapters/skills/diff.js";
import type { DiffEvidence } from "../../src/adapters/skills/diff-evidence.js";
import type { CompareOutcome } from "../../src/adapters/skills/compare-outcome.js";

type Query = DiffEvidence["queries"][number];
const names = ["track", "return"];
function row(id: string, expected: string, routes: (string | CompareOutcome)[]): Query {
  const attempts = routes.map((route, i) => {
    const outcome: CompareOutcome = typeof route !== "string" ? route : route === "none" ? { kind: "none" } : { kind: "candidate", name: route };
    return { repeat: i + 1, outcome };
  });
  const candidates = names.map(name => ({ name, count: routes.filter(r => r === name).length }));
  const errorCounts = { unknown_name: 0, malformed_reply: 0, multiple_calls: 0, endpoint_error: 0 };
  for (const { outcome } of attempts) if (outcome.kind !== "candidate" && outcome.kind !== "none") errorCounts[outcome.kind]++;
  return { id, text: id + "?", expected, attempts, scheduled: 3, attempted: routes.length,
    scored: expected === "ambiguous" ? 0 : routes.length, correct: routes.filter(r => r === expected).length,
    routeCounts: { candidates, none: routes.filter(r => r === "none").length }, errorCounts };
}
function evidence(queries: Query[], revision = false): DiffEvidence {
  return { schemaVersion: 1, status: "completed",
    settings: { offeredOrder: [...names], runs: 3, model: "fixture", toolChoice: "auto", sampling: {},
      endpointIdentity: { status: "usable", origin: "https://example.org", path: "/v1" } },
    candidates: names.map(name => ({ name, descriptionSha256: (revision && name === "track" ? "b" : "a").repeat(64) })),
    queries, totals: { scheduled: 0, attempted: 0, scored: 0, correct: 0, accuracy: null }, confusions: [] };
}
it("sums scheduled evidence within each split and preserves opposing marginal changes", () => {
  const a = evidence([row("out", "track", ["track","return","return"]), row("back", "return", ["return","return","track"]),
    row("address", "none", ["none","track","return"]), row("amb", "ambiguous", ["none"])]);
  const b = structuredClone(a);
  b.candidates[0]!.descriptionSha256 = "b".repeat(64);
  b.queries.splice(0, 2, row("out","track",["track","track","return"]), row("back","return",["return","track","track"]));
  const splits: SplitAssignment[] = [{ id:"out",split:"tuning" },{ id:"back",split:"tuning" },{ id:"address",split:"held-out" }];
  const result = compareEvidence(a,b,splits);
  expect(result.summaries.map(s => [s.split,s.baseline.hits,s.revision.hits,s.baseline.scheduled,s.revision.accuracy]))
    .toEqual([["tuning",3,3,6,.5],["held-out",1,1,3,1/3],["unassigned",0,0,0,null]]);
  expect(result.queries.map(q => q.movement)).toEqual(["unchanged",null,"regressed","improved"]);
  expect(result.queries[3]!.margins.map(m => [m.name,m.delta])).toEqual([["return",-1],["track",1],["none",0]]);
  expect(result.summaries[2]!.ambiguousIds).toEqual(["amb"]);
  a.queries.reverse();
  b.queries.reverse().forEach(q => q.attempts.reverse());
  expect(compareEvidence(a,b,splits)).toEqual(result);
});
it("links incomplete evidence to hit and error changes, keeping missed slots in the denominator", () => {
  const a = evidence([row("x","track",["track",{kind:"endpoint_error"}])]);
  for (const [routes,hits,movement] of [
    [["track","return","return"],1,"unchanged"], [["track","track","return"],2,"improved"]
  ] as const) {
    const result = compareEvidence(a,evidence([row("x","track",[...routes])],true));
    expect(result.queries[0]).toMatchObject({ baseline: { observed:2, missing:1, expectedHits:1 },
      movement, distributionChanged:true, affected:true, errorDelta:{endpoint_error:-1}, missingDelta:-1 });
    expect(result.summaries[2]).toMatchObject({ baseline:{scheduled:3,hits:1,accuracy:1/3,errors:1,missing:1}, revision:{scheduled:3,hits} });
  }
});
type Change = (d: DiffEvidence) => void;
const differences: [string, Change][] = [
  ["model", d => { d.settings.model = "other"; }],
  ["offered-order", d => { d.settings.offeredOrder.reverse(); d.candidates.reverse(); }],
  ["candidate-membership", d => { d.candidates.push({name:"new", descriptionSha256:"a".repeat(64)}); d.settings.offeredOrder.push("new"); }],
  ["repeats", d => { d.settings.runs = 4; }],
  ["sampling", d => { d.settings.sampling = { temperature:0 }; }],
  ["tool-choice", d => { d.settings.toolChoice = "none"; }],
  ["endpoint", d => { d.settings.endpointIdentity = { status:"usable", origin:"https://other.test", path:"/v1" }; }],
  ["endpoint", d => { d.settings.endpointIdentity = { status:"usable", origin:"https://example.org", path:"/" }; }],
  ["query-text", d => { d.queries[0]!.text = "Other?"; }],
  ["expected-label", d => { d.queries[0]!.expected = "return"; }],
];
it.each(differences)("excludes a difference in %s and retains observed data", (reason, change) => {
  const a = evidence([row("case","track",["track"])]);
  const b = evidence(structuredClone(a.queries),true);
  change(b);
  const result = compareEvidence(a,b);
  expect(result.queries[0]).toMatchObject({eligible:false,movement:null,revision:{attempts:b.queries[0]!.attempts}});
  expect(result.summaries[2]!.excluded[0]!.reasons).toContain(reason);
});
it("lists simultaneous reasons, unchanged fingerprints, and equal unresolved endpoints", () => {
  const a = evidence([row("x","track",[])]);
  a.settings.endpointIdentity = {status:"indeterminate",origin:null,path:null};
  const b = structuredClone(a);
  for (const [key, change] of differences) if (["model","offered-order","query-text"].includes(key)) change(b);
  const result = compareEvidence(a,b);
  expect(result.queries[0]!.reasons.sort()).toEqual(["descriptions-unchanged","endpoint-indeterminate","model","offered-order","query-text"]);
  expect(result.fingerprints.every(f => f.baseline === f.revision)).toBe(true);
});
it("compares nested sampling settings structurally and detects a wrong route moving to abstention", () => {
  const a = evidence([row("x","track",["track","return","return"])]);
  const b = evidence([row("x","track",["track","return","none"])],true);
  a.settings.sampling = {nested:{a:0,b:[1,2]}};
  b.settings.sampling = {nested:{b:[1,2],a:0}};
  const result = compareEvidence(a,b);
  expect(result.queries[0]).toMatchObject({movement:"unchanged",distributionChanged:true,affected:false});
});
it("validates every assignment against the union and includes one-sided evidence", () => {
  const a = evidence([row("__proto__","track",[{kind:"multiple_calls",names:[]},{kind:"unknown_name",name:"other"}])]);
  const b = evidence([row("constructor","return",[{kind:"malformed_reply"},{kind:"endpoint_error"}])],true);
  const entry = {id:"constructor",split:"held-out"} as const;
  expect(() => compareEvidence(a,b,[entry,entry])).toThrow(/duplicate/i);
  expect(() => compareEvidence(a,b,[entry,{...entry,split:"tuning"}])).toThrow(/duplicate/i);
  expect(() => compareEvidence(a,b,[{...entry,id:"unknown"}])).toThrow(/unknown/i);
  const result = compareEvidence(a,b,[entry]);
  expect(result.queries[0]).toMatchObject({revision:null,baseline:{errorCounts:{multiple_calls:1,unknown_name:1}},reasons:["revision-absent"]});
  expect(result.queries[1]).toMatchObject({baseline:null,revision:{errorCounts:{malformed_reply:1,endpoint_error:1}},reasons:["baseline-absent"]});
  expect(result.summaries[1]!.excluded).toEqual([{id:"constructor",reasons:["baseline-absent"]}]);
});
it("compares signed zeros by JSON numeric value without changing the inputs", () => {
  const a = evidence([row("x", "track", ["track"])]);
  const b = evidence(structuredClone(a.queries), true);
  a.settings.sampling = { temperature: -0, nested: [{ value: -0 }] };
  b.settings.sampling = { nested: [{ value: 0 }], temperature: 0 };
  expect(compareEvidence(a, b).queries[0]!.eligible).toBe(true);
  expect(a.settings.sampling).toEqual({ temperature: -0, nested: [{ value: -0 }] });
  b.settings.sampling.nested = [{ value: 1 }];
  expect(compareEvidence(a, b).reasons).toEqual(["sampling"]);
});

it("credits replacing an endpoint error with a hit while one scheduled slot remains missing", () => {
  const a = evidence([row("x", "track", ["track", { kind: "endpoint_error" }])]);
  const b = evidence([row("x", "track", ["track", "track"])], true);
  const result = compareEvidence(a, b);
  expect(result.queries[0]).toMatchObject({ movement: "improved", hitDelta: 1, affected: true,
    errorDelta: { endpoint_error: -1 }, missingDelta: 0, revision: { observed: 2, missing: 1 } });
  expect(result.summaries[2]!.revision).toEqual({ hits: 2, scheduled: 3, accuracy: 2/3, errors: 0, missing: 1 });
});

it("retains diagnostic names in repeat order in JSON on excluded rows", () => {
  const a = evidence([row("x", "track", [{ kind: "multiple_calls", names: ["z", "a"] }, { kind: "unknown_name", name: "unknown" }])]);
  const b = evidence(structuredClone(a.queries), true);
  b.queries[0]!.text = "Changed?";
  a.queries[0]!.attempts.reverse();
  const result = JSON.parse(JSON.stringify(compareEvidence(a, b)));
  expect(result.queries[0].reasons).toEqual(["query-text"]);
  const expected = [{ repeat: 1, outcome: { kind: "multiple_calls", names: ["z", "a"] } },
    { repeat: 2, outcome: { kind: "unknown_name", name: "unknown" } }];
  expect(result.queries[0].baseline.attempts).toEqual(expected);
  expect(result.queries[0].revision.attempts).toEqual(expected);
  expect(a.queries[0]!.attempts.map(a => a.repeat)).toEqual([2, 1]);
});

it("orders query IDs by UTF-16 code units across reordered inputs", () => {
  const ids = ["\uE000", "ä", "z", "A", "😀", "a", "Z"];
  const baseline = evidence(ids.map(id => row(id, "track", [])));
  const revision = evidence([...baseline.queries].reverse(), true);
  const expected = ["A", "Z", "a", "z", "ä", "😀", "\uE000"];
  for (const [before, after] of [[baseline, revision], [revision, baseline]]) {
    expect(compareEvidence(before, after).queries.map(q => q.id)).toEqual(expected);
  }
});

it("orders the union of ASCII candidate names by code units", () => {
  const baseline = evidence([]);
  const revision = evidence([], true);
  function setNames(report: DiffEvidence, offered: string[]) {
    report.settings.offeredOrder = offered;
    report.candidates = offered.map(name => ({ name, descriptionSha256: "a".repeat(64) }));
  }
  setNames(baseline, ["tool-2", "a"]);
  setNames(revision, ["tool-10", "a"]);
  for (const [before, after] of [[baseline, revision], [revision, baseline]]) {
    expect(compareEvidence(before, after).fingerprints.map(f => f.name)).toEqual(["a", "tool-10", "tool-2"]);
  }
});
