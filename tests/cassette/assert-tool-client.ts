import type { ToolChatClient } from "../../src/core/behavioral/client.js";
import type { ChatClient } from "../../src/core/behavioral/types.js";

export function assertToolClient(client: ChatClient): asserts client is ToolChatClient {
  if (!("chatWithTools" in client) || typeof client.chatWithTools !== "function") {
    throw new Error("expected the cassette client to provide chatWithTools");
  }
}
