import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { runCli } from "../../src/cli/index.js";
import {
  evaluateFindingPolicy, FINGERPRINT_SCHEME, parseFindingBaseline, parseFindingWaivers,
  serializeFindingBaseline, type FindingPolicyTarget,
} from "../../src/core/report/finding-policy.js";

const alpha = "a".repeat(64);
const beta = "b".repeat(64);
const gamma = "c".repeat(64);
const metadata = { owner: "review", reason: "Existing style finding", expires: "2026-03-01" };
const first: FindingPolicyTarget = {
  key: "first", fingerprint: alpha, ruleId: "heartbeat/length", path: "HEARTBEAT.md", eligibility: "eligible",
};
const second: FindingPolicyTarget = {
  key: "second", fingerprint: beta, ruleId: "heartbeat/length", path: "nested/HEARTBEAT.md", eligibility: "eligible",
};
const other: FindingPolicyTarget = {
  key: "other", fingerprint: gamma, ruleId: "heartbeat/length", path: "other.md", eligibility: "not-actionable",
};
const asOf = "2026-03-01";
const baseline = (...fingerprints: string[]) => parseFindingBaseline(JSON.stringify({ fingerprintScheme: FINGERPRINT_SCHEME, fingerprints }));
const waivers = (...entries: object[]) => parseFindingWaivers(JSON.stringify({ waivers: entries }));
const exact = (fingerprint: string, expires = metadata.expires) => ({ fingerprint, ...metadata, expires });
const glob = (path: string) => ({ ruleId: first.ruleId, path, ...metadata });

it("preserves the published RFC static fingerprint at the native producer", async () => {
  const output = await mkdtemp(join(tmpdir(), "muster-baseline-fingerprint-"));
  try {
    expect(await runCli(["check", "cts/fixtures/minimal/missing_mandatory/Soul.md", "--report", output], {
      out: () => {}, err: () => {},
    })).toBe(1);
    const entries = await readdir(output);
    expect(entries).toHaveLength(1);
    const report = JSON.parse(await readFile(join(output, entries[0]!), "utf8"));
    expect(report.suites[0].cases[0].evidence.findings.map(({ fingerprint }: { fingerprint: string }) => fingerprint))
      .toEqual(["544a49c2b5570611ddd905451d59b27a728965f38ca9a2d87f47488f521f9955"]);
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

it("writes a sorted unique fingerprint-only baseline and diagnoses incompatible schemes", () => {
  const bytes = serializeFindingBaseline([second, other, first, { ...first, key: "repeat" }]);
  expect(bytes.endsWith("\n")).toBe(true);
  expect(parseFindingBaseline(bytes)).toEqual({ fingerprintScheme: "muster-finding-v2", fingerprints: [alpha, beta] });
  expect(() => parseFindingBaseline(bytes.replace("muster-finding-v2", "muster-finding-v1"))).toThrow(/regenerate/i);
  expect(() => baseline(alpha, alpha)).toThrow(/duplicate/i);
  expect(() => baseline(alpha.toUpperCase())).toThrow(/fingerprint/i);
  expect(() => serializeFindingBaseline([{ ...first, fingerprint: "malformed" }])).toThrow(/fingerprint/i);
  expect(() => parseFindingBaseline(bytes.replace('"fingerprintScheme"', '"unknown"'))).toThrow();
});

it("returns N unchanged, reports only new actionable hits and preserves residual verdicts", () => {
  expect(evaluateFindingPolicy({ targets: [first, other], baseline: baseline(alpha), residualExit: 0 })).toMatchObject({
    exitCode: 0, annotations: [{ key: "first", baselineState: "unchanged" }], waivedFindings: 0,
  });
  const targets = [first, second, other];
  const saved = baseline(alpha);
  expect(evaluateFindingPolicy({ targets, baseline: saved, residualExit: 0 })).toMatchObject({
    exitCode: 1, annotations: [{ key: "first", baselineState: "unchanged" }, { key: "second", baselineState: "new" }],
  });
  expect(evaluateFindingPolicy({ targets, baseline: baseline(alpha, beta), residualExit: 1 }).exitCode).toBe(1);
  expect(evaluateFindingPolicy({ targets, baseline: saved, residualExit: 2 })).toMatchObject({ exitCode: 2, annotations: [], stale: [] });
});

it("uses the supplied inclusive date and keeps matching baseline plus waiver evidence", () => {
  expect(evaluateFindingPolicy({
    targets: [first], baseline: baseline(alpha), waivers: waivers(exact(alpha)), asOf, residualExit: 0,
  })).toMatchObject({
    exitCode: 0, annotations: [{ key: "first", baselineState: "unchanged", suppression: metadata }],
    waivedFindings: 1, stale: [],
  });
  expect(evaluateFindingPolicy({
    targets: [first], waivers: waivers(exact(alpha, "2024-02-29")), asOf, residualExit: 0,
  })).toMatchObject({ exitCode: 1, annotations: [], stale: [{ entryIndex: 0, reason: "expired" }] });
});

it("accepts hand-written YAML and retains owner and reason values", () => {
  const input = `# Local conformance exceptions
waivers:
  - ruleId: heartbeat/length
    path: '**/HEARTBEAT.md'
    owner: review
    reason: "Existing style finding"
    expires: 2026-03-01
`;
  expect(parseFindingWaivers(input)).toEqual([glob("**/HEARTBEAT.md")]);
});

it("validates calendar fields, exact types and unambiguous single-document YAML", () => {
  for (const date of ["2026-02-29", "2024-02-30", "2026-3-01", "2026-03-01T00:00:00Z"]) {
    expect(() => waivers(exact(alpha, date))).toThrow(/expires/);
  }
  expect(() => waivers({ ...exact(alpha), owner: false })).toThrow(/owner/);
  expect(() => waivers({ ...exact(alpha), owner: "  " })).toThrow(/owner/);
  expect(() => waivers({ ...exact(alpha), path: "HEARTBEAT.md", ruleId: first.ruleId })).toThrow(/selector/);
  expect(() => waivers(exact(alpha), exact(alpha))).toThrow(/duplicate/i);
  expect(() => parseFindingWaivers("waivers: []\nwaivers: []")).toThrow(/YAML/);
  expect(() => parseFindingWaivers("waivers: []\n---\nwaivers: []")).toThrow(/YAML/);
  expect(() => evaluateFindingPolicy({ targets: [], waivers: waivers(), asOf: "2026-02-29", residualExit: 0 })).toThrow(/as-of/);
});

it("matches anchored case-sensitive portable segments without filesystem expansion", () => {
  const hidden = { ...first, key: "hidden", path: ".hidden/HEARTBEAT.md" };
  const pathless = { ...first, key: "pathless", path: undefined };
  const logical = { ...first, key: "logical", path: "../HEARTBEAT.md" };
  const targets = [first, second, hidden, pathless, logical];
  const all = evaluateFindingPolicy({ targets, waivers: waivers(glob("**/HEARTBEAT.md")), asOf, residualExit: 0 });
  expect(all).toMatchObject({ exitCode: 1, waivedFindings: 3, annotations: [
    { key: "first" }, { key: "second" }, { key: "hidden" },
  ] });
  expect(evaluateFindingPolicy({ targets, waivers: waivers(glob("nest?d/HEART*.md")), asOf, residualExit: 0 }))
    .toMatchObject({ waivedFindings: 1, annotations: [{ key: "second" }] });
  expect(evaluateFindingPolicy({ targets, waivers: waivers(glob("**/heartbeat.md")), asOf, residualExit: 0 }))
    .toMatchObject({ stale: [{ entryIndex: 0, reason: "unmatched" }] });
});

it.each(["/root.md", "C:/root.md", "../root.md", "./root.md", "dir//root.md", "dir\\root.md", "{a,b}.md", "[ab].md", "!(a).md", "**x/root.md"])(
  "rejects unsupported selector path %s", (path) => { expect(() => waivers(glob(path))).toThrow(/path/); },
);

it("distinguishes known prohibited targets, collisions and unknown fingerprints", () => {
  expect(() => evaluateFindingPolicy({
    targets: [first, { ...second, key: first.key }], waivers: waivers(exact(alpha)), asOf, residualExit: 0,
  })).toThrow(/duplicate occurrence/);
  const behavioral = { ...second, eligibility: "behavioral" as const };
  const errored = { ...second, eligibility: "errored" as const };
  for (const target of [behavioral, errored]) {
    expect(evaluateFindingPolicy({ targets: [first, target], waivers: waivers(glob("**/HEARTBEAT.md")), asOf, residualExit: 0 }))
      .toMatchObject({ exitCode: 2, issues: [{ entryIndex: 0, reason: "prohibited-target" }] });
  }
  expect(evaluateFindingPolicy({
    targets: [errored], waivers: waivers(exact(beta, "2026-02-28")), asOf, residualExit: 0, prune: true,
  })).toMatchObject({ exitCode: 2, issues: [{ entryIndex: 0, reason: "prohibited-target" }] });
  expect(evaluateFindingPolicy({ targets: [first, second], waivers: waivers(exact(alpha), glob("**/HEARTBEAT.md")), asOf, residualExit: 0 }))
    .toMatchObject({ exitCode: 2, issues: [{ entryIndex: 1, reason: "overlap", otherEntryIndex: 0 }] });
  expect(evaluateFindingPolicy({ targets: [first], waivers: waivers(exact(gamma)), asOf, residualExit: 0 }))
    .toMatchObject({ exitCode: 1, stale: [{ entryIndex: 0, reason: "unmatched" }] });
});

it("prunes exactly stale entries and preserves active order without modifying policy inputs", () => {
  const input = waivers(exact(alpha, "2026-02-28"), exact(gamma), exact(beta));
  const options = { targets: [second], waivers: input, asOf, residualExit: 0 as const };
  const standard = evaluateFindingPolicy(options);
  expect(standard).toMatchObject({
    exitCode: 1, stale: [{ entryIndex: 0, reason: "expired" }, { entryIndex: 1, reason: "unmatched" }],
    survivingWaivers: [input[2]], waivedFindings: 1,
  });
  expect(evaluateFindingPolicy({ ...options, prune: true })).toMatchObject({ exitCode: 0, survivingWaivers: [input[2]] });
  expect(input).toHaveLength(3);
  expect(evaluateFindingPolicy({ ...options, waivers: [input[2]], prune: true }))
    .toMatchObject({ exitCode: 0, stale: [], survivingWaivers: [input[2]] });
  expect(evaluateFindingPolicy({ ...options, residualExit: 2, prune: true }))
    .toMatchObject({ exitCode: 2, stale: [], survivingWaivers: input });
});
