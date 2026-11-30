import { afterEach, expect, it, vi } from "vitest";
import { makeClientWithTools } from "../../src/core/behavioral/client.js";

import { classifyCompareOutcome } from "../../src/adapters/skills/compare-outcome.js";

const client = makeClientWithTools({
  baseUrl: "https://example.test/v1",
  model: "model",
  apiKeyEnv: "MUSTER_COMPARE_TEST_KEY",
});
const broken = () => new Response(new ReadableStream({
  start(controller) { controller.error(new Error("body sentinel")); },
}));
const timeout = () => new DOMException("timeout sentinel", "TimeoutError");
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("preserves legacy JSON, HTTP and dispatch diagnostics", async () => {
  const dispatch = vi.fn().mockResolvedValueOnce(broken()).mockResolvedValueOnce(new Response("{"))
    .mockResolvedValueOnce(new Response("provider sentinel", { status: 503 })).mockRejectedValueOnce(timeout());
  vi.stubGlobal("fetch", dispatch);
  for (const diagnostic of ["not valid JSON", "not valid JSON", "HTTP 503 — provider sentinel", "timeout sentinel"]) {
    await expect(client.chatWithTools([], [])).rejects.toThrow(diagnostic);
  }
  expect(dispatch).toHaveBeenCalledTimes(4);
});

it("supplies an opaque request-local redactor to comparison consumers", async () => {
  const key = "wire-fixture.+";
  vi.stubEnv("MUSTER_COMPARE_TEST_KEY", key);
  vi.stubGlobal("fetch", vi.fn(async (_url: string, options: RequestInit) => {
    expect(new Headers(options.headers).get("authorization")).toBe(`Bearer ${key}`);
    vi.stubEnv("MUSTER_COMPARE_TEST_KEY", "rotated-fixture");
    return Response.json({ choices: [] });
  }));
  const observe = vi.fn<(redact: unknown) => void>();
  expect(await client.chatWithToolsResult([], [], observe)).toEqual({ kind: "payload", payload: { choices: [] } });
  expect(observe).toHaveBeenCalledExactlyOnceWith(expect.any(Function));
  const redact = observe.mock.calls[0]![0] as (value: string) => string;
  expect(redact(`prefix:Bearer ${key}:suffix ${key}`)).toBe("prefix:[redacted]:suffix [redacted]");
  expect(redact("rotated-fixture ordinary-name")).toBe("rotated-fixture ordinary-name");
});

it("distinguishes a broken stream from fully read invalid JSON without leaking provider text", async () => {
  const dispatch = vi.fn().mockResolvedValueOnce(broken()).mockResolvedValueOnce(new Response("{"))
    .mockResolvedValueOnce(new Response("provider sentinel", { status: 503 })).mockRejectedValueOnce(timeout())
    .mockResolvedValueOnce(Response.json({ choices: [] }));
  vi.stubGlobal("fetch", dispatch);
  for (const result of [
    { kind: "endpoint_error" },
    { kind: "invalid_json" },
    { kind: "endpoint_error" },
    { kind: "endpoint_error" },
    { kind: "payload", payload: { choices: [] } },
  ]) {
    expect(await client.chatWithToolsResult([], [])).toEqual(result);
  }
  expect(dispatch).toHaveBeenCalledTimes(5);
});


const tool = (name: string) => ({ type: "function", function: { name } });
const reply = (fields: Record<string, unknown>, finish: Record<string, unknown> = {}) => ({
  choices: [{ message: { role: "assistant", ...fields }, ...finish }],
});
const classify = (payload: unknown) => classifyCompareOutcome({ kind: "payload", payload }, ["track"]);
const multi = [tool("track"), {}, tool("other")];

it.each([
  [reply({ content: "No tools" }), { kind: "none" }],
  [reply({ content: "No tools", tool_calls: null }), { kind: "none" }],
  [reply({ content: "Text", tool_calls: [] }, { finish_reason: "stop" }), { kind: "none" }],
  [reply({ tool_calls: [tool("track")] }), { kind: "candidate", name: "track" }],
  [reply({ tool_calls: [tool(" track ")] }), { kind: "unknown_name", name: " track " }],
  [reply({ tool_calls: multi }, { finish_reason: "tool_calls" }), { kind: "multiple_calls", names: ["track", "other"] }],
])("classifies completed reply %#", (payload, expected) => {
  expect(classify(payload)).toEqual(expected);
});

it.each([
  null, [], {}, { choices: null }, { choices: [] }, { choices: [null] },
  { choices: [{ message: null }] }, { choices: [{}, {}] },
  reply({ role: "user", content: "text" }), reply({ content: "  " }), reply({}),
  reply({ tool_calls: {} }), reply({ tool_calls: [null] }), reply({ tool_calls: [tool(" ")] }),
  reply({ tool_calls: [{ function: { name: "track" } }] }),
  reply({ content: "text", function_call: null }), reply({ tool_calls: multi, refusal: "no" }),
  reply({ tool_calls: multi }, { finish_reason: "length" }),
  reply({ tool_calls: multi }, { finish_reason: null }),
  reply({ tool_calls: multi }, { finish_reason: "stop" }),
  reply({ content: "text" }, { finish_reason: "tool_calls" }),
  reply({ content: "text" }, { finish_reason: "content_filter" }),
].map(payload => [payload] as const))("rejects malformed reply %#", (payload) => {
  expect(classify(payload)).toEqual({ kind: "malformed_reply" });
});

it("maps transport stages to report outcomes", () => {
  expect(classifyCompareOutcome({ kind: "endpoint_error" }, [])).toEqual({ kind: "endpoint_error" });
  expect(classifyCompareOutcome({ kind: "invalid_json" }, [])).toEqual({ kind: "malformed_reply" });
});
