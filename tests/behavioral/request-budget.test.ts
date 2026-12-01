import { describe, expect, it, vi } from "vitest";
import type { AuthorizationRedactor, ToolChatClient, ToolChatResult, ToolChatResultClient } from "../../src/core/behavioral/client.js";
import type { ChatClient } from "../../src/core/behavioral/types.js";
import { budgetClient, RequestBudget, RequestBudgetExceededError } from "../../src/core/behavioral/request-budget.js";

describe("invocation request budget", () => {
  it("reserves synchronously through exactly the limit across pending dispatches", async () => {
    const budget = new RequestBudget(2);
    const promise = Promise.resolve("result");
    const send = vi.fn(() => promise);
    expect(budget.dispatch(send)).toBe(promise);
    expect(budget.dispatch(send)).toBe(promise);
    expect(() => budget.dispatch(send)).toThrow(RequestBudgetExceededError);
    expect(send).toHaveBeenCalledTimes(2);
    expect(budget.used).toBe(2);
    expect(await promise).toBe("result");
  });

  it("keeps an admitted synchronous failure and rejected provider error distinct from denial", async () => {
    const budget = new RequestBudget(2);
    const provider = new Error("request-budget-exhausted");
    const client = budgetClient({ chat: async () => { throw provider; } }, budget);
    expect(() => budget.dispatch(() => { throw provider; })).toThrow(provider);
    await expect(client.chat([], {})).rejects.toBe(provider);
    expect(provider).not.toBeInstanceOf(RequestBudgetExceededError);
    await expect(client.chat([], {})).rejects.toMatchObject({
      name: "RequestBudgetExceededError", message: "request-budget-exhausted",
    });
    expect(budget.used).toBe(2);
  });

  it("isolates invocations and preserves available client methods", async () => {
    const chat = vi.fn<ChatClient["chat"]>().mockResolvedValue("hello");
    const limited = budgetClient({ chat }, new RequestBudget(0));
    expect("chatWithTools" in limited).toBe(false);
    await expect(limited.chat([], {})).rejects.toBeInstanceOf(RequestBudgetExceededError);
    expect(chat).not.toHaveBeenCalled();
    const independent = new RequestBudget();
    const enabled = budgetClient({ chat }, independent);
    await expect(enabled.chat([], {})).resolves.toBe("hello");
    await expect(enabled.chat([], {})).resolves.toBe("hello");
    expect(independent.used).toBe(2);
  });

  it("preserves receiver, argument and response identity without charging delegated methods twice", async () => {
    const messages: Parameters<ChatClient["chat"]>[0] = [];
    const opts = { temperature: 0 };
    const tools: unknown[] = [];
    const redact: AuthorizationRedactor = () => "redacted";
    const observer = vi.fn();
    const payload = {};
    const reply: ToolChatResult = { kind: "payload", payload };
    const transport: ToolChatResultClient = {
      async chat(actual, options) {
        expect(this).toBe(transport);
        expect(actual).toBe(messages);
        expect(options).toBe(opts);
        return "reply";
      },
      async chatWithTools(actual, definitions) {
        expect(this).toBe(transport);
        expect(actual).toBe(messages);
        expect(definitions).toBe(tools);
        return payload;
      },
      async chatWithToolsResult(actual, definitions, observe) {
        expect(this).toBe(transport);
        expect(observe).toBe(observer);
        observe?.(redact);
        await this.chatWithTools(actual, definitions);
        return reply;
      },
    };
    const budget = new RequestBudget(3);
    const client = budgetClient(transport, budget);
    expect(await client.chat(messages, opts)).toBe("reply");
    expect(await client.chatWithTools(messages, tools)).toBe(payload);
    expect(await client.chatWithToolsResult(messages, tools, observer)).toBe(reply);
    expect(observer.mock.calls[0]?.[0]).toBe(redact);
    await expect(client.chatWithToolsResult(messages, tools, observer)).rejects.toBeInstanceOf(RequestBudgetExceededError);
    expect(observer).toHaveBeenCalledTimes(1);
    expect(budget.used).toBe(3);
  });

  it("shares the allowance across simple tool clients and generic senders", async () => {
    const transport: ToolChatClient = { chat: vi.fn(), chatWithTools: vi.fn().mockResolvedValue(null) };
    const budget = new RequestBudget(2);
    const client = budgetClient(transport, budget);
    expect("chatWithToolsResult" in client).toBe(false);
    expect(await client.chatWithTools([], [])).toBe(null);
    const raw = {};
    expect(budget.dispatch(() => raw)).toBe(raw);
    await expect(client.chatWithTools([], [])).rejects.toBeInstanceOf(RequestBudgetExceededError);
    expect(transport.chatWithTools).toHaveBeenCalledTimes(1);
  });

  it.each([-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects invalid allowance %s", value => {
    expect(() => new RequestBudget(value)).toThrow(RangeError);
  });
});
