import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";

const names = ["track-order", "manage-return"];
const descriptions = ["Track a shipment.", "Manage a return."];
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "muster-compare-"));
  names.forEach((name, i) => {
    mkdirSync(join(dir, name));
    writeFileSync(join(dir, name, "SKILL.md"), `---\nname: ${name}\ndescription: ${descriptions[i]}\n---\n`);
  });
  for (const key of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_MODEL", "MUSTER_API_KEY", "OPENAI_API_KEY"]) vi.stubEnv(key, undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

function manifest(labels: string[], runs = 1) {
  const queries = labels.map((expected, i) => ({ id: `q|${i}`, text: `Request ${i}`, expected }));
  writeFileSync(join(dir, "cases.yaml"), JSON.stringify({ version: 1, candidates: names, queries, runs }));
  return queries;
}
async function invoke(json = true) {
  let stdout = "", stderr = "";
  const code = await runCli(["skills", "compare", join(dir, "cases.yaml"), ...(json ? ["--json"] : [])], {
    out: s => { stdout += s; }, err: s => { stderr += s; },
  });
  return { code, stdout, stderr };
}
function reply(...selected: string[]) {
  const tool_calls = selected.map(name => ({ type: "function", function: { name } }));
  return Response.json({ choices: [{ message: { role: "assistant", content: "ok", tool_calls } }] });
}
it("retains the schedule and distinguishes no observations from abstention", async () => {
  manifest(["none"]);
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const r = await invoke();
  expect(r.code).toBe(2);
  expect(JSON.parse(r.stdout)).toMatchObject({ schemaVersion: 1, status: "not_configured",
    settings: { endpointIdentity: null }, queries: [{ scheduled: 1, attempted: 0, attempts: [],
      routeCounts: { none: 0 } }], totals: { scheduled: 1, attempted: 0, scored: 0, correct: 0, accuracy: null } });
  expect((await invoke(false)).stdout).toContain("no observations");
  expect(fetch).not.toHaveBeenCalled();
});

it("grades serial wire observations and publishes independently reconstructible evidence", async () => {
  const queries = manifest([names[0]!, names[1]!, "none", "ambiguous"], 2);
  vi.stubEnv("MUSTER_ENDPOINT", "https://EXAMPLE.org:443/v1/");
  vi.stubEnv("MUSTER_BASE_URL", "https://ignored.invalid");
  vi.stubEnv("MUSTER_API_KEY", "primary-sentinel");
  vi.stubEnv("OPENAI_API_KEY", "fallback-sentinel");
  const responses = [reply(names[0]!), reply("unlisted"), reply(names[0]!), reply(names[0]!), reply(),
    new Response("{"), reply(...names), new Response("provider-sentinel", { status: 502 })];
  const fetch = vi.fn(async (_url: string, _options: RequestInit) => responses.shift()!);
  vi.stubGlobal("fetch", fetch);
  const r = await invoke();
  expect(r.code).toBe(1);
  expect(r.stderr).toBe("");
  expect(r.stdout).not.toMatch(/sentinel/);
  expect(fetch.mock.calls).toHaveLength(8);
  fetch.mock.calls.forEach(([url, options], index) => {
    expect(url).toBe("https://EXAMPLE.org:443/v1/chat/completions");
    expect(new Headers(options.headers).get("authorization")).toBe("Bearer primary-sentinel");
    expect(JSON.parse(String(options.body))).toEqual({ model: "gpt-4o-mini", tool_choice: "auto",
      tools: names.map((name, i) => ({ type: "function", function: { name, description: descriptions[i] } })),
      messages: [{ role: "user", content: queries[Math.floor(index / 2)]!.text }] });
  });
  const report = JSON.parse(r.stdout);
  expect(report).toEqual({ schemaVersion: 1, status: "completed",
    candidates: names.map((name, i) => ({ name, descriptionSha256: createHash("sha256").update(descriptions[i]!).digest("hex") })),
    settings: { offeredOrder: names, runs: 2, model: "gpt-4o-mini", toolChoice: "auto", sampling: {},
      endpointIdentity: { status: "usable", origin: "https://example.org", path: "/v1" } },
    totals: { scheduled: 8, attempted: 8, correct: 2, scored: 6, accuracy: 2/6 },
    confusions: [{ expected: names[1], observed: names[0], count: 2, queryIds: ["q|1"] }],
    queries: queries.map((q, i) => {
      const candidate = { kind: "candidate", name: names[0] };
      const outcomes = [[candidate, { kind: "unknown_name", name: "unlisted" }], [candidate, candidate],
        [{ kind: "none" }, { kind: "malformed_reply" }], [{ kind: "multiple_calls", names }, { kind: "endpoint_error" }]][i]!;
      return { ...q, scheduled: 2, attempted: 2, scored: i === 3 ? 0 : 2, correct: i === 0 || i === 2 ? 1 : 0,
        attempts: outcomes.map((outcome, j) => ({ repeat: j + 1, outcome })),
        routeCounts: { candidates: names.map((name, j) => ({ name, count: j === 0 ? [1,2,0,0][i] : 0 })), none: Number(i === 2) },
        errorCounts: { unknown_name: Number(i === 0), multiple_calls: Number(i === 3), malformed_reply: Number(i === 2), endpoint_error: Number(i === 3) } };
    }),
  });
});

it("continues after stream and status errors, including unscored attempts", async () => {
  manifest(["ambiguous"], 3);
  vi.stubEnv("MUSTER_BASE_URL", "http://localhost");
  vi.stubEnv("MUSTER_MODEL", "custom");
  vi.stubEnv("OPENAI_API_KEY", "fallback-sentinel");
  const responses = [new Response(new ReadableStream({ start(c) { c.error(new Error("stream-sentinel")); } })),
    new Response("provider-sentinel", { status: 503 }), reply()];
  vi.stubGlobal("fetch", vi.fn(async (_url, options: RequestInit) => {
    expect(new Headers(options.headers).get("authorization")).toBe("Bearer fallback-sentinel");
    expect(JSON.parse(String(options.body)).model).toBe("custom");
    return responses.shift();
  }));
  const r = await invoke();
  expect(r.code).toBe(1);
  expect(r.stderr).toContain("deprecated");
  expect(r.stdout + r.stderr).not.toMatch(/sentinel/);
  expect(JSON.parse(r.stdout)).toMatchObject({ status: "completed", settings: { model: "custom" },
    queries: [{ errorCounts: { endpoint_error: 2 }, routeCounts: { none: 1 }, attempts: [
      { repeat: 1, outcome: { kind: "endpoint_error" } }, { repeat: 2, outcome: { kind: "endpoint_error" } },
      { repeat: 3, outcome: { kind: "none" } }] }], totals: { correct: 0, scored: 0, accuracy: null } });
});
it.each([
  ["https://host/v1?", "https://host"], ["https://host/a/../v1", "https://host"],
  ["https://u:sentinel@host/v1", "https://host"], ["https://host/deployment-sentinel", "https://host"],
  ["https://host/other-sentinel", "https://host"], ["https://host/v1?sentinel#sentinel", "https://host"],
  ["https://host/v1#sentinel", "https://host"], ["bad-sentinel", null], ["https://host/V1", "https://host"],
])("redacts indeterminate endpoint %s", async (raw, origin) => {
  vi.stubEnv("MUSTER_ENDPOINT", raw!);
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network-sentinel")));
  manifest(["none"]);
  const r = await invoke();
  expect(r.code).toBe(1);
  expect(r.stdout + r.stderr).not.toContain("sentinel");
  expect(JSON.parse(r.stdout)).toMatchObject({ settings: { endpointIdentity: { status: "indeterminate", origin, path: null } },
    totals: { correct: 0, scored: 1 }, queries: [{ routeCounts: { none: 0 }, errorCounts: { endpoint_error: 1 } }] });
});
it("rejects late invalid expectations before dispatch", async () => {
  vi.stubEnv("MUSTER_ENDPOINT", "http://localhost");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  manifest(["none", "not-offered"]);
  const r = await invoke();
  expect(r.code).toBe(2);
  expect(r.stdout).toBe("");
  expect(r.stderr).toMatch(/^muster: manifest /);
  expect(r.stderr).toContain('queries[2] ("q|1") has unknown expected route');
  expect(fetch).not.toHaveBeenCalled();
});
it("renders observed names and escapes untrusted labels in the human table", async () => {
  manifest(["ambiguous"], 2);
  vi.stubEnv("MUSTER_ENDPOINT", "http://localhost");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(reply("unknown|\n")).mockResolvedValueOnce(reply("a|", "b\n")));
  const r = await invoke(false);
  expect(r.code).toBe(1);
  for (const text of ['q\\u007c0', 'unknown\\u007c\\n', 'a\\u007c', 'b\\n', 'unscored', 'Accuracy: unavailable',
    'Scheduled: 2', 'Attempted: 2', 'Scored: 0', 'Correct: 0']) expect(r.stdout).toContain(text);
});
it.each(["none", "ambiguous"])("exits zero for valid abstention on %s", async expected => {
  manifest([expected]);
  vi.stubEnv("MUSTER_ENDPOINT", "http://localhost");
  vi.stubGlobal("fetch", vi.fn(async () => reply()));
  expect((await invoke()).code).toBe(0);
});

it("orders equal-count confusions by offered routes and retains distinct IDs in source order", async () => {
  manifest(["none", names[1]!, names[0]!, "none", names[0]!]);
  vi.stubEnv("MUSTER_ENDPOINT", "http://localhost");
  const sequence = [reply(names[0]!), reply(), reply(), reply(names[0]!), reply(names[1]!)];
  vi.stubGlobal("fetch", vi.fn(async () => sequence.shift()));
  const r = await invoke();
  expect(r.code).toBe(1);
  expect(JSON.parse(r.stdout).confusions).toEqual([
    { expected: "none", observed: names[0], count: 2, queryIds: ["q|0", "q|3"] },
    { expected: names[0], observed: names[1], count: 1, queryIds: ["q|4"] },
    { expected: names[0], observed: "none", count: 1, queryIds: ["q|2"] },
    { expected: names[1], observed: "none", count: 1, queryIds: ["q|1"] },
  ]);
});

it("shows changes in identity, ordering, settings, and repeats to a report consumer", async () => {
  const queries = manifest(["ambiguous"]);
  const first = JSON.parse((await invoke()).stdout);
  writeFileSync(join(dir, names[0]!, "SKILL.md"), `---\nname: ${names[0]}\ndescription: Revised selection text\n---\n`);
  writeFileSync(join(dir, "cases.yaml"), JSON.stringify({ version: 1, candidates: [...names].reverse(), queries, runs: 3 }));
  vi.stubEnv("MUSTER_MODEL", "revised");
  const second = JSON.parse((await invoke()).stdout);
  expect(second.queries[0]).toMatchObject(queries[0]!);
  expect(second.settings).toMatchObject({ offeredOrder: [...names].reverse(), model: "revised", runs: 3 });
  expect(second.candidates[1].descriptionSha256).not.toBe(first.candidates[0].descriptionSha256);
  expect(second.candidates[0]).toEqual(first.candidates[1]);
});

it.each(["duplicate ID", "duplicate candidate", "bad directory", "reserved name"])("preflights %s before network access", async defect => {
  const queries = manifest(["none", "none"]);
  let candidates = [...names];
  if (defect === "duplicate ID") queries[1]!.id = queries[0]!.id;
  if (defect === "duplicate candidate") candidates.push(names[0]!);
  if (defect === "bad directory") candidates.push("missing");
  if (defect === "reserved name") {
    mkdirSync(join(dir, "none"));
    writeFileSync(join(dir, "none", "SKILL.md"), "---\nname: none\ndescription: Reserved.\n---\n");
    candidates = [...candidates, "none"];
  }
  writeFileSync(join(dir, "cases.yaml"), JSON.stringify({ version: 1, queries, candidates }));
  vi.stubEnv("MUSTER_ENDPOINT", "https://example.org/v1");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect((await invoke()).code).toBe(2);
  expect(fetch).not.toHaveBeenCalled();
});

it.each([true, false])("redacts reflected authorization in provider names (json=%s)", async json => {
  manifest(["ambiguous"], 3);
  vi.stubEnv("MUSTER_ENDPOINT", "https://example.org/v1");
  const firstKey = "synthetic.first+$";
  const secondKey = "synthetic.second+$";
  const inactiveKey = "unforwarded-control";
  vi.stubEnv("MUSTER_API_KEY", firstKey + " ");
  vi.stubEnv("OPENAI_API_KEY", inactiveKey);
  const received: Array<string | null> = [];
  const fetch = vi.fn(async (_url: string, options: RequestInit) => {
    const authorization = new Headers(options.headers).get("authorization");
    received.push(authorization);
    if (received.length === 1) {
      vi.stubEnv("MUSTER_API_KEY", secondKey);
      return reply(authorization!);
    }
    if (received.length === 2) {
      return reply(`prefix:${authorization}:suffix`, `before:${secondKey}:after`, inactiveKey);
    }
    return reply(names[0]!);
  });
  vi.stubGlobal("fetch", fetch);
  const r = await invoke(json);
  expect(received).toEqual([`Bearer ${firstKey}`, `Bearer ${secondKey}`, `Bearer ${secondKey}`]);
  expect(r.code).toBe(1);
  expect(r.stderr).toBe("");
  for (const key of [firstKey, secondKey]) expect(r.stdout).not.toContain(key);
  expect(r.stdout).not.toContain("Bearer");
  if (json) {
    expect(JSON.parse(r.stdout).queries[0].attempts).toEqual([
      { repeat: 1, outcome: { kind: "unknown_name", name: "[redacted]" } },
      { repeat: 2, outcome: { kind: "multiple_calls", names: ["prefix:[redacted]:suffix", "before:[redacted]:after", inactiveKey] } },
      { repeat: 3, outcome: { kind: "candidate", name: names[0] } },
    ]);
  } else {
    expect(r.stdout).toContain('unknown_name × 1 ("[redacted]")');
    expect(r.stdout).toContain(`multiple_calls × 1 ("prefix:[redacted]:suffix", "before:[redacted]:after", "${inactiveKey}")`);
    expect(r.stdout).toContain('"track-order" × 1');
  }
});

it("preserves declared routing labels and query text when they overlap the active key", async () => {
  const queries = manifest([names[0]!]);
  queries[0]!.id = names[0]!;
  queries[0]!.text = `Please use ${names[0]}`;
  writeFileSync(join(dir, "cases.yaml"), JSON.stringify({ version: 1, candidates: names, queries }));
  vi.stubEnv("MUSTER_ENDPOINT", "https://example.org/v1");
  vi.stubEnv("MUSTER_API_KEY", names[0]);
  vi.stubGlobal("fetch", vi.fn(async () => reply(names[0]!)));
  const r = await invoke();
  expect(r.code).toBe(0);
  const report = JSON.parse(r.stdout);
  expect(report.candidates[0].name).toBe(names[0]);
  expect(report.queries[0]).toMatchObject({ ...queries[0], correct: 3, scored: 3 });
});

it("reports the exact scheduled count at the v1 safe-integer limit", async () => {
  manifest(["none"], Number.MAX_SAFE_INTEGER);
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const r = await invoke();
  expect(r.code).toBe(2);
  expect(r.stderr).toBe("");
  expect(JSON.parse(r.stdout).totals.scheduled).toBe(Number.MAX_SAFE_INTEGER);
  manifest(["none", "none", "none"], 3_002_399_751_580_330);
  expect(JSON.parse((await invoke()).stdout).totals.scheduled).toBe(9_007_199_254_740_990);
  expect(fetch).not.toHaveBeenCalled();
});

it("rejects unsafe scheduled aggregates before configuring an endpoint", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  for (const [labels, runs] of [
    [["none", "none"], 4_503_599_627_370_496],
    [["none", "none", "none"], 3_002_399_751_580_331],
  ] as const) {
    manifest([...labels], runs);
    const r = await invoke();
    expect(r.code).toBe(2);
    expect(r.stdout).toBe("");
    expect(r.stderr).toContain("runs × queries must not exceed");
  }
  expect(fetch).not.toHaveBeenCalled();
});

it.each([
  ["missing", undefined, /could not read: ENOENT/],
  ["malformed", "queries: [", /invalid YAML/],
  ["invalid", '{"version":2}', /version must be 1/],
] as const)("reports an expected %s manifest diagnostic before dispatch", async (_defect, contents, diagnostic) => {
  if (contents !== undefined) writeFileSync(join(dir, "cases.yaml"), contents);
  vi.stubEnv("MUSTER_ENDPOINT", "https://example.org/v1");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const r = await invoke();
  expect(r.code).toBe(2);
  expect(r.stdout).toBe("");
  expect(r.stderr).toMatch(/^muster: manifest /);
  expect(r.stderr).toContain(join(dir, "cases.yaml"));
  expect(r.stderr).toMatch(diagnostic);
  expect(fetch).not.toHaveBeenCalled();
});

it("keeps output failures on the unexpected-error path", async () => {
  manifest(["none"]);
  let stderr = "";
  const code = await runCli(["skills", "compare", join(dir, "cases.yaml")], {
    out: () => { throw new Error("output fixture failure"); },
    err: value => { stderr += value; },
  });
  expect(code).toBe(2);
  expect(stderr).toBe("muster: unexpected error: output fixture failure\n");
});
