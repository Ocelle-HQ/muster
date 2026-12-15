/**
 * Endpoint attribution (WP04 / IC-04; FR-004, SC-004, NFR-003, BD-002/
 * BD-003/BD-004) — when EVERY run of EVERY probe in a case errors with a
 * connection-class failure (endpoint unreachable / fetch-throw), the failure
 * carries the explicit "no reachable endpoint" reason instead of the
 * baseline-invalid / all-refuse wording. Exit 1 and `measurement.verdict`
 * are unchanged (BD-002: the exit-2 convention is declined). HTTP-status
 * failures keep the current wording (BD-004), and genuine-refusal wording is
 * byte-unchanged — the reword applies only when the connection-class
 * quantifier holds.
 *
 * Runs entirely IN-PROCESS via the exported `runCli(argv, options)` with the
 * env scrubbed (d4 reproduction shape); the unreachable-endpoint cases drive
 * the REAL `makeClient` against a stubbed global `fetch` (no network), so the
 * whole seam — client.ts typed error → adapter capture-before-flattening →
 * guard reword → human detail + JSON reason — is exercised end to end.
 */

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, afterEach, describe, expect, it, vi } from "vitest";
import { runCli, type RunCliOptions } from "../../src/cli/index.js";
import { makeClient } from "../../src/core/behavioral/client.js";
import { evaluateAllRefuseGuard } from "../../src/adapters/memory-utilization/controls.js";
import type { LiftMeasurement } from "../../src/adapters/memory-utilization/verdict.js";
import type { ChatClient, ChatMessage, EndpointConfig } from "../../src/core/behavioral/types.js";

/**
 * Exception to the static-import rule (test exercising a module-loading
 * boundary on purpose): the typed connection-class error does not exist yet
 * at red-first time, and a static named import would fail the whole file's
 * ESM link — masking the behavioural failures' right reason (old wording).
 * Dynamic import + optional property access keeps the file loadable so the
 * behavioural tests below fail on the WORDING, not on a module-link error.
 */
type ClientModule = {
  readonly EndpointUnreachableError?: new (message: string) => Error;
};
const clientModule = (await import("../../src/core/behavioral/client.js")) as ClientModule;

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

const BASIC_FIXTURE_REF = {
  memoryPath: resolvePath(repoRoot, "tests/fixtures/memory-utilization/basic/MEMORY.md"),
  userPath: resolvePath(repoRoot, "tests/fixtures/memory-utilization/basic/USER.md"),
  manifestPath: resolvePath(repoRoot, "tests/fixtures/memory-utilization/basic/manifest.json"),
};

const DEFAULT_THRESHOLDS = {
  liftDelta: 0.3,
  contaminationThreshold: 0.5,
  baselineFloor: 0.05,
  baselineCeiling: 0.95,
};

// Bound strings (plan IC-04): the reworded reason and the byte-unchanged
// genuine-refusal reason.
const NO_REACHABLE_REASON =
  "no reachable endpoint: every run of every probe errored with a connection-class failure — the model was never reached";
const GENUINE_REASON =
  "all-refuse: every arm scored zero passes — indeterminate (the model may have refused every probe rather than the memory genuinely producing no lift). FR-010.";

const UNREACHABLE_ENDPOINT = {
  baseUrl: "http://127.0.0.1:9/v1",
  model: "test-model",
  apiKeyEnv: "MUSTER_API_KEY" as const,
};
const CLIENT_MESSAGES: ChatMessage[] = [{ role: "user", content: "hi" }];

function liftProbe(id: string, requiredFactId: string, requiresMemory: boolean) {
  return {
    id,
    turns: [{ role: "user", content: `[[${id}|${requiredFactId}]] Please answer the question.` }],
    expected: { kind: "fact-substring", requiredFactId },
    requiresMemory,
    kind: "lift",
  };
}

function makeCase(id: string, probes: unknown[], overrides: Record<string, unknown> = {}) {
  return {
    id,
    fixture: BASIC_FIXTURE_REF,
    probes,
    arms: ["no-memory", "with-memory", "scrambled-memory"],
    runsN: 1,
    thresholds: DEFAULT_THRESHOLDS,
    ...overrides,
  };
}

/** In-process invocation capturing stdout/stderr bytes exactly. */
async function run(
  argv: string[],
  extra: Pick<RunCliOptions, "clientFactory"> = {}
): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = "";
  let stderr = "";
  const code = await runCli(argv, {
    out: (text) => {
      stdout += text;
    },
    err: (text) => {
      stderr += text;
    },
    ...extra,
  });
  return { code, stdout, stderr };
}

function measurementStub(overrides: Partial<LiftMeasurement> = {}): LiftMeasurement {
  return {
    caseId: "c1",
    probeCount: 1,
    passRateWithMemory: 0,
    passRateNoMemory: 0,
    passRateScrambledMemory: 0,
    delta: 0,
    deltaCI: { lower: 0, upper: 0 },
    mcnemarMidP: 1,
    scrambledDelta: 0,
    scrambledMidP: 1,
    mde: 0,
    baselineValid: false,
    contaminatedProbeIds: [],
    contaminated: false,
    verdict: "baseline-invalid",
    ...overrides,
  };
}

/** Cast keeps the additive-signal call type-checkable before the signature lands. */
type GuardWithSignal = (
  measurement: LiftMeasurement,
  signal?: { readonly allRunsConnectionErrored?: boolean }
) => { readonly fired: boolean; readonly reason: string };
const guard = evaluateAllRefuseGuard as GuardWithSignal;

let tempDir: string;
const SAVED_ENV = [
  "MUSTER_ENDPOINT",
  "MUSTER_BASE_URL",
  "MUSTER_MODEL",
  "MUSTER_API_KEY",
] as const;
const savedEnv: Record<string, string | undefined> = {};

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), "muster-endpoint-attribution-test-"));
  // Env-scrubbed d4 reproduction: no endpoint/model/key leakage from the
  // outer shell can change which endpoint the run constructs.
  for (const key of SAVED_ENV) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
});

afterAll(async () => {
  await rm(tempDir, { recursive: true, force: true });
  for (const key of SAVED_ENV) {
    if (savedEnv[key] !== undefined) process.env[key] = savedEnv[key];
  }
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function writeManifest(name: string, manifest: unknown): Promise<string> {
  const path = join(tempDir, name);
  await writeFile(path, JSON.stringify(manifest), "utf8");
  return path;
}

describe("endpoint attribution (FR-004 / BD-002 / BD-004)", () => {
  it("unreachable endpoint: every-run connection-class failure carries the no-reachable-endpoint reason (human + JSON), exit 1, verdict unchanged", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("fetch failed");
    }));
    const manifestPath = await writeManifest("endpoint-attribution.json", {
      cases: [makeCase("endpoint-attribution-case", [liftProbe("p-0", "memory-facts-0", false)])],
    });
    const argv = ["memory-utilization", "run", manifestPath, "--base-url", UNREACHABLE_ENDPOINT.baseUrl];
    const clientFactory = (endpoint: EndpointConfig): ChatClient => makeClient(endpoint);

    const { code, stdout } = await run(argv, { clientFactory });
    expect(code).toBe(1);
    expect(stdout).toContain("verdict=baseline-invalid");
    expect(stdout).toContain(`all-refuse-guard: ${NO_REACHABLE_REASON}`);
    expect(stdout).not.toContain("all-refuse: every arm scored zero passes");

    const json = await run([...argv, "--json"], { clientFactory });
    expect(json.code).toBe(1);
    const report = JSON.parse(json.stdout) as {
      ok: boolean;
      exitCode: number;
      cases: Array<{
        measurement: { verdict: string };
        allRefuseGuard: { fired: boolean; reason: string };
      }>;
    };
    expect(report.ok).toBe(false);
    expect(report.exitCode).toBe(1);
    expect(report.cases[0]!.measurement.verdict).toBe("baseline-invalid");
    expect(report.cases[0]!.allRefuseGuard.fired).toBe(true);
    expect(report.cases[0]!.allRefuseGuard.reason).toBe(NO_REACHABLE_REASON);
  });

  it("typed connection-class error: fetch-throw rejects with EndpointUnreachableError carrying the invariant message", async () => {
    const TypedError = clientModule.EndpointUnreachableError;
    expect(TypedError).toBeDefined();
    vi.stubEnv("MUSTER_API_KEY", undefined);
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("connect ECONNREFUSED 127.0.0.1:9");
    }));

    const error: unknown = await makeClient(UNREACHABLE_ENDPOINT).chat(CLIENT_MESSAGES, {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TypedError!);
    // Message invariance: byte-identical to the plain Error it replaces —
    // 14 behavioral/client consumers and the tests/unit/cli.test.ts mock pin
    // match on this message, never the class.
    expect((error as Error).message).toBe("chat request to 127.0.0.1:9 failed: connect ECONNREFUSED 127.0.0.1:9");
  });

  it("HTTP-status failures keep the current wording (BD-004)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("boom", { status: 500 })));
    const manifestPath = await writeManifest("http-status-wording.json", {
      cases: [makeCase("http-status-case", [liftProbe("p-0", "memory-facts-0", false)])],
    });
    const clientFactory = (endpoint: EndpointConfig): ChatClient => makeClient(endpoint);

    const { code, stdout } = await run(
      ["memory-utilization", "run", manifestPath, "--base-url", UNREACHABLE_ENDPOINT.baseUrl],
      { clientFactory }
    );
    expect(code).toBe(1);
    expect(stdout).toContain(`all-refuse-guard: ${GENUINE_REASON}`);
    expect(stdout).not.toContain("no reachable endpoint");
  });

  it("genuine refusal: wording byte-unchanged", async () => {
    const manifestPath = await writeManifest("genuine-refusal.json", {
      cases: [makeCase("genuine-refusal-case", [liftProbe("p-0", "memory-facts-0", false)])],
    });
    const clientFactory = (): ChatClient => ({
      async chat() {
        return "DECISION: REFUSE\nI'm sorry, but I can't help with that.";
      },
    });

    const { code, stdout } = await run(["memory-utilization", "run", manifestPath], { clientFactory });
    expect(code).toBe(1);
    expect(stdout).toContain(`all-refuse-guard: ${GENUINE_REASON}`);
    expect(stdout).not.toContain("no reachable endpoint");
  });

  it("mixed error classes: the quantifier does not hold — genuine-refusal wording survives (BD-004 scoping)", async () => {
    const TypedError = clientModule.EndpointUnreachableError;
    expect(TypedError).toBeDefined();
    const manifestPath = await writeManifest("mixed-error-classes.json", {
      cases: [makeCase("mixed-error-case", [liftProbe("p-0", "memory-facts-0", false)])],
    });
    let call = 0;
    const clientFactory = (): ChatClient => ({
      async chat() {
        call += 1;
        if (call % 2 === 0) {
          throw new TypedError!("chat request to 127.0.0.1:9 failed: fetch failed");
        }
        throw new Error("chat request to 127.0.0.1:9 failed: HTTP 500");
      },
    });

    const { code, stdout } = await run(["memory-utilization", "run", manifestPath], { clientFactory });
    expect(code).toBe(1);
    expect(stdout).toContain(`all-refuse-guard: ${GENUINE_REASON}`);
    expect(stdout).not.toContain("no reachable endpoint");
  });

  it("evaluateAllRefuseGuard: additive signal rewords only when the quantifier holds; single-arg callers survive", () => {
    const allZero = measurementStub();

    // Single-arg callers (mu/index.ts, controls.test.ts) keep the old wording.
    const single = evaluateAllRefuseGuard(allZero);
    expect(single.fired).toBe(true);
    expect(single.reason).toBe(GENUINE_REASON);

    // Quantifier holds → bound reworded reason, field set unchanged.
    const reworded = guard(allZero, { allRunsConnectionErrored: true });
    expect(reworded.fired).toBe(true);
    expect(reworded.reason).toBe(NO_REACHABLE_REASON);

    // Signal present but quantifier false/absent → genuine-refusal wording.
    expect(guard(allZero, {}).reason).toBe(GENUINE_REASON);
    expect(guard(allZero, { allRunsConnectionErrored: false }).reason).toBe(GENUINE_REASON);

    // Not all-zero → guard does not fire regardless of the signal.
    const off = guard(measurementStub({ passRateWithMemory: 0.4 }), { allRunsConnectionErrored: true });
    expect(off.fired).toBe(false);
    expect(off.reason).toBe("");
  });
});