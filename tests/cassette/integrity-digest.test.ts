/**
 * WP02 (FR-002/003/005) — exchange digests: stamped at the writer choke
 * points, verified at case load on all three seam families.
 *
 * Red-first note: the tamper cases below failed on the pre-change tree —
 * a 1-of-3 response tamper passed silently (the demonstrated dangerous
 * window). To demonstrate that window BEFORE the digest API existed, this
 * file constructs valid stamped cases with the normative formula
 * (contracts/cassette-v2.md §exchangeDigest) computed locally over the
 * existing `canonicalJson` (C-003) — the same computation the production
 * `computeExchangeDigest` must agree with (the durationMs-only positive
 * control catches any stamp/verify asymmetry).
 *
 * Tamper discipline (T013): every tamper is a content edit of `response`
 * that keeps the file JSON-valid and type-preserving (string → string;
 * object → object with a string field), never a format-breaking edit.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CassetteIntegrityError,
  SCHEMA_VERSION,
  computeRequestHash,
  readCassetteCase,
  type CassetteExchange,
} from "../../src/core/cassette/index.js";
import { MemoryCassette } from "../../src/cli/memory-cassette.js";
import { SkillHeartbeatCassette } from "../../src/cli/skill-heartbeat-cassette.js";
import { canonicalJson } from "../../src/core/canonical-json.js";

const MESSAGES = [{ role: "user" as const, content: "hello" }];
const TOOLS: unknown[] = [{ type: "function", function: { name: "lookup" } }];

/** sha256_hex(canonicalJson(exchange \ {durationMs, exchangeDigest})) —
 *  the normative digest formula, computed over the existing canonicalJson. */
function digestOf(exchange: CassetteExchange): string {
  const content: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(exchange)) {
    if (key === "durationMs" || key === "exchangeDigest") continue;
    content[key] = value;
  }
  return createHash("sha256").update(canonicalJson(content), "utf8").digest("hex");
}

function chatExchange(overrides: Record<string, unknown> = {}): CassetteExchange {
  const base = {
    kind: "chat",
    requestHash: computeRequestHash({ messages: MESSAGES, opts: {} }),
    ordinal: 1,
    request: { messages: MESSAGES, opts: {} },
    response: "hi",
    provenance: { model: "m", hostname: "api.example.com" },
    ...overrides,
  };
  return { ...base, exchangeDigest: digestOf(base as CassetteExchange) } as CassetteExchange;
}

function toolExchange(overrides: Record<string, unknown> = {}): CassetteExchange {
  const base = {
    kind: "chatWithTools",
    requestHash: computeRequestHash({ messages: MESSAGES, tools: TOOLS }),
    ordinal: 1,
    request: { messages: MESSAGES, tools: TOOLS },
    response: { answer: "original" },
    provenance: { model: "m", hostname: "api.example.com" },
    ...overrides,
  };
  return { ...base, exchangeDigest: digestOf(base as CassetteExchange) } as CassetteExchange;
}

/** k-of-n case: three exchanges, one request key, ordinals 1..3. */
function kOfNCase(): CassetteExchange[] {
  return [1, 2, 3].map(ordinal => chatExchange({ ordinal, response: `response-${ordinal}` }));
}

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "muster-integrity-digest-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function writeCase(exchanges: CassetteExchange[], schemaVersion: string = SCHEMA_VERSION): string {
  const raw = canonicalJson({ schemaVersion, caseId: "rec", exchanges });
  writeFileSync(join(dir, "rec.json"), raw);
  return raw;
}

/** Content-edit `response` at `index`, keeping the file JSON-valid and
 *  type-preserving; returns the tampered raw bytes. */
function tamperResponse(raw: string, index: number): string {
  const parsed = JSON.parse(raw) as { exchanges: { response: unknown }[] };
  const response = parsed.exchanges[index]!.response;
  parsed.exchanges[index]!.response =
    typeof response === "string" ? response + " tampered" : { ...(response as object), answer: "tampered" };
  return JSON.stringify(parsed);
}

/** Run `fn`, assert it threw a typed integrity error, and return it. On the
 *  pre-change tree the tamper cases fail here with "nothing was thrown" —
 *  the demonstrated silent-pass window. */
function integrityError(fn: () => unknown): CassetteIntegrityError {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(CassetteIntegrityError);
    return error as CassetteIntegrityError;
  }
  throw new Error("expected a CassetteIntegrityError, nothing was thrown");
}

const storeLoad = () => readCassetteCase(dir, "rec");
const memoryLoad = () =>
  new MemoryCassette({ replay: true, cassette: dir }, ["rec"], { layer: "memory", manifest: join(dir, "manifest-unused") },
    () => { throw new Error("no live source in this test"); });
const heartbeatLoad = (kind: CassetteExchange["kind"] = "chat") =>
  new SkillHeartbeatCassette({ replay: true, cassette: dir }, [{ id: "rec", runs: 1 }], kind, "suite:integrity-digest");

describe("store seam (src/core/cassette/store.ts)", () => {
  it("1-of-3 response tamper fails with a typed digest error naming case and exchange (was: silent pass)", () => {
    const raw = writeCase(kOfNCase());
    writeFileSync(join(dir, "rec.json"), tamperResponse(raw, 1));
    const error = integrityError(storeLoad);
    expect(error.reason).toBe("digest");
    expect(error.caseId).toBe("rec");
    expect(error.message).toContain('case "rec"');
    expect(error.message).toContain("exchange 1");
  });

  it("all-tamper fails the same typed way", () => {
    const raw = writeCase(kOfNCase());
    writeFileSync(join(dir, "rec.json"), [0, 1, 2].reduce((acc, index) => tamperResponse(acc, index), raw));
    expect(integrityError(storeLoad).reason).toBe("digest");
  });

  it("chatWithTools response tamper fails with the same typed digest error", () => {
    const raw = writeCase([toolExchange()]);
    writeFileSync(join(dir, "rec.json"), tamperResponse(raw, 0));
    expect(integrityError(storeLoad).reason).toBe("digest");
  });

  it("a durationMs-only edit does not fail (BD-5/NFR-001 positive control)", () => {
    const raw = writeCase(kOfNCase());
    const parsed = JSON.parse(raw) as { exchanges: { durationMs?: number }[] };
    parsed.exchanges[1]!.durationMs = 987;
    writeFileSync(join(dir, "rec.json"), JSON.stringify(parsed));
    const loaded = storeLoad();
    expect(loaded?.exchanges).toHaveLength(3);
    expect(loaded?.exchanges[1]?.response).toBe("response-2");
  });

  it("a v2 case missing exchangeDigest is rejected as shape", () => {
    const unstamped = kOfNCase().map(({ exchangeDigest: _drop, ...rest }) => rest);
    writeCase(unstamped as CassetteExchange[]);
    expect(integrityError(storeLoad).reason).toBe("shape");
  });

  it("a v1 cassette is rejected with the typed predates-digest-support version message", () => {
    writeCase(kOfNCase(), "1");
    const error = integrityError(storeLoad);
    expect(error.reason).toBe("version");
    expect(error.message).toContain("predates digest support");
    expect(error.message).toContain("--record");
  });

  it("an untouched stamped case loads unchanged", () => {
    const raw = writeCase(kOfNCase());
    expect(storeLoad()).toEqual(JSON.parse(raw));
  });
});

describe("memory adapter seam (src/cli/memory-cassette.ts)", () => {
  it("1-of-3 response tamper fails with a typed digest error", () => {
    const raw = writeCase(kOfNCase());
    writeFileSync(join(dir, "rec.json"), tamperResponse(raw, 1));
    const error = integrityError(memoryLoad);
    expect(error.reason).toBe("digest");
    expect(error.caseId).toBe("rec");
    expect(error.message).toContain('case "rec"');
    expect(error.message).toContain("exchange 1");
  });

  it("a durationMs-only edit does not fail (positive control)", () => {
    const raw = writeCase(kOfNCase());
    const parsed = JSON.parse(raw) as { exchanges: { durationMs?: number }[] };
    parsed.exchanges[1]!.durationMs = 987;
    writeFileSync(join(dir, "rec.json"), JSON.stringify(parsed));
    expect(memoryLoad()).toBeDefined();
  });

  it("a v2 case missing exchangeDigest is rejected as shape", () => {
    const unstamped = kOfNCase().map(({ exchangeDigest: _drop, ...rest }) => rest);
    writeCase(unstamped as CassetteExchange[]);
    expect(integrityError(memoryLoad).reason).toBe("shape");
  });

  it("an untouched stamped case replays the recorded responses unchanged", async () => {
    writeCase(kOfNCase());
    const session = memoryLoad().start("rec", 3);
    for (const expected of ["response-1", "response-2", "response-3"]) {
      await expect(session.client.chat(MESSAGES, {})).resolves.toBe(expected);
    }
  });
});

describe("heartbeat adapter seam (src/cli/skill-heartbeat-cassette.ts)", () => {
  it("1-of-3 response tamper fails with a typed digest error", () => {
    const raw = writeCase(kOfNCase());
    writeFileSync(join(dir, "rec.json"), tamperResponse(raw, 1));
    const error = integrityError(() => heartbeatLoad());
    expect(error.reason).toBe("digest");
    expect(error.message).toContain('case "rec"');
    expect(error.message).toContain("exchange 1");
  });

  it("chatWithTools response tamper fails with the same typed digest error", () => {
    const raw = writeCase([toolExchange()]);
    writeFileSync(join(dir, "rec.json"), tamperResponse(raw, 0));
    expect(integrityError(() => heartbeatLoad("chatWithTools")).reason).toBe("digest");
  });

  it("a durationMs-only edit does not fail (positive control)", () => {
    const raw = writeCase(kOfNCase());
    const parsed = JSON.parse(raw) as { exchanges: { durationMs?: number }[] };
    parsed.exchanges[1]!.durationMs = 987;
    writeFileSync(join(dir, "rec.json"), JSON.stringify(parsed));
    expect(heartbeatLoad()).toBeDefined();
  });

  it("a v2 case missing exchangeDigest is rejected as shape", () => {
    const unstamped = kOfNCase().map(({ exchangeDigest: _drop, ...rest }) => rest);
    writeCase(unstamped as CassetteExchange[]);
    expect(integrityError(() => heartbeatLoad()).reason).toBe("shape");
  });
});