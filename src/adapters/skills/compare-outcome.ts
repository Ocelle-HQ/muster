import type { ToolChatResult } from "../../core/behavioral/client.js";

export type CompareOutcome =
  | { kind: "candidate"; name: string }
  | { kind: "none" }
  | { kind: "unknown_name"; name: string }
  | { kind: "multiple_calls"; names: string[] }
  | { kind: "malformed_reply" }
  | { kind: "endpoint_error" };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function observedName(call: unknown): string | undefined {
  if (!record(call) || !record(call.function)) return undefined;
  const name = call.function.name;
  return typeof name === "string" && name.trim() !== "" ? name : undefined;
}

export function classifyCompareOutcome(result: ToolChatResult, offeredNames: readonly string[]): CompareOutcome {
  if (result.kind === "endpoint_error") return result;
  const malformed = { kind: "malformed_reply" } as const;
  if (result.kind === "invalid_json") return malformed;

  const payload = result.payload;
  if (!record(payload) || !Array.isArray(payload.choices) || payload.choices.length !== 1) return malformed;
  const choice: unknown = payload.choices[0];
  if (!record(choice) || !record(choice.message)) return malformed;
  const message = choice.message;
  if (message.role !== "assistant" || message.refusal != null || "function_call" in message) return malformed;

  const calls = message.tool_calls ?? [];
  if (!Array.isArray(calls)) return malformed;
  const expectedFinish = calls.length > 0 ? "tool_calls" : "stop";
  if ("finish_reason" in choice && choice.finish_reason !== expectedFinish) return malformed;

  if (calls.length === 0) {
    return typeof message.content === "string" && message.content.trim() !== "" ? { kind: "none" } : malformed;
  }
  if (calls.length > 1) {
    const names = calls.map(observedName).filter(name => name !== undefined);
    return { kind: "multiple_calls", names };
  }
  const call: unknown = calls[0];
  const name = observedName(call);
  if (!record(call) || call.type !== "function" || name === undefined) return malformed;
  return offeredNames.includes(name) ? { kind: "candidate", name } : { kind: "unknown_name", name };
}
