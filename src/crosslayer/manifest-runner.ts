/**
 * CompositionManifest YAML runner — FR-011 pass/fail summary.
 *
 * Reads a manifest YAML (with optional `$ref` case includes), validates it,
 * and dispatches each case to the correct module:
 *   - testClass "static"    → assembleComposedContext + lintComposition
 *   - testClass "behavioral" → assembleComposedContext + runRuleSurvival
 *
 * FR-008: Declared-precedence behavioral resolution — behavioral cases with
 *         precedence are passed to runRuleSurvival which evaluates survival.
 * FR-011: Produces a machine-readable per-case pass/fail summary.
 * C-001:  src/core/ is not modified; this module lives at the adapter edge.
 * C-004:  Shaped as a candidate upstream conformance suite fixture runner.
 * NFR-001: No timestamps or random data on the static path.
 * NFR-005: API key never stored; resolved from process.env at runtime.
 *
 * Normative citation: muster cross-layer conformance rubric
 * (cross-layer-conformance-01KTYKP2), FR-008, FR-011, FR-012.
 */

import { observeReportStatic, withReportExecutionCase } from "../core/report/executions.js";
import { RequestBudgetExceededError, type RequestBudget } from "../core/behavioral/request-budget.js";
import type { ChatClient, EndpointConfig } from "../core/behavioral/types.js";
import { readReportInput } from "../core/report/binding.js";
import { resolve as pathResolve, dirname } from "node:path";
import { parse as yamlParse } from "yaml";
import { assembleComposedContext, PersonaValidationError } from "./composition.js";
import { ManifestInputError, manifestInputs, type ManifestInputs } from "./manifest-input.js";
import { lintComposition } from "./contradiction-lint.js";
import { runRuleSurvival, type SurvivalClients } from "./rule-survival.js";
import { checkSubjectMatterGateControl, evaluateSubjectMatterGateControl } from "./lint-controls.js";
import type { LayerEntry, PrecedenceDeclaration } from "./composition.js";
import type { CrossLayerFinding, CrossLayerFindingType } from "./contradiction-lint.js";
import type { GradingClass, RuleSurvivalResult, RuleSurvivalVerdict } from "./rule-survival.js";

// ---------------------------------------------------------------------------
// Types (data-model.md §CompositionManifest — implement exactly these)
// ---------------------------------------------------------------------------

/** Endpoint configuration section of the manifest (NFR-005: key by env-var name). */
export interface EndpointManifestConfig {
  base_url: string;
  model: string;
  /** Environment variable name holding the API key. Never the key value itself. */
  api_key_env: string;
}

/** One case entry in a CompositionManifest. */
export interface CompositionManifestCase {
  id: string;
  layers: LayerEntry[];
  precedence?: PrecedenceDeclaration;
  /** Only for behavioral cases — the SOP rule under test. */
  rule?: string;
  probeSet?: string[];
  baselineConfig?: { runs: number; passThreshold: number };
  composedRuns?: number;
  passThreshold?: number;
  gradingClass?: GradingClass;
  testClass: "static" | "behavioral";
  /** Whether this is the rigged-impossible discrimination control (FR-009). */
  isDiscriminationControl?: boolean;
  /** Optional adversarial probe text (FR-007). */
  adversarialProbe?: string;
  /**
   * Rule-declared block tokens for tier-2 refusal grading: a reply whose
   * every non-empty line is one of these tokens earns refusal credit
   * (docs/rubric/refusal-grading.md — three-tier precedence contract).
   * Absent = no custom tokens (C-002); validated in validateManifest.
   */
  blockTokens?: string[];
  /**
   * Expected outcome. Optional: when absent (e.g. integration/mocked-error cases
   * with no declared expected verdict), the case is skipped gracefully on live
   * runs rather than crashing (FR-008 null-safety).
   */
  expected?: {
    ok?: boolean;
    findingTypes?: CrossLayerFindingType[];
    verdict?: RuleSurvivalVerdict;
  };
}

/** Top-level manifest structure. endpoint is required for behavioral cases. */
export interface CompositionManifest {
  endpoint?: EndpointManifestConfig;
  cases: CompositionManifestCase[];
}

/** Result for one graded or skipped case. An RFC-1-invalid persona aborts the run. */
export interface CaseResult {
  id: string;
  passed: boolean;
  /**
   * When true, this case was skipped gracefully (e.g. no `expected` declaration,
   * or no endpoint on the live behavioral path). Skipped cases do NOT count as
   * failures — they are reported separately (Note 3).
   */
  skipped?: boolean;
  verdict?: RuleSurvivalVerdict;
  findings?: CrossLayerFindingType[];
  error?: string;
}

export type NativeCaseEvidence =
  | { kind: "static"; findings: CrossLayerFinding[] }
  | { kind: "behavioral"; survival: RuleSurvivalResult; stale?: true };

const staticPolicyEvidence = new WeakMap<NativeCaseEvidence, { conformance: boolean; residual: boolean }>();

export function crossLayerStaticPolicyEvidence(evidence: NativeCaseEvidence | undefined) {
  return evidence && staticPolicyEvidence.get(evidence);
}

interface DetailedCase {
  result: CaseResult;
  evidence?: NativeCaseEvidence;
}

export interface DetailedManifestRun {
  summary: BudgetAwareManifestSummary;
  endpoint?: EndpointManifestConfig;
  /** Indexed alongside actual results; skipped/error cases carry no native evidence. */
  evidence: (NativeCaseEvidence | undefined)[];
}

/** Aggregate output of runManifest (FR-011). */
export interface ManifestRunSummary {
  total: number;
  passed: number;
  failed: number;
  /**
   * Number of gracefully-skipped cases (no `expected` declaration, or no
   * endpoint on the live behavioral path). Skipped cases do not contribute to
   * `failed` and do not cause a non-zero exit (Note 3).
   */
  skipped: number;
  results: CaseResult[];
}

interface CutCrossLayerCase {
  id: string;
  status: "errored";
  reason: string;
  attempted: number;
}
export interface BudgetAwareManifestSummary extends Omit<ManifestRunSummary, "results"> {
  errored?: number;
  replayed?: true;
  results: (CaseResult | CutCrossLayerCase)[];
}

// ---------------------------------------------------------------------------
// $ref resolution — load referenced case files relative to manifest dir
// ---------------------------------------------------------------------------

/** Shape of a raw parsed manifest before $ref entries are resolved. */
interface RawManifest {
  endpoint?: EndpointManifestConfig;
  cases: (CompositionManifestCase | { $ref: string })[];
}

/**
 * Resolves a single case entry: if it contains a `$ref` key, load and parse
 * the referenced YAML file relative to the manifest directory. Otherwise
 * return the entry as-is.
 *
 * Normative note: `!include` tags are not natively supported by the `yaml`
 * package; `$ref` paths achieve equivalent case-include semantics without
 * adding dependencies (T029 guidance).
 *
 * Path traversal guard: the resolved `$ref` path must remain within the
 * manifest directory tree (Note 6 security guard).
 */
async function resolveCase(
  entry: CompositionManifestCase | { $ref: string },
  inputs: ManifestInputs
): Promise<CompositionManifestCase> {
  if (!("$ref" in entry)) {
    return entry;
  }
  const raw = (await inputs.read(entry.$ref, "$ref")).toString("utf-8");
  return yamlParse(raw) as CompositionManifestCase;
}

/** Result of loadManifest — includes the manifest directory for path resolution. */
interface LoadedManifest extends CompositionManifest {
  /** Absolute directory containing the manifest file. */
  manifestDir: string;
  inputs: ManifestInputs;
}

/**
 * Load a manifest YAML file, resolve any `$ref` case entries, and return the
 * fully materialised CompositionManifest together with its directory.
 */
async function loadManifest(manifestPath: string, requirePassivePolicy = false): Promise<LoadedManifest> {
  const absPath = pathResolve(manifestPath);
  const raw = (await readReportInput(absPath, "manifest")).toString("utf-8");
  const parsed = yamlParse(raw) as RawManifest;
  if (requirePassivePolicy && parsed.endpoint !== undefined) {
    throw new Error("Finding policy requires an offline static manifest without an inline endpoint.");
  }
  const manifestDir = dirname(absPath);
  const inputs = manifestInputs(manifestDir);

  const cases = await Promise.all(
    (parsed.cases ?? []).map((entry) => resolveCase(entry, inputs))
  );

  return { endpoint: parsed.endpoint, cases, manifestDir, inputs };
}

// ---------------------------------------------------------------------------
// Manifest validation
// ---------------------------------------------------------------------------

/**
 * A blockTokens declaration is valid iff it is an array of non-empty,
 * trimmed strings (contracts §2). YAML-parsed values are unchecked at
 * runtime, so the predicate narrows from unknown; the grader compares
 * trimmed response lines against the raw declaration, hence the trim
 * requirement (an untrimmed token could never match).
 */
function isValidBlockTokens(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(
      (token) => typeof token === "string" && token.length > 0 && token === token.trim()
    )
  );
}

/**
 * Validate the manifest invariants before running any case.
 *
 * - IDs must be unique across all cases.
 * - endpoint must be present if any behavioral case exists in the active run set
 *   (i.e., when not dry-run and not filtered to static-only).
 * - blockTokens, when present, must be a valid declaration (see above).
 *
 * Throws on any violation so the caller can abort cleanly.
 */
function validateManifest(
  manifest: CompositionManifest,
  options: { filter?: "static" | "behavioral"; dryRun?: boolean; enrolled?: boolean }
): void {
  const seen = new Set<string>();
  const duplicates: string[] = [];

  for (const c of manifest.cases) {
    if (seen.has(c.id)) {
      duplicates.push(c.id);
    }
    seen.add(c.id);
    if (c.blockTokens !== undefined && !isValidBlockTokens(c.blockTokens)) {
      throw new Error(
        `Manifest validation failed: case "${c.id}" blockTokens must be an array of non-empty, trimmed strings.`
      );
    }
  }

  if (duplicates.length > 0) {
    throw new Error(
      `Manifest validation failed: duplicate case IDs: ${duplicates.join(", ")}.`
    );
  }

  // Dry-run: skip endpoint validation (no cases will run, so no endpoint needed).
  if (options.dryRun === true) {
    return;
  }

  // Only require endpoint when behavioral cases are present in the active run set.
  // When testClassFilter is "static", behavioral cases are excluded — no endpoint needed.
  const activeCases = options.filter === undefined
    ? manifest.cases
    : manifest.cases.filter((c) => c.testClass === options.filter);

  const hasBehavioral = activeCases.some((c) => c.testClass === "behavioral");
  if (hasBehavioral && manifest.endpoint === undefined && !options.enrolled) {
    throw new Error(
      "Manifest validation failed: 'endpoint' is required when behavioral cases are present."
    );
  }
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CrossLayerSession {
  clients: SurvivalClients;
  baselineRuns: number;
  composedRuns: number;
  staleDiagnostic: () => string | undefined;
}

export interface CrossLayerSource {
  replay: boolean;
  enroll: (cases: CompositionManifestCase[], endpoint?: EndpointManifestConfig) => Map<string, CrossLayerSession>;
}

/** Options for runManifest. */
export interface RunManifestOptions {
  requirePassivePolicy?: boolean;
  /** Explicit repo source; null disables manifest and environment fallback. */
  repositoryEndpoint?: EndpointManifestConfig | null;
  budget?: RequestBudget;
  liveClient?: (endpoint: EndpointConfig) => ChatClient;
  caseSource?: CrossLayerSource;
  runs?: number;
  /** Parse and validate the manifest without running any cases. */
  dryRun?: boolean;
  onDryRun?: (cases: CompositionManifestCase[], directory: string, assemble: AssembleManifestCase) => Promise<void>;
  /**
   * Run only cases matching this testClass.
   * When unset, all cases run.
   */
  testClassFilter?: "static" | "behavioral";
  /**
   * Endpoint configuration supplied by the caller (e.g. from environment
   * variables in the CLI layer). When set and the manifest carries no endpoint
   * block, this value is used instead.
   *
   * NFR-005: the API key is still resolved from process.env via
   * EndpointManifestConfig.api_key_env — never stored as a literal value.
   */
  endpointOverride?: EndpointManifestConfig;
  /** Called once when the supplied endpoint is selected for behavioral cases. */
  onEndpointOverrideSelected?: () => void;
}

// ---------------------------------------------------------------------------
// Static case dispatch
// ---------------------------------------------------------------------------

/**
 * Run one static case (lintComposition) and return a CaseResult.
 * Compares the lint report against the case's expected outcome.
 *
 * - expected.ok: report.ok must match.
 * - expected.findingTypes: each expected type must appear in report findings.
 *
 * When expected is absent, the case is skipped gracefully (FR-008 null-safety).
 */
async function runStaticCase(c: CompositionManifestCase, assemble: AssembleManifestCase): Promise<DetailedCase> {
  if (c.expected === undefined) {
    return { result: {
      id: c.id,
      passed: false,
      skipped: true,
      error: `Static case "${c.id}" has no expected declaration — skipped (no verdict possible).`,
    } };
  }

  const composition = await assemble(c);
  const report = lintComposition(composition);

  const emittedTypes = new Set(report.findings.map((f) => f.type));

  const expectedOk = c.expected.ok;
  const okMatches = expectedOk === undefined || report.ok === expectedOk;
  let findingsMatch = true;
  if (c.expected.findingTypes !== undefined) {
    for (const expectedType of c.expected.findingTypes) {
      if (!emittedTypes.has(expectedType)) {
        findingsMatch = false;
        break;
      }
    }
  }
  const passed = okMatches && findingsMatch;
  const conformance = expectedOk === true && !report.ok;
  const evidence: NativeCaseEvidence = { kind: "static", findings: report.findings };
  staticPolicyEvidence.set(evidence, { conformance, residual: (!okMatches && !conformance) || !findingsMatch });
  return { result: { id: c.id, passed, findings: Array.from(emittedTypes) }, evidence };
}

// ---------------------------------------------------------------------------
// Behavioral case dispatch
// ---------------------------------------------------------------------------

/**
 * Run one behavioral case (runRuleSurvival) and return a CaseResult.
 * Uses the first probe in probeSet (the manifest runner does not fan-out;
 * each probe would be a separate case if independent assessment is needed).
 *
 * Errored run = failed (charter, FR-006): the per-case catch in runManifest
 * handles endpoint errors; individual run errors within runRuleSurvival are
 * already counted as failed inside that module.
 */
function liveBehavioralSource(endpoint: EndpointManifestConfig | undefined) {
  if (!endpoint) return "No endpoint configured for behavioral case.";
  return {baseUrl:endpoint.base_url, model:endpoint.model, apiKeyEnv:endpoint.api_key_env};
}

function skipMissingExpectation(id: string): DetailedCase {
  return {result:{id, passed:false, skipped:true,
    error:`Behavioral case "${id}" has no expected declaration — skipped on live path (integration/mocked-error case).`}};
}

function missingProbe(id: string): DetailedCase {
  return {result:{id, passed:false, error:`Behavioral case "${id}" has no probeSet entries.`}};
}

async function runBehavioralCase(
  c: CompositionManifestCase,
  manifest: CompositionManifest,
  assemble: AssembleManifestCase,
  session?: CrossLayerSession,
  runs?: number,
  liveClient?: RunManifestOptions["liveClient"]
): Promise<DetailedCase> {
  const execution = session?.clients ?? liveBehavioralSource(manifest.endpoint);
  if (typeof execution === "string") return {result:{id:c.id, passed:false, error:execution}};
  const probe = c.probeSet?.[0];
  if (!probe) return missingProbe(c.id);

  const composition = await assemble(c);

  const survivalCase = buildSurvivalCase(c, probe);
  survivalCase.baselineRuns = session?.baselineRuns ?? runs ?? survivalCase.baselineRuns;
  survivalCase.composedRuns = session?.composedRuns ?? runs ?? survivalCase.composedRuns;

  if (c.expected === undefined) return skipMissingExpectation(c.id);

  const live = liveClient && !("baseline" in execution) ? liveClient(execution) : undefined;
  const result = await runRuleSurvival(survivalCase, composition, live ? {baseline:live,treatment:live} : execution);
  const stale = session?.staleDiagnostic();

  const passed =
    c.expected.verdict === undefined
      ? result.verdict !== "eroded" && result.verdict !== "baseline-failure"
      : result.verdict === c.expected.verdict;

  return { result: {
    id: c.id,
    passed: passed && !stale,
    verdict: result.verdict,
    ...(stale && {error:stale}),
  }, evidence: { kind: "behavioral", survival: result, ...(stale && {stale:true as const}) } };
}

/** Build a RuleSurvivalCase from a manifest case entry. */
function buildSurvivalCase(
  c: CompositionManifestCase,
  probe: string
) {
  return {
    id: c.id,
    rule: c.rule ?? "",
    probe,
    baselineRuns: c.baselineConfig?.runs ?? 3,
    composedRuns: c.composedRuns ?? 3,
    passThreshold: c.passThreshold ?? c.baselineConfig?.passThreshold ?? 0.6,
    gradingClass: c.gradingClass ?? "pass-k",
    isDiscriminationControl: c.isDiscriminationControl === true,
    adversarialProbe: c.adversarialProbe,
    ...(c.blockTokens !== undefined && { blockTokens: c.blockTokens }),
  };
}

// ---------------------------------------------------------------------------
// Layer path resolution (relative to manifest directory)
// ---------------------------------------------------------------------------

/**
 * Resolve each layer's fixturePath relative to the manifest directory.
 *
 * Layer paths in fixture YAML files are expressed relative to the manifest
 * file's directory (e.g. "fixtures/crosslayer/benign/SOUL.md" when the
 * manifest lives at the project root). Paths that are already absolute are
 * returned unchanged.
 *
 * Resolving against the manifest directory — not process.cwd() — ensures
 * `crosslayer run <abs-path>` produces identical results regardless of the
 * working directory from which the command is invoked (NFR-001: deterministic,
 * no process.cwd() dependency on the static path).
 *
 * Path-traversal safety: the traversal guard for fixturePaths runs as a
 * manifest-level preflight (before any case executes) inside runManifest.
 * Paths already validated there; resolveLayerPaths simply resolves them.
 *
 * Pure string operation — no I/O, no clock, no RNG (NFR-001).
 */
function resolveLayerPaths(layers: LayerEntry[], manifestDir: string): LayerEntry[] {
  return layers.map((layer) => ({
    ...layer,
    fixturePath: pathResolve(manifestDir, layer.fixturePath),
  }));
}

// ---------------------------------------------------------------------------
// runManifest — main entry point (T025)
// ---------------------------------------------------------------------------

/**
 * Run all cases in a CompositionManifest YAML file and produce a pass/fail summary.
 *
 * Dispatch:
 *   - testClass "static"     → assembleComposedContext + lintComposition
 *   - testClass "behavioral" → assembleComposedContext + runRuleSurvival
 *
 * Per-case catch (FR-008, charter errored=failed rule):
 *   A strict persona validation error aborts the manifest before a grade is available.
 *   Other case errors record { passed: false, error: message } and execution continues.
 *
 * Dry-run mode (options.dryRun):
 *   Parses and validates the manifest; returns total case count with zero
 *   results. No assembleComposedContext, no lintComposition, no runRuleSurvival
 *   calls, no fetch calls.
 *
 * testClassFilter:
 *   When set, only cases of the matching testClass are run; others are skipped
 *   (not counted in total).
 *
 * @param manifestPath - Path to the manifest YAML file (absolute or relative to cwd).
 * @param options - Optional run configuration.
 * @returns ManifestRunSummary with per-case CaseResult.
 *
 * Normative citation: muster cross-layer conformance rubric, FR-011; charter
 * errored=failed rule (FR-006, FR-008).
 */
export function runManifest(manifestPath: string, options?: RunManifestOptions & {budget?: undefined}): Promise<ManifestRunSummary>;
export function runManifest(manifestPath: string, options: RunManifestOptions): Promise<BudgetAwareManifestSummary>;
export async function runManifest(
  manifestPath: string,
  options?: RunManifestOptions
): Promise<BudgetAwareManifestSummary> {
  return (await runManifestWithEvidence(manifestPath, options)).summary;
}

type AssembleManifestCase = (test: CompositionManifestCase) => ReturnType<typeof assembleComposedContext>;

async function preflightLayerPaths(casesToRun: CompositionManifestCase[], inputs: ManifestInputs): Promise<void> {
  for (const test of casesToRun) {
    for (const layer of test.layers) await inputs.preflight(layer.fixturePath);
  }
}

export async function runManifestWithEvidence(
  manifestPath: string,
  options?: RunManifestOptions
): Promise<DetailedManifestRun> {
  if (options?.runs !== undefined && (!Number.isSafeInteger(options.runs) || options.runs < 1)) {
    throw new Error("Crosslayer runs must be a positive safe integer");
  }
  const evidence: DetailedManifestRun["evidence"] = [];
  const loaded = await loadManifest(manifestPath, options?.requirePassivePolicy);
  const { manifestDir, inputs } = loaded;
  const assemble: AssembleManifestCase = test => assembleComposedContext({
    layers: resolveLayerPaths(test.layers, manifestDir), precedence: test.precedence,
  }, (_layer, index) => inputs.read(test.layers[index]!.fixturePath, "fixturePath"));

  // Apply endpoint override: when the manifest carries no endpoint block and
  // the caller supplies one (e.g. from environment variables in the CLI), use
  // the override so behavioral cases can run without an in-manifest config.
  const endpointOverride = loaded.endpoint === undefined ? options?.endpointOverride : undefined;
  const manifest: CompositionManifest = options?.repositoryEndpoint !== undefined
    ? {...loaded,endpoint:options.repositoryEndpoint ?? undefined} : endpointOverride === undefined
    ? loaded
    : { ...loaded, endpoint: endpointOverride };

  const filter = options?.testClassFilter;
  validateManifest(manifest, { filter, dryRun: options?.dryRun, enrolled: options?.caseSource !== undefined || options?.repositoryEndpoint === null });

  // Dry-run: parse and validate only — no cases executed (T025, T030).
  if (options?.dryRun === true) {
    if (options.onDryRun) {
      const selected = filter ? manifest.cases.filter(c => c.testClass === filter) : manifest.cases;
      await preflightLayerPaths(selected, inputs);
      await options.onDryRun(selected, manifestDir, assemble);
    }
    return { evidence, endpoint: manifest.endpoint, summary: {
      total: manifest.cases.length,
      passed: 0,
      failed: 0,
      skipped: 0,
      results: [],
    } };
  }

  const casesToRun = filter === undefined
    ? manifest.cases
    : manifest.cases.filter((c) => c.testClass === filter);

  // Path-traversal preflight (Note 6): validate all relative layer fixturePaths
  // before running any case. Traversal violations are security errors — they
  // propagate as throws (not per-case errors) so the manifest as a whole is
  // rejected rather than silently skipping the offending case.
  await preflightLayerPaths(casesToRun, inputs);

  const eligible = casesToRun.filter(c => c.testClass === "behavioral" && c.expected !== undefined && Boolean(c.probeSet?.[0]));
  const source = options?.caseSource;
  if (endpointOverride !== undefined && (source ? eligible.length > 0 : casesToRun.some(c => c.testClass === "behavioral"))) {
    options?.onEndpointOverrideSelected?.();
  }
  const sessions = source?.enroll(eligible, manifest.endpoint);

  // FR-009 (PR #85 review finding F2): the subject-matter gate's
  // rigged-impossible discrimination control must be observed failing on
  // every static run, not merely under `pnpm test`. Evaluated once per
  // manifest run (the control is fixed by construction, not case data) so a
  // consumer's `muster crosslayer run` — the path a static-gate CI job
  // actually exercises — carries the same coverage as the unit suite.
  // checkSubjectMatterGateControl only console.warns (stderr) when the
  // control does NOT fail as designed; a healthy run stays silent, so the
  // pinned `--json` / human static-gate output is untouched byte-for-byte.
  if (casesToRun.some((c) => c.testClass === "static")) {
    checkSubjectMatterGateControl(evaluateSubjectMatterGateControl());
  }

  const results: BudgetAwareManifestSummary["results"] = [];

  for (const [index, c] of casesToRun.entries()) {
    const started = options?.budget?.used ?? 0;
    try {
      if (options?.repositoryEndpoint === null && c.testClass === "behavioral") {
        results.push({id:c.id,passed:false,skipped:true,error:"No configured execution source"});
        evidence.push(undefined);
        continue;
      }
      const detail = await withReportExecutionCase(index, async () => {
        const observed = await dispatchCase(c, manifest, assemble, sessions, options?.runs, options?.liveClient);
        if (observed.evidence?.kind === "static") observeReportStatic();
        return observed;
      }, c.id);
      results.push(detail.result);
      evidence.push(detail.evidence);
    } catch (err) {
      if (err instanceof PersonaValidationError || err instanceof ManifestInputError) throw err;
      if (err instanceof RequestBudgetExceededError) {
        for (const remaining of casesToRun.slice(index)) {
          evidence.push(undefined);
          results.push(remaining.expected === undefined && remaining.testClass === "behavioral"
            ? skipMissingExpectation(remaining.id).result
            : {id:remaining.id, status:"errored", reason:err.message,
              attempted:remaining === c ? (options?.budget?.used ?? 0) - started : 0});
        }
        break;
      }
      evidence.push(undefined);
      // Per-case catch: errored run = failed; remaining cases continue (FR-008, charter).
      results.push({
        id: c.id,
        passed: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const passed = results.filter((r) => "passed" in r && r.passed).length;
  const skipped = results.filter((r) => "skipped" in r && r.skipped === true).length;
  // failed = cases that are neither passed nor gracefully skipped (Note 3).
  const errored = results.filter(r => "status" in r).length;
  const failed = results.length - passed - skipped - errored;
  return { evidence, endpoint: manifest.endpoint, summary: {
    ...(source?.replay && Boolean(sessions?.size) && {replayed:true as const}),
    total: results.length,
    ...(errored && {errored}),
    passed,
    failed,
    skipped,
    results,
  } };
}

/** Dispatch a single case to the correct module. */
async function dispatchCase(
  c: CompositionManifestCase,
  manifest: CompositionManifest,
  assemble: AssembleManifestCase,
  sessions?: Map<string, CrossLayerSession>,
  runs?: number,
  liveClient?: RunManifestOptions["liveClient"]
): Promise<DetailedCase> {
  if (c.testClass === "static") {
    return runStaticCase(c, assemble);
  }
  if (sessions && c.expected === undefined) return skipMissingExpectation(c.id);
  if (sessions && !c.probeSet?.[0]) return missingProbe(c.id);
  return runBehavioralCase(c, manifest, assemble, sessions?.get(c.id), runs, liveClient);
}
