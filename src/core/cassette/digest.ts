/**
 * Exchange digests (FR-002, contracts/cassette-v2.md §exchangeDigest):
 * `exchangeDigest = sha256_hex(canonicalJson(exchange \ {durationMs, exchangeDigest}))`
 * — BOTH keys excluded, which is what makes the formula well-defined at
 * verify time: the parsed exchange already carries `exchangeDigest`, so the
 * recomputation must drop it (or every load self-mismatches). C-003: reuses
 * the existing `canonicalJson` verbatim — no second canonicalization.
 */

import { createHash } from "node:crypto";
import { canonicalJson } from "../canonical-json.js";
import { CassetteIntegrityError } from "./errors.js";
import type { CassetteExchange } from "./types.js";

const DIGEST_FORMAT = /^[0-9a-f]{64}$/;

/** True when `value` is a 64-char lowercase-hex digest string. */
export function isExchangeDigestFormatValid(value: unknown): value is string {
  return typeof value === "string" && DIGEST_FORMAT.test(value);
}

/**
 * The hex sha256 of `canonicalJson(exchange)` with `durationMs` and
 * `exchangeDigest` removed (BD-5: covers the whole recorded exchange —
 * response, request content, provenance — while wall-clock timing stays out,
 * NFR-001). A pure function of the recorded exchange; stamping with it is
 * idempotent because the digest excludes its own field.
 */
export function computeExchangeDigest(exchange: CassetteExchange): string {
  const content: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(exchange)) {
    if (key === "durationMs" || key === "exchangeDigest") continue;
    content[key] = value;
  }
  return createHash("sha256").update(canonicalJson(content), "utf8").digest("hex");
}

/**
 * Verify a stamped exchange's `exchangeDigest` against the recomputed
 * formula; a valid-hex mismatch raises the typed `digest` error naming case
 * and exchange (FR-003). Precondition (contract format routing): the caller
 * has already routed a missing or malformed `exchangeDigest` to a `shape`
 * error — this function only compares valid hex.
 */
export function verifyExchangeDigest(exchange: CassetteExchange, context: { caseId: string; index: number }): void {
  if (computeExchangeDigest(exchange) !== exchange.exchangeDigest) {
    throw new CassetteIntegrityError(
      "digest",
      `cassette exchange digest mismatch in case "${context.caseId}": exchange ${context.index} ` +
        `(kind=${exchange.kind}, requestHash=${exchange.requestHash}, ordinal=${exchange.ordinal}) ` +
        `does not match its recorded exchangeDigest`,
      context.caseId
    );
  }
}