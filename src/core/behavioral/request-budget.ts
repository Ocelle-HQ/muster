import type { ToolChatClient, ToolChatResultClient } from "./client.js";
import type { ChatClient } from "./types.js";

export class RequestBudgetExceededError extends Error {
  constructor() {
    super("request-budget-exhausted");
    this.name = "RequestBudgetExceededError";
  }
}

/** Share one instance among the live transports of a command invocation. */
export class RequestBudget {
  private admitted = 0;

  constructor(private readonly limit?: number) {
    if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 0)) {
      throw new RangeError("Request limit must be a nonnegative safe integer");
    }
  }

  get used(): number {
    return this.admitted;
  }

  dispatch<T>(send: () => T): T {
    if (this.limit !== undefined && this.admitted >= this.limit) {
      throw new RequestBudgetExceededError();
    }
    this.admitted++;
    return send();
  }
}

export function budgetClient(client: ToolChatResultClient, budget: RequestBudget): ToolChatResultClient;
export function budgetClient(client: ToolChatClient, budget: RequestBudget): ToolChatClient;
export function budgetClient(client: ChatClient, budget: RequestBudget): ChatClient;
export function budgetClient(
  client: ChatClient | ToolChatClient | ToolChatResultClient,
  budget: RequestBudget,
): ChatClient | ToolChatClient | ToolChatResultClient {
  const plain: ChatClient = {
    chat: async (...args) => budget.dispatch(() => client.chat(...args)),
  };
  if (!("chatWithTools" in client)) return plain;
  const toolClient: ToolChatClient = {
    ...plain,
    chatWithTools: async (...args) => budget.dispatch(() => client.chatWithTools(...args)),
  };
  if (!("chatWithToolsResult" in client)) return toolClient;
  return {
    ...toolClient,
    chatWithToolsResult: async (...args) => budget.dispatch(() => client.chatWithToolsResult(...args)),
  };
}
