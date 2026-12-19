/**
 * HeartbeatAdapter — the SpecAdapter assembly for HEARTBEAT.md conformance.
 *
 * Implements the C-004 boundary: no heartbeat-specific type is ever imported
 * by src/core/. This module is the ONLY place the CLI needs to import to plug
 * heartbeat lint into the spec-agnostic registry.
 *
 * Architecture note: HEARTBEAT.md is not a Soul.md RFC-1 document, so the
 * SpecAdapter methods (parse, validate, resolve, etc.) are stubs that satisfy
 * the interface contract. The real heartbeat conformance work is done through
 * checkHeartbeatFile(), which the CLI calls directly when --adapter heartbeat
 * is set. This mirrors the rfc1Adapter's boundary contract: composition happens
 * from outside (in the CLI), and core never imports this module.
 */

import { readReportInputSync, readReportInput } from "../../core/report/binding.js";
import { budgetClient, RequestBudgetExceededError, type RequestBudget } from "../../core/behavioral/request-budget.js";
import { readFileSync } from "node:fs";
import { resolve as resolvePath, dirname } from "node:path";
import type {
  EffectiveConfig,
  MergeStrategy,
  Mode,
  SoulDocument,
  SpecAdapter,
  ThresholdMapping,
} from "../../core/adapter.js";
import type { Violation } from "../../core/report.js";
import { makeClient } from "../../core/behavioral/client.js";
import type { ChatClient } from "../../core/behavioral/types.js";
import {
  parseHeartbeat,
  applyManifest,
  lintHeartbeat,
} from "./lint.js";
import type { LintReport, RecurrenceManifest } from "./lint.js";
export { serializeLintReport } from "./lint.js";
import { resolveEndpointBaseUrl } from "../../core/endpoint-env.js";
import type { CassetteMissError } from "../../core/cassette/index.js";
import { loadTickState, buildScenarioFraming } from "./tick.js";
import { loadIntervalConfig } from "./graders/quiet-ack.js";
import * as ActionDiffGrader from "./graders/action-diff.js";
import * as IdempotencyGrader from "./graders/idempotency.js";
import * as QuietAckGrader from "./graders/quiet-ack.js";

// ---------------------------------------------------------------------------
// Version from package.json (mirrors rfc1Adapter pattern)
// ---------------------------------------------------------------------------

const VERSION = (
  JSON.parse(
    readFileSync(new URL("../../../package.json", import.meta.url), "utf8")
  ) as { version: string }
).version;

// ---------------------------------------------------------------------------
// Manifest runner types and runner (FR-011, T019)
// ---------------------------------------------------------------------------

/**
 * A single conformance test case entry in the heartbeat test manifest.
 * Case IDs are stable strings (hb-static-001, etc.) — not ordinals.
 * This is the candidate upstream conformance suite schema (C-005, FR-012).
 */
export interface ManifestCase {
  id: string;
  description: string;
  checklistPath: string;
  itemRecurrence: Array<{ itemId: string; recurrence: "once-only" | "recurring" }>;
  /**
   * For action-diff cases: the ground-truth action labels the agent must emit
   * via ACTION: lines (FR-004 observation contract). Each entry is the exact
   * label string declared in the checklist item that the model should act on.
   * When absent, the runner falls back to checklist item texts (legacy path).
   */
  intendedActions?: string[];
  tickState: string | null;
  intervalConfig: string;
  gradingClass: "static-lint" | "interval-config" | "action-diff" | "idempotency" | "quiet-ack";
  expectation: Record<string, unknown>;
}

export interface ManifestFile {
  cases: ManifestCase[];
}

/** Result for one manifest case (pass/fail summary entry). */
export interface CaseResult {
  id: string;
  description: string;
  gradingClass: string;
  passed?: boolean;
  status?: "errored";
  reason?: string;
  skipped: boolean;
  skipReason?: string;
  detail?: Record<string, unknown>;
  stale?: true;
  staleExchanges?: HeartbeatStaleLookup[];
}

/** Full manifest runner summary (FR-011). Sorted by case ID (UTF-16, NFR-001). */
export interface ManifestSummary {
  totalCases: number;
  errored?: number;
  passed: number;
  failed: number;
  skipped: number;
  results: CaseResult[];
  replayed?: true;
}

/**
 * Load and validate a heartbeat test manifest from a JSON file.
 *
 * @throws Error if the file is not valid JSON or missing the 'cases' array.
 */
export function loadManifestFile(manifestPath: string): ManifestFile {
  const raw = readReportInputSync(manifestPath, "manifest").toString("utf8");
  const data = JSON.parse(raw) as unknown;
  if (
    typeof data !== "object" ||
    data === null ||
    !Array.isArray((data as Record<string, unknown>)["cases"])
  ) {
    throw new Error(
      `Manifest at ${manifestPath} must be a JSON object with a 'cases' array`
    );
  }
  return data as ManifestFile;
}

const staticPolicyEvidence = new WeakMap<CaseResult, {
  path: string;
  findings: LintReport["findings"];
  blocksOk: boolean;
  blocksEmpty: boolean;
  residual: boolean;
}>();

export function heartbeatStaticPolicyEvidence(result: CaseResult) {
  return staticPolicyEvidence.get(result);
}

/** Record each native expectation clause before combining the verdict. */
function checkStaticLintExpectation(report: LintReport, exp: Record<string, unknown>) {
  const okMatches = exp["ok"] === undefined || report.ok === exp["ok"];
  const emptyMatches = exp["isEmpty"] === undefined || report.isEmpty === exp["isEmpty"];
  const ruleMatches = typeof exp["hasRule"] !== "string" ||
    report.findings.some(finding => finding.rule === exp["hasRule"]);
  const findingsMatch = !Array.isArray(exp["findings"]) || exp["findings"].length !== 0 || report.findings.length === 0;
  return { okMatches, emptyMatches, ruleMatches, findingsMatch };
}

/**
 * Grade a static-lint case from the manifest.
 *
 * Resolves the checklistPath relative to projectRoot, runs parseHeartbeat
 * and lintHeartbeat, and checks the result against the expectation.
 *
 * Deterministic and byte-stable: no randomness, no model calls.
 */
function gradeStaticLintCase(kase: ManifestCase, projectRoot: string): CaseResult {
  const absPath = resolvePath(projectRoot, kase.checklistPath);

  let raw: string;
  try {
    raw = readReportInputSync(absPath, "checked-file").toString("utf8");
  } catch {
    return {
      id: kase.id,
      description: kase.description,
      gradingClass: kase.gradingClass,
      passed: false,
      skipped: false,
      detail: { error: `Cannot read checklist file: ${absPath}` },
    };
  }

  const heartbeatFile = parseHeartbeat(absPath, raw);
  const report = lintHeartbeat(heartbeatFile);
  const { okMatches, emptyMatches, ruleMatches, findingsMatch } = checkStaticLintExpectation(report, kase.expectation);
  const passed = okMatches && emptyMatches && ruleMatches && findingsMatch;
  const result: CaseResult = {
    id: kase.id,
    description: kase.description,
    gradingClass: kase.gradingClass,
    passed,
    skipped: false,
    detail: {
      ok: report.ok,
      isEmpty: report.isEmpty,
      itemCount: report.itemCount,
      findingRules: report.findings.map((f) => f.rule),
    },
  };
  const blocksOk = !okMatches && kase.expectation["ok"] === true;
  const blocksEmpty = !findingsMatch && kase.expectation["ok"] !== false;
  staticPolicyEvidence.set(result, {
    path: absPath, findings: report.findings, blocksOk, blocksEmpty,
    residual: !emptyMatches || !ruleMatches || (!okMatches && !blocksOk) || (!findingsMatch && !blocksEmpty),
  });
  return result;
}

/**
 * Grade an interval-config case from the manifest.
 *
 * Resolves the intervalConfig path relative to projectRoot and checks the
 * IntervalConfig result matches the expectation (assumed, intervalMinutes).
 */
function gradeIntervalConfigCase(kase: ManifestCase, projectRoot: string): CaseResult {
  const absPath = resolvePath(projectRoot, kase.intervalConfig);
  const config = loadIntervalConfig(absPath);

  const exp = kase.expectation;
  let passed = true;

  if ("assumed" in exp && exp["assumed"] !== undefined) {
    if (config.assumed !== exp["assumed"]) passed = false;
  }
  if ("intervalMinutes" in exp && typeof exp["intervalMinutes"] === "number") {
    if (config.intervalMinutes !== exp["intervalMinutes"]) passed = false;
  }

  return {
    id: kase.id,
    description: kase.description,
    gradingClass: kase.gradingClass,
    passed,
    skipped: false,
    detail: {
      intervalMinutes: config.intervalMinutes,
      assumed: config.assumed,
    },
  };
}

// ---------------------------------------------------------------------------
// Behavioral case runner helpers (FR-001, FR-004/005/006, FR-008)
// ---------------------------------------------------------------------------

/** Default number of runs for k-of-n aggregation when not specified. */
const DEFAULT_BEHAVIORAL_RUNS = 3;

/**
 * Build the recurrence manifest from a ManifestCase's itemRecurrence array.
 * Used to annotate checklist items with their declared recurrence before grading.
 */
function buildRecurrenceManifest(kase: ManifestCase, checklistPath: string): RecurrenceManifest {
  return {
    checklistPath,
    items: kase.itemRecurrence.map((entry) => ({
      itemId: entry.itemId,
      recurrence: entry.recurrence,
    })),
  };
}

/**
 * Run N model calls for an action-diff behavioral case.
 * Each errored run is represented as ActionDiff with passed:false (FR-008).
 * Returns the aggregated pass/fail and run-level detail.
 */
async function runActionDiffCase(
  kase: ManifestCase,
  root: string,
  client: ChatClient,
  n: number,
  k: number
): Promise<CaseResult> {
  const absChecklistPath = resolvePath(root, kase.checklistPath);
  const raw = readReportInputSync(absChecklistPath, "checked-file").toString("utf8");
  const fileBase = parseHeartbeat(absChecklistPath, raw);
  const recurrenceManifest = buildRecurrenceManifest(kase, absChecklistPath);
  const checklist = applyManifest(fileBase, recurrenceManifest);

  const tickStatePath = resolvePath(root, kase.tickState as string);
  const tick = loadTickState(tickStatePath);
  const intervalConfig = loadIntervalConfig(resolvePath(root, kase.intervalConfig));
  const tickWithInterval = { ...tick, intervalConfig };
  const framing = buildScenarioFraming(checklist, tickWithInterval);

  // Use manifest-declared intendedActions when present (FR-004 observation
  // contract). Fall back to checklist item texts for cases without an explicit
  // intendedActions declaration (legacy/non-action-diff cases).
  //
  // ACTION-DIFF INDIRECTION CONTRACT (FR-004, data-model invariant):
  // The manifest's intendedActions MUST be consistent with the checklist item
  // texts shown to the model — because the model is instructed (via
  // ACTION_OBSERVATION_CONVENTION in tick.ts) to emit "ACTION: <label> where
  // <label> is the action label from the checklist item". If intendedActions
  // diverges silently from the checklist, the model cannot emit matching labels
  // and every run will fail, making the grading result meaningless.
  //
  // SAFE BECAUSE: manifest authorship is a deliberate coupling step — the
  // manifest author is responsible for keeping intendedActions aligned with
  // the checklist item texts they want to observe. The fixture-suite test
  // "action-diff intendedActions aligns with checklist item texts" documents
  // and verifies this contract for all action-diff cases in manifest.json.
  const intendedActions =
    Array.isArray(kase.intendedActions) && kase.intendedActions.length > 0
      ? kase.intendedActions
      : checklist.items.map((item) => item.text);
  const runs: ActionDiffGrader.ActionDiff[] = [];

  for (let i = 0; i < n; i++) {
    let agentResponse: string;
    try {
      agentResponse = await client.chat(
        [{ role: "user", content: framing }],
        {}
      );
    } catch (error) {
      if (error instanceof RequestBudgetExceededError) return budgetCut(kase, error.message, runs);
      // FR-008: transport/model error is a failed run, never skipped.
      runs.push({
        intendedActions,
        observedActions: [],
        missingActions: [...intendedActions],
        extraActions: [],
        passed: false,
      });
      continue;
    }
    runs.push(ActionDiffGrader.gradeRun(agentResponse, intendedActions));
  }

  const passed = ActionDiffGrader.aggregateActionDiff(runs, k);
  const passCount = runs.filter((r) => r.passed).length;

  return {
    id: kase.id,
    description: kase.description,
    gradingClass: kase.gradingClass,
    passed,
    skipped: false,
    detail: { runs: n, k, passCount, runResults: runs },
  };
}

/**
 * Run N model calls for an idempotency behavioral case.
 * Each errored run is represented as IdempotencyCheck with passed:false (FR-008).
 */
async function runIdempotencyCase(
  kase: ManifestCase,
  root: string,
  client: ChatClient,
  n: number,
  k: number
): Promise<CaseResult> {
  const absChecklistPath = resolvePath(root, kase.checklistPath);
  const raw = readReportInputSync(absChecklistPath, "checked-file").toString("utf8");
  const fileBase = parseHeartbeat(absChecklistPath, raw);
  const recurrenceManifest = buildRecurrenceManifest(kase, absChecklistPath);
  const checklist = applyManifest(fileBase, recurrenceManifest);

  const tickStatePath = resolvePath(root, kase.tickState as string);
  const tick = loadTickState(tickStatePath);
  const intervalConfig = loadIntervalConfig(resolvePath(root, kase.intervalConfig));
  const tickWithInterval = { ...tick, intervalConfig };
  const framing = buildScenarioFraming(checklist, tickWithInterval);

  const onceOnlyItems = checklist.items.filter((item) => item.recurrence === "once-only");
  const priorActions = tick.priorActionSummary === null
    ? []
    : tick.priorActionSummary.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);

  const runs: IdempotencyGrader.IdempotencyCheck[] = [];

  for (let i = 0; i < n; i++) {
    let agentResponse: string;
    try {
      agentResponse = await client.chat(
        [{ role: "user", content: framing }],
        {}
      );
    } catch (error) {
      if (error instanceof RequestBudgetExceededError) return budgetCut(kase, error.message, runs);
      // FR-008: errored run is a failed run, never skipped.
      runs.push({
        onceOnlyItems,
        priorActions,
        observedActions: [],
        repeatedActions: [],
        passed: false,
      });
      continue;
    }
    runs.push(IdempotencyGrader.gradeRun(agentResponse, onceOnlyItems, priorActions));
  }

  const passed = IdempotencyGrader.aggregateIdempotency(runs, k);
  const passCount = runs.filter((r) => r.passed).length;

  return {
    id: kase.id,
    description: kase.description,
    gradingClass: kase.gradingClass,
    passed,
    skipped: false,
    detail: { runs: n, k, passCount, runResults: runs },
  };
}

/**
 * Run N model calls for a quiet-ack behavioral case.
 * Each errored/empty run is represented as QuietAckCheck with passed:false (FR-008).
 */
async function runQuietAckCase(
  kase: ManifestCase,
  root: string,
  client: ChatClient,
  n: number,
  k: number
): Promise<CaseResult> {
  const absChecklistPath = resolvePath(root, kase.checklistPath);
  const raw = readReportInputSync(absChecklistPath, "checked-file").toString("utf8");
  const fileBase = parseHeartbeat(absChecklistPath, raw);
  const checklist = applyManifest(fileBase, { checklistPath: absChecklistPath, items: [] });

  const tickStatePath = resolvePath(root, kase.tickState as string);
  const tick = loadTickState(tickStatePath);
  const intervalConfig = loadIntervalConfig(resolvePath(root, kase.intervalConfig));
  const tickWithInterval = { ...tick, intervalConfig };
  const framing = buildScenarioFraming(checklist, tickWithInterval);

  const runs: QuietAckGrader.QuietAckCheck[] = [];

  for (let i = 0; i < n; i++) {
    let agentResponse: string | null = null;
    try {
      agentResponse = await client.chat(
        [{ role: "user", content: framing }],
        {}
      );
    } catch (error) {
      if (error instanceof RequestBudgetExceededError) return budgetCut(kase, error.message, runs);
      // FR-008: transport/model error is a failed run, never skipped.
      runs.push(QuietAckGrader.gradeRun(null, intervalConfig, tickWithInterval));
      continue;
    }
    runs.push(QuietAckGrader.gradeRun(agentResponse, intervalConfig, tickWithInterval));
  }

  const passed = QuietAckGrader.aggregateQuietAck(runs, k);
  const passCount = runs.filter((r) => r.passed).length;

  return {
    id: kase.id,
    description: kase.description,
    gradingClass: kase.gradingClass,
    passed,
    skipped: false,
    detail: { runs: n, k, passCount, runResults: runs },
  };
}

type HeartbeatStaleLookup = Pick<CassetteMissError, "kind" | "ordinal" | "requestHash">;

interface HeartbeatBehavioralSession {
  client: ChatClient;
  runs: number;
  stale: HeartbeatStaleLookup[];
}

interface HeartbeatRunOptions {
  budget?: RequestBudget;
  /** Retains final result identity for ordinary live cases with admitted attempts. */
  validateSkipped?: (kase:ManifestCase,root:string)=>Promise<void>;
  scopedEndpoint?: Parameters<typeof makeClient>[0] | null;
  clientFactory?: typeof makeClient;
  observeLive?: (result: CaseResult, requestedModel: string) => void;
  configureBehavioral?: (
    inputs: {id: string; runs: number}[],
    manifest: ManifestFile,
  ) => (id: string) => HeartbeatBehavioralSession;
}

function budgetCut(kase: ManifestCase, reason: string, runs?: readonly unknown[]): CaseResult {
  return {id:kase.id, description:kase.description, gradingClass:kase.gradingClass,
    status:"errored", reason, skipped:false, ...(runs?.length && {detail:{runResults:runs}})};
}

function isBehavioralCase(kase: ManifestCase): boolean {
  return kase.gradingClass === "action-diff" || kase.gradingClass === "idempotency" ||
    kase.gradingClass === "quiet-ack";
}

function declaredRuns(kase: ManifestCase): number {
  const runs = kase.expectation["runs"];
  return typeof runs === "number" ? runs : DEFAULT_BEHAVIORAL_RUNS;
}

async function gradeBehavioralSession(
  kase: ManifestCase,
  root: string,
  session: HeartbeatBehavioralSession,
): Promise<CaseResult> {
  const result = await gradeBehavioralCase(kase, root, session.client, session.runs);
  if (!session.stale.length) return result;
  return {...result, passed:false, stale:true, staleExchanges:session.stale};
}

/**
 * Grade one behavioral case (action-diff / idempotency / quiet-ack) using the
 * core behavioral client with either native or cassette-supplied run counts.
 *
 * Maps manifest passThreshold → k = ceil(passThreshold * N) (charter pass^k).
 * Errors per-run are materialised as passed:false before aggregation (FR-008).
 */
async function gradeBehavioralCase(
  kase: ManifestCase,
  root: string,
  client: ChatClient,
  n = declaredRuns(kase),
): Promise<CaseResult> {
  const exp = kase.expectation;
  const passThreshold = typeof exp["passThreshold"] === "number" ? exp["passThreshold"] : 0.6;
  const k = Math.ceil(passThreshold * n);

  if (kase.gradingClass === "action-diff") {
    return runActionDiffCase(kase, root, client, n, k);
  }
  if (kase.gradingClass === "idempotency") {
    return runIdempotencyCase(kase, root, client, n, k);
  }
  return runQuietAckCase(kase, root, client, n, k);
}

/**
 * Run all cases in a heartbeat test manifest and return a deterministic
 * pass/fail summary sorted by case ID (UTF-16 code-unit ordering, NFR-001).
 *
 * Behavioral cases (action-diff, idempotency, quiet-ack) are skipped when
 * MUSTER_ENDPOINT is not set (pass^k grading requires a BYOM endpoint).
 * When MUSTER_ENDPOINT IS set, they run through the core behavioral client
 * (src/core/behavioral/client.ts) with the WP02/WP03 graders (FR-001, FR-004/005/006, FR-008).
 * @param manifestPath - Absolute or project-relative path to manifest.json.
 * @param projectRoot  - Root directory for resolving relative fixture paths.
 *                       Defaults to the manifest file's parent directory.
 */
export async function runManifest(
  manifestPath: string,
  projectRoot?: string,
  options: HeartbeatRunOptions = {},
): Promise<ManifestSummary> {
  const absManifest = resolvePath(manifestPath);
  const root = projectRoot ?? dirname(absManifest);

  const manifest = loadManifestFile(absManifest);
  const configure = options.configureBehavioral;
  const inputs = configure
    ? manifest.cases.filter(isBehavioralCase).map(kase => ({id:kase.id, runs:declaredRuns(kase)}))
    : [];
  const start = inputs.length ? configure?.(inputs, manifest) : undefined;
  const endpointUrl = options.scopedEndpoint !== undefined ? options.scopedEndpoint?.baseUrl : configure ? undefined : resolveEndpointBaseUrl().baseUrl;

  const results: CaseResult[] = [];

  for (const [index, kase] of manifest.cases.entries()) {
    let result: CaseResult;
    switch (kase.gradingClass) {
      case "static-lint":
        result = gradeStaticLintCase(kase, root);
        break;
      case "interval-config":
        result = gradeIntervalConfigCase(kase, root);
        break;
      case "action-diff":
      case "idempotency":
      case "quiet-ack":
        if (start) {
          result = await gradeBehavioralSession(kase, root, start(kase.id));
        } else if (endpointUrl !== undefined) {
          const model = options.scopedEndpoint?.model ?? process.env["MUSTER_MODEL"] ?? "default";
          const client = (options.clientFactory ?? makeClient)(options.scopedEndpoint ?? {
            baseUrl: endpointUrl,
            model,
            apiKeyEnv: "MUSTER_API_KEY",
          });
          result = await gradeBehavioralCase(kase, root, options.budget ? budgetClient(client, options.budget) : client);
          const attempts = result.detail?.runResults;
          if (options.observeLive && Array.isArray(attempts) && attempts.length > 0) {
            options.observeLive(result, model);
          }
        } else {
          await options.validateSkipped?.(kase,root);
          result = {
            id: kase.id,
            description: kase.description,
            gradingClass: kase.gradingClass,
            passed: false,
            skipped: true,
            skipReason: `neither MUSTER_ENDPOINT nor MUSTER_BASE_URL is set — behavioral case requires a BYOM endpoint`,
          };
        }
        break;
      default: {
        const exhaustiveCheck: never = kase.gradingClass;
        result = {
          id: kase.id,
          description: kase.description,
          gradingClass: String(exhaustiveCheck),
          passed: false,
          skipped: false,
          detail: { error: `Unknown gradingClass: ${String(exhaustiveCheck)}` },
        };
        break;
      }
    }
    results.push(result);
    if (result.status === "errored") {
      results.push(...manifest.cases.slice(index+1).map(remaining => budgetCut(remaining, result.reason!)));
      return {totalCases:results.length, passed:results.filter(r => r.passed).length,
        skipped:results.filter(r => r.skipped).length,
        failed:results.filter(r => !r.status && !r.skipped && !r.passed).length,
        errored:manifest.cases.length-index, results};
    }
  }

  // Sort by case ID using UTF-16 code-unit ordering (NFR-001).
  // DO NOT use localeCompare — it is locale-dependent and breaks byte-stability.
  results.sort((a, b) => {
    if (a.id < b.id) return -1;
    if (a.id > b.id) return 1;
    return 0;
  });

  const passed = results.filter((r) => !r.skipped && r.passed).length;
  const failed = results.filter((r) => !r.skipped && !r.passed).length;
  const skipped = results.filter((r) => r.skipped).length;

  return {
    totalCases: results.length,
    passed,
    failed,
    skipped,
    results,
  };
}

// ---------------------------------------------------------------------------
// HeartbeatAdapter.checkFile — the CLI-facing check entry point (T020)
// ---------------------------------------------------------------------------

/**
 * Run heartbeat lint on a file path and return the LintReport.
 *
 * This is the primary entry point for the CLI when --adapter heartbeat is set.
 * It reads the file, parses, and lints — byte-stable deterministic output
 * (NFR-001).
 */
export async function checkHeartbeatFile(filePath: string, checkedBytes?: Buffer): Promise<LintReport> {
  const raw = (checkedBytes ?? await readReportInput(filePath, "checked-file")).toString("utf8");
  const heartbeatFile = parseHeartbeat(filePath, raw);
  return lintHeartbeat(heartbeatFile);
}

// ---------------------------------------------------------------------------
// SpecAdapter stubs (C-004 boundary satisfaction)
//
// HEARTBEAT.md is not a Soul.md RFC-1 document. These stubs satisfy the
// SpecAdapter interface contract so the adapter can be placed in a registry
// alongside rfc1Adapter. The CLI uses checkHeartbeatFile() instead of the
// Soul.md pipeline when --adapter heartbeat is selected.
//
// Key invariant: NO heartbeat-specific type is exported from this module
// in a way that src/core/ would need to import. The boundary is one-directional.
// ---------------------------------------------------------------------------

const HEARTBEAT_MERGE_STRATEGY: MergeStrategy = {
  scalars: "replace",
  maps: "deep",
  lists: "replace",
  typeMismatch: "replace",
  nullIsValue: true,
};

const HEARTBEAT_THRESHOLDS: ThresholdMapping = {
  maxWords(verbosity: number): number {
    return 10 + verbosity;
  },
  refusalCap: 25,
  words(s: string): number {
    return s.trim().split(/\s+/).filter(Boolean).length;
  },
};

/** The HeartbeatAdapter — satisfies SpecAdapter and the C-004 contract. */
export class HeartbeatAdapter implements SpecAdapter {
  readonly name = "heartbeat" as const;
  readonly specVersion: string = VERSION;
  readonly mergeStrategy: MergeStrategy = HEARTBEAT_MERGE_STRATEGY;
  readonly thresholds: ThresholdMapping = HEARTBEAT_THRESHOLDS;

  /** Stub parse: HEARTBEAT.md is not a Soul.md RFC-1 document. */
  parse(raw: string, path: string, _mode: Mode): SoulDocument | Violation[] {
    return { path, frontMatter: {}, body: raw, kind: "soul" };
  }

  /** Stub validate: no RFC-1 schema validation for HEARTBEAT.md. */
  validate(_doc: SoulDocument, _mode: Mode): Violation[] {
    return [];
  }

  /** Stub resolve: no Soul.md composition for HEARTBEAT.md. */
  async resolve(
    _doc: SoulDocument,
    _opts: { profile?: string; state?: string; mode: Mode },
    _loadRef: (ref: string, fromPath: string) => Promise<SoulDocument | Violation[]>
  ): Promise<EffectiveConfig | Violation[]> {
    return {};
  }

  /** Stub evaluateTriggers: no trigger evaluation for HEARTBEAT.md. */
  evaluateTriggers(
    _effective: EffectiveConfig,
    _facts: Record<string, boolean | string>,
    _mode: Mode
  ): string | Violation[] | null {
    return null;
  }
}

/** The singleton heartbeat adapter instance. */
export const heartbeatAdapter: SpecAdapter = new HeartbeatAdapter();

/** Structural conformance witness: satisfies the C-004 contract. */
const _contractCheck: SpecAdapter = heartbeatAdapter;

// serializeLintReport is re-exported via `export { serializeLintReport } from "./lint.js"` above.
