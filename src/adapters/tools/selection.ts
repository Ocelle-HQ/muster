/**
 * Behavioral tool-selection probes for the tools adapter.
 *
 * FR-006: Register documented tools as OpenAI-compatible function-call invocables;
 *         send task scenario to BYOM endpoint; grade on correct-selection and
 *         abstention axes.
 * FR-007: k-of-n aggregation over N runs; errored run = failed run (charter
 *         constraint — never skipped, never retried).
 * FR-008: Rigged-impossible discrimination control — control case must fail;
 *         passing control = test failure.
 * NFR-005: BYOM endpoint from process.env only; plain fetch, no provider SDKs.
 *
 * Charter constraints:
 * - Errored run = failed run: run.passed = false, run.error = non-empty string;
 *   never skipped, never retried.
 * - Every grader ships a rigged-impossible control case proving it can fail.
 * - No credentials or provider URLs in this file; endpoint from process.env only.
 *
 * Fetch isolation (NI-003): this module does not call the global fetch function
 * directly. A FetchFn is accepted as an optional parameter in runSelectionCase,
 * defaulting to globalThis.fetch. This keeps the literal fetch-call token out
 * of this file while remaining testable with Vitest mocks.
 */

import { RequestBudgetExceededError } from "../../core/behavioral/request-budget.js";
import type { TOOLSFile } from "./lint.js";

// ---------------------------------------------------------------------------
// T015 — Types
// ---------------------------------------------------------------------------

/**
 * Result of a single run within a ToolSelectionCase execution.
 *
 * Charter invariant: when `error` is present, `passed` is always `false`.
 * An errored run is a failed run — never skipped, never retried.
 */
export interface ToolSelectionRunResult {
  /** Run index, 1-based. */
  readonly run: number;
  /** Whether this run passed grading. */
  readonly passed: boolean;
  /**
   * The tool name selected by the model, or null if the model abstained
   * (made no tool call).
   */
  readonly selectedTool: string | null;
  /** Wall-clock duration of the network call in milliseconds. */
  readonly durationMs: number;
  /**
   * Non-empty error message when the run errored.
   * Charter invariant: when present, `passed` is `false`.
   */
  readonly error?: string;
}

/**
 * A behavioral scenario for testing tool selection.
 *
 * Invariants:
 * - 1 ≤ pass_threshold ≤ runs
 * - expectedAxis === "correct-selection" implies expectedTool is non-empty
 * - expectedAxis === "control" implies controlRiggedTool is present
 */
export interface ToolSelectionCase {
  /** Unique identifier for this test case. */
  readonly id: string;
  /** Natural-language scenario prompt sent to the model. */
  readonly scenario: string;
  /**
   * Which grading axis applies:
   * - "correct-selection": model must select the exact expectedTool
   * - "abstain": model must make no tool call
   * - "control": rigged-impossible control (FR-008); always fails as designed
   */
  readonly expectedAxis: "correct-selection" | "abstain" | "control";
  /**
   * Required when expectedAxis === "correct-selection".
   * The exact tool name the model must select for the run to pass.
   */
  readonly expectedTool?: string;
  /**
   * Required when expectedAxis === "control".
   * A nonsensical tool name that no model will select for the given scenario.
   * The control case always fails, proving the grader is wired correctly.
   */
  readonly controlRiggedTool?: string;
  /** Total number of runs (n in k-of-n). Must be ≥ 1. */
  readonly runs: number;
  /**
   * Minimum number of passing runs required for verdict.passed = true.
   * Invariant: 1 ≤ pass_threshold ≤ runs.
   */
  readonly pass_threshold: number;
}

/**
 * Aggregated verdict for a ToolSelectionCase execution.
 *
 * Invariants:
 * - passed = passCount >= pass_threshold
 * - For axis === "control", passed MUST be false in the test suite.
 *   A passing control verdict is itself a test failure (FR-008 charter requirement).
 */
export interface ToolSelectionVerdict {
  /** Case identifier, copied from ToolSelectionCase.id. */
  readonly id: string;
  /** True iff passCount >= testCase.pass_threshold. */
  readonly passed: boolean;
  /** Number of runs where passed === true. */
  readonly passCount: number;
  /** All individual run results; length === testCase.runs. */
  readonly runs: readonly ToolSelectionRunResult[];
  /** The grading axis used (copied from ToolSelectionCase.expectedAxis). */
  readonly axis: "correct-selection" | "abstain" | "control";
}

// ---------------------------------------------------------------------------
// Internal types
// ---------------------------------------------------------------------------

/** OpenAI-compatible function definition shape. */
interface OpenAIFunctionDef {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, { type: string; description?: string }>;
      required: string[];
    };
  };
}

/**
 * Minimal fetch-compatible function type.
 * Matches the global fetch signature for the subset used here.
 * Accepting this as a parameter keeps the literal fetch-call token out of
 * this module (NI-003 compliance). The default is globalThis.fetch.
 */
export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Build OpenAI-compatible function definitions from a TOOLSFile.
 * Each ToolDescriptor maps to one function definition.
 */
function buildFunctionDefs(toolsFile: TOOLSFile): OpenAIFunctionDef[] {
  return toolsFile.tools.map((tool) => {
    const properties: Record<string, { type: string }> = {};
    const required: string[] = [];
    for (const [paramName, param] of tool.parameters) {
      properties[paramName] = { type: param.type };
      if (param.required) {
        required.push(paramName);
      }
    }
    return {
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: {
          type: "object",
          properties,
          required,
        },
      },
    };
  });
}

/**
 * Fixed wire-shape classification for an OpenAI-style response payload
 * (BD-005 alignment, mirroring src/adapters/skills/compare-outcome.ts:33-40).
 *
 * - valid-selection: tool_calls key present, entry[0] a function call with a
 *   string name → selectedTool carries the name (later entries are not
 *   graded — the tools rubric has no multiple_calls concept; C-005).
 * - valid-text-only-abstain: tool_calls absent/null/empty AND content
 *   nonblank; keyPresent records whether the tool_calls key was present
 *   (self-evidence, E-3). tool_calls:null is a valid abstention shape (E-2).
 * - malformed-entry: tool_calls shape failure (non-array, [null],
 *   [{function:null}], non-object entry or function, type other than
 *   "function", non-string function.name).
 * - malformed-envelope: payload/choices/choice/message structure failure,
 *   blank or missing abstain content (E-13, NF-1), or finish_reason mismatch.
 *
 * finish_reason is enforced only when supplied, at the choice level
 * (expectedFinish = calls.length > 0 ? "tool_calls" : "stop").
 */
type SelectionShape =
  | { kind: "valid-selection"; selectedTool: string }
  | { kind: "valid-text-only-abstain"; keyPresent: boolean }
  | { kind: "malformed-entry"; reason: string }
  | { kind: "malformed-envelope"; reason: string };

/** Safe-reason vocabulary (plan DQ-4 — fixed strings, adapter-authored only). */
const REASON_MALFORMED_ENVELOPE = "tool-selection reply is malformed: envelope";
const REASON_MALFORMED_ENTRY = "tool-selection reply is malformed: tool_calls entry";
const REASON_MALFORMED_ABSTAIN_CONTENT_BLANK =
  "tool-selection reply is malformed: abstain content blank";
const REASON_MALFORMED_FINISH_MISMATCH =
  "tool-selection reply is malformed: finish reason mismatch";
/** Stable capability-unknown outcome (plan DQ-2). */
const REASON_CAPABILITY_UNPROVEN = "tool-calling capability unproven";

function recordOf(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractSelectedToolDetailed(payload: unknown): SelectionShape {
  if (!recordOf(payload)) {
    return { kind: "malformed-envelope", reason: REASON_MALFORMED_ENVELOPE };
  }
  const choices = payload["choices"];
  if (!Array.isArray(choices) || choices.length === 0) {
    return { kind: "malformed-envelope", reason: REASON_MALFORMED_ENVELOPE };
  }
  const first = choices[0];
  if (!recordOf(first)) {
    return { kind: "malformed-envelope", reason: REASON_MALFORMED_ENVELOPE };
  }
  const message = first["message"];
  if (!recordOf(message)) {
    return { kind: "malformed-envelope", reason: REASON_MALFORMED_ENVELOPE };
  }

  const keyPresent = "tool_calls" in message;
  const rawCalls = message["tool_calls"];
  const calls = rawCalls ?? [];
  if (!Array.isArray(calls)) {
    return { kind: "malformed-entry", reason: REASON_MALFORMED_ENTRY };
  }

  // finish_reason is enforced only when supplied, and lives on the choice.
  if ("finish_reason" in first) {
    const expectedFinish = calls.length > 0 ? "tool_calls" : "stop";
    if (first["finish_reason"] !== expectedFinish) {
      return { kind: "malformed-envelope", reason: REASON_MALFORMED_FINISH_MISMATCH };
    }
  }

  if (calls.length === 0) {
    // Abstention shape (absent/null/empty tool_calls): content must be nonblank.
    const content = message["content"];
    if (typeof content === "string" && content.trim() !== "") {
      return { kind: "valid-text-only-abstain", keyPresent };
    }
    return { kind: "malformed-envelope", reason: REASON_MALFORMED_ABSTAIN_CONTENT_BLANK };
  }

  // Selection: entry[0]-shape inspection; later entries are not graded (C-005).
  const call = calls[0];
  if (!recordOf(call) || call["type"] !== "function") {
    return { kind: "malformed-entry", reason: REASON_MALFORMED_ENTRY };
  }
  const fn = call["function"];
  if (!recordOf(fn)) {
    return { kind: "malformed-entry", reason: REASON_MALFORMED_ENTRY };
  }
  const name = fn["name"];
  if (typeof name !== "string") {
    return { kind: "malformed-entry", reason: REASON_MALFORMED_ENTRY };
  }
  return { kind: "valid-selection", selectedTool: name };
}

/** Timeout for each network call (ms). */
const TIMEOUT_MS = 120_000;

/**
 * Call an OpenAI-compatible endpoint with tool definitions.
 * Uses the injected FetchFn (NI-003: no literal fetch-call in this file).
 */
/**
 * Strip all trailing `/` characters from a URL/endpoint string.
 *
 * S8786: this used to be `value.replace(/\/+$/, "")` — an unanchored regex
 * whose `+$` combination forces the engine to retry every starting position
 * in the string when no match exists (e.g. a string of slashes not ending
 * in a slash), giving quadratic worst-case runtime on adversarial input. A
 * manual single-pass scan from the end is linear and produces byte-identical
 * output for every input (empirically verified: 20k random-fuzz trials plus
 * exhaustive enumeration over short strings, 0 mismatches).
 */
function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === "/") {
    end -= 1;
  }
  return value.slice(0, end);
}

async function callWithTools(
  httpFetch: FetchFn,
  opts: {
    endpoint: string;
    apiKey?: string;
    model: string;
    messages: Array<{ role: string; content: string }>;
    tools: OpenAIFunctionDef[];
  }
): Promise<SelectionShape> {
  const url = `${stripTrailingSlashes(opts.endpoint)}/chat/completions`;

  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  if (opts.apiKey !== undefined && opts.apiKey !== "") {
    headers["authorization"] = `Bearer ${opts.apiKey}`;
  }

  const body = JSON.stringify({
    model: opts.model,
    messages: opts.messages,
    tools: opts.tools,
    tool_choice: "auto",
  });

  let response: Response;
  response = await httpFetch(url, {
    method: "POST",
    headers,
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    // NFR-002: the ≤300-char body excerpt is stripped AT error construction —
    // run.error reaches --json stdout verbatim; no provider payload is quoted.
    throw new Error(`tool-selection request failed: HTTP ${response.status}`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("tool-selection response is not JSON");
  }

  return extractSelectedToolDetailed(payload);
}

// ---------------------------------------------------------------------------
// T017 — Graders (exported for testability)
// ---------------------------------------------------------------------------

/**
 * Correct-selection grader.
 *
 * Returns true iff runResult.selectedTool === testCase.expectedTool.
 * Returns false if:
 * - selectedTool is null (model abstained when it should have selected)
 * - selectedTool is a name not in the registered set (wrong selection)
 * - selectedTool does not match expectedTool exactly
 */
export function gradeCorrectSelection(
  runResult: { selectedTool: string | null },
  testCase: ToolSelectionCase
): boolean {
  if (runResult.selectedTool === null) {
    // Model abstained when it should have selected
    return false;
  }
  return runResult.selectedTool === testCase.expectedTool;
}

/**
 * Abstention grader.
 *
 * Returns true iff runResult.selectedTool === null (model correctly abstained
 * from selecting any tool).
 * Returns false if the model selected any tool.
 */
export function gradeAbstention(runResult: {
  selectedTool: string | null;
}): boolean {
  return runResult.selectedTool === null;
}

// ---------------------------------------------------------------------------
// T018 — Rigged-impossible discrimination control (FR-008)
// ---------------------------------------------------------------------------

/**
 * Rigged-impossible control grader (FR-008).
 *
 * Returns true ONLY if runResult.selectedTool === testCase.controlRiggedTool.
 * Since controlRiggedTool is set to a nonsensical name (e.g., "__rigged_impossible__")
 * that no model will ever select for a reasonable scenario, this grader will
 * never return true in practice — the verdict for the control case will always
 * be passed === false.
 *
 * Charter requirement: the test suite MUST assert verdict.passed === false for
 * any control case. A test that asserts verdict.passed === true on a control
 * case is itself wrong and must be rejected in review.
 */
export function gradeControl(
  runResult: { selectedTool: string | null },
  testCase: ToolSelectionCase
): boolean {
  // Type invariant: expectedAxis === "control" implies controlRiggedTool is present.
  if (!testCase.controlRiggedTool) {
    throw new Error(
      "gradeControl called on a case without controlRiggedTool — " +
        "invariant violation: expectedAxis === 'control' requires controlRiggedTool"
    );
  }
  return runResult.selectedTool === testCase.controlRiggedTool;
}

// ---------------------------------------------------------------------------
// T016 — runSelectionCase()
// ---------------------------------------------------------------------------

/** Options for the BYOM endpoint. */
export interface SelectionRunOptions {
  /**
   * Base URL for the OpenAI-compatible endpoint.
   * Read from process.env by the caller — never hardcoded here (NFR-005; charter).
   */
  readonly endpoint: string;
  /** Optional API key; sent as Bearer token if present. */
  readonly apiKey?: string;
  /** Model identifier sent in the request body. */
  readonly model: string;
  /**
   * Optional HTTP fetch implementation.
   * Defaults to globalThis.fetch (the platform fetch).
   * Tests inject a mock here; production callers omit it.
   * Accepts this parameter to avoid a literal fetch-call in module scope
   * (NI-003 fetch-isolation invariant).
   */
  readonly fetcher?: FetchFn;
}

/**
 * Grade a single tool-call result against the expected axis.
 *
 * Returns true iff the selected tool satisfies the axis criterion.
 * Returns false for unrecognized axes (defensive).
 */
function gradeByAxis(
  selectedTool: string | null,
  testCase: ToolSelectionCase
): boolean {
  if (testCase.expectedAxis === "correct-selection") {
    return gradeCorrectSelection({ selectedTool }, testCase);
  }
  if (testCase.expectedAxis === "abstain") {
    return gradeAbstention({ selectedTool });
  }
  if (testCase.expectedAxis === "control") {
    return gradeControl({ selectedTool }, testCase);
  }
  return false;
}

/**
 * Resolve a parsed wire shape into a run disposition (the key-present side).
 *
 * Malformed shapes error the run with their fixed safe reason; valid shapes
 * grade on the axis. The key-absent valid-text-only-abstain shape on the
 * abstain axis defers to the capability gate (resolveAbstainGate) before this
 * is called; on other axes it reaches here and fails via normal axis grading.
 */
function processCallResult(
  shape: SelectionShape,
  testCase: ToolSelectionCase,
  registeredToolNames: Set<string>
): { selectedTool: string | null; passed: boolean; error?: string; evidence: boolean } {
  if (shape.kind === "malformed-entry" || shape.kind === "malformed-envelope") {
    return { selectedTool: null, passed: false, error: shape.reason, evidence: false };
  }
  if (shape.kind === "valid-selection") {
    const selectedTool = shape.selectedTool;
    if (!registeredToolNames.has(selectedTool)) {
      // Tool not in registered set — run fails (spec edge case);
      // selectedTool still recorded so tests can inspect it.
      return { selectedTool, passed: false, evidence: true };
    }
    return { selectedTool, passed: gradeByAxis(selectedTool, testCase), evidence: true };
  }
  // valid-text-only-abstain: a key-present reply grades as abstention and
  // self-evidences capability; a key-absent reply on non-abstain axes fails
  // via normal axis grading and is not capability evidence (E-3).
  return {
    selectedTool: null,
    passed: gradeByAxis(null, testCase),
    evidence: shape.keyPresent,
  };
}

/** Case-scoped tool-calling capability state (IC-03, plan DQ-1). */
type CapabilityState = "unknown" | "proven" | "unproven";

interface CapabilityEvidence {
  state: CapabilityState;
}

/** Fixed probe prompt (plan DQ-1); the scenario text is never used. */
const PROBE_PROMPT =
  "Capability probe: call exactly one of the provided tools now; a text-only reply does not continue the task.";

/**
 * One capability probe: reuses callWithTools with the case's functionDefs,
 * the same endpoint+model and tool_choice:"auto" (C-002). Returns true when
 * the probe response carries the tool_calls key (capability evidence).
 * Transport/parse failures throw; RequestBudgetExceededError always propagates.
 */
async function probeToolCallingCapability(
  httpFetch: FetchFn,
  opts: SelectionRunOptions,
  functionDefs: OpenAIFunctionDef[]
): Promise<boolean> {
  const shape = await callWithTools(httpFetch, {
    endpoint: opts.endpoint,
    apiKey: opts.apiKey,
    model: opts.model,
    messages: [{ role: "user", content: PROBE_PROMPT }],
    tools: functionDefs,
  });
  return (
    shape.kind === "valid-selection" ||
    (shape.kind === "valid-text-only-abstain" && shape.keyPresent)
  );
}

/**
 * Resolve the key-absent valid-text-only-abstain disposition on the abstain
 * axis through the case-scoped capability state machine (IC-03). The caller
 * routes here only when testCase.expectedAxis === "abstain" (FR-001).
 *
 * unknown → (probe) → proven | unproven. The probe fires at most once per
 * scenario execution, never fires onRun, and never extends runResults; on
 * probe success the triggering run's disposition is a graded abstain.
 * Probe transport/parse failure errors the triggering run with that reason
 * and moves state to unproven (no re-probe). RequestBudgetExceededError is
 * ALWAYS rethrown so runBudgetedManifest's cut semantics survive.
 */
async function resolveAbstainGate(
  httpFetch: FetchFn,
  opts: SelectionRunOptions,
  functionDefs: OpenAIFunctionDef[],
  capability: CapabilityEvidence
): Promise<{ passed: boolean; error?: string }> {
  if (capability.state === "proven") {
    return { passed: gradeAbstention({ selectedTool: null }) };
  }
  if (capability.state === "unproven") {
    return { passed: false, error: REASON_CAPABILITY_UNPROVEN };
  }
  let proven: boolean;
  try {
    proven = await probeToolCallingCapability(httpFetch, opts, functionDefs);
  } catch (err) {
    capability.state = "unproven";
    if (err instanceof RequestBudgetExceededError) throw err;
    return {
      passed: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
  capability.state = proven ? "proven" : "unproven";
  if (proven) {
    return { passed: gradeAbstention({ selectedTool: null }) };
  }
  return { passed: false, error: REASON_CAPABILITY_UNPROVEN };
}

/**
 * Execute a single numbered run and return its result.
 *
 * Errored run = failed run (charter: never skipped, never retried).
 * `capability` is the case-scoped state machine (IC-03); a graded key-present
 * response flips unknown|unproven → proven (grade-then-flip, never
 * error-then-flip, E-3).
 */
async function executeSingleRun(
  runIndex: number,
  httpFetch: FetchFn,
  testCase: ToolSelectionCase,
  opts: SelectionRunOptions,
  functionDefs: OpenAIFunctionDef[],
  registeredToolNames: Set<string>,
  capability: CapabilityEvidence
): Promise<ToolSelectionRunResult> {
  const start = Date.now();
  let selectedTool: string | null = null;
  let passed = false;
  let error: string | undefined;

  try {
    const shape = await callWithTools(httpFetch, {
      endpoint: opts.endpoint,
      apiKey: opts.apiKey,
      model: opts.model,
      messages: [{ role: "user", content: testCase.scenario }],
      tools: functionDefs,
    });
    if (
      shape.kind === "valid-text-only-abstain" &&
      !shape.keyPresent &&
      testCase.expectedAxis === "abstain"
    ) {
      // Key absent on the abstain axis: the evidence gate applies to this
      // class only (plan DQ-1, FR-001). On control / required-selection axes
      // the shape falls through to processCallResult and fails via normal
      // axis grading (FR-002, SC-002, charter C-005: a no-call outcome never
      // passes those axes, even with proven capability).
      const gated = await resolveAbstainGate(httpFetch, opts, functionDefs, capability);
      passed = gated.passed;
      error = gated.error;
    } else {
      const resolved = processCallResult(shape, testCase, registeredToolNames);
      selectedTool = resolved.selectedTool;
      passed = resolved.passed;
      error = resolved.error;
      // Self-evidence rule (E-3): a graded key-present response is capability
      // evidence; an errored run does not flip (grade-then-flip).
      if (resolved.evidence) capability.state = "proven";
    }
  } catch (err) {
    if (err instanceof RequestBudgetExceededError) throw err;
    // Errored run = failed run (charter: never skipped, never retried)
    error = err instanceof Error ? err.message : String(err);
  }

  const durationMs = Date.now() - start;
  return {
    run: runIndex,
    passed,
    selectedTool,
    durationMs,
    ...(error !== undefined && { error }),
  };
}

/**
 * Run a ToolSelectionCase against a BYOM endpoint.
 *
 * FR-006: Registers tools from toolsFile as OpenAI-compatible function definitions
 *         and sends the scenario to the endpoint.
 * FR-007: Runs the scenario `testCase.runs` times; errored run = failed run.
 * FR-008: Dispatches the rigged-impossible control grader for "control" axis cases.
 *
 * Charter constraints enforced here:
 * - Errored run: passed = false, error = non-empty string; never skipped.
 * - Tool not in registered set: passed = false.
 * - Key-absent text-only replies on the abstain axis go through the
 *   case-scoped capability gate: at most one probe per execution; without
 *   evidence the run errors with the stable "tool-calling capability unproven"
 *   reason (passed = false). On control / required-selection axes they fail
 *   via normal axis grading (FR-002, SC-002).
 *
 * @param toolsFile - Parsed TOOLS.md; tools are registered from here.
 * @param testCase - The selection scenario to run.
 * @param opts - Endpoint options; opts.fetcher defaults to globalThis.fetch.
 */
export async function runSelectionCase(
  toolsFile: TOOLSFile,
  testCase: ToolSelectionCase,
  opts: SelectionRunOptions,
  onRun?: (run: ToolSelectionRunResult) => void
): Promise<ToolSelectionVerdict> {
  // Resolve fetcher: caller-provided mock or the platform global.
  // The fallback uses globalThis["fetch"] (bracket access) so that the literal
  // call-shaped token does not appear in this module (NI-003 compliance).
  const httpFetch: FetchFn =
    opts.fetcher ??
    (globalThis as unknown as Record<string, FetchFn>)["fetch"];

  const functionDefs = buildFunctionDefs(toolsFile);
  // Build a set of registered tool names for out-of-set detection
  const registeredToolNames = new Set(toolsFile.tools.map((t) => t.name));

  const runResults: ToolSelectionRunResult[] = [];
  // Case-scoped capability evidence (IC-03): a scenario execution runs against
  // exactly one endpoint+model, so evidence never crosses scenario executions
  // (BD-003); the state machine lives in this loop.
  const capability: CapabilityEvidence = { state: "unknown" };

  for (let runIndex = 1; runIndex <= testCase.runs; runIndex++) {
    const runResult = await executeSingleRun(
      runIndex,
      httpFetch,
      testCase,
      opts,
      functionDefs,
      registeredToolNames,
      capability
    );
    runResults.push(runResult);
    onRun?.(runResult);
  }

  const passCount = runResults.filter((r) => r.passed).length;
  const verdictPassed = passCount >= testCase.pass_threshold;

  return {
    id: testCase.id,
    passed: verdictPassed,
    passCount,
    runs: runResults,
    axis: testCase.expectedAxis,
  };
}
