/**
 * Fetch-only OpenAI-compatible chat client (C-006; charter directive 5).
 *
 * - POST `{baseUrl}/chat/completions` with `{model, messages[, temperature]}`.
 *   The temperature key is OMITTED ENTIRELY when the caller does not supply
 *   one — the provider default applies and transcripts record `"default"`
 *   (C-009).
 * - The API key is read from `process.env[endpoint.apiKeyEnv]` AT CALL TIME
 *   and never stored, logged, or echoed in errors (R6, directive 5). When the
 *   variable is absent or empty, no Authorization header is sent at all
 *   (local Ollama needs none).
 * - This module is the ONLY place in `src/core/behavioral/` that touches
 *   `process.env` or the network (a conformance test greps for this).
 *
 * Error hygiene: messages carry the endpoint HOSTNAME (never the full URL or
 * its query), the HTTP status, and a short response-body excerpt — never
 * request headers.
 *
 * Extension — chatWithTools (WP03, Option B):
 *   A generic `chatWithTools` method is exported from `makeClientWithTools`.
 *   It accepts `tools: unknown[]` (no skill-specific types — C-001 compliant).
 *   Callers cast their typed tool arrays to unknown[] at the call site; core
 *   never imports ToolDefinition or any concrete tool type. This extension
 *   adds a second factory (`makeClientWithTools`) so the original `makeClient`
 *   is unchanged and all existing callers are unaffected.
 *
 *   C-001 justification for Option B (recorded before WP03 code was written):
 *   The `chatWithTools` method signature uses `tools: unknown[]` — a completely
 *   generic parameter with no reference to any concrete tool type. The method
 *   returns `unknown` (the raw response payload) rather than a parsed type, so
 *   core has no knowledge of ToolDefinition, TriggerCase, or any skill concept.
 *   The parsing of the returned payload is done in the trigger conformance
 *   module (skill layer). Core never imports from src/skills/ or src/rfc1/.
 *   The NI-002 invariant test confirms this at every test run.
 */

import type { ChatClient, ChatMessage, EndpointConfig } from "./types.js";

/** Request timeout — generous enough for local 7B models (NFR-002 envelope). */
const TIMEOUT_MS = 120_000;

/** Max response-body characters quoted into error messages. */
const BODY_EXCERPT_CHARS = 300;

/**
 * The endpoint answered but `choices[0].message.content` was empty or
 * missing. The runner counts this as a failed run (FR-022).
 */
export class EmptyResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmptyResponseError";
  }
}

/**
 * Connection-class failure (BD-004, IC-04/FR-004): the endpoint could not be
 * reached at all (connection refused, DNS failure, timeout) — as opposed to an
 * HTTP-status failure, which keeps the plain-`Error` wording below. Typed so
 * the memory-utilization adapter can capture the error CLASS at its
 * flattening seam (the class is otherwise lost when the message string is all
 * that survives) and attribute an all-connection-class case to "no reachable
 * endpoint" instead of baseline-invalid / all-refuse wording. The message is
 * BYTE-IDENTICAL to the plain error it replaces — `chat request to ${host}
 * failed: ${reason}` — so every existing consumer and message pin sees no
 * change; classification is `instanceof` only.
 */
export class EndpointUnreachableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EndpointUnreachableError";
  }
}

/**
 * Hostname for error context — never the full URL (no path/query leakage).
 * Exported (C-004, FR-004) so the cassette module (`src/core/cassette/`)
 * reuses this exact extraction rather than adding a parallel implementation.
 */
export function hostnameOf(baseUrl: string): string {
  try {
    return new URL(baseUrl).host;
  } catch {
    // Not URL-parseable; fall back to a scheme-stripped, query-free prefix.
    return baseUrl.replace(/^[a-z+]+:\/\//i, "").split(/[/?#]/, 1)[0] ?? baseUrl;
  }
}

/** Extract `choices[0].message.content` from an OpenAI-style payload. */
function extractContent(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  const choices = (payload as Record<string, unknown>)["choices"];
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const first = choices[0];
  if (typeof first !== "object" || first === null) return null;
  const message = (first as Record<string, unknown>)["message"];
  if (typeof message !== "object" || message === null) return null;
  const content = (message as Record<string, unknown>)["content"];
  return typeof content === "string" ? content : null;
}

/**
 * Build a ChatClient for one OpenAI-compatible endpoint. Pure construction —
 * no env read, no network until `chat` is invoked.
 */
/** Strip trailing slashes without a regex to avoid super-linear backtracking. */
function stripTrailingSlashes(s: string): string {
  let end = s.length;
  while (end > 0 && s[end - 1] === "/") {
    end--;
  }
  return end === s.length ? s : s.slice(0, end);
}

/**
 * A minimal extension of ChatClient that also supports tool-calling.
 *
 * The `tools` parameter is `unknown[]` so this interface carries no
 * adapter-specific knowledge (C-001 compliant). Callers cast their typed
 * tool arrays to `unknown[]` at the call site; core never imports adapter types.
 *
 * `chatWithTools` returns `unknown` — the raw JSON-parsed response payload.
 * Callers extract what they need (e.g., `choices[0].message.tool_calls`).
 *
 * Errors: network failure, non-2xx status, or non-JSON response all throw.
 * An errored run counts as a failed run in the adapter's accounting (FR-011).
 */
export interface ToolChatClient extends ChatClient {
  chatWithTools(
    messages: ChatMessage[],
    tools: unknown[]
  ): Promise<unknown>;
}

export type ToolChatResult =
  | { kind: "payload"; payload: unknown }
  | { kind: "invalid_json" }
  | { kind: "endpoint_error" };

export type AuthorizationRedactor = (value: string) => string;

export interface ToolChatResultClient extends ToolChatClient {
  /** Optionally receive a redactor for the authorization material used by this request. */
  chatWithToolsResult(
    messages: ChatMessage[],
    tools: unknown[],
    observeRedactor?: (redact: AuthorizationRedactor) => void
  ): Promise<ToolChatResult>;
}

function isHttpPadding(character: string): boolean {
  return character === " " || character === "\t";
}

function trimHttpPadding(value: string, trimLeading = false): string {
  let start = 0;
  let end = value.length;
  while (end > start && isHttpPadding(value.charAt(end - 1))) end--;
  if (trimLeading) {
    while (start < end && isHttpPadding(value.charAt(start))) start++;
  }
  return value.slice(start, end);
}

function makeAuthorizationRedactor(apiKey: string, authorization: string): AuthorizationRedactor {
  // Fetch trims trailing HTTP whitespace from the header value.
  const wireAuthorization = trimHttpPadding(authorization);
  const wireKey = trimHttpPadding(apiKey, true);
  const literals = [authorization, wireAuthorization, apiKey, wireKey].filter(Boolean);
  const pattern = literals.map(value => value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")).join("|");
  const sensitive = new RegExp(pattern, "gu");
  return value => value.replace(sensitive, "[redacted]");
}

/**
 * Build a ChatClient+ToolChatClient for one OpenAI-compatible endpoint.
 *
 * This is an Option B extension of `makeClient` (WP03): the added
 * `chatWithTools` method uses only generic types so core stays adapter-agnostic.
 *
 * C-001: no adapter types imported here; `tools: unknown[]` keeps this generic.
 */
export function makeClientWithTools(endpoint: EndpointConfig): ToolChatResultClient {
  const base = makeClient(endpoint);
  const url = `${stripTrailingSlashes(endpoint.baseUrl)}/chat/completions`;
  const host = hostnameOf(endpoint.baseUrl);

  function dispatch(
    messages: ChatMessage[],
    tools: unknown[],
    observeRedactor?: (redact: AuthorizationRedactor) => void
  ): Promise<Response> {
    const headers: Record<string, string> = {
      "content-type": "application/json",
    };
    const apiKey = process.env[endpoint.apiKeyEnv];
    if (apiKey !== undefined && apiKey !== "") {
      headers["authorization"] = `Bearer ${apiKey}`;
      observeRedactor?.(makeAuthorizationRedactor(apiKey, headers["authorization"]));
    }

    const body = JSON.stringify({
      model: endpoint.model,
      messages,
      tools,
      tool_choice: "auto",
    });

    return fetch(url, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }

  return {
    ...base,
    async chatWithToolsResult(messages, tools, observeRedactor) {
      let text: string;
      try {
        const response = await dispatch(messages, tools, observeRedactor);
        if (!response.ok) {
          await response.body?.cancel();
          return { kind: "endpoint_error" };
        }
        text = await response.text();
      } catch {
        return { kind: "endpoint_error" };
      }

      try {
        return { kind: "payload", payload: JSON.parse(text) };
      } catch {
        return { kind: "invalid_json" };
      }
    },
    async chatWithTools(messages, tools) {
      let response: Response;
      try {
        response = await dispatch(messages, tools);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`tool-call request to ${host} failed: ${reason}`);
      }

      if (!response.ok) {
        let excerpt = "";
        try {
          excerpt = (await response.text()).slice(0, BODY_EXCERPT_CHARS);
        } catch {
          // Body unreadable — status alone will have to do.
        }
        throw new Error(
          `tool-call request to ${host} failed: HTTP ${response.status}` +
            (excerpt.length > 0 ? ` — ${excerpt}` : "")
        );
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error(
          `tool-call response from ${host} is not valid JSON (counts as errored run, FR-011)`
        );
      }

      return payload;
    },
  };
}

export function makeClient(endpoint: EndpointConfig): ChatClient {
  const url = `${stripTrailingSlashes(endpoint.baseUrl)}/chat/completions`;
  const host = hostnameOf(endpoint.baseUrl);

  return {
    async chat(
      messages: ChatMessage[],
      opts: { temperature?: number }
    ): Promise<string> {
      const headers: Record<string, string> = {
        "content-type": "application/json",
      };
      // Key read at call time, used once, never logged (directive 5).
      const apiKey = process.env[endpoint.apiKeyEnv];
      if (apiKey !== undefined && apiKey !== "") {
        headers["authorization"] = `Bearer ${apiKey}`;
      }

      const body = JSON.stringify({
        model: endpoint.model,
        messages,
        // C-009: spread adds the key ONLY when a temperature was supplied.
        ...(opts.temperature !== undefined && { temperature: opts.temperature }),
      });

      let response: Response;
      try {
        response = await fetch(url, {
          method: "POST",
          headers,
          body,
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        // Hostname only — never the full URL, never headers.
        throw new EndpointUnreachableError(`chat request to ${host} failed: ${reason}`);
      }

      if (!response.ok) {
        let excerpt = "";
        try {
          excerpt = (await response.text()).slice(0, BODY_EXCERPT_CHARS);
        } catch {
          // Body unreadable — status alone will have to do.
        }
        throw new Error(
          `chat request to ${host} failed: HTTP ${response.status}` +
            (excerpt.length > 0 ? ` — ${excerpt}` : "")
        );
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new EmptyResponseError(
          `chat response from ${host} is not JSON (counts as a failed run, FR-022)`
        );
      }

      const content = extractContent(payload);
      if (content === null || content.length === 0) {
        throw new EmptyResponseError(
          `chat response from ${host} has empty or missing ` +
            "choices[0].message.content (counts as a failed run, FR-022)"
        );
      }
      return content;
    },
  };
}
