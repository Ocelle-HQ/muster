/**
 * Shared execution-source resolver (FR-018, C-005) — a single, precedence-
 * ordered answer to "is there a configured execution source, and where did
 * it come from" that wave-2 missions (#100/#101/#102) consume by passing
 * their own call-site-specific `ExecutionSourceInput`.
 *
 * This module is deliberately unwired in this mission (C-005): it ships
 * with its own unit tests and is consumed by no call site yet. The existing
 * gate-bearing checks it is designed to replace are heartbeat's
 * `runManifest`, the `sop`, `tools`, `skills` and `crosslayer` paths in
 * `src/cli/index.ts`, and crosslayer's manifest endpoint-block fallback,
 * today detected by catching and string-matching an error message; this
 * resolver replaces that with an explicit `manifestHasEndpointBlock` boolean
 * the caller supplies. All of those checks take the base URL from
 * `./endpoint-env.js`, as this module does (garrison-hq/muster#81).
 *
 * C-001: this module imports nothing from `src/adapters/` and performs no
 * I/O — it is a pure function over its input.
 */

import { resolveEndpointBaseUrl } from "./endpoint-env.js";

/**
 * Input to {@link resolveExecutionSource}. All fields are optional; a
 * caller supplies only the signals relevant to its own call site (FR-018,
 * SC-006).
 */
export interface ExecutionSourceInput {
  /**
   * The environment snapshot to read `MUSTER_ENDPOINT`/`MUSTER_BASE_URL`
   * from. Defaults to `process.env` when omitted.
   */
  env?: NodeJS.ProcessEnv;
  /**
   * `true` when the caller has a replay-configured cassette. A
   * replay-configured cassette always counts as a configured execution
   * source, regardless of any other input (FR-018 branch 1).
   */
  cassetteReplayConfigured?: boolean;
  /**
   * `true` when the caller's manifest declares an endpoint block
   * (crosslayer's signal, see `doCrossLayerNoEnvEndpoint`). Consulted only
   * after both env vars are checked and found absent (FR-018 branch 4).
   */
  manifestHasEndpointBlock?: boolean;
}

/** The source that resolved an execution source, in FR-018 precedence order. */
export type ExecutionSource = "cassette" | "env" | "manifest-endpoint-block" | "none";

/** Result of {@link resolveExecutionSource}. */
export interface ExecutionSourceResult {
  /** Whether any execution source was resolved. */
  configured: boolean;
  /** Which branch of the precedence table resolved it. */
  source: ExecutionSource;
  /**
   * `true` only when `MUSTER_BASE_URL` (the deprecated alias) is the var
   * that actually supplied the value — i.e. `MUSTER_ENDPOINT` was unset.
   * `MUSTER_ENDPOINT` always wins silently when both are set, matching
   * `skills/trigger.ts`'s `resolveEndpointBaseUrl` precedence.
   */
  usedDeprecatedAlias: boolean;
}

/**
 * Resolve whether an execution source is configured, and from where,
 * following FR-018's five-branch precedence table, evaluated in order:
 *
 * 1. `cassetteReplayConfigured === true` → always
 *    `{ configured: true, source: "cassette", usedDeprecatedAlias: false }`,
 *    regardless of any other input.
 * 2. else `env.MUSTER_ENDPOINT` non-empty →
 *    `{ configured: true, source: "env", usedDeprecatedAlias: false }`.
 * 3. else `env.MUSTER_BASE_URL` non-empty (deprecated alias) →
 *    `{ configured: true, source: "env", usedDeprecatedAlias: true }`.
 * 4. else `manifestHasEndpointBlock === true` →
 *    `{ configured: true, source: "manifest-endpoint-block", usedDeprecatedAlias: false }`.
 * 5. otherwise → `{ configured: false, source: "none", usedDeprecatedAlias: false }`.
 *
 * `env` defaults to `process.env` when omitted. Branches 2 and 3 are
 * `resolveEndpointBaseUrl`'s, so an empty string counts as unset.
 */
export function resolveExecutionSource(
  input: ExecutionSourceInput = {}
): ExecutionSourceResult {
  const { env = process.env, cassetteReplayConfigured, manifestHasEndpointBlock } = input;

  if (cassetteReplayConfigured === true) {
    return { configured: true, source: "cassette", usedDeprecatedAlias: false };
  }

  const { baseUrl, usedDeprecatedAlias } = resolveEndpointBaseUrl(env);
  if (baseUrl !== undefined) {
    return { configured: true, source: "env", usedDeprecatedAlias };
  }

  if (manifestHasEndpointBlock === true) {
    return { configured: true, source: "manifest-endpoint-block", usedDeprecatedAlias: false };
  }

  return { configured: false, source: "none", usedDeprecatedAlias: false };
}
