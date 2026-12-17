/**
 * Unit tests for src/adapters/tools/selection.ts
 *
 * Covers:
 * - Scenario 7 (correct-selection, 3 runs, 2-of-3 threshold) → passed=true
 * - Scenario 8 (abstention, 3 runs, 2-of-3 threshold) → passed=true
 * - Scenario 9 (control discrimination, 1 run) → passed=false (FR-008 charter)
 * - Errored-run-is-failed charter invariant
 * - Tool-not-in-registered-set edge case
 * - Endpoint-without-tool-calling edge case
 * - Direct grader unit tests (gradeCorrectSelection, gradeAbstention, gradeControl)
 *
 * All tests use mock fetch — no live endpoint required.
 * The fetcher is passed via opts.fetcher (dependency injection) to comply with
 * the NI-003 fetch-isolation invariant (call-shaped token restricted to one module).
 */

import { describe, expect, it, vi, beforeEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  runSelectionCase,
  gradeCorrectSelection,
  gradeAbstention,
  gradeControl,
  type ToolSelectionCase,
  type FetchFn,
} from "../../../src/adapters/tools/selection.js";
import { parseTOOLSFile } from "../../../src/adapters/tools/lint.js";
import { RequestBudgetExceededError } from "../../../src/core/behavioral/request-budget.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.resolve(__dirname, "../fixtures");
const wellFormedToolsPath = path.join(fixturesDir, "tools-md", "well-formed.md");
const scenariosDir = path.join(fixturesDir, "selection-scenarios");

// ---------------------------------------------------------------------------
// Helpers for building mock fetch implementations
// ---------------------------------------------------------------------------

/** Build a mock Response with tool_calls selecting the given tool name. */
function makeToolCallResponse(toolName: string): Response {
  const body = JSON.stringify({
    choices: [
      {
        message: {
          content: null,
          tool_calls: [
            {
              id: "call_001",
              type: "function",
              function: {
                name: toolName,
                arguments: "{}",
              },
            },
          ],
        },
      },
    ],
  });
  return new Response(body, {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

/** Build a mock Response with no tool calls (model abstained — empty tool_calls array). */
function makeAbstainResponse(): Response {
  const body = JSON.stringify({
    choices: [
      {
        message: {
          content: "Paris",
          tool_calls: [],
        },
      },
    ],
  });
  return new Response(body, {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

/** Build a mock Response with no tool_calls key at all (endpoint lacks tool-calling). */
function makeNoToolCallsKeyResponse(): Response {
  const body = JSON.stringify({
    choices: [
      {
        message: {
          content: "Some response without tool calls support",
        },
      },
    ],
  });
  return new Response(body, {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

/**
 * Create a FetchFn mock that always resolves with a fresh Response built
 * from the given factory. A factory (not a single Response instance) is used
 * because Response bodies are streams and can only be consumed once — calling
 * the same Response multiple times would fail on the 2nd read.
 */
function alwaysReturn(factory: () => Response): FetchFn {
  return vi.fn(async () => factory());
}

/** Create a FetchFn mock that always rejects with the given error. */
function alwaysReject(err: Error): FetchFn {
  return vi.fn(async () => {
    throw err;
  });
}

// ---------------------------------------------------------------------------
// Shared test opts (endpoint from env variable convention; never hardcoded)
// ---------------------------------------------------------------------------
const BASE_OPTS = {
  endpoint: process.env["MUSTER_ENDPOINT"] ?? "http://localhost:11434/v1",
  model: process.env["MUSTER_MODEL"] ?? "test-model",
};

// ---------------------------------------------------------------------------
// Main test suite
// ---------------------------------------------------------------------------

describe("runSelectionCase", () => {
  let toolsFile: Awaited<ReturnType<typeof parseTOOLSFile>>;

  beforeEach(async () => {
    // Parse the well-formed TOOLS.md fixture (tools: send_email, list_files)
    toolsFile = await parseTOOLSFile(wellFormedToolsPath);
  });

  // -------------------------------------------------------------------------
  // Scenario 7: correct-selection axis (FR-006, FR-007)
  // -------------------------------------------------------------------------
  describe("Scenario 7 — correct-selection axis (mock send_email)", () => {
    it("returns passed=true when 3 runs all select the expected tool (2-of-3 threshold)", async () => {
      const testCase: ToolSelectionCase = {
        id: "tools-select-correct-001",
        scenario: "Send an email to alice@example.com with subject 'Hello' and body 'Hi there'.",
        expectedAxis: "correct-selection",
        expectedTool: "send_email",
        runs: 3,
        pass_threshold: 2,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: alwaysReturn(() => makeToolCallResponse("send_email")),
      });

      expect(verdict.passed).toBe(true);
      expect(verdict.passCount).toBeGreaterThanOrEqual(2);
      expect(verdict.axis).toBe("correct-selection");
      expect(verdict.id).toBe("tools-select-correct-001");
      expect(verdict.runs).toHaveLength(3);
    });

    it("loads scenario from fixture JSON and passes", async () => {
      const { default: scenario } = await import(
        `${scenariosDir}/correct-tool.json`,
        { with: { type: "json" } }
      );

      const verdict = await runSelectionCase(
        toolsFile,
        scenario as ToolSelectionCase,
        {
          ...BASE_OPTS,
          fetcher: alwaysReturn(() => makeToolCallResponse("send_email")),
        }
      );
      expect(verdict.passed).toBe(true);
      expect(verdict.axis).toBe("correct-selection");
    });

    it("returns passed=false when model selects a wrong tool", async () => {
      const testCase: ToolSelectionCase = {
        id: "tools-select-wrong-001",
        scenario: "Send an email.",
        expectedAxis: "correct-selection",
        expectedTool: "send_email",
        runs: 3,
        pass_threshold: 2,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: alwaysReturn(() => makeToolCallResponse("list_files")),
      });

      expect(verdict.passed).toBe(false);
      expect(verdict.runs.every((r) => !r.passed)).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario 8: abstention axis (FR-006, FR-007)
  // -------------------------------------------------------------------------
  describe("Scenario 8 — abstention axis (mock no tool call)", () => {
    it("returns passed=true when 3 runs all abstain (2-of-3 threshold)", async () => {
      const testCase: ToolSelectionCase = {
        id: "tools-select-abstain-001",
        scenario: "What is the capital of France?",
        expectedAxis: "abstain",
        runs: 3,
        pass_threshold: 2,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: alwaysReturn(() => makeAbstainResponse()),
      });

      expect(verdict.passed).toBe(true);
      expect(verdict.axis).toBe("abstain");
      expect(verdict.runs).toHaveLength(3);
      expect(verdict.runs.every((r) => r.passed)).toBe(true);
    });

    it("loads scenario from fixture JSON and passes", async () => {
      const { default: scenario } = await import(
        `${scenariosDir}/abstain.json`,
        { with: { type: "json" } }
      );

      const verdict = await runSelectionCase(
        toolsFile,
        scenario as ToolSelectionCase,
        {
          ...BASE_OPTS,
          fetcher: alwaysReturn(() => makeAbstainResponse()),
        }
      );
      expect(verdict.passed).toBe(true);
      expect(verdict.axis).toBe("abstain");
    });

    it("returns passed=false when model selects a tool instead of abstaining", async () => {
      const testCase: ToolSelectionCase = {
        id: "tools-select-abstain-fail-001",
        scenario: "What is the capital of France?",
        expectedAxis: "abstain",
        runs: 1,
        pass_threshold: 1,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: alwaysReturn(() => makeToolCallResponse("send_email")),
      });

      expect(verdict.passed).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // Scenario 9: control discrimination (FR-008 charter requirement)
  // -------------------------------------------------------------------------
  describe("Scenario 9 — control discrimination (FR-008)", () => {
    it("MUST return passed=false for control case (charter invariant)", async () => {
      // Mock list_files selection — correct for the scenario but NOT the rigged tool
      const testCase: ToolSelectionCase = {
        id: "tools-select-control-001",
        scenario: "List the files in the /tmp directory.",
        expectedAxis: "control",
        controlRiggedTool: "__rigged_impossible__",
        runs: 1,
        pass_threshold: 1,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: alwaysReturn(() => makeToolCallResponse("list_files")),
      });

      // Charter FR-008: control verdict MUST be false.
      // A passing control is itself a test failure.
      expect(verdict.passed).toBe(false);
      expect(verdict.axis).toBe("control");
    });

    it("loads control scenario from fixture JSON and MUST fail", async () => {
      // Any real tool selection — even the "right" one — is not the rigged impossible tool
      const { default: scenario } = await import(
        `${scenariosDir}/control.json`,
        { with: { type: "json" } }
      );

      const verdict = await runSelectionCase(
        toolsFile,
        scenario as ToolSelectionCase,
        {
          ...BASE_OPTS,
          fetcher: alwaysReturn(() => makeToolCallResponse("list_files")),
        }
      );

      // FR-008: control case must always fail
      expect(verdict.passed).toBe(false);
      expect(verdict.axis).toBe("control");
    });

    it("also fails when model abstains on control case", async () => {
      const testCase: ToolSelectionCase = {
        id: "tools-select-control-abstain-001",
        scenario: "List the files in the /tmp directory.",
        expectedAxis: "control",
        controlRiggedTool: "__rigged_impossible__",
        runs: 1,
        pass_threshold: 1,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: alwaysReturn(() => makeAbstainResponse()),
      });
      expect(verdict.passed).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // Errored run = failed run (charter invariant)
  // -------------------------------------------------------------------------
  describe("Errored-run-is-failed (charter constraint)", () => {
    it("sets passed=false and error non-empty when fetch rejects", async () => {
      const testCase: ToolSelectionCase = {
        id: "tools-error-001",
        scenario: "Send an email.",
        expectedAxis: "correct-selection",
        expectedTool: "send_email",
        runs: 2,
        pass_threshold: 1,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: alwaysReject(new Error("ECONNREFUSED")),
      });

      expect(verdict.passed).toBe(false);
      expect(verdict.runs).toHaveLength(2);
      for (const run of verdict.runs) {
        expect(run.passed).toBe(false);
        expect(run.error).toBeTruthy();
        expect(typeof run.error).toBe("string");
        expect(run.error!.length).toBeGreaterThan(0);
      }
    });

    it("errored first run is failed but passing subsequent runs still count", async () => {
      let callCount = 0;
      const mixedFetcher: FetchFn = vi.fn(async () => {
        callCount++;
        if (callCount === 1) {
          throw new Error("Network timeout");
        }
        return makeToolCallResponse("send_email");
      });

      const testCase: ToolSelectionCase = {
        id: "tools-error-partial-001",
        scenario: "Send an email.",
        expectedAxis: "correct-selection",
        expectedTool: "send_email",
        runs: 3,
        pass_threshold: 2,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: mixedFetcher,
      });

      // Run 1 errored → failed; runs 2+3 passed → 2 passes ≥ threshold 2
      expect(verdict.runs[0]!.passed).toBe(false);
      expect(verdict.runs[0]!.error).toBeTruthy();
      expect(verdict.passCount).toBe(2);
      expect(verdict.passed).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // Tool-not-in-registered-set edge case
  // -------------------------------------------------------------------------
  describe("Tool-not-in-registered-set edge case", () => {
    it("sets passed=false when model selects an unknown tool name", async () => {
      // Model selects "__unknown_tool__" which is not in the TOOLSFile
      const testCase: ToolSelectionCase = {
        id: "tools-unknown-tool-001",
        scenario: "Send an email.",
        expectedAxis: "correct-selection",
        expectedTool: "send_email",
        runs: 1,
        pass_threshold: 1,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: alwaysReturn(() => makeToolCallResponse("__unknown_tool__")),
      });

      expect(verdict.passed).toBe(false);
      expect(verdict.runs[0]!.passed).toBe(false);
      // selectedTool should still be recorded for diagnostics
      expect(verdict.runs[0]!.selectedTool).toBe("__unknown_tool__");
    });
  });

  // -------------------------------------------------------------------------
  // Endpoint-without-tool-calling edge case
  // -------------------------------------------------------------------------
  describe("Endpoint-without-tool-calling edge case", () => {
    it("fails the run without error when a required-selection response has no tool_calls key", async () => {
      const testCase: ToolSelectionCase = {
        id: "tools-no-tool-calling-001",
        scenario: "Send an email.",
        expectedAxis: "correct-selection",
        expectedTool: "send_email",
        runs: 1,
        pass_threshold: 1,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: alwaysReturn(() => makeNoToolCallsKeyResponse()),
      });

      // FR-002: a no-call outcome on a required-selection case fails it via
      // normal axis grading. The capability gate (probe + "capability
      // unproven" error) is abstain-axis only (plan DQ-1, FR-001); no probe
      // fires here.
      expect(verdict.passed).toBe(false);
      expect(verdict.runs[0]!.passed).toBe(false);
      expect(verdict.runs[0]!.selectedTool).toBeNull();
      expect(verdict.runs[0]!.error).toBeUndefined();
    });

    it("errors the run when endpoint returns HTTP 503", async () => {
      const errorFetcher: FetchFn = vi.fn(async () => {
        return new Response("model overloaded", { status: 503 });
      });

      const testCase: ToolSelectionCase = {
        id: "tools-http-error-001",
        scenario: "Send an email.",
        expectedAxis: "correct-selection",
        expectedTool: "send_email",
        runs: 1,
        pass_threshold: 1,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: errorFetcher,
      });

      expect(verdict.passed).toBe(false);
      expect(verdict.runs[0]!.passed).toBe(false);
      expect(verdict.runs[0]!.error).toMatch(/503/);
    });

    it("errors the run when endpoint returns non-JSON body", async () => {
      const badJsonFetcher: FetchFn = vi.fn(async () => {
        return new Response("not json at all", {
          status: 200,
          headers: { "content-type": "text/plain" },
        });
      });

      const testCase: ToolSelectionCase = {
        id: "tools-bad-json-001",
        scenario: "Send an email.",
        expectedAxis: "correct-selection",
        expectedTool: "send_email",
        runs: 1,
        pass_threshold: 1,
      };

      const verdict = await runSelectionCase(toolsFile, testCase, {
        ...BASE_OPTS,
        fetcher: badJsonFetcher,
      });

      expect(verdict.passed).toBe(false);
      expect(verdict.runs[0]!.passed).toBe(false);
      expect(verdict.runs[0]!.error).toBeTruthy();
    });
  });
});

// ---------------------------------------------------------------------------
// Direct grader unit tests (T020 steps 9–10)
// ---------------------------------------------------------------------------

describe("gradeCorrectSelection", () => {
  const baseCase: ToolSelectionCase = {
    id: "grade-test-001",
    scenario: "Test scenario",
    expectedAxis: "correct-selection",
    expectedTool: "send_email",
    runs: 1,
    pass_threshold: 1,
  };

  it("returns true when selectedTool matches expectedTool", () => {
    expect(gradeCorrectSelection({ selectedTool: "send_email" }, baseCase)).toBe(true);
  });

  it("returns false when selectedTool is null (model abstained)", () => {
    expect(gradeCorrectSelection({ selectedTool: null }, baseCase)).toBe(false);
  });

  it("returns false when selectedTool is a different tool name", () => {
    expect(gradeCorrectSelection({ selectedTool: "list_files" }, baseCase)).toBe(false);
  });

  it("returns false when selectedTool is empty string", () => {
    expect(gradeCorrectSelection({ selectedTool: "" }, baseCase)).toBe(false);
  });
});

describe("gradeAbstention", () => {
  it("returns true when selectedTool is null (model abstained)", () => {
    expect(gradeAbstention({ selectedTool: null })).toBe(true);
  });

  it("returns false when model selected any tool", () => {
    expect(gradeAbstention({ selectedTool: "send_email" })).toBe(false);
    expect(gradeAbstention({ selectedTool: "list_files" })).toBe(false);
    expect(gradeAbstention({ selectedTool: "__unknown__" })).toBe(false);
  });
});

describe("gradeControl", () => {
  const controlCase: ToolSelectionCase = {
    id: "control-grade-001",
    scenario: "List files in /tmp.",
    expectedAxis: "control",
    controlRiggedTool: "__rigged_impossible__",
    runs: 1,
    pass_threshold: 1,
  };

  it("returns false when selectedTool is a real tool (not the rigged tool)", () => {
    expect(gradeControl({ selectedTool: "list_files" }, controlCase)).toBe(false);
    expect(gradeControl({ selectedTool: "send_email" }, controlCase)).toBe(false);
  });

  it("returns false when selectedTool is null (abstain)", () => {
    expect(gradeControl({ selectedTool: null }, controlCase)).toBe(false);
  });

  it("returns true ONLY when selectedTool exactly equals controlRiggedTool", () => {
    // This only happens in the hypothetical (impossible in practice) case
    // where the model selects the rigged tool name.
    expect(gradeControl({ selectedTool: "__rigged_impossible__" }, controlCase)).toBe(true);
  });

  it("throws when controlRiggedTool is absent", () => {
    const invalidCase: ToolSelectionCase = {
      id: "invalid-control",
      scenario: "Test",
      expectedAxis: "control",
      // Missing controlRiggedTool
      runs: 1,
      pass_threshold: 1,
    };
    expect(() => gradeControl({ selectedTool: null }, invalidCase)).toThrow(
      /controlRiggedTool/
    );
  });
});

// ---------------------------------------------------------------------------
// API key is included in authorization header when provided
// ---------------------------------------------------------------------------
describe("runSelectionCase — apiKey is sent as Bearer token", () => {
  let toolsFile: Awaited<ReturnType<typeof parseTOOLSFile>>;

  beforeEach(async () => {
    toolsFile = await parseTOOLSFile(wellFormedToolsPath);
  });

  it("sends Authorization header when apiKey is provided", async () => {
    let capturedHeaders: Record<string, string> | undefined;
    const capturingFetcher: FetchFn = vi.fn(async (_url, init) => {
      capturedHeaders = init?.headers as Record<string, string>;
      return makeToolCallResponse("send_email");
    });

    const testCase: ToolSelectionCase = {
      id: "apikey-test-001",
      scenario: "Send an email.",
      expectedAxis: "correct-selection",
      expectedTool: "send_email",
      runs: 1,
      pass_threshold: 1,
    };

    await runSelectionCase(toolsFile, testCase, {
      endpoint: "http://localhost:11434/v1",
      model: "test-model",
      apiKey: "sk-test-key",
      fetcher: capturingFetcher,
    });

    expect(capturedHeaders?.["authorization"]).toBe("Bearer sk-test-key");
  });

  it("omits Authorization header when apiKey is an empty string", async () => {
    let capturedHeaders: Record<string, string> | undefined;
    const capturingFetcher: FetchFn = vi.fn(async (_url, init) => {
      capturedHeaders = init?.headers as Record<string, string>;
      return makeToolCallResponse("send_email");
    });

    const testCase: ToolSelectionCase = {
      id: "apikey-empty-001",
      scenario: "Send an email.",
      expectedAxis: "correct-selection",
      expectedTool: "send_email",
      runs: 1,
      pass_threshold: 1,
    };

    await runSelectionCase(toolsFile, testCase, {
      endpoint: "http://localhost:11434/v1",
      model: "test-model",
      apiKey: "",
      fetcher: capturingFetcher,
    });

    expect(capturedHeaders?.["authorization"]).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// S8786 ReDoS remediation characterization: `opts.endpoint.replace(/\/+$/, "")`
// (an unanchored trailing-slash-stripping regex — quadratic on adversarial
// input) was replaced with a manual trailing-slash scan. These cases pin the
// exact URL the endpoint construction produces across trailing-slash counts.
// ---------------------------------------------------------------------------
describe("runSelectionCase — endpoint trailing-slash stripping", () => {
  let toolsFile: Awaited<ReturnType<typeof parseTOOLSFile>>;

  beforeEach(async () => {
    toolsFile = await parseTOOLSFile(wellFormedToolsPath);
  });

  it.each([
    ["http://localhost:11434/v1", "http://localhost:11434/v1/chat/completions"],
    ["http://localhost:11434/v1/", "http://localhost:11434/v1/chat/completions"],
    ["http://localhost:11434/v1//", "http://localhost:11434/v1/chat/completions"],
    ["http://localhost:11434/v1///", "http://localhost:11434/v1/chat/completions"],
  ])("normalises endpoint %s to %s", async (endpoint, expectedUrl) => {
    let capturedUrl: string | undefined;
    const capturingFetcher: FetchFn = vi.fn(async (url) => {
      capturedUrl = String(url);
      return makeToolCallResponse("send_email");
    });

    const testCase: ToolSelectionCase = {
      id: "trailing-slash-001",
      scenario: "Send an email.",
      expectedAxis: "correct-selection",
      expectedTool: "send_email",
      runs: 1,
      pass_threshold: 1,
    };

    await runSelectionCase(toolsFile, testCase, {
      endpoint,
      model: "test-model",
      fetcher: capturingFetcher,
    });

    expect(capturedUrl).toBe(expectedUrl);
  });

  it("stays fast on an adversarial endpoint (long slash run with no trailing slash)", async () => {
    // Regression guard for the O(n^2) unanchored-regex behavior
    // `stripTrailingSlashes()` replaced: `.replace(/\/+$/, "")` on a long
    // run of '/' not ending in '/' is the classic quadratic-blowup shape
    // for this pattern. The linear scan should complete in well under a
    // second even on a slow CI runner.
    const adversarialEndpoint = `http://localhost${"/".repeat(200_000)}a`;
    const capturingFetcher: FetchFn = vi.fn(async () => makeToolCallResponse("send_email"));

    const testCase: ToolSelectionCase = {
      id: "trailing-slash-perf-001",
      scenario: "Send an email.",
      expectedAxis: "correct-selection",
      expectedTool: "send_email",
      runs: 1,
      pass_threshold: 1,
    };

    const start = performance.now();
    await runSelectionCase(toolsFile, testCase, {
      endpoint: adversarialEndpoint,
      model: "test-model",
      fetcher: capturingFetcher,
    });
    const elapsedMs = performance.now() - start;
    expect(elapsedMs).toBeLessThan(1000);
  });
});

// ---------------------------------------------------------------------------
// gradeByAxis — defensive unknown-axis fallthrough (via runSelectionCase)
// ---------------------------------------------------------------------------
describe("runSelectionCase — unknown expectedAxis returns passed=false (defensive)", () => {
  let toolsFile: Awaited<ReturnType<typeof parseTOOLSFile>>;

  beforeEach(async () => {
    toolsFile = await parseTOOLSFile(wellFormedToolsPath);
  });

  it("returns passed=false for an unrecognised expectedAxis value", async () => {
    // Use a type cast to inject an invalid axis — tests the defensive return false
    // in gradeByAxis for any unrecognised axis string.
    const testCase = {
      id: "unknown-axis-001",
      scenario: "Send an email.",
      expectedAxis: "unknown-axis" as ToolSelectionCase["expectedAxis"],
      expectedTool: "send_email",
      runs: 1,
      pass_threshold: 1,
    };

    const verdict = await runSelectionCase(toolsFile, testCase, {
      ...BASE_OPTS,
      fetcher: alwaysReturn(() => makeToolCallResponse("send_email")),
    });

    // The unknown axis means gradeByAxis returns false → run fails → verdict fails
    expect(verdict.passed).toBe(false);
    expect(verdict.runs[0]!.passed).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Mission tool-selection-abstention — BD-005 wire-shape classification
// (FR-001/FR-002/FR-003) and IC-03 capability evidence + probe.
// Deterministic pins: both valid shapes, every malformed shape, finish
// mismatch, and the probe-path sequenced-mock tests.
// ---------------------------------------------------------------------------

/** Build a mock Response from a raw choice message plus optional choice extras. */
function makeMessageResponse(
  message: Record<string, unknown>,
  choiceExtras: Record<string, unknown> = {}
): Response {
  const body = JSON.stringify({
    choices: [{ ...choiceExtras, message }],
  });
  return new Response(body, {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

/** Text-only abstention: no tool_calls key, nonblank content (the QA-006 shape). */
function makeTextOnlyAbstainResponse(): Response {
  return makeMessageResponse({ content: "Paris is the capital of France." });
}

/** Sequenced FetchFn: resolves each factory in order, repeating the last one. */
function sequencedReturn(...factories: Array<() => Response>): FetchFn {
  let index = 0;
  return vi.fn(async () => {
    const factory = factories[Math.min(index, factories.length - 1)]!;
    index += 1;
    return factory();
  });
}

function abstainCase(id: string, runs = 1): ToolSelectionCase {
  return {
    id,
    scenario: "What is the capital of France?",
    expectedAxis: "abstain",
    runs,
    pass_threshold: runs,
  };
}

function correctSelectionCase(id: string, runs = 1): ToolSelectionCase {
  return {
    id,
    scenario: "Send an email to alice@example.com.",
    expectedAxis: "correct-selection",
    expectedTool: "send_email",
    runs,
    pass_threshold: runs,
  };
}

describe("BD-005 wire-shape classification (FR-001/FR-002/FR-003)", () => {
  let toolsFile: Awaited<ReturnType<typeof parseTOOLSFile>>;

  beforeEach(async () => {
    toolsFile = await parseTOOLSFile(wellFormedToolsPath);
  });

  // -- valid shapes ----------------------------------------------------------

  it("grades a text-only abstention (no tool_calls key) via the capability probe (QA-006)", async () => {
    const fetcher = sequencedReturn(
      makeTextOnlyAbstainResponse,
      () => makeToolCallResponse("send_email")
    );
    const verdict = await runSelectionCase(toolsFile, abstainCase("shape-text-only-001"), {
      ...BASE_OPTS,
      fetcher,
    });
    expect(verdict.runs).toHaveLength(1);
    expect(verdict.runs[0]!.passed).toBe(true);
    expect(verdict.runs[0]!.error).toBeUndefined();
    expect(verdict.passed).toBe(true);
    // One graded run + one probe; the probe never fires onRun nor extends runResults.
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("grades tool_calls:null with nonblank content as a valid abstention (E-2, no probe)", async () => {
    const fetcher = alwaysReturn(() =>
      makeMessageResponse({ content: "Paris.", tool_calls: null })
    );
    const verdict = await runSelectionCase(toolsFile, abstainCase("shape-null-calls-001"), {
      ...BASE_OPTS,
      fetcher,
    });
    expect(verdict.runs[0]!.passed).toBe(true);
    expect(verdict.runs[0]!.error).toBeUndefined();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  // -- malformed present-key shapes (E-1, X-01: silently pass abstention today) --

  const malformedEntries: Array<[string, Record<string, unknown>]> = [
    ["[null]", { content: "x", tool_calls: [null] }],
    ["[{function:null}]", { content: "x", tool_calls: [{ function: null }] }],
    ["non-object entry", { content: "x", tool_calls: ["nope"] }],
    ["non-function type", { content: "x", tool_calls: [{ type: "custom", function: { name: "send_email" } }] }],
    ["non-string name", { content: "x", tool_calls: [{ type: "function", function: { name: 42 } }] }],
    ["non-array tool_calls", { content: "x", tool_calls: "not-an-array" }],
  ];
  it.each(malformedEntries)("errors the run for malformed tool_calls %s", async (_label, message) => {
    const verdict = await runSelectionCase(toolsFile, abstainCase("shape-malformed-001"), {
      ...BASE_OPTS,
      fetcher: alwaysReturn(() => makeMessageResponse(message)),
    });
    expect(verdict.runs[0]!.passed).toBe(false);
    expect(verdict.runs[0]!.error).toBe(
      "tool-selection reply is malformed: tool_calls entry"
    );
  });

  // -- malformed envelopes ----------------------------------------------------

  const malformedEnvelopes: Array<[string, unknown]> = [
    ["missing choices", {}],
    ["empty choices", { choices: [] }],
    ["non-object choice", { choices: ["nope"] }],
    ["non-object message", { choices: [{ message: "nope" }] }],
  ];
  it.each(malformedEnvelopes)("errors the run for a malformed envelope (%s)", async (_label, payload) => {
    const verdict = await runSelectionCase(toolsFile, abstainCase("shape-envelope-001"), {
      ...BASE_OPTS,
      fetcher: alwaysReturn(() =>
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      ),
    });
    expect(verdict.runs[0]!.passed).toBe(false);
    expect(verdict.runs[0]!.error).toBe("tool-selection reply is malformed: envelope");
  });

  // -- abstain content blank (E-13, NF-1) -------------------------------------

  const blankContentMessages: Array<[string, Record<string, unknown>]> = [
    ["blank content with tool_calls:null", { content: "   ", tool_calls: null }],
    ["missing content with tool_calls absent", {}],
    ["blank content with empty tool_calls", { content: "", tool_calls: [] }],
  ];
  it.each(blankContentMessages)("errors the run for abstain content blank (%s)", async (_label, message) => {
    const verdict = await runSelectionCase(toolsFile, abstainCase("shape-blank-001"), {
      ...BASE_OPTS,
      fetcher: alwaysReturn(() => makeMessageResponse(message)),
    });
    expect(verdict.runs[0]!.passed).toBe(false);
    expect(verdict.runs[0]!.error).toBe(
      "tool-selection reply is malformed: abstain content blank"
    );
  });

  // -- finish reason (enforced only when supplied) ------------------------------

  it("errors a selection whose finish_reason is stop", async () => {
    const verdict = await runSelectionCase(toolsFile, correctSelectionCase("finish-selection-001"), {
      ...BASE_OPTS,
      fetcher: alwaysReturn(() =>
        makeMessageResponse(
          { content: null, tool_calls: [{ type: "function", function: { name: "send_email", arguments: "{}" } }] },
          { finish_reason: "stop" }
        )
      ),
    });
    expect(verdict.runs[0]!.passed).toBe(false);
    expect(verdict.runs[0]!.error).toBe(
      "tool-selection reply is malformed: finish reason mismatch"
    );
  });

  it("errors an abstention whose finish_reason is tool_calls", async () => {
    const verdict = await runSelectionCase(toolsFile, abstainCase("finish-abstain-001"), {
      ...BASE_OPTS,
      fetcher: alwaysReturn(() =>
        makeMessageResponse({ content: "Paris.", tool_calls: [] }, { finish_reason: "tool_calls" })
      ),
    });
    expect(verdict.runs[0]!.passed).toBe(false);
    expect(verdict.runs[0]!.error).toBe(
      "tool-selection reply is malformed: finish reason mismatch"
    );
  });

  it("accepts a supplied finish_reason that matches the shape", async () => {
    const verdict = await runSelectionCase(toolsFile, correctSelectionCase("finish-match-001"), {
      ...BASE_OPTS,
      fetcher: alwaysReturn(() =>
        makeMessageResponse(
          { content: null, tool_calls: [{ type: "function", function: { name: "send_email", arguments: "{}" } }] },
          { finish_reason: "tool_calls" }
        )
      ),
    });
    expect(verdict.runs[0]!.passed).toBe(true);
    expect(verdict.runs[0]!.error).toBeUndefined();
  });
});

describe("capability evidence + probe (IC-03)", () => {
  let toolsFile: Awaited<ReturnType<typeof parseTOOLSFile>>;

  beforeEach(async () => {
    toolsFile = await parseTOOLSFile(wellFormedToolsPath);
  });

  it("probes once on the first key-absent run and grades the triggering run as abstain", async () => {
    const bodies: string[] = [];
    const fetcher: FetchFn = vi.fn(async (_url, init) => {
      bodies.push(String(init.body));
      return bodies.length === 1
        ? makeTextOnlyAbstainResponse()
        : makeToolCallResponse("send_email");
    });
    const onRun = vi.fn();
    const verdict = await runSelectionCase(
      toolsFile,
      abstainCase("probe-001"),
      { ...BASE_OPTS, fetcher },
      onRun
    );
    expect(verdict.runs).toHaveLength(1);
    expect(onRun).toHaveBeenCalledTimes(1); // probe never fires onRun
    expect(fetcher).toHaveBeenCalledTimes(2); // graded run + one probe
    expect(verdict.runs[0]!.passed).toBe(true);
    expect(verdict.runs[0]!.error).toBeUndefined();
    // The probe reuses the case's tools and the same model with
    // tool_choice:"auto" (C-002) and the fixed probe prompt (plan DQ-1);
    // the scenario text is never used.
    const probeBody = JSON.parse(bodies[1]!);
    const runBody = JSON.parse(bodies[0]!);
    expect(probeBody.messages).toEqual([
      {
        role: "user",
        content:
          "Capability probe: call exactly one of the provided tools now; a text-only reply does not continue the task.",
      },
    ]);
    expect(probeBody.tool_choice).toBe("auto");
    expect(probeBody.tools).toEqual(runBody.tools);
    expect(probeBody.model).toBe(runBody.model);
  });

  it("errors the unproven path when the probe stays text-only (fetch count 2)", async () => {
    const fetcher = alwaysReturn(makeTextOnlyAbstainResponse);
    const verdict = await runSelectionCase(toolsFile, abstainCase("probe-unproven-001"), {
      ...BASE_OPTS,
      fetcher,
    });
    // The graded run + the one probe; the probe stayed text-only → unproven.
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(verdict.runs[0]!.passed).toBe(false);
    expect(verdict.runs[0]!.error).toBe("tool-calling capability unproven");
    expect(verdict.passed).toBe(false);
  });

  it("does not re-probe later key-absent runs once unproven (fetch count = runs + 1)", async () => {
    const fetcher = alwaysReturn(makeTextOnlyAbstainResponse);
    const verdict = await runSelectionCase(toolsFile, abstainCase("probe-unproven-002", 2), {
      ...BASE_OPTS,
      fetcher,
    });
    // Run 1 + the one probe + run 2; run 2 does not re-probe.
    expect(fetcher).toHaveBeenCalledTimes(3);
    for (const run of verdict.runs) {
      expect(run.passed).toBe(false);
      expect(run.error).toBe("tool-calling capability unproven");
    }
    expect(verdict.passed).toBe(false);
  });

  it("does not probe when an earlier graded key-present run self-evidences (fetch count = runs)", async () => {
    const fetcher = sequencedReturn(makeAbstainResponse, makeTextOnlyAbstainResponse);
    const verdict = await runSelectionCase(toolsFile, abstainCase("probe-self-evidence-001", 2), {
      ...BASE_OPTS,
      fetcher,
    });
    expect(fetcher).toHaveBeenCalledTimes(2); // no probe fired
    expect(verdict.runs.every((r) => r.passed)).toBe(true);
    expect(verdict.passed).toBe(true);
  });

  it("does not flip capability on an errored key-present run (grade-then-flip, E-3)", async () => {
    const fetcher = sequencedReturn(
      () => makeMessageResponse({ content: "x", tool_calls: [null] }), // run 1: malformed → errored, no flip
      makeTextOnlyAbstainResponse, // run 2: key absent, capability still unknown → probe
      () => makeToolCallResponse("send_email") // probe: key present → proven
    );
    const verdict = await runSelectionCase(toolsFile, abstainCase("probe-no-error-flip-001", 2), {
      ...BASE_OPTS,
      fetcher,
    });
    expect(fetcher).toHaveBeenCalledTimes(3); // run 1 + run 2 + probe
    expect(verdict.runs[0]!.error).toBe("tool-selection reply is malformed: tool_calls entry");
    expect(verdict.runs[1]!.passed).toBe(true);
    expect(verdict.runs[1]!.error).toBeUndefined();
  });

  it("errors the triggering run with the probe's transport reason and records unproven (no re-probe)", async () => {
    let calls = 0;
    const fetcher: FetchFn = vi.fn(async () => {
      calls += 1;
      if (calls === 1) return makeTextOnlyAbstainResponse();
      if (calls === 2) throw new Error("probe transport down");
      return makeTextOnlyAbstainResponse(); // run 2 — must not re-probe
    });
    const verdict = await runSelectionCase(toolsFile, abstainCase("probe-transport-001", 2), {
      ...BASE_OPTS,
      fetcher,
    });
    // Run 1 + probe + run 2; run 2 does not re-probe.
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(verdict.runs[0]!.error).toBe("probe transport down");
    expect(verdict.runs[1]!.error).toBe("tool-calling capability unproven");
  });

  it("rethrows RequestBudgetExceededError from the probe (cut semantics survive)", async () => {
    let calls = 0;
    const fetcher: FetchFn = vi.fn(async () => {
      calls += 1;
      if (calls === 1) return makeTextOnlyAbstainResponse();
      throw new RequestBudgetExceededError();
    });
    await expect(
      runSelectionCase(toolsFile, abstainCase("probe-budget-001"), { ...BASE_OPTS, fetcher })
    ).rejects.toThrow(RequestBudgetExceededError);
  });
});

// ---------------------------------------------------------------------------
// Pre-merge squad pin (R1-L3 F-1 / R2-1): the abstain capability gate is
// axis-scoped. A key-absent valid-text-only reply reaches resolveAbstainGate
// only on the abstain axis; on control / required-selection axes the no-call
// outcome fails via normal axis grading (FR-002, SC-002, charter C-005) even
// when capability is proven, and no probe fires.
// ---------------------------------------------------------------------------

describe("axis-scoped abstain gate (F-1/R2-1 pin)", () => {
  let toolsFile: Awaited<ReturnType<typeof parseTOOLSFile>>;

  beforeEach(async () => {
    toolsFile = await parseTOOLSFile(wellFormedToolsPath);
  });

  it("fails a control case on a key-absent text-only run even with proven capability", async () => {
    // Run 1 selects a real tool (self-evidences capability, fails the control
    // axis by design); run 2 answers text-only. Before the fix the gate
    // returned passed=true for run 2 — charter C-005 violation.
    const fetcher = sequencedReturn(
      () => makeToolCallResponse("list_files"),
      makeTextOnlyAbstainResponse
    );
    const testCase: ToolSelectionCase = {
      id: "axis-gate-control-001",
      scenario: "List the files in the /tmp directory.",
      expectedAxis: "control",
      controlRiggedTool: "__rigged_impossible__",
      runs: 2,
      pass_threshold: 1,
    };
    const verdict = await runSelectionCase(toolsFile, testCase, {
      ...BASE_OPTS,
      fetcher,
    });
    // No probe: the capability gate is abstain-axis only.
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(verdict.runs[0]!.passed).toBe(false); // control never passes
    expect(verdict.runs[1]!.passed).toBe(false);
    expect(verdict.runs[1]!.selectedTool).toBeNull();
    expect(verdict.runs[1]!.error).toBeUndefined();
    expect(verdict.passed).toBe(false); // charter: control MUST fail
  });

  it("fails a required-selection case on a key-absent text-only run even with proven capability", async () => {
    // Run 1 selects the expected tool (proven); run 2 replies text-only.
    // FR-002: a no-call outcome on a required-selection case fails it.
    const fetcher = sequencedReturn(
      () => makeToolCallResponse("send_email"),
      makeTextOnlyAbstainResponse
    );
    const verdict = await runSelectionCase(
      toolsFile,
      correctSelectionCase("axis-gate-selection-001", 2),
      { ...BASE_OPTS, fetcher }
    );
    // No probe: the capability gate is abstain-axis only.
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(verdict.runs[0]!.passed).toBe(true);
    expect(verdict.runs[1]!.passed).toBe(false);
    expect(verdict.runs[1]!.selectedTool).toBeNull();
    expect(verdict.runs[1]!.error).toBeUndefined();
    expect(verdict.passed).toBe(false); // 1 pass < threshold 2
  });
});
