import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { parseDiffEvidence } from "../../src/adapters/skills/diff-evidence.js";
import type { CompareOutcome } from "../../src/adapters/skills/compare-outcome.js";

function partial() {
  const attempts: { repeat: number; outcome: CompareOutcome }[] = [
    { repeat: 3, outcome: { kind: "endpoint_error" } },
    { repeat: 1, outcome: { kind: "candidate", name: "a" } },
  ];
  return {
    schemaVersion: 1, status: "completed",
    candidates: ["a", "b"].map(name => ({ name, descriptionSha256: "f".repeat(64) })),
    settings: { runs: 3, model: "local", offeredOrder: ["a", "b"], toolChoice: "none",
      sampling: { temperature: 0 }, endpointIdentity: { status: "usable", origin: "https://example.org", path: "/" } },
    queries: [{ id: "__proto__", text: "  Question  ", expected: "a", scheduled: 3, attempted: 2,
      attempts, correct: 1, scored: 2, routeCounts: { candidates: [{ name: "a", count: 1 }, { name: "b", count: 0 }], none: 0 },
      errorCounts: { unknown_name: 0, multiple_calls: 0, malformed_reply: 0, endpoint_error: 1 } }],
    confusions: [] as {expected: string; observed: string; count: number; queryIds: string[]}[],
    totals: { scheduled: 3, attempted: 2, scored: 2, correct: 1, accuracy: 0.5 },
  };
}

describe("parseDiffEvidence", () => {
  it("reads native JSON emitted by skills compare", async () => {
    const manifest = fileURLToPath(new URL("../../examples/skills-compare/support-routing.yaml", import.meta.url));
    const tracking = () => Response.json({ choices: [{ message: { role: "assistant",
      tool_calls: [{ type: "function", function: { name: "track-order" } }] } }] });
    const replies = [tracking(), tracking(), Response.json({ choices: [{ message: {
      role: "assistant", content: "Contact billing." } }] }), new Response(null, { status: 503 })];
    const fetch = vi.fn(async () => replies.shift());
    try {
      vi.stubEnv("MUSTER_ENDPOINT", "https://example.invalid/v1");
      for (const key of ["MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY", "MUSTER_MODEL"]) {
        vi.stubEnv(key, undefined);
      }
      vi.stubGlobal("fetch", fetch);
      let stdout = "", stderr = "";
      const code = await runCli(["skills", "compare", manifest, "--json"], {
        out: chunk => { stdout += chunk; }, err: chunk => { stderr += chunk; },
      });
      expect(code).toBe(1);
      expect(stderr).toBe("");
      expect(fetch).toHaveBeenCalledTimes(4);
      const parsed = parseDiffEvidence(JSON.parse(stdout));
      expect(parsed.totals).toEqual({ scheduled: 4, attempted: 4, scored: 3, correct: 2, accuracy: 2 / 3 });
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });

  it("validates a partial completed row and orders its observed repeats", () => {
    const report = partial();
    const parsed = parseDiffEvidence(report);
    expect(parsed.totals).toEqual(report.totals);
    expect(parsed.queries[0]).toMatchObject({ text: "  Question  ", scheduled: 3, attempted: 2, correct: 1, scored: 2 });
    expect(parsed.queries[0].attempts.map(a => a.repeat)).toEqual([1, 3]);
    report.queries[0].scored = 3;
    expect(() => parseDiffEvidence(report)).toThrow(/scored/);
  });

  it("rejects duplicate repeat positions even with consistent aggregate counts", () => {
    const report = partial();
    report.queries[0].attempts[0].repeat = 1;
    expect(() => parseDiffEvidence(report)).toThrow(/repeat/);
  });

  const invalid: Record<string, (r: ReturnType<typeof partial>) => void> = {
    version: r => { r.schemaVersion = 2; }, status: r => { r.status = "not_configured"; },
    hash: r => { r.candidates[0].descriptionSha256 = "F".repeat(64); },
    name: r => { r.candidates[0].name = "a--b"; }, reserved: r => { r.candidates[0].name = "none"; },
    duplicateCandidate: r => { r.candidates[1].name = "a"; }, order: r => { r.settings.offeredOrder.reverse(); },
    schedule: r => { r.settings.runs = Number.MAX_SAFE_INTEGER + 1; },
    duplicateId: r => { r.queries.push(r.queries[0]); }, blank: r => { r.queries[0].text = " "; },
    label: r => { r.queries[0].expected = "other"; }, repeat: r => { r.queries[0].attempts[0].repeat = 4; },
    selection: r => { r.queries[0].attempts[1].outcome = {kind: "candidate", name: "z"}; },
    routes: r => { r.queries[0].routeCounts.candidates[1].count = 1; },
    error: r => { r.queries[0].errorCounts.malformed_reply++; },
    totals: r => { r.totals.accuracy = 1; }, attempted: r => { r.queries[0].attempted++; },
    toolChoice: r => { r.settings.toolChoice = "required"; }, sampling: r => { Object.assign(r.settings, { sampling: [] }); },
    confusion: r => { r.confusions.push({expected: "a", observed: "none", count: 1, queryIds: ["__proto__"]}); },
  };
  it.each(Object.entries(invalid))("rejects malformed %s", (_label, mutate) => {
    const report = partial();
    mutate(report);
    expect(() => parseDiffEvidence(report)).toThrow();
  });

  it.each(["https://user@example.org", "https://example.org/", "https://example.org?q=private", "HTTP://example.org", "file:///tmp"])(
    "suppresses invalid saved origin %s", origin => {
      const report = partial();
      report.settings.endpointIdentity.origin = origin;
      expect(() => parseDiffEvidence(report)).toThrow(/endpoint/);
      expect(() => parseDiffEvidence(report)).not.toThrow(origin);
    });

  it.each<CompareOutcome>([{kind: "multiple_calls", names: []}, {kind: "multiple_calls", names: ["[redacted]"]},
    {kind: "unknown_name", name: "unoffered"}, {kind: "malformed_reply"}])("retains diagnostic %j", outcome => {
    const report = partial();
    const row = report.queries[0];
    row.attempts[0].outcome = outcome;
    row.errorCounts.endpoint_error = 0;
    if (outcome.kind === "candidate" || outcome.kind === "none") throw Error("invalid fixture");
    row.errorCounts[outcome.kind]++;
    expect(parseDiffEvidence(report).queries[0].attempts[1].outcome).toEqual(outcome);
  });

  it("validates native confusion membership and counts", () => {
    const report = partial();
    const row = report.queries[0];
    row.expected = "b";
    row.correct = report.totals.correct = report.totals.accuracy = 0;
    report.confusions.push({expected: "b", observed: "a", count: 1, queryIds: ["__proto__"]});
    expect(parseDiffEvidence(report).confusions).toEqual(report.confusions);
    report.confusions[0].queryIds.push("__proto__");
    expect(() => parseDiffEvidence(report)).toThrow(/confusion/);
  });
});

it("rejects unsafe integers in nested sampling controls", () => {
  const report = partial();
  Object.assign(report.settings.sampling, { nested: [{ seed: Number.MIN_SAFE_INTEGER - 1 }] });
  expect(() => parseDiffEvidence(report)).toThrow(/^Invalid routing evidence: settings\.sampling$/);
});

it("preserves finite decimals, both safe integer limits, and signed zero in sampling", () => {
  const report = partial();
  Object.assign(report.settings.sampling, { nested: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 0.7, -0] });
  expect(parseDiffEvidence(report).settings.sampling).toEqual(report.settings.sampling);
});
