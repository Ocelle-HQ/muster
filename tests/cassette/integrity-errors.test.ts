/**
 * WP01 (FR-001) — typed `CassetteIntegrityError` on every cassette load seam.
 *
 * Covers the SC-001 rows: corrupt / version / shape / io across the three
 * load-seam families (store, memory adapter, heartbeat adapter) plus the
 * behave CLI wiring (clean exit-2 message, never "unexpected error").
 * Strict shape rejection (missing/unknown/ill-typed fields, duplicate
 * `requestHash:ordinal` pairs, malformed digest format) is NEW v2 behavior
 * and is named as such in the test titles.
 */
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CassetteIntegrityError,
  SCHEMA_VERSION,
  computeExchangeDigest,
  computeRequestHash,
  readCassetteCase,
  readCassetteSuiteIndex,
  type CassetteCaseFile,
  type CassetteExchange,
} from "../../src/core/cassette/index.js";
import { MemoryCassette } from "../../src/cli/memory-cassette.js";
import { SkillHeartbeatCassette } from "../../src/cli/skill-heartbeat-cassette.js";
import { runCli } from "../../src/cli/index.js";
import type { ChatClient } from "../../src/core/behavioral/types.js";

const MESSAGES = [{ role: "user" as const, content: "hello" }];

function validExchange(overrides: Partial<CassetteExchange> = {}): CassetteExchange {
  const exchange = {
    kind: "chat",
    requestHash: computeRequestHash({ messages: MESSAGES, opts: {} }),
    ordinal: 1,
    request: { messages: MESSAGES, opts: {} },
    response: "hi",
    provenance: { model: "m", hostname: "api.example.com" },
    ...overrides,
  } as CassetteExchange;
  // v2 requires a stamped digest on every exchange (WP02).
  exchange.exchangeDigest = computeExchangeDigest(exchange);
  return exchange;
}

function validCaseFile(exchanges: CassetteExchange[] = [validExchange()]): CassetteCaseFile {
  return { schemaVersion: SCHEMA_VERSION, caseId: "rec", exchanges };
}

/** Run `fn`, assert it threw a typed integrity error, and return it. */
function integrityError(fn: () => unknown): CassetteIntegrityError {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(CassetteIntegrityError);
    return error as CassetteIntegrityError;
  }
  throw new Error("expected a CassetteIntegrityError, nothing was thrown");
}

const memoryReplay = (dir: string) =>
  new MemoryCassette({ replay: true, cassette: dir }, ["rec"], { layer: "memory", manifest: join(dir, "manifest-unused") },
    () => { throw new Error("no live source in this test"); });

const heartbeatReplay = (dir: string) =>
  new SkillHeartbeatCassette({ replay: true, cassette: dir }, [{ id: "rec", runs: 1 }], "chat", "suite:integrity-test");

const validIndex = {
  schemaVersion: SCHEMA_VERSION,
  suiteId: "/abs/path/to/manifest.yaml",
  cases: [{ id: "rec", runs: 1 }],
  recordedAt: "2026-01-01T00:00:00.000Z",
};

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "muster-integrity-errors-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("store seam (src/core/cassette/store.ts)", () => {
  it("corrupt case file raises a typed corrupt error, never a raw SyntaxError", () => {
    writeFileSync(join(dir, "rec.json"), "{not json");
    expect(integrityError(() => readCassetteCase(dir, "rec")).reason).toBe("corrupt");
  });

  it("corrupt suite index raises a typed corrupt error", () => {
    writeFileSync(join(dir, "_suite-index.json"), "[oops");
    expect(integrityError(() => readCassetteSuiteIndex(dir)).reason).toBe("corrupt");
  });

  it("unsupported schema version raises a typed version error (self-consistency check)", () => {
    writeFileSync(join(dir, "rec.json"), JSON.stringify({ ...validCaseFile(), schemaVersion: "unsupported" }));
    const error = integrityError(() => readCassetteCase(dir, "rec"));
    expect(error.reason).toBe("version");
    expect(error.message).toContain("--record");
  });

  it("NEW strict v2 shape check: missing required fields are rejected", () => {
    writeFileSync(join(dir, "rec.json"), JSON.stringify({ schemaVersion: SCHEMA_VERSION, exchanges: [] }));
    expect(integrityError(() => readCassetteCase(dir, "rec")).reason).toBe("shape");
  });

  it("NEW strict v2 shape check: unknown fields are rejected (new v2 behavior on all seams)", () => {
    writeFileSync(join(dir, "rec.json"), JSON.stringify({ ...validCaseFile(), extra: 1 }));
    expect(integrityError(() => readCassetteCase(dir, "rec")).reason).toBe("shape");
    writeFileSync(join(dir, "rec.json"), JSON.stringify({
      ...validCaseFile(),
      exchanges: [{ ...validExchange(), unexpectedKey: true } as unknown as CassetteExchange],
    }));
    expect(integrityError(() => readCassetteCase(dir, "rec")).reason).toBe("shape");
  });

  it("NEW strict v2 shape check: malformed digest format is rejected as shape", () => {
    const withDigest = (digest: unknown) => ({
      ...validCaseFile(),
      exchanges: [{ ...validExchange(), exchangeDigest: digest } as unknown as CassetteExchange],
    });
    writeFileSync(join(dir, "rec.json"), JSON.stringify(withDigest("NOT-HEX")));
    expect(integrityError(() => readCassetteCase(dir, "rec")).reason).toBe("shape");
    writeFileSync(join(dir, "rec.json"), JSON.stringify(withDigest("a".repeat(63))));
    expect(integrityError(() => readCassetteCase(dir, "rec")).reason).toBe("shape");
  });

  it("NEW strict v2 shape check: duplicate requestHash:ordinal pairs are rejected while repeated bare ordinals still load (k-of-n)", () => {
    const duplicate = validCaseFile([validExchange(), validExchange({ ordinal: 1, response: "again" })]);
    writeFileSync(join(dir, "rec.json"), JSON.stringify(duplicate));
    expect(integrityError(() => readCassetteCase(dir, "rec")).reason).toBe("shape");

    const kOfN = validCaseFile([1, 2, 3].map(ordinal => validExchange({ ordinal, response: `r${ordinal}` })));
    writeFileSync(join(dir, "rec.json"), JSON.stringify(kOfN));
    expect(readCassetteCase(dir, "rec")?.exchanges).toHaveLength(3);
  });

  it("an untouched well-formed committed cassette loads unchanged", () => {
    const fixture = join(process.cwd(), "fixtures/cassettes/memory/recording");
    const parsed = JSON.parse(readFileSync(join(fixture, "recall-sample.json"), "utf8")) as CassetteCaseFile;
    expect(readCassetteCase(fixture, "recall-sample")).toEqual(parsed);
    const index = JSON.parse(readFileSync(join(fixture, "_suite-index.json"), "utf8"));
    expect(readCassetteSuiteIndex(fixture)).toEqual(index);
  });
});

describe("memory adapter seam (src/cli/memory-cassette.ts)", () => {
  it("corrupt case file raises a typed corrupt error", () => {
    writeFileSync(join(dir, "rec.json"), "{not json");
    expect(integrityError(() => memoryReplay(dir)).reason).toBe("corrupt");
  });

  it("corrupt suite index raises a typed corrupt error", () => {
    writeFileSync(join(dir, "rec.json"), JSON.stringify(validCaseFile()));
    writeFileSync(join(dir, "_suite-index.json"), "{not json");
    expect(integrityError(() => memoryReplay(dir)).reason).toBe("corrupt");
  });

  it("unsupported schema version raises a typed version error", () => {
    writeFileSync(join(dir, "rec.json"), JSON.stringify({ ...validCaseFile(), schemaVersion: "unsupported" }));
    expect(integrityError(() => memoryReplay(dir)).reason).toBe("version");
  });

  it("ambiguous case identity raises a typed shape error keeping the verbatim Ambiguous message", () => {
    const error = integrityError(() => new MemoryCassette(
      { record: true, cassette: dir }, ["a?", "a_"], { layer: "memory", manifest: join(dir, "manifest-unused") },
      () => { throw new Error("no live source in this test"); }));
    expect(error.reason).toBe("shape");
    expect(error.message).toContain("Ambiguous");
  });

  it("a non-ENOENT read failure (directory where the case file belongs) raises a typed io error", () => {
    mkdirSync(join(dir, "rec.json"));
    expect(integrityError(() => memoryReplay(dir)).reason).toBe("io");
  });

  it("an ill-typed recorded case count raises a typed shape error", () => {
    writeFileSync(join(dir, "rec.json"), JSON.stringify(validCaseFile()));
    writeFileSync(join(dir, "_suite-index.json"),
      JSON.stringify({ ...validIndex, cases: [{ id: "rec", runs: 0 }] }));
    expect(integrityError(() => memoryReplay(dir)).reason).toBe("shape");
  });
});

describe("heartbeat adapter seam (src/cli/skill-heartbeat-cassette.ts)", () => {
  it("corrupt case file raises a typed corrupt error", () => {
    writeFileSync(join(dir, "rec.json"), "{not json");
    expect(integrityError(() => heartbeatReplay(dir)).reason).toBe("corrupt");
  });

  it("corrupt suite index raises a typed corrupt error", () => {
    writeFileSync(join(dir, "rec.json"), JSON.stringify(validCaseFile()));
    writeFileSync(join(dir, "_suite-index.json"), "{not json");
    expect(integrityError(() => heartbeatReplay(dir)).reason).toBe("corrupt");
  });

  it("unsupported schema version raises a typed version error", () => {
    writeFileSync(join(dir, "rec.json"), JSON.stringify({ ...validCaseFile(), schemaVersion: "unsupported" }));
    expect(integrityError(() => heartbeatReplay(dir)).reason).toBe("version");
  });

  it("a non-ENOENT read failure (directory where the case file belongs) raises a typed io error", () => {
    mkdirSync(join(dir, "rec.json"));
    expect(integrityError(() => heartbeatReplay(dir)).reason).toBe("io");
  });

  it("duplicate requestHash:ordinal pairs raise a typed shape error while repeated bare ordinals still load (k-of-n)", () => {
    writeFileSync(join(dir, "rec.json"), JSON.stringify(
      validCaseFile([validExchange(), validExchange({ ordinal: 1, response: "again" })])));
    expect(integrityError(() => heartbeatReplay(dir)).reason).toBe("shape");
  });
});

describe("behave CLI wiring (top catch in src/cli/index.ts)", () => {
  it("behave run --replay with a corrupt case file exits 2 with a clean cassette message, never 'unexpected error'", async () => {
    const repoRoot = process.cwd();
    const manifest = join(repoRoot, "fixtures/cassettes/discrimination-control/manifest.yaml");
    writeFileSync(join(dir, "rigged-case.json"), "{not json");
    let stderr = "";
    const never: ChatClient = { async chat() { throw new Error("replay must never call a live client"); } };
    const code = await runCli(["behave", "run", manifest, "--cassette", dir, "--replay"], {
      out: () => {},
      err: text => { stderr += text; },
      clientFactory: () => never,
    });
    expect(code).toBe(2);
    expect(stderr).toContain("cassette");
    expect(stderr).not.toContain("unexpected error");
  });
});
