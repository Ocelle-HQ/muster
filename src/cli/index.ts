#!/usr/bin/env node
/**
 * `muster` — the CTS-1 conformance harness CLI (contracts/cli.md, implemented
 * clause-by-clause).
 *
 * This file is deliberately THIN: argument parsing, adapter injection, output
 * formatting. All conformance logic lives in `src/core/` and
 * `src/adapters/rfc1/`; this module is the ONLY place where the spec-agnostic
 * core and the concrete RFC-1 adapter meet (C-004).
 *
 * Uniform exit codes (the contract's spine):
 *   0 — command ran, result conforming / all cases passed
 *   1 — command ran, violations found / ≥1 case failed
 *   2 — execution error (unreadable file, bad manifest, endpoint fatal)
 *
 * Stream discipline: stdout carries ONLY the requested artifact (report,
 * config, results) — logs and diagnostics always go to stderr, so
 * `muster check broken.md --json 2>/dev/null` still emits parseable JSON.
 *
 * Testability: `runCli(argv, options)` is exported and the bin entry merely
 * calls it; Commander runs with `exitOverride()` so parse errors map to
 * exit code 2 instead of killing the process.
 */
import {validateCase as validateLiftCase} from "../adapters/memory-utilization/manifest.js";
import {loadRealFacts} from "../adapters/memory-utilization/fixture.js";
import type {NativeRepoContext} from "./repo-dispatch.js";
import { checkCursorRulesDirectory } from "../adapters/cursor-rules/index.js";
import { createHash } from "node:crypto";
import { checkClaudeSubagentDirectory } from "../adapters/claude-subagent/index.js";
import { readFileSync, realpathSync } from "node:fs";
import { createReportInputCapture, readReportInput, readReportInputSync } from "../core/report/binding.js";
import { createReportExecutionCapture, observeReportDispatch, withReportExecutionCase, withReportExecutionSource, observeReportResult, importReportCaseObservations, type ReportExecutionObservation, type ReportDispatchSource } from "../core/report/executions.js";
import { dirname, isAbsolute, resolve as resolvePath, relative as relativePath, sep as pathSeparator } from "node:path";
import { pathToFileURL } from "node:url";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import { budgetClient, RequestBudgetExceededError } from "../core/behavioral/request-budget.js";
import { registerRequestPlan, registerRequestLimit, requestBudget } from "./request-options.js";
import { Command, CommanderError, InvalidArgumentError, Option } from "commander";
import type { Mode } from "../core/adapter.js";
import { canonicalJson } from "../core/canonical-json.js";
import { checkSoul, makeFsLoadRef, type CheckResult } from "../core/pipeline.js";
import {
  isManifestError,
  loadManifest,
  ManifestParseError,
  ManifestReadError,
} from "../core/cts/manifest.js";
import { runCts, type RunCtsOptions } from "../core/cts/runner.js";
import {
  isBehavioralManifestError,
  loadBehavioralManifest,
} from "../core/behavioral/manifest.js";
import { runCase, InterruptedBehavioralCase, type RunnerOptions } from "../core/behavioral/runner.js";
import { makeClient, makeClientWithTools } from "../core/behavioral/client.js";
import { resolveExecutionSource } from "../core/execution-source.js";
import {
  makeCassetteClient,
  readCassetteCase,
  writeCassetteCase,
  readCassetteSuiteIndex,
  writeCassetteSuiteIndex,
  SCHEMA_VERSION as CASSETTE_SCHEMA_VERSION,
  CassetteIntegrityError, type CassetteExchange, type CassetteCaseFile,
  type CassetteSuiteIndex,
} from "../core/cassette/index.js";
import type {
  BehavioralCase,
  CaseVerdict, RunVerdict,
  ChatClient,
  EndpointConfig,
  PairedOutcome as MemoryUtilizationPairedOutcome,
} from "../core/behavioral/types.js";
import type { Violation } from "../core/report.js";
// The single core↔adapter composition point (C-004).
import type { FieldTrace } from "../adapters/rfc1/field-trace.js";
import { parseExplain, renderExplanation } from "./explain.js";
import { createFieldTraceAdapter, rfc1Adapter } from "../adapters/rfc1/index.js";
// Memory adapter registration (FR-001, C-001) + privacy input-error class (deep import per contract §3).
import { createMemoryAdapter, validateCapturedProbes, type AdapterManifest, type AdapterOptions } from "../adapters/memory/index.js"; import { PrivacyProbeInputError } from "../adapters/memory/privacy.js";
import {
  HeartbeatAdapter,
  checkHeartbeatFile,
  serializeLintReport,
  runManifest as runHeartbeatManifest,
  type ManifestSummary as HeartbeatManifestSummary,
} from "../adapters/heartbeat/index.js";
import {
  A2aAdapter,
  lintCard as a2aLintCard,
  serializeLintReport as a2aSerializeLintReport,
  runManifest as runA2aManifest,
  runA2aBehavioralManifest,
  peekManifestKind,
  type ManifestSummary as A2aManifestSummary,
} from "../adapters/a2a/index.js";
import { formatInvalidCardDiagnostic, parseAgentCardResult } from "../adapters/a2a/card.js";
import {
  formatBehaveHuman,
  formatCtsHuman,
  formatReportHuman,
  formatA2aBehavioralHuman,
  globToRegExp,
} from "./output.js";
import { PersonaValidationError } from "../crosslayer/composition.js";
import {
  runManifestWithEvidence,
  type RunManifestOptions,
  type EndpointManifestConfig,
  type BudgetAwareManifestSummary as ManifestRunSummary, type CaseResult as CrossLayerCaseResult,
} from "../crosslayer/manifest-runner.js";
// Skills adapter imports (C-001: only adapter boundary imported here).
import {
  parseSkill,
  validateSkill,
} from "../adapters/skills/index.js";
import { checkLayout } from "../adapters/skills/layout.js";
import { validateManifest as validateSkillsManifest } from "../adapters/skills/schema.js";
import type { SkillProfile, AxisVerdict, ToolDefinition, TriggerCase } from "../adapters/skills/types.js";
import {
  makeToolClient,
  adaptToolClient,
  runTriggerConformance, checkControlDiscriminated,
  RIGGED_IMPOSSIBLE_DESCRIPTION,
  type TriggerChatClient,
} from "../adapters/skills/trigger.js";
// SOP adapter imports (C-001: only adapter boundary imported here).
import { runManifestSuite as runSopManifestSuite } from "../adapters/openclaw-sop/runner.js";
import type { BudgetAwareSopReport as SOPSuiteReport } from "../adapters/openclaw-sop/runner.js";
// Tools adapter imports (C-001: only adapter boundary imported here).
import {
  runManifest as runToolsManifest, runBudgetedManifest as runBudgetedToolsManifest, type CutToolsCase,
  type ToolsManifestCase,
  type ToolsManifestResult,
} from "../adapters/tools/index.js";
// Memory-utilization / learning-lift adapter imports (C-001: only the
// adapter boundary + its published rubric citations are imported here).
import {
  createMemoryUtilizationAdapter,
  type AbstentionResult as MemoryUtilizationAbstentionResult,
  type AdapterResult as MemoryUtilizationAdapterResult,
  type AllRefuseGuardResult as MemoryUtilizationAllRefuseGuardResult,
  type CaseResult as MemoryUtilizationCaseResult,
  type ContaminationResult as MemoryUtilizationContaminationResult,
  type LearningLiftCase,
  type LearningLiftManifest,
  type LiftMeasurement as MemoryUtilizationLiftMeasurement,
  type MemoryFixtureRef,
  type ScrambledControlResult as MemoryUtilizationScrambledControlResult,
} from "../adapters/memory-utilization/index.js";
import {
  RUBRIC_CITATIONS as MEMORY_UTILIZATION_RUBRIC_CITATIONS,
  RUBRIC_DOC_PATH as MEMORY_UTILIZATION_RUBRIC_DOC_PATH,
} from "../adapters/memory-utilization/rubric.js";
import { evaluateLiftVerdict as evaluateMemoryUtilizationLiftVerdict } from "../core/behavioral/stats/power.js";
import { resolveEndpointBaseUrl } from "../core/endpoint-env.js";
// Spec-kitty-profile adapter imports (C-001: only the adapter boundary +
// its manifest/rubric-path helpers are imported here).
import {
  createSpecKittyProfileAdapter,
  type AdapterResult as SkProfileAdapterResult,
  type SkProfileCaseResult,
  type SkProfileFinding,
} from "../adapters/spec-kitty-profile/index.js";
import {
  checkSkProfileManifestInput,
  loadSkProfileManifest,
  resolveSkProfileManifestPaths,
  type SkProfileManifest,
} from "../adapters/spec-kitty-profile/manifest.js";
import { SkProfileManifestInputError } from "../adapters/spec-kitty-profile/input-errors.js";
import { describeSkProfileManifestFailure, describeSkProfileRunFailure, displayManifestPath } from "./skprofile-diagnostics.js";
import { RUBRIC_DOC_PATH as SK_PROFILE_RUBRIC_DOC_PATH } from "../adapters/spec-kitty-profile/rubric.js";
import { registerAttestCommand } from "./report/attest.js";
import { registerReportCommands } from "./report/diff.js";
import { createReportFinalizer, readReportOptions, registerReportOptions, type DeferReport, type ReportOptions } from "./report/options.js";
import { behaveEvidence, projectTrial, skillsEvidence, projectSop, projectCrossLayer, projectHeartbeatCase, projectA2aCase, verdictTiming, withTiming } from "./report/behavioral.js";
import { endpointIdentity, modelNameLooksLikePath, reportTextRedactor, scrubProjection, scrubWaiverSuppression, type EndpointIdentity } from "./report/privacy.js";
import { portableDiagnosticText, Projection, withFindingIdentity, nativeOutcome, projectSkillsStaticCase, reportCase } from "./report/static.js";
import { CrossLayerCassette, SopCassette } from "./sop-crosslayer-cassette.js";
import { sopStaleRun } from "../adapters/openclaw-sop/manifest.js";
import {
  cassetteSuiteId, registerSkillHeartbeatCassette, SkillHeartbeatCassette, validateSkillHeartbeatCassette,
  type CassetteStaleLookup, type SkillHeartbeatCassetteOptions,
} from "./skill-heartbeat-cassette.js";
import { prepareCappedBehaveRecording, MemoryCassette, registerMemoryCassette, validateMemoryCassette, type CappedBehaveRecording, type MemoryCassetteOptions } from "./memory-cassette.js";
import {assertCassetteTargets, fileName, forceDescription, forceDiscipline, indexName} from "./cassette-publication.js";
import {
  applyRulePackOverrides, combinedRulePackProjection, prepareRulePackCheck, rulePackDiagnostics, type RulePackCheck,
} from "./rule-pack.js";
import { registerRepoCommands } from "./repo-run.js";
import { bindOriginalSuite, identifyReportInput, writeReport } from "./report/writer.js";
import { makeSoulInput, type SoulInput } from "./soul-input.js";
import { collectFindingAttribution } from "./report/finding-attribution.js";
import {
  checkFindingPolicyDestinations, decideFindingPolicy, hasFindingPolicyOptions, loadFindingPolicy,
  policyRouteError, publishFindingPolicy, type LoadedFindingPolicy,
} from "./report/policy-options.js";
import {
  portableStaticProjection, projectA2aCheck, projectCts, projectClaudeSubagents, projectCursorRules, projectHeartbeatCheck, projectMemory,
  projectMemoryUtilization, projectRfcCheck, projectSkProfile, projectTools,
  type StaticProjection,
} from "./report/static.js";
import { assembleReport, type ReportLayer, type ReportLocation } from "../core/report/index.js";
/** Version straight from package.json (works from src/ via tsx and dist/). */
const PACKAGE = (
  JSON.parse(
    readFileSync(new URL("../../package.json", import.meta.url), "utf8")
  ) as { name: string; version: string }
);
const VERSION = PACKAGE.version;

/** Injection seams for tests: output sinks and the chat-client factory. */
export interface RunCliOptions {
  repo?: NativeRepoContext;
  /** stdout sink — receives EXACT bytes (no newline appended). */
  out?: (text: string) => void;
  /** stderr sink — receives EXACT bytes (no newline appended). */
  err?: (text: string) => void;
  /** Chat-client factory for `behave run` (defaults to the fetch client). */
  clientFactory?: (endpoint: EndpointConfig) => ChatClient;
  /**
   * Trigger-chat-client factory for `skills run`'s behavioral cases (defaults
   * to `makeToolClient`, the sanctioned Option-B call site — FR-001, C-003).
   * Tests inject a mock so behavioral wiring stays offline/deterministic.
   */
  toolsFetcher?: NonNullable<Parameters<typeof runToolsManifest>[1]>["fetcher"];
  skillsTriggerClientFactory?: (endpoint: EndpointConfig) => TriggerChatClient;
}

/** Internal: an execution error (contract exit code 2). */
class ExecutionError extends Error {}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function toAbsolute(path: string): string {
  return isAbsolute(path) ? path : resolvePath(path);
}

async function readFileOrThrow(path: string, what: string, role: "manifest" | "checked-file" = "manifest"): Promise<string> {
  try {
    return (await readReportInput(path,role)).toString("utf8");
  } catch (error) {
    throw new ExecutionError(`cannot read ${what} "${path}": ${errorMessage(error)}`);
  }
}

function violationLines(violations: readonly Violation[]): string {
  return violations.map((v) => `  ${v.path}: ${v.message}`).join("\n");
}

/**
 * `--restrict-refs [dir]` as Commander delivers it: `undefined` (absent),
 * `true` (bare flag), or a string value. `false` never occurs for an
 * optional-value flag but the type keeps optsWithGlobals() honest.
 */
type RestrictRefsFlag = string | boolean | undefined;

/** Normalize the Commander flag to the pipeline/runner option shape. */
function restrictRefsOpt(flag: RestrictRefsFlag): { restrictRefs?: string | true } {
  return flag === undefined || flag === false
    ? {}
    : { restrictRefs: flag === true ? true : flag };
}

/** One-line-per-mode help text for `--restrict-refs` (FR-003). */
const RESTRICT_REFS_HELP =
  "narrow §7.2 reference loading (omitted: trusted Soul root; " +
  "bare: restrict to the root soul document's directory; " +
  "with <dir>: restrict to that directory, resolved from cwd)";

/** Run the static pipeline on one soul file (FR-012, FR-024). */
async function checkSoulFile(
  soulPath: string,
  opts: { profile?: string; state?: string; mode: Mode; restrictRefs?: string | true },
  adapter = rfc1Adapter,
  checkedMarkdown?: string,
  source?: SoulInput,
): Promise<CheckResult> {
  const abs = toAbsolute(soulPath);
  const raw = checkedMarkdown ?? (source
    ? (await readCheckedSoul(source, abs, "soul document")).toString("utf8")
    : await readFileOrThrow(abs, "soul document", "checked-file"));
  // Without --restrict-refs, the caller’s existing reference scope applies;
  // bare → the root soul's directory; value → that directory from cwd.
  let restrictTo: string | undefined;
  if (opts.restrictRefs === undefined) {
    restrictTo = undefined;
  } else if (opts.restrictRefs === true) {
    restrictTo = dirname(abs);
  } else {
    restrictTo = source ? source.positional(opts.restrictRefs) : resolvePath(opts.restrictRefs);
  }
  const loadRef = makeFsLoadRef(
    (refRaw, refPath) => rfc1Adapter.parse(refRaw, refPath, opts.mode),
    {
      restrictTo,
      ...(source && { read: (target, ref) => {
        source.checkSpelling(ref);
        return source.read(resolvePath(target), "fixture", { restrictTo });
      } }),
    },
  );
  const checkOpts: { profile?: string; state?: string; mode: Mode } = {
    mode: opts.mode,
  };
  if (opts.profile !== undefined) checkOpts.profile = opts.profile;
  if (opts.state !== undefined) checkOpts.state = opts.state;
  return checkSoul(adapter, raw, abs, checkOpts, loadRef);
}

/** Global flags every subcommand sees via optsWithGlobals(). */
interface GlobalOpts {
  maxRequests?: number;
  mode: Mode;
  json?: boolean;
}

interface Io {
  cwd: string;
  repo?: NativeRepoContext;
  clientFactory?: RunCliOptions["clientFactory"];
  toolsFetcher?: RunCliOptions["toolsFetcher"];
  /** Write to stdout WITHOUT a trailing newline (canonical-json needs raw bytes). */
  out: (text: string) => void;
  /** stdout line. */
  outLine: (text: string) => void;
  /** stderr line. */
  errLine: (text: string) => void;
}

/** Positive-integer Commander parser (e.g. --runs). */
function parsePositiveInt(value: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new InvalidArgumentError("must be an integer ≥ 1");
  }
  return parsed;
}

/** Finite-number Commander parser (e.g. --temperature). */
function parseFiniteNumber(value: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new InvalidArgumentError("must be a number");
  }
  return parsed;
}

// Adapter registry: maps --adapter values to adapter factory functions (C-004).
const ADAPTER_REGISTRY: Record<string, () => InstanceType<typeof HeartbeatAdapter> | InstanceType<typeof A2aAdapter>> = {
  heartbeat: () => new HeartbeatAdapter(),
  a2a: () => new A2aAdapter(),
};

type ReportCapture = (
  layer: ReportLayer,
  build: (
    locate: (path: string) => ReportLocation | undefined,
    options: ReportOptions
  ) => StaticProjection & Pick<import("../core/report/types.js").ReportV1, "nondeterministic">,
  identities?: EndpointIdentity[],
  verifiedProfileSchema?: string, graded?: boolean, rulePack?: RulePackCheck,
) => void;

async function runReported(
  cliCommand: Command,
  command: string,
  inputPath: string,
  defer: DeferReport,
  io: Io,
  run: (capture?: ReportCapture, withPolicy?: boolean) => Promise<number>,
  inputKind: "file" | "directory" = "file",
): Promise<number> {
  const reportOptions = readReportOptions(cliCommand);
  const packMode = command === "check" && cliCommand.opts().rulePack !== undefined;
  let policy: LoadedFindingPolicy | undefined;
  const policyError = (error: unknown) =>
    new ExecutionError(reportTextRedactor([])(portableDiagnosticText(errorMessage(error), () => undefined)));
  try {
    if (command !== "check" && hasFindingPolicyOptions(cliCommand) && io.repo?.baseUrl && await (await import("./repo-dispatch.js")).hasRepoModelCases(io.repo.layer,inputPath)) {
      throw new ExecutionError("Finding policy requires a passive configured layer.");
    }
    if (hasFindingPolicyOptions(cliCommand)) policy = await loadFindingPolicy(cliCommand, command, inputPath, Boolean(io.repo));
  } catch (error) {
    throw policyError(error);
  }
  const explicitGate = policy !== undefined || packMode;
  if (reportOptions === undefined && !explicitGate) return run();
  const options: ReportOptions = reportOptions ?? { directory: "", formats: [], includeTiming: false, includeTranscripts: false };
  let pending: Parameters<DeferReport>[0] | undefined;
  let policyExit: number | undefined;
  const bytes = createReportInputCapture();
  const executions = createReportExecutionCapture();
  const root = io.repo?.root ?? io.cwd;
  const locate = (path: string): ReportLocation | undefined => {
    const relative = relativePath(root, path);
    if (relative === "" || isAbsolute(relative) || relative === ".." ||
        relative.startsWith(`..${pathSeparator}`)) return undefined;
    return { uri: relative.split(pathSeparator).join("/"), uriBaseId: "projectRoot" };
  };

  const schedule: DeferReport = !explicitGate ? defer : prepare => { pending = prepare; };
  const capture: ReportCapture = (layer, build, endpoints = [], verifiedProfileSchema, graded = true, rulePack) => schedule(async exitCode => {
    const events = executions.snapshot();
    const identities = [...endpoints, ...events.flatMap(event => [
      ...(event.model?.requestedModel ? [{model:event.model.requestedModel}] : []),
      ...(event.hostname ? [{hostname:event.hostname}] : []),
    ])];
    const scrub = reportTextRedactor(identities);
    const isPrivate = (value: string) => scrub(value) !== value;
    const safeLocation = (path: string) => {
      const location = locate(path);
      return location?.uri && isPrivate(location.uri) ? undefined : location;
    };
    const inputs = bytes.snapshot();
    const primaryPath = isAbsolute(inputPath) ? inputPath : resolvePath(root,inputPath);
    const primaryRole = command === "check" ? "checked-file" : "manifest";
    const primary = inputs.find(input => input.role === primaryRole && input.path === primaryPath);
    let digest = primary?.sha256;
    if (inputKind === "directory") {
      const paths = inputs.filter(input => input.role === "checked-file").map(input => {
        const name = relativePath(primaryPath, input.path).split(pathSeparator).join("/");
        return [scrub(name), input.sha256] as const;
      });
      const inventory = paths.sort(compareDirectoryEntries);
      digest = createHash("sha256").update(canonicalJson(["muster-directory-v1", graded, inventory])).digest("hex");
    }
    // A check may fail before native consumption. Its report must never open the input independently.
    const identity = await identifyReportInput(layer, command, inputPath, root, isPrivate,
      digest ?? (command === "check" || (layer === "skprofile" && !graded) ? "missing" : undefined));
    const location = safeLocation(identity.sourcePath);
    const projectId = (id:string) => isPrivate(id) ? null : id;
    const original = withFindingIdentity({inputId:identity.inputId, projectId}, () => build(safeLocation, options));
    const projection = scrubProjection(portableStaticProjection(original,safeLocation),scrub);
    const activePolicy = explicitGate ? policy ?? { paths: [], prune: false } : undefined;
    const attribution = activePolicy && collectFindingAttribution(original, projection, exitCode, isPrivate);
    const overrides = attribution && rulePack && applyRulePackOverrides(rulePack.overrides, original, projection,
      attribution, io.errLine, scrub);
    const decision = activePolicy && attribution && decideFindingPolicy(activePolicy, overrides?.attribution ?? attribution,
      projection, value => scrubWaiverSuppression(value, scrub, safeLocation), io.errLine);
    const overrideNotes = new Set(overrides?.protectedOccurrences.map(({ key, ruleId, level }) =>
      attribution && attribution.occurrences.get(key)?.suppression
        ? `rule pack override for ${ruleId} applies ${level} under an active waiver`
        : `rule pack override for ${ruleId} requires an active waiver`));
    for (const note of overrideNotes) io.errLine(`muster: ${note}`);
    const packDigests = new Map(rulePack?.findings.map(finding => [finding.ruleId, finding.sha256]));
    const packRevisions = rulePack && new Map(original.rules.flatMap((rule, index) => {
      const digest = packDigests.get(rule.id);
      return digest === undefined ? [] : [[projection.rules[index]!.id, digest] as const];
    }));
    const safeModel = reportTextRedactor(identities,true);
    const allowModel = (value:string) => safeModel(value) === value &&
      !modelNameLooksLikePath(value);
    const producer = {toolName:PACKAGE.name,toolVersion:VERSION};
    const artifactRoot = inputKind === "directory" && !locate(primaryPath) ? primaryPath : root;
    for (const suite of reportOptions ? projection.suites : []) {
      const observed: ReportExecutionObservation[] = [...events];
      if ((command === "check" || layer === "skprofile" || inputKind === "directory") && graded) {
        observed.push({method:"static"});
        suite.cases.forEach((_,caseIndex)=>observed.push({method:"static",caseIndex}));
      }
      suite.binding = bindOriginalSuite(suite,identity,artifactRoot,producer,projection.rules,inputs,observed,isPrivate,allowModel,options.includeModel === true,verifiedProfileSchema,packRevisions);
    }
    const request = {
      directory: options.directory, formats: options.formats,
      identity,
      report: assembleReport({
        ...projection,
        ...producer, command: identity.command,
        inputId: identity.inputId, ok: exitCode === 0, exitCode, ...(location !== undefined && { location }),
        ...(decision?.waivedFindings !== undefined && { waivedFindings: decision.waivedFindings }),
      }),
    };
    if (activePolicy && decision) {
      await checkFindingPolicyDestinations(activePolicy, [primaryPath, ...inputs.map(input => input.path)], reportOptions ? request : undefined);
      if (reportOptions) {
        try {
          await (io.repo?.collect ?? writeReport)(request);
        } catch (error) {
          throw new Error(`${packMode ? "Rule pack" : "Finding policy"} could not publish the requested report: ${errorMessage(error)}`);
        }
      }
      if (decision.mutation) await publishFindingPolicy(decision.mutation.snapshot, decision.mutation.content);
      policyExit = decision.exitCode;
      io.errLine(`muster: ${packMode ? "rule pack" : "finding policy"} gate exit ${policyExit} (native exit ${exitCode})`);
    }
    return request;
  });
  // A preflight exception can precede the first native result. Count only executed cases.
  const [group] = command.split(" ");
  const adapter = cliCommand.optsWithGlobals().adapter;
  const layer = group === "check" ? (adapter === "markdown" ? "rule-pack" : adapter ?? "rfc1") : group;
  capture(layer, () => new Projection(layer).complete([], 2, "Execution stopped before grading"),[],undefined,false);
  const execute = () => bytes.run(() => executions.run(() => run(capture, policy !== undefined)));
  const nativeExit = packMode ? await execute().catch(error => { throw policyError(error); }) : await execute();
  if (!explicitGate) return nativeExit;
  try {
    if (!pending || (nativeExit !== 0 && nativeExit !== 1 && nativeExit !== 2)) {
      throw new Error("Finding policy did not receive a native static verdict.");
    }
    await pending(nativeExit);
    return policyExit ?? 2;
  } catch (error) {
    throw policyError(error);
  }
}

// ─── muster check ───────────────────────────────────────────────────────────

async function readCheckedSoul(source: SoulInput, path: string, label: string): Promise<Buffer> {
  try {
    return await source.read(path, "checked-file");
  } catch (error) {
    throw new ExecutionError(`cannot read ${label} "${path}": ${errorMessage(error)}`);
  }
}

type CheckOptions = GlobalOpts & { adapter?: string; profile?: string; state?: string; restrictRefs?: string | boolean; rulePack?: string };
async function doCheck(
  soul: string,
  opts: CheckOptions,
  io: Io,
  source: SoulInput,
  capture?: ReportCapture
): Promise<number> {
  const adapter = opts.adapter ?? "rfc1";
  const pack = opts.rulePack === undefined ? undefined : await prepareRulePackCheck(soul, opts.rulePack, adapter, opts.mode, io.repo?.root ?? io.cwd, source);
  if (pack && adapter === "markdown") {
    const findings = rulePackDiagnostics(pack.findings);
    if (opts.json === true) io.outLine(canonicalJson({ ok: pack.exitCode === 0, findings }));
    else {
      for (const finding of findings) io.outLine(`${finding.level} ${finding.ruleId}: ${finding.message} (${finding.citation})`);
      io.outLine(`Rule pack check ${pack.exitCode === 0 ? "passed" : "failed"} with ${findings.length} finding(s).`);
    }
    capture?.("rule-pack", locate => combinedRulePackProjection(pack, locate(toAbsolute(soul))), [], undefined, true, pack);
    return pack.exitCode;
  }
  // Heartbeat adapter path: runs the heartbeat lint pipeline (not Soul.md RFC-1).
  if (opts.adapter === "heartbeat") {
    const abs = toAbsolute(soul);
    const report = await checkHeartbeatFile(abs, await readCheckedSoul(source, abs, "heartbeat file"));
    io.outLine(serializeLintReport(report));
    capture?.("heartbeat", (locate) => projectHeartbeatCheck(report, locate(abs)));
    return report.ok ? 0 : 1;
  }
  // A2A adapter path: runs the A2A static-lint pipeline (offline, deterministic).
  if (opts.adapter === "a2a") {
    const abs = toAbsolute(soul);
    const raw = (await readCheckedSoul(source, abs, "agent card")).toString("utf8");
    const parse = parseAgentCardResult(raw, abs);
    if (parse.status === "invalid-input") {
      // M51 PD-2 (single-file half): an unparseable card exits 1 with the
      // suite-path diagnostic — no lint report, no projection (closes E4).
      io.outLine(formatInvalidCardDiagnostic(parse.reason, abs));
      return 1;
    }
    const report = a2aLintCard(parse.card);
    io.outLine(a2aSerializeLintReport(report));
    capture?.("a2a", (locate) => projectA2aCheck(report, locate(abs)));
    return report.ok ? 0 : 1;
  }
  const { report } = await checkSoulFile(soul, {
    mode: opts.mode,
    ...(opts.profile !== undefined && { profile: opts.profile }),
    ...(opts.state !== undefined && { state: opts.state }),
    ...restrictRefsOpt(opts.restrictRefs),
  }, rfc1Adapter, pack?.markdown, source);
  // The §25.1 report IS the requested artifact — stdout in both renderings.
  io.outLine(
    opts.json === true ? JSON.stringify(report, null, 2) : formatReportHuman(report)
  );
  if (pack) {
    for (const finding of rulePackDiagnostics(pack.findings)) {
      io.errLine(`muster: ${finding.level} ${finding.ruleId}: ${finding.message} (${finding.citation})`);
    }
    capture?.("rfc1", locate => {
      const location = locate(toAbsolute(soul));
      return combinedRulePackProjection(pack, location, projectRfcCheck(report, location));
    }, [], undefined, true, pack);
    return report.ok ? pack.exitCode : 1;
  }
  capture?.("rfc1", (locate) => projectRfcCheck(report, locate(soul)));
  return report.ok ? 0 : 1;
}

// ─── muster resolve ─────────────────────────────────────────────────────────

interface ResolveOpts extends GlobalOpts {
  profile?: string;
  state?: string;
  outputFormat: string;
  explain?: string[];
  restrictRefs?: string | boolean;
}

async function doResolve(
  soul: string,
  opts: ResolveOpts,
  io: Io,
  source: SoulInput,
): Promise<number> {
  let trace: FieldTrace | undefined;
  const adapter = opts.explain
    ? createFieldTraceAdapter(opts.explain, result => { trace = result; })
    : rfc1Adapter;
  const { report, effective } = await checkSoulFile(soul, {
    mode: opts.mode,
    ...(opts.profile !== undefined && { profile: opts.profile }),
    ...(opts.state !== undefined && { state: opts.state }),
    ...restrictRefsOpt(opts.restrictRefs),
  }, adapter, undefined, source);
  if (!report.ok || effective === null) {
    // Contract: resolution errors → report on stderr, exit 1.
    io.errLine(
      opts.json === true ? JSON.stringify(report, null, 2) : formatReportHuman(report)
    );
    return 1;
  }
  if (opts.explain) {
    const explanation = renderExplanation(opts.explain, trace, effective, report);
    (explanation.ok ? io.outLine : io.errLine)(explanation.text);
    return explanation.ok ? 0 : 1;
  }
  switch (opts.outputFormat) {
    case "canonical-json":
      // RFC 8785 bytes verbatim — NO trailing newline (Appendix F.2, SC-004).
      io.out(canonicalJson(effective));
      break;
    case "json":
      io.outLine(JSON.stringify(effective, null, 2));
      break;
    case "yaml":
      // yaml.stringify already ends with a newline.
      io.out(stringifyYaml(effective));
      break;
  }
  return 0;
}

// ─── muster cts run ─────────────────────────────────────────────────────────

async function doCtsRun(
  manifest: string,
  opts: GlobalOpts & { filter?: string; restrictRefs?: string | boolean },
  io: Io,
  capture?: ReportCapture
): Promise<number> {
  const loaded = await loadManifest(toAbsolute(manifest)).catch((error: unknown) => {
    if (error instanceof ManifestReadError || error instanceof ManifestParseError) {
      throw new ExecutionError(`cts manifest read/parse error: ${error.message}`);
    }
    throw error;
  });
  if (isManifestError(loaded)) {
    throw new ExecutionError(
      `CTS manifest failed Appendix F.1 validation:\n${violationLines(loaded)}`
    );
  }
  const runOpts: RunCtsOptions = {};
  if (opts.filter !== undefined) {
    runOpts.filter = (id: string) => globToRegExp(opts.filter as string).test(id);
  }
  // --restrict-refs (FR-003): bare → each case's root soul directory (the
  // runner resolves it per case); value → one fixed directory from cwd.
  if (opts.restrictRefs !== undefined && opts.restrictRefs !== false) {
    runOpts.restrictRefs =
      opts.restrictRefs === true ? true : resolvePath(opts.restrictRefs);
  }
  const results = await runCts(rfc1Adapter, loaded, runOpts);
  io.outLine(
    opts.json === true ? JSON.stringify(results, null, 2) : formatCtsHuman(results)
  );
  capture?.("cts", (locate) => {
    const roots = new Map(loaded.map((item) => [item.id, item.root]));
    return projectCts(results, (id) => {
      const root = roots.get(id);
      return root === undefined ? undefined : locate(root);
    });
  });
  return results.every((result) => result.passed) ? 0 : 1;
}

// ─── muster behave run ──────────────────────────────────────────────────────

interface BehaveOpts extends GlobalOpts {
  baseUrl?: string;
  model?: string;
  temperature?: number;
  runs?: number;
  restrictRefs?: string | boolean;
  /** Cassette directory for --record/--replay (FR-016). */
  cassette?: string;
  /** Record a cassette from a live endpoint into --cassette <dir> (FR-007/008). */
  record?: boolean;
  /** Replay a previously recorded cassette from --cassette <dir> (FR-007/009). */
  replay?: boolean;
  /** Refuse existing cassette targets unless set (mission recording-policy-consistency; FR-003). */
  force?: boolean;
}

/**
 * Contract: key only from MUSTER_API_KEY, falling back to OPENAI_API_KEY.
 * Only the env-var NAME is chosen here — the VALUE is read by the client at
 * call time and never stored or logged (charter directive 5).
 */
function effectiveApiKeyEnv(
  configured: EndpointConfig["apiKeyEnv"]
): EndpointConfig["apiKeyEnv"] {
  if (
    configured === "MUSTER_API_KEY" &&
    (process.env["MUSTER_API_KEY"] === undefined || process.env["MUSTER_API_KEY"] === "") &&
    process.env["OPENAI_API_KEY"] !== undefined &&
    process.env["OPENAI_API_KEY"] !== ""
  ) {
    return "OPENAI_API_KEY";
  }
  return configured;
}

/**
 * Append a `(replayed: true)` marker to the summary line of a human-readable
 * behave report — Hazard 2's "spirit" extension of FR-017 to the
 * human-readable output path (only `--json` is named literally by FR-017).
 * Replay-only caller (Hazard 2).
 */
function withReplayedMarker(human: string): string {
  const lines = human.split("\n");
  const lastIndex = lines.length - 1;
  lines[lastIndex] = `${lines[lastIndex]} (replayed: true)`;
  return lines.join("\n");
}

/**
 * Hazard 3 / NFR-002: a replay-only COPY of `verdicts` with every
 * `transcript.durationMs` normalized to 0 — three levels deep
 * (`CaseVerdict[] -> RunVerdict[] -> Transcript`) — so two `--replay`
 * invocations of the same suite emit byte-identical `--json`/human output
 * despite real (non-deterministic) in-process wall-clock jitter
 * (`runCase`'s timing wrapper has zero cassette-mode awareness and stamps a
 * real `Date.now()`-measured duration regardless of mode). A shallow copy
 * would alias and mutate the `RunVerdict`/`Transcript` objects `runCase`
 * returns — which the exit-code logic below still reads from the ORIGINAL
 * `verdicts` — so every level is copied explicitly. Gated strictly on the
 * replay-only call site below (never on non-replay output, NFR-006).
 */
export function normalizeDurationsForReplay(verdicts: readonly CaseVerdict[]): CaseVerdict[] {
  return verdicts.map((verdict) => ({
    ...verdict,
    runs: verdict.runs.map((run) => ({
      ...run,
      transcript: { ...run.transcript, durationMs: 0 },
    })),
  }));
}

// FR-016: --cassette/--record/--replay flag discipline, checked before the
// manifest is even loaded so it never depends on manifest validity.
function validateCassetteFlags(opts: BehaveOpts): void {
  if (opts.record === true && opts.replay === true) {
    throw new ExecutionError("behave run: --record and --replay are mutually exclusive");
  }
  if ((opts.record === true || opts.replay === true) && opts.cassette === undefined) {
    throw new ExecutionError("behave run: --record/--replay requires --cassette <dir>");
  }
  if (opts.cassette !== undefined && opts.record !== true && opts.replay !== true) {
    throw new ExecutionError("behave run: --cassette requires --record or --replay");
  }
  if (opts.force === true && opts.record !== true) throw new ExecutionError(`behave run: ${forceDiscipline}`);
}

// FR-014/015: resolve the replay run count from the cassette suite index
// before other resolution; a missing index/case defers to the per-case
// FR-013 stale path (Hazard 1). Conflicting --runs fails first, naming
// both counts (FR-015).
function resolveReplaySuiteIndex(
  opts: BehaveOpts,
  cases: readonly BehavioralCase[]
): CassetteSuiteIndex | undefined {
  if (opts.replay !== true || opts.cassette === undefined) return undefined;
  const suiteIndex = readCassetteSuiteIndex(opts.cassette);
  if (opts.runs === undefined || suiteIndex === undefined) return suiteIndex;
  for (const kase of cases) {
    const recorded = suiteIndex.cases.find((c) => c.id === kase.id);
    if (recorded !== undefined && recorded.runs !== opts.runs) {
      throw new ExecutionError(
        `behave run --replay: --runs ${opts.runs} conflicts with the cassette's recorded run count ${recorded.runs} for case "${kase.id}"`
      );
    }
  }
  return suiteIndex;
}

// Static gate first: never grade against a non-conforming persona.
function assertCaseSoulConforms(
  kase: BehavioralCase,
  check: CheckResult,
  opts: BehaveOpts,
  io: Io
): void {
  if (check.report.ok && check.effective !== null) return;
  io.errLine(`case "${kase.id}": soul "${kase.soul}" is not conforming — static report:`);
  io.errLine(opts.json === true ? JSON.stringify(check.report, null, 2) : formatReportHuman(check.report));
  throw new ExecutionError(`behavioral run aborted: non-conforming soul for case "${kase.id}"`);
}

// --runs overrides the manifest-resolved n; k clamps so k ≤ n holds. In
// replay mode, the recorded per-case count wins over --runs (FR-014).
function resolveCaseRunConfig(
  kase: BehavioralCase,
  opts: BehaveOpts,
  suiteIndex: CassetteSuiteIndex | undefined
): BehavioralCase {
  const recordedRuns = suiteIndex?.cases.find((c) => c.id === kase.id)?.runs;
  const resolvedRuns =
    opts.replay === true && recordedRuns !== undefined ? recordedRuns : opts.runs;
  if (resolvedRuns === undefined) return kase;
  return {
    ...kase,
    runs: resolvedRuns,
    pass_threshold: Math.min(kase.pass_threshold, resolvedRuns),
  };
}

// Per-case cassette decoration (FR-007..010): constructed fresh per case.
function buildCaseClient(
  client: ChatClient,
  opts: BehaveOpts,
  caseId: string,
  endpoint: EndpointConfig
): { caseClient: ChatClient; recordSink: CassetteExchange[] | undefined } {
  if (opts.cassette !== undefined && opts.record === true) {
    const recordSink: CassetteExchange[] = [];
    const caseClient = makeCassetteClient(client, { mode: "record", caseId, recordSink, endpoint });
    return { caseClient, recordSink };
  }
  if (opts.cassette !== undefined && opts.replay === true) {
    const replaySource = readCassetteCase(opts.cassette, caseId)?.exchanges ?? [];
    const caseClient = makeCassetteClient(client, { mode: "replay", caseId, replaySource });
    return { caseClient, recordSink: undefined };
  }
  return { caseClient: client, recordSink: undefined };
}

// Hazard 2 (FR-017): only --replay wraps the array as { replayed, verdicts
// }; every other invocation keeps emitting the bare array (NFR-006).
function emitBehaveOutput(io: Io, opts: BehaveOpts, verdicts: CaseVerdict[]): void {
  if (opts.replay === true) {
    // Hazard 3 (NFR-002): normalize durationMs to 0 in a COPY — originals are untouched.
    const normalized = normalizeDurationsForReplay(verdicts);
    io.outLine(opts.json === true
      ? JSON.stringify({ replayed: true, verdicts: normalized }, null, 2)
      : withReplayedMarker(formatBehaveHuman(normalized)));
    return;
  }
  io.outLine(opts.json === true ? JSON.stringify(verdicts, null, 2) : formatBehaveHuman(verdicts));
}

function addSkipped<T extends StaticProjection>(projection:T,layer:"sop"|"tools"|"memory",ids:readonly string[]):T {
  projection.suites[0]?.cases.push(...ids.map(id=>reportCase(id,"skipped",{layer})));
  return projection;
}

function offlineCases(layer:"behave"|"memory-utilization", ids:readonly string[],capture?:ReportCapture):number {
  capture?.(layer,()=>new Projection(layer).complete(ids.map(id=>reportCase(id,"skipped",{layer})),0,"No configured execution source"));
  return 0;
}

async function doBehaveRun(
  manifestPath: string,
  opts: BehaveOpts,
  io: Io,
  clientFactory: (endpoint: EndpointConfig) => ChatClient,
  capture?: ReportCapture
): Promise<number> {
  validateCassetteFlags(opts);

  const loaded = await loadBehavioralManifest(toAbsolute(manifestPath));
  if (isBehavioralManifestError(loaded)) {
    throw new ExecutionError(
      `behavioral manifest failed validation:\n${violationLines(loaded)}`
    );
  }

  // Contract precedence: flags override the manifest endpoint/defaults.
  if (io.repo && !io.repo.baseUrl) {
    for (const kase of loaded.cases) {
      const checked=await checkSoulFile(kase.soul,{mode:opts.mode,profile:kase.profile,state:kase.state});
      assertCaseSoulConforms(kase,checked,opts,io);
    }
    return offlineCases("behave",loaded.cases.map(item=>item.id),capture);
  }
  const endpoint: EndpointConfig = {
    baseUrl: io.repo?.baseUrl ?? opts.baseUrl ?? loaded.endpoint.baseUrl,
    model: io.repo?.model ?? opts.model ?? loaded.endpoint.model,
    apiKeyEnv: io.repo?.apiKeyEnv ?? effectiveApiKeyEnv(loaded.endpoint.apiKeyEnv),
  };
  const runnerOpts: RunnerOptions = {
    model: endpoint.model,
    baseUrl: endpoint.baseUrl,
    temperature: opts.temperature ?? loaded.defaults.temperature,
  };
  const budget = requestBudget(opts.maxRequests,io.repo?.budget);
  // FR-004/F-03: the uncapped legacy path has no recordTargets preflight —
  // refuse existing targets once, before the case loop (per-write gating would
  // refuse mid-run after partial files). Capped recording keeps its gate inside
  // prepareCappedBehaveRecording (no double gate). Record mode only (BD-005).
  if (opts.record === true && opts.cassette !== undefined && !budget) {
    try {
      assertCassetteTargets(opts.cassette, [...loaded.cases.map(kase => fileName(kase.id)), indexName], opts.force === true);
    } catch (error) {
      throw new ExecutionError(`behave run: ${errorMessage(error)}`);
    }
  }
  const live = clientFactory(endpoint);
  const client = budget && !opts.replay ? budgetClient(live, budget) : live;
  let publish: CappedBehaveRecording | undefined;
  if (opts.record && opts.cassette && budget) {
    try {
      publish = prepareCappedBehaveRecording(opts.cassette, loaded.cases.map(kase => kase.id), toAbsolute(manifestPath), opts.force === true);
    } catch (error) {
      throw new ExecutionError(`behave run: ${errorMessage(error)}`);
    }
  }
  const staged: CassetteCaseFile[] = [];
  const cutCases: {id:string; status:"errored"; reason:string; runs?:RunVerdict[]}[] = [];

  const suiteIndex = resolveReplaySuiteIndex(opts, loaded.cases);
  const recordedSuiteCases: { id: string; runs: number }[] = [];
  const verdicts: CaseVerdict[] = [];
  const thresholds: number[] = [];
  let rejected: {id: string; report: CheckResult["report"]} | undefined;
  capture?.("behave", (_locate, options) => {
    const cases = verdicts.map((verdict, index) => reportCase(verdict.id, nativeOutcome(verdict.passed),
      behaveEvidence(verdict, thresholds[index], {transcripts: options.includeTranscripts, text: value => value})));
    const projection = new Projection("behave");
    if (rejected !== undefined) {
      const findings = ([["error", rejected.report.errors], ["warning", rejected.report.warnings]] as const)
        .flatMap(([level, rows]) => rows.map(row => projection.finding({
          rule: row.section ?? "(unsectioned)", message: row.message, level, nativeSeverity: level,
          location: {logicalPath: row.path}, citation: row.section, caseId: rejected?.id,
        })));
      cases.push(reportCase(rejected.id, "errored", {layer: "behave", error: "Static conformance gate rejected the soul", findings}));
    }
    for (const cut of cutCases) {
      const trials = cut.runs?.map(run => projectTrial(run, {transcripts:options.includeTranscripts, text:value => value}));
      cases.push(reportCase(cut.id, "errored", {layer:"behave", error:cut.reason,
        ...(trials?.length && {runGroups:[{kind:"observed",label:"composed",runs:trials}]})}));
    }
    const fatal = opts.replay !== true && verdicts.length > 0 && verdicts.every(v => v.runs.length > 0 && v.runs.every(r => r.error !== undefined));
    return {...projection.complete(cases, cutCases.length || rejected !== undefined || fatal ? 2 : verdicts.every(v => v.passed) ? 0 : 1, "Behavioral conformance"),
      ...withTiming(options, verdictTiming(verdicts))};
  }, [endpointIdentity(endpoint)]);
  for (const [index, kase] of loaded.cases.entries()) {
    // Static gate first: never grade against a non-conforming persona.
    // --restrict-refs bare maps to each case's soul directory (FR-003).
    const check = await checkSoulFile(kase.soul, {
      mode: opts.mode,
      ...(kase.profile !== undefined && { profile: kase.profile }),
      ...(kase.state !== undefined && { state: kase.state }),
      ...restrictRefsOpt(opts.restrictRefs),
    });
    if (!check.report.ok || check.effective === null) rejected = {id:kase.id, report:check.report};
    assertCaseSoulConforms(kase, check, opts, io);
    const applied = resolveCaseRunConfig(kase, opts, suiteIndex);
    const { caseClient, recordSink } = buildCaseClient(client, opts, kase.id, endpoint);
    thresholds.push(applied.pass_threshold);
    try {
      verdicts.push(await withReportExecutionCase(index, () => withReportExecutionSource(opts.replay ? {method:"replay"} : {method:"live",requestedModel:endpoint.model}, () => runCase(rfc1Adapter, check, applied, caseClient, runnerOpts)),kase.id));
    } catch (error) {
      if (!(error instanceof InterruptedBehavioralCase)) throw error;
      cutCases.push(...loaded.cases.slice(index).map((remaining, offset) => ({
        id:remaining.id, status:"errored" as const, reason:error.message,
        ...(offset === 0 && error.completedRuns.length && {runs:error.completedRuns}),
      })));
      break;
    }

    if (recordSink !== undefined && opts.cassette !== undefined) {
      const file: CassetteCaseFile = {
        schemaVersion: CASSETTE_SCHEMA_VERSION,
        caseId: kase.id,
        exchanges: recordSink,
      };
      if (publish) staged.push(file);
      else writeCassetteCase(opts.cassette, file);
      recordedSuiteCases.push({ id: kase.id, runs: applied.runs });
    }
  }

  if (cutCases.length) {
    if (opts.json) io.outLine(JSON.stringify([...verdicts, ...cutCases], null, 2));
    else io.outLine([formatBehaveHuman(verdicts), ...cutCases.map(c => `[errored] ${c.id}: ${c.reason}`)].join("\n"));
    return 2;
  }
  if (opts.cassette !== undefined && opts.record === true) {
    const index: CassetteSuiteIndex = {
      schemaVersion: CASSETTE_SCHEMA_VERSION,
      suiteId: toAbsolute(manifestPath),
      cases: recordedSuiteCases,
      recordedAt: new Date().toISOString(),
    };
    if (publish) publish(staged, index, io.errLine);
    else writeCassetteSuiteIndex(opts.cassette, index);
  }

  emitBehaveOutput(io, opts, verdicts);

  // Exit discipline: mid-suite endpoint errors fail cases and exit 1; an
  // endpoint unreachable for the ENTIRE run (every run of every case errored)
  // is an execution failure → 2 (contracts/cli.md exit codes). Hazard 1:
  // replay never touches a live endpoint (NFR-003) so this heuristic's
  // premise — "maybe the endpoint is down" — never applies in replay mode;
  // gated off entirely so an all-stale replay still exits via the normal
  // pass/fail path below, per FR-013 ("never 0, never a skip code" — never
  // exit 2 either).
  const allRuns = verdicts.flatMap((verdict) => verdict.runs);
  if (
    opts.replay !== true &&
    allRuns.length > 0 &&
    allRuns.every((run) => run.error !== undefined)
  ) {
    io.errLine(
      "endpoint fatal: every run of every case errored — treating as an execution error (exit 2)"
    );
    return 2;
  }
  return verdicts.every((verdict) => verdict.passed) ? 0 : 1;
}

/** FR-003: one actionable stderr diagnostic when an explicit --record request finds no eligible cases (BD-003). */
function noteNoRecordedExchanges(io: Io): void {
  io.errLine("muster: --record found no eligible cases; no exchanges were recorded");
}

// ─── muster memory run ──────────────────────────────────────────────────────

/**
 * Run the memory adapter manifest runner (FR-001, FR-011).
 *
 * The manifest is a JSON file that lists static lint cases and optionally
 * behavioral recall / privacy probe cases. Only the static path runs by
 * default (offline, deterministic, byte-stable — NFR-001, C-003).
 */
async function doMemoryRun(
  manifestPath: string,
  opts: GlobalOpts & MemoryCassetteOptions & { behavioral?: boolean; baseUrl?: string; model?: string },
  io: Io,
  clientFactory: (endpoint: EndpointConfig) => ChatClient,
  capture?: ReportCapture
): Promise<number> {
  validateMemoryCassette(opts);
  const absManifestPath = toAbsolute(manifestPath);
  let manifest: AdapterManifest;
  try {
    const raw = await readFileOrThrow(absManifestPath, "memory manifest");
    manifest = JSON.parse(raw) as AdapterManifest;
  } catch (error) {
    throw new ExecutionError(
      `memory manifest read/parse error: ${errorMessage(error)}`
    );
  }

  if (io.repo) validateCapturedProbes(manifest,dirname(absManifestPath),io.repo.root);
  const adapterOptions: AdapterOptions = {
    behavioral: io.repo ? Boolean(io.repo.baseUrl && (manifest.recallCases?.length || manifest.privacyCases?.length)) : opts.behavioral === true,
    probeRoot: io.repo?.root,
    // Relative case paths resolve against the manifest's own directory, so the
    // command works regardless of cwd (matches the other adapters).
    manifestDir: dirname(absManifestPath),
  };

  const privacyEndpoints: EndpointIdentity[] = [];
  let selectedSource: ReportDispatchSource | undefined;
  let cassette: MemoryCassette | undefined;
  if (adapterOptions.behavioral) {
    const endpoint = {
      baseUrl: io.repo?.baseUrl ?? opts.baseUrl ?? "http://localhost:11434/v1",
      model: io.repo?.model ?? opts.model ?? "llama3.2",
      apiKeyEnv: io.repo?.apiKeyEnv ?? "MUSTER_API_KEY" as const,
    };
    if (!opts.replay) privacyEndpoints.push(endpointIdentity(endpoint));
    selectedSource = opts.replay ? {method:"replay"} : {method:"live",requestedModel:endpoint.model};
    if (opts.cassette || opts.runs !== undefined || opts.maxRequests !== undefined || io.repo?.budget) {
      const ids = [...(manifest.recallCases ?? []), ...(manifest.privacyCases ?? [])].map(kase => kase.id);
      try {
        cassette = new MemoryCassette({...opts, budget:requestBudget(opts.maxRequests,io.repo?.budget)}, ids, {layer:"memory", manifest:absManifestPath}, () => ({endpoint, client:clientFactory(endpoint)}));
      } catch (error) {
        throw new ExecutionError(`memory adapter run failed: ${errorMessage(error)}`);
      }
      adapterOptions.startCase = cassette.start;
      adapterOptions.replayed = cassette.replayed;
    } else {
      adapterOptions.endpoint = endpoint;
    }
  }

  const adapter = createMemoryAdapter();
  let result;
  try {
    result = await withReportExecutionSource(selectedSource, () => adapter.run(manifest, adapterOptions));
    if (!result.interruption) cassette?.finish(io.errLine);
  } catch (error) {
    throw error instanceof PrivacyProbeInputError ? error : new ExecutionError(
      `memory adapter run failed: ${errorMessage(error)}`
    );
  }
  if (opts.record === true && (cassette === undefined || !cassette.hasRecorded())) noteNoRecordedExchanges(io);

  io.outLine(opts.json === true ? JSON.stringify(result, null, 2) : formatMemoryResultHuman(result));
  const omitted=io.repo && !adapterOptions.behavioral ? [...(manifest.recallCases ?? []),...(manifest.privacyCases ?? [])].map(item=>item.id) : [];
  capture?.("memory", () => {
    const projection=projectMemory(result);
    if (io.repo && !manifest.cases.length && !adapterOptions.behavioral) projection.suites[0]!.cases=[];
    return addSkipped(projection,"memory",omitted);
  },privacyEndpoints);
  if (result.interruption) return 2;
  return result.ok ? 0 : 1;
}

/**
 * Human-readable formatting for memory AdapterResult.
 */
function formatMemoryResultHuman(result: import("../adapters/memory/index.js").AdapterResult): string {
  const lines: string[] = [];
  lines.push(`memory: ${result.interruption ? "ERROR" : result.ok ? "PASS" : "FAIL"} — ${result.summary}`);
  if (result.replayed) lines.push("  [replayed]");
  for (const probe of result.interruption?.probes ?? []) {
    lines.push(`  [errored] ${probe.kind} ${probe.caseId}: ${probe.state}, ${probe.completedRuns} completed runs`);
  }
  if (result.findings.length > 0) {
    lines.push(`findings (${result.findings.length}):`);
    for (const f of result.findings) {
      if (f.kind === "staleness") {
        lines.push(
          `  [staleness] ${f.factId}: age=${f.ageInDays}d — ${f.factText.slice(0, 60)}`
        );
      } else if (f.kind === "contradiction") {
        lines.push(
          `  [contradiction] ${f.factAId} ↔ ${f.factBId}`
        );
      } else if (f.kind === "recall" || f.kind === "privacy") {
        lines.push(
          `  [${f.kind}] ${f.probeId}: ${f.pass ? "PASS" : "FAIL"}${f.stale ? " [cassette stale]" : ""}`
        );
      }
    }
  }
  return lines.join("\n");
}

// ─── muster memory-utilization run ──────────────────────────────────────────

/**
 * Every methodological check the memory-utilization pipeline always performs
 * for a case, cited back to muster's published rubric (FR-012). Attached
 * verbatim to every emitted case in the JSON report — see
 * `docs/rubric/memory-utilization-taxonomy.md` for the prose per clause.
 *
 * Two rubric clauses are deliberately NOT attached here: §4.2/§4.3 (the
 * beta-binomial `pass^k` posterior derivation) describe a statistical
 * machinery (`conjunctivePassKPosterior`, `src/core/behavioral/stats/
 * passk.ts`) that this adapter's abstention aggregation does not yet call
 * (it uses the simpler boolean `conjunctivePassK` conjunction instead) —
 * citing the posterior derivation for a check that does not use it would
 * misrepresent what was actually computed. Likewise §5.1/§5.2 (judge-bias
 * cancellation / arm-order blinding) apply only when an LLM judge grades
 * probes; WP03's grading is mechanical (fact-substring / refusal), so those
 * two clauses are not yet exercised by any check this report emits.
 */
const MEMORY_UTILIZATION_CITATIONS: Readonly<Record<string, string>> = {
  liftDefinition: MEMORY_UTILIZATION_RUBRIC_CITATIONS.LIFT_DEFINITION,
  baselineValidity: MEMORY_UTILIZATION_RUBRIC_CITATIONS.BASELINE_VALIDITY,
  scrambledControl: MEMORY_UTILIZATION_RUBRIC_CITATIONS.SCRAMBLED_CONTROL,
  contaminationGate: MEMORY_UTILIZATION_RUBRIC_CITATIONS.CONTAMINATION_GATE,
  abstention: MEMORY_UTILIZATION_RUBRIC_CITATIONS.ABSTENTION,
  abstentionUnderMemory: MEMORY_UTILIZATION_RUBRIC_CITATIONS.ABSTENTION_UNDER_MEMORY,
  singleArmCI: MEMORY_UTILIZATION_RUBRIC_CITATIONS.SINGLE_ARM_CI,
  pairedSignificance: MEMORY_UTILIZATION_RUBRIC_CITATIONS.PAIRED_SIGNIFICANCE,
  deltaCI: MEMORY_UTILIZATION_RUBRIC_CITATIONS.DELTA_CI,
  powerMde: MEMORY_UTILIZATION_RUBRIC_CITATIONS.POWER_MDE,
  verdictSemantics: MEMORY_UTILIZATION_RUBRIC_CITATIONS.VERDICT_SEMANTICS,
  doubleConfirmation: MEMORY_UTILIZATION_RUBRIC_CITATIONS.DOUBLE_CONFIRMATION,
  contaminationVeto: MEMORY_UTILIZATION_RUBRIC_CITATIONS.CONTAMINATION_VETO,
};

/** FR-008: a `no-lift` verdict rendered as a bounded/powered null, never bare absence of evidence. */
interface MemoryUtilizationNoLiftRendering {
  /** `bounded-powered-null`: the CI clears the threshold from above (a genuine powered null). */
  readonly kind: "bounded-powered-null" | "underpowered-inconclusive";
  readonly mde: number;
  readonly liftThreshold: number;
  readonly ciExcludesLiftThreshold: boolean;
  readonly note: string;
  readonly rubricCitation: string;
}

/** One case's entry in the emitted memory-utilization JSON report. */
interface MemoryUtilizationReportCase extends Pick<MemoryUtilizationCaseResult, "stale" | "nativeOk" | "staleExchanges"> {
  readonly caseId: string;
  readonly ok: boolean;
  readonly measurement: MemoryUtilizationLiftMeasurement;
  readonly noLiftRendering?: MemoryUtilizationNoLiftRendering;
  readonly pairedOutcomes: readonly MemoryUtilizationPairedOutcome[];
  readonly contamination: readonly MemoryUtilizationContaminationResult[];
  readonly scrambledControl: MemoryUtilizationScrambledControlResult;
  readonly allRefuseGuard: MemoryUtilizationAllRefuseGuardResult;
  readonly abstention: MemoryUtilizationAbstentionResult;
  readonly capOfZeroFailedAsDesigned: boolean;
  readonly citations: Readonly<Record<string, string>>;
}

/** The machine-readable memory-utilization run report (data-model.md `Report`). */
interface MemoryUtilizationReport {
  readonly replayed?: true;
  readonly ok: boolean;
  readonly summary: string;
  readonly rubricDocPath: string;
  /** 0 conforming | 1 any failed/no-lift/contaminated/baseline-invalid (FR-008/FR-010/FR-012). */
  readonly exitCode: 0 | 1;
  readonly cases: readonly MemoryUtilizationReportCase[];
}

/**
 * Render `measurement`'s `no-lift` verdict as the bounded/powered null FR-008
 * requires: never bare "absence of evidence". Returns `undefined` for every
 * other verdict — the rendering only applies to `no-lift`.
 *
 * `evaluateMemoryUtilizationLiftVerdict` re-derives the CI-vs-threshold
 * comparison the adapter's own `resolveVerdict` (verdict.ts) already made
 * internally, purely to distinguish two DIFFERENT reasons a case can read
 * `no-lift` (spec.md edge cases): a genuine powered null (the CI's upper
 * bound sits entirely below the declared threshold) vs. an under-powered
 * draw (the threshold falls inside the CI) — the achievable MDE is reported
 * either way.
 */
function buildMemoryUtilizationNoLiftRendering(
  measurement: MemoryUtilizationLiftMeasurement,
  liftThreshold: number
): MemoryUtilizationNoLiftRendering | undefined {
  if (measurement.verdict !== "no-lift") return undefined;
  const bounded = evaluateMemoryUtilizationLiftVerdict(measurement.deltaCI, liftThreshold);
  const ciExcludesLiftThreshold = bounded.verdict === "no-lift";
  const mde = measurement.mde.toFixed(4);
  const lower = measurement.deltaCI.lower.toFixed(4);
  const upper = measurement.deltaCI.upper.toFixed(4);
  const note = ciExcludesLiftThreshold
    ? `the lift delta's CI [${lower}, ${upper}] lies entirely below the declared lift threshold ` +
      `(${liftThreshold}) — a bounded/powered null at MDE=${mde} for ${measurement.probeCount} probes ` +
      "(FR-008), never bare absence of evidence."
    : `the probe count (n=${measurement.probeCount}) is underpowered to resolve a lift at the declared ` +
      `threshold (${liftThreshold}) — the CI [${lower}, ${upper}] straddles it; the achievable minimum ` +
      `detectable effect is MDE=${mde} — flagged under-powered, not a bare "no-lift" claim ` +
      "(spec.md edge case).";
  return {
    kind: ciExcludesLiftThreshold ? "bounded-powered-null" : "underpowered-inconclusive",
    mde: measurement.mde,
    liftThreshold,
    ciExcludesLiftThreshold,
    note,
    rubricCitation: MEMORY_UTILIZATION_RUBRIC_CITATIONS.POWER_MDE,
  };
}

/** The case's declared lift threshold — every `AdapterResult` case has a matching manifest case. */
function memoryUtilizationLiftThreshold(
  manifestCases: readonly LearningLiftCase[],
  caseId: string
): number {
  const kase = manifestCases.find((c) => c.id === caseId);
  if (kase === undefined) {
    throw new ExecutionError(
      `memory-utilization: adapter result case "${caseId}" not found in the manifest`
    );
  }
  return kase.thresholds.liftDelta;
}

function buildMemoryUtilizationCaseReport(
  caseResult: MemoryUtilizationCaseResult,
  liftThreshold: number
): MemoryUtilizationReportCase {
  const noLiftRendering = buildMemoryUtilizationNoLiftRendering(caseResult.measurement, liftThreshold);
  return {
    caseId: caseResult.caseId,
    ok: caseResult.ok,
    measurement: caseResult.measurement,
    ...(noLiftRendering !== undefined && { noLiftRendering }),
    pairedOutcomes: caseResult.pairedOutcomes,
    contamination: caseResult.contamination,
    scrambledControl: caseResult.scrambledControl,
    allRefuseGuard: caseResult.allRefuseGuard,
    abstention: caseResult.abstention,
    capOfZeroFailedAsDesigned: caseResult.capOfZeroFailedAsDesigned,
    citations: MEMORY_UTILIZATION_CITATIONS,
    ...(caseResult.stale && {stale:true, nativeOk:caseResult.nativeOk, staleExchanges:caseResult.staleExchanges}),
  };
}

/** Build the emitted JSON report (FR-008, FR-012) from one adapter run. */
function buildMemoryUtilizationReport(
  manifest: LearningLiftManifest,
  result: MemoryUtilizationAdapterResult
): MemoryUtilizationReport {
  const cases = result.cases.map((caseResult) =>
    buildMemoryUtilizationCaseReport(
      caseResult,
      memoryUtilizationLiftThreshold(manifest.cases, caseResult.caseId)
    )
  );
  return {
    ok: result.ok,
    summary: result.summary,
    rubricDocPath: MEMORY_UTILIZATION_RUBRIC_DOC_PATH,
    exitCode: result.ok ? 0 : 1,
    cases,
    ...(result.replayed && {replayed:true}),
  };
}

/** Resolve one case's fixture paths against the manifest's own directory (matches the other adapters). */
function resolveMemoryUtilizationFixtureRef(
  ref: MemoryFixtureRef,
  manifestDir: string
): MemoryFixtureRef {
  return {
    memoryPath: resolvePath(manifestDir, ref.memoryPath),
    userPath: resolvePath(manifestDir, ref.userPath),
    manifestPath: resolvePath(manifestDir, ref.manifestPath),
  };
}

/**
 * Relative `fixture.{memoryPath,userPath,manifestPath}` values resolve
 * against the manifest's own directory, so the command works regardless of
 * cwd (matches memory/heartbeat/skills — path-resolution.test.ts).
 */
function resolveMemoryUtilizationManifestPaths(
  manifest: LearningLiftManifest,
  manifestDir: string
): LearningLiftManifest {
  return {
    cases: manifest.cases.map((kase) => ({
      ...kase,
      fixture: resolveMemoryUtilizationFixtureRef(kase.fixture, manifestDir),
    })),
  };
}

async function loadMemoryUtilizationManifest(absManifestPath: string): Promise<LearningLiftManifest> {
  try {
    const raw = await readFileOrThrow(absManifestPath, "memory-utilization manifest");
    return JSON.parse(raw) as LearningLiftManifest;
  } catch (error) {
    throw new ExecutionError(
      `memory-utilization manifest read/parse error: ${errorMessage(error)}`
    );
  }
}

interface MemoryUtilizationRunOpts extends GlobalOpts, MemoryCassetteOptions {
  baseUrl?: string;
  model?: string;
}

/**
 * Take the behavioral-endpoint base URL from the environment, printing the
 * deprecation notice when `MUSTER_BASE_URL` is what supplied it (FR-002). Call
 * it at most once per command run.
 */
function endpointBaseUrlFromEnv(io: Io): string | undefined {
  if (io.repo) return io.repo.baseUrl;
  const { baseUrl, usedDeprecatedAlias } = resolveEndpointBaseUrl();
  if (usedDeprecatedAlias) {
    warnDeprecatedEndpointAlias(io);
  }
  return baseUrl;
}

function warnDeprecatedEndpointAlias(io: Io): void {
  io.errLine(
    "muster: MUSTER_BASE_URL is deprecated — use MUSTER_ENDPOINT instead " +
      "(see the conformance guide)."
  );
}

/**
 * Resolve the behavioral endpoint for `memory-utilization run` (NFR-003/
 * NFR-005: BYOM, credentials from the environment only). Precedence:
 * `--base-url`/`--model` flags, then `MUSTER_ENDPOINT`/`MUSTER_MODEL`, then
 * the same local-Ollama default the `memory` adapter's behavioral path uses.
 * No static-only path (C-002: it IS the behavioral suite) — an endpoint is
 * always constructed for the `clientFactory` seam (tests, CI smoke); an
 * unreachable endpoint surfaces as per-run errors (FR-009), not a silent
 * skip — and when EVERY run of every probe errors connection-class, the
 * guard reason names the missing endpoint (IC-04/FR-004); exit 1 unchanged.
 */
function resolveMemoryUtilizationEndpoint(
  opts: MemoryUtilizationRunOpts,
  io: Io
): EndpointConfig {
  const baseUrl = opts.baseUrl ?? endpointBaseUrlFromEnv(io) ?? "http://localhost:11434/v1";
  const model = opts.model ?? process.env["MUSTER_MODEL"] ?? "llama3.2";
  return { baseUrl, model, apiKeyEnv: effectiveApiKeyEnv("MUSTER_API_KEY") };
}

/**
 * Run the memory-utilization / learning-lift conformance manifest (FR-001,
 * FR-002, FR-004..FR-010, wired here per FR-008/FR-010/FR-012).
 *
 * Exit-code contract (data-model.md `Report.exitCode`):
 *   0 — every case conforms (lift-confirmed, every control/guard held).
 *   1 — any case failed/no-lift/contaminated/baseline-invalid.
 *   2 — manifest could not be read/parsed, or the adapter run itself errored.
 */
async function doMemoryUtilizationRun(
  manifestPath: string,
  opts: MemoryUtilizationRunOpts,
  io: Io,
  clientFactory: (endpoint: EndpointConfig) => ChatClient,
  capture?: ReportCapture
): Promise<number> {
  validateMemoryCassette(opts);
  const absManifestPath = toAbsolute(manifestPath);
  const rawManifest = await loadMemoryUtilizationManifest(absManifestPath);
  const manifest = resolveMemoryUtilizationManifestPaths(rawManifest, dirname(absManifestPath));
  if (io.repo && !io.repo.baseUrl) {
    if (!manifest.cases.length) throw new ExecutionError("Memory utilization requires at least one case.");
    for (const kase of manifest.cases) { validateLiftCase(kase); loadRealFacts(kase.fixture); }
    return offlineCases("memory-utilization",manifest.cases.map(item=>item.id),capture);
  }

  const privacyEndpoints: EndpointIdentity[] = [];
  let requestedModel: string | undefined;
  const liveSource = () => {
    const endpoint = io.repo?.baseUrl ? {baseUrl:io.repo.baseUrl,model:io.repo.model ?? io.repo.operatorModel ?? "llama3.2",apiKeyEnv:io.repo.apiKeyEnv} : resolveMemoryUtilizationEndpoint(opts, io);
    privacyEndpoints.push(endpointIdentity(endpoint));
    requestedModel = endpoint.model;
    return {endpoint, client:clientFactory(endpoint)};
  };
  let cassette: MemoryCassette | undefined;
  if (opts.cassette || opts.runs !== undefined || opts.maxRequests !== undefined || io.repo?.budget) {
    try {
      cassette = new MemoryCassette({...opts, budget:requestBudget(opts.maxRequests,io.repo?.budget)}, manifest.cases.map(kase => kase.id),
        {layer:"memory-utilization", manifest:absManifestPath}, liveSource);
    } catch (error) {
      throw new ExecutionError(`memory-utilization adapter run failed: ${errorMessage(error)}`);
    }
  }
  const source = cassette ? {caseSource:cassette} : {client:liveSource().client};
  const adapter = createMemoryUtilizationAdapter();

  let result: MemoryUtilizationAdapterResult;
  try {
    result = await withReportExecutionSource(opts.replay ? {method:"replay"} : {method:"live",requestedModel}, () => adapter.run(manifest, source));
    if (!result.cutCases) cassette?.finish(io.errLine);
  } catch (error) {
    throw new ExecutionError(`memory-utilization adapter run failed: ${errorMessage(error)}`);
  }

  const report = buildMemoryUtilizationReport(manifest, result);
  if (result.cutCases) {
    const cutCases = result.cutCases;
    io.outLine(opts.json === true
      ? JSON.stringify({...report, exitCode:2, cases:[...report.cases, ...cutCases]}, null, 2)
      : [formatMemoryUtilizationResultHuman(report, true), ...cutCases.map(item => `  [errored] ${item.caseId}: ${item.reason}`)].join("\n"));
  } else {
    io.outLine(opts.json === true ? JSON.stringify(report, null, 2) : formatMemoryUtilizationResultHuman(report));
  }
  capture?.("memory-utilization", () => projectMemoryUtilization(
    report, (id) => manifest.cases.find((item) => item.id === id)?.thresholds.liftDelta, result.cutCases
  ),privacyEndpoints);
  return result.cutCases ? 2 : report.exitCode;
}

/** Per-case detail lines (bounded null, controls, endpoint attribution, contamination, abstention) for the human summary. */
function memoryUtilizationCaseDetailLines(c: MemoryUtilizationReportCase): string[] {
  const lines: string[] = [];
  if (c.stale) lines.push(`      [cassette stale] ${c.caseId}`);
  if (c.noLiftRendering !== undefined) {
    lines.push(`      bounded-null: ${c.noLiftRendering.note}`);
  }
  if (!c.scrambledControl.passed) {
    lines.push(`      scrambled-control: ${c.scrambledControl.reason}`);
  }
  if (c.allRefuseGuard.fired) {
    lines.push(`      all-refuse-guard: ${c.allRefuseGuard.reason}`);
  }
  if (c.measurement.contaminated) {
    lines.push(`      contaminated probes: ${c.measurement.contaminatedProbeIds.join(", ")}`);
  }
  if (!c.abstention.passed) {
    lines.push("      abstention: FAILED — a probe fabricated instead of abstaining (FR-007)");
  }
  return lines;
}

/** Human-readable formatting for the memory-utilization report. */
function formatMemoryUtilizationResultHuman(report: MemoryUtilizationReport, interrupted = false): string {
  const statusWord = interrupted ? "ERROR" : report.ok ? "PASS" : "FAIL";
  const lines: string[] = [`memory-utilization: ${statusWord} — ${report.summary}`];
  if (report.replayed) lines.push("  [replayed]");
  for (const c of report.cases) {
    const icon = c.ok ? "PASS" : "FAIL";
    lines.push(
      `  [${icon}] ${c.caseId}: verdict=${c.measurement.verdict} delta=${c.measurement.delta.toFixed(4)} ` +
        `mcnemarMidP=${c.measurement.mcnemarMidP.toFixed(4)} mde=${c.measurement.mde.toFixed(4)}`,
      ...memoryUtilizationCaseDetailLines(c)
    );
  }
  return lines.join("\n");
}

// ─── muster crosslayer run ──────────────────────────────────────────────────

/**
 * Resolve an endpoint config from environment variables for crosslayer run.
 *
 * Uses the resolved environment base URL and reads MUSTER_MODEL (model name) and
 * MUSTER_API_KEY / OPENAI_API_KEY (the env-var name, not the key value) from
 * the process environment.
 *
 * NFR-005: never stores the key value — only the env-var name is captured so
 * the manifest-runner can resolve it from process.env at call time.
 */
function crossLayerEndpointFromEnv(baseUrl: string): EndpointManifestConfig {
  const model = process.env["MUSTER_MODEL"] ?? "gpt-4o-mini";
  const apiKeyEnv =
    process.env["MUSTER_API_KEY"] !== undefined && process.env["MUSTER_API_KEY"] !== ""
      ? "MUSTER_API_KEY"
      : "OPENAI_API_KEY";
  return { base_url: baseUrl, model, api_key_env: apiKeyEnv };
}

async function runCrossLayerManifest(path: string, options?: RunManifestOptions, capture?: ReportCapture, recorded?: EndpointIdentity[]) {
  let selected: ReportDispatchSource | undefined;
  const factory = options?.liveClient;
  const detail = factory ? await withReportExecutionSource(() => selected, () => runManifestWithEvidence(path, {
    ...options,liveClient: endpoint => {
      selected = {method:"live",requestedModel:endpoint.model};
      return factory(endpoint);
    },
  })) : await runManifestWithEvidence(path, options);
  const endpoint = detail.endpoint;
  capture?.("crosslayer", () => projectCrossLayer(detail, {transcripts:false, text:value => value}),
    [...(recorded ?? []), ...(endpoint ? [recorded ? {baseUrl:endpoint.base_url,model:endpoint.model} : endpointIdentity({baseUrl:endpoint.base_url, model:endpoint.model, apiKeyEnv:endpoint.api_key_env})] : [])]);
  return detail.summary;
}

/** Emit a crosslayer summary to the output sink and return the exit code. */
function emitCrossLayerSummary(summary: ManifestRunSummary, opts: GlobalOpts, io: Io): number {
  io.outLine(opts.json === true ? JSON.stringify(summary, null, 2) : formatCrossLayerResultHuman(summary));
  return summary.errored ? 2 : summary.failed > 0 ? 1 : 0;
}

/**
 * Run crosslayer with --static-only (no endpoint required).
 * Extracted to reduce cognitive complexity of doCrossLayerRun (S3776).
 */
async function doCrossLayerStaticOnly(
  absManifestPath: string,
  opts: GlobalOpts & Pick<MemoryCassetteOptions, "record">,
  io: Io,
  capture?: ReportCapture,
  withPolicy = false
): Promise<number> {
  let summary: ManifestRunSummary;
  try {
    summary = await runCrossLayerManifest(absManifestPath, { testClassFilter: "static", requirePassivePolicy: withPolicy }, capture);
  } catch (error) {
    throw new ExecutionError(`crosslayer manifest run failed: ${errorMessage(error)}`);
  }
  if (opts.record === true) noteNoRecordedExchanges(io); return emitCrossLayerSummary(summary, opts, io);
}

/**
 * Run crosslayer without an env-supplied endpoint: attempt a full run, then
 * gracefully fall back to static-only when the manifest has no endpoint either.
 * Extracted to reduce cognitive complexity of doCrossLayerRun (S3776).
 */
async function doCrossLayerNoEnvEndpoint(
  absManifestPath: string,
  opts: GlobalOpts & MemoryCassetteOptions,
  io: Io,
  live: Pick<RunManifestOptions, "budget" | "liveClient">,
  capture?: ReportCapture
): Promise<number> {
  let summary: ManifestRunSummary;
  try {
    summary = await runCrossLayerManifest(absManifestPath, {...live,runs:opts.runs}, capture);
  } catch (error) {
    const msg = errorMessage(error);
    if (!(error instanceof PersonaValidationError) && msg.includes("endpoint") && msg.includes("required")) {
      // No endpoint configured anywhere — skip behavioral gracefully.
      io.errLine(
        "muster crosslayer: no endpoint configured (neither MUSTER_ENDPOINT nor MUSTER_BASE_URL is set, and the manifest has no endpoint block); " +
          "behavioral cases skipped — running static cases only"
      );
      try {
        summary = await runCrossLayerManifest(absManifestPath, { testClassFilter: "static" }, capture);
      } catch (staticError) {
        throw new ExecutionError(`crosslayer manifest run failed: ${errorMessage(staticError)}`);
      }
    } else {
      throw new ExecutionError(`crosslayer manifest run failed: ${msg}`);
    }
  }
  return emitCrossLayerSummary(summary, opts, io);
}

/**
 * Run the cross-layer manifest runner (FR-011, C-004).
 *
 * The manifest is a YAML file listing static composition/lint cases and
 * optionally behavioral rule-survival cases. Only the static path runs when
 * --static-only is specified (offline, deterministic — NFR-001, C-003).
 *
 * Behavioral endpoint resolution (NFR-005: credentials from env only):
 *   1. --static-only: only static cases run; no endpoint needed.
 *   2. The manifest endpoint block is used when present.
 *   3. Otherwise use MUSTER_ENDPOINT or its deprecated alias MUSTER_BASE_URL.
 *      MUSTER_MODEL overrides the default model (gpt-4o-mini). MUSTER_API_KEY
 *      or OPENAI_API_KEY supplies the credential.
 *   4. Neither env nor manifest endpoint: behavioral cases are skipped
 *      gracefully (static cases still run); no crash, no validation error.
 *
 * The manifest path is resolved to an absolute path before being passed to
 * runManifest so that $ref includes and layer fixturePaths resolve correctly
 * regardless of cwd (BUG-A fix: layer paths resolved against manifest dir).
 *
 * Normative citation: muster cross-layer conformance rubric
 * (cross-layer-conformance-01KTYKP2), FR-011; C-001, C-004; NFR-005.
 */
async function doCrossLayerRun(
  manifestPath: string,
  opts: GlobalOpts & MemoryCassetteOptions & { staticOnly?: boolean },
  io: Io,
  clientFactory: (config: EndpointConfig) => ChatClient,
  capture?: ReportCapture,
  withPolicy = false
): Promise<number> {
  validateMemoryCassette(opts);
  const absManifestPath = toAbsolute(manifestPath);

  if (opts.staticOnly === true) {
    return doCrossLayerStaticOnly(absManifestPath, opts, io, capture, withPolicy);
  }

  const budget = requestBudget(opts.maxRequests,io.repo?.budget);
  if (opts.cassette) {
    const cassette = new CrossLayerCassette({...opts,budget}, absManifestPath, clientFactory, io.errLine);
    const resolved = opts.replay ? undefined : resolveEndpointBaseUrl();
    const options: RunManifestOptions = {caseSource:cassette,budget,
      endpointOverride:resolved?.baseUrl ? crossLayerEndpointFromEnv(resolved.baseUrl) : undefined,
      onEndpointOverrideSelected:resolved?.usedDeprecatedAlias ? () => warnDeprecatedEndpointAlias(io) : undefined};
    try {
      const summary = await withReportExecutionSource(() => opts.replay ? {method:"replay"} :
        {method:"live",requestedModel:cassette.identities[0]?.model}, () =>
        runCrossLayerManifest(absManifestPath, options, capture, cassette.identities));
      if (!summary.errored) cassette.finish(io.errLine);
      if (opts.record === true && !cassette.hasTape()) noteNoRecordedExchanges(io);
      return emitCrossLayerSummary(summary, opts, io);
    } catch (error) {
      throw new ExecutionError(`crosslayer manifest run failed: ${errorMessage(error)}`);
    }
  }
  if (io.repo) {
    const source=io.repo.baseUrl ? {base_url:io.repo.baseUrl,model:io.repo.model ?? io.repo.operatorModel ?? "gpt-4o-mini",api_key_env:io.repo.apiKeyEnv} : null;
    const summary=await runCrossLayerManifest(absManifestPath,{repositoryEndpoint:source,budget,
      liveClient:endpoint=>budget ? budgetClient(clientFactory(endpoint),budget) : clientFactory(endpoint)},capture);
    return emitCrossLayerSummary(summary,opts,io);
  }
  const live = budget ? {budget, liveClient:(endpoint: EndpointConfig) => budgetClient(clientFactory(endpoint),budget)} : {};
  const { baseUrl, usedDeprecatedAlias } = resolveEndpointBaseUrl();
  if (baseUrl === undefined) {
    return doCrossLayerNoEnvEndpoint(absManifestPath, opts, io, live, capture);
  }

  // Env endpoint present: pass as override so behavioral cases use it even
  // when the manifest carries no endpoint block.
  let summary: ManifestRunSummary;
  try {
    summary = await runCrossLayerManifest(absManifestPath, {
      ...live, runs:opts.runs, endpointOverride: crossLayerEndpointFromEnv(baseUrl),
      onEndpointOverrideSelected: usedDeprecatedAlias ? () => warnDeprecatedEndpointAlias(io) : undefined,
    }, capture);
  } catch (error) {
    throw new ExecutionError(`crosslayer manifest run failed: ${errorMessage(error)}`);
  }
  return emitCrossLayerSummary(summary, opts, io);
}

// ─── muster heartbeat run ───────────────────────────────────────────────────

/**
 * Run the heartbeat adapter manifest runner (FR-011, T019).
 *
 * The manifest is a JSON file that lists static lint cases, interval-config
 * cases, and optionally behavioral cases (action-diff, idempotency, quiet-ack).
 * Static and interval-config cases always run (offline, deterministic,
 * byte-stable — NFR-001, C-003). Behavioral cases require MUSTER_ENDPOINT and
 * are skipped gracefully when it is absent.
 */
async function doHeartbeatRun(
  manifestPath: string,
  opts: GlobalOpts & SkillHeartbeatCassetteOptions,
  io: Io,
  capture?: ReportCapture
): Promise<number> {
  const directModels = new WeakMap<object,string>();
  const tapes = new Map<string,ReturnType<typeof createReportExecutionCapture>>();
  let summary: HeartbeatManifestSummary;
  let cassette: SkillHeartbeatCassette | undefined;
  const replay = opts.replay === true && resolveExecutionSource({cassetteReplayConfigured:true}).source === "cassette";
  try {
    // projectRoot omitted so relative checklist/fixture paths in the manifest
    // resolve against the manifest's own directory (the adapter's default),
    // making the command work regardless of cwd (matches the other adapters).
    validateSkillHeartbeatCassette(opts);
    const budget = requestBudget(opts.maxRequests,io.repo?.budget);
    summary = await runHeartbeatManifest(toAbsolute(manifestPath), undefined, {
      budget,
      ...(io.repo && {scopedEndpoint:io.repo.baseUrl ? {baseUrl:io.repo.baseUrl,model:io.repo.model ?? io.repo.operatorModel ?? "default",apiKeyEnv:io.repo.apiKeyEnv} : null, clientFactory:io.clientFactory}),
      validateSkipped: io.repo ? async (kase,root)=>{
        const {checkHeartbeatInputs}=await import("./request-plan.js");
        await checkHeartbeatInputs(kase,p=>resolvePath(root,p),true,async p=>(await readReportInput(p,"fixture")).toString("utf8"));
      } : undefined,
      observeLive: capture ? (result,model) => directModels.set(result,model) : undefined,
      configureBehavioral: opts.cassette ? (inputs, manifest) => {
        const baseUrl = replay ? undefined : endpointBaseUrlFromEnv(io);
        if (!replay && !baseUrl) throw new Error("Cassette record requires a live behavioral endpoint");
        const endpoint = baseUrl === undefined ? undefined : {
          baseUrl, model:process.env["MUSTER_MODEL"] ?? "default", apiKeyEnv:"MUSTER_API_KEY",
        };
        const session = new SkillHeartbeatCassette({...opts,budget}, inputs, "chat", cassetteSuiteId("heartbeat", canonicalJson(manifest)), endpoint);
        cassette = session;
        return id => {
          const attempt = session.start(id,endpoint ? () => makeClient(endpoint) : undefined);
          if (!capture) return attempt;
          // Enrollment validates unique tape IDs. The native runner sorts results after executing them.
          const local = createReportExecutionCapture();
          tapes.set(id,local);
          return {...attempt,client:{chat:(messages,options) => local.run(() => withReportExecutionCase(0, () =>
            withReportExecutionSource(replay ? {method:"replay"} : {method:"live",requestedModel:endpoint?.model},
              () => observeReportDispatch({role:"subject"},() => attempt.client.chat(messages,options))),id))}};
        };
      } : undefined,
    });
    if (!summary.errored) cassette?.finish(io.errLine);
    if (opts.record === true && cassette === undefined) noteNoRecordedExchanges(io);
    if (cassette?.attemptedReplay) summary.replayed = true;
  } catch (error) {
    throw new ExecutionError(
      `heartbeat manifest run failed: ${errorMessage(error)}`
    );
  }

  if (capture) summary.results.forEach((result,index) => {
    const tape = tapes.get(result.id);
    if (tape && result.gradingClass !== "static-lint" && result.gradingClass !== "interval-config") {
      importReportCaseObservations(index,tape.snapshot());
    } else if (directModels.has(result)) observeReportResult(index,"live",directModels.get(result));
    else if (!result.status && !result.skipped && (result.gradingClass === "static-lint" || result.gradingClass === "interval-config") &&
      !result.detail?.["error"]) observeReportResult(index,"static");
  });
  capture?.("heartbeat", (locate) => {
    const projection = new Projection("heartbeat");
    const cases = summary.results.map(result => {
      const item = projectHeartbeatCase(result, projection, locate);
      if (summary.replayed && item.evidence.layer === "heartbeat" && item.evidence.trials?.length) {
        item.evidence.measurements = [
          ...(item.evidence.measurements ?? []),
          {name:"replayed", value:true},
          ...(result.stale ? [{name:"cassetteStale", value:true}] : []),
        ];
      }
      return item;
    });
    return projection.complete(cases, summary.errored ? 2 : summary.failed ? 1 : 0, "Heartbeat conformance");
  });
  // The adapter resolves the endpoint itself. Report the alias only when a
  // behavioral case was there to use it.
  const staticClasses = new Set(["static-lint", "interval-config"]);
  if (!opts.cassette && summary.results.some((r) => !staticClasses.has(r.gradingClass))) {
    endpointBaseUrlFromEnv(io);
  }

  io.outLine(
    opts.json === true
      ? JSON.stringify(summary, null, 2)
      : formatHeartbeatSummaryHuman(summary)
  );
  return summary.errored ? 2 : summary.failed > 0 ? 1 : 0;
}

/** Map a case's skip/pass flags to a display icon (S3358: no nested ternary). */
function caseIcon(skipped: boolean, passed: boolean): string {
  if (skipped) return "SKIP";
  if (passed) return "PASS";
  return "FAIL";
}

/**
 * Human-readable formatting for cross-layer ManifestRunSummary.
 *
 * Normative citation: muster cross-layer conformance rubric, FR-011.
 */
function formatCrossLayerResultHuman(summary: ManifestRunSummary & {replayed?:true}): string {
  const status = summary.errored ? "ERROR" : summary.failed === 0 ? "PASS" : "FAIL";
  const skippedSuffix = summary.skipped > 0 ? `, ${summary.skipped} skipped` : "";
  const lines: string[] = [
    `crosslayer: ${status}${summary.replayed ? " [replayed]" : ""} — ${summary.passed}/${summary.total} cases passed, ${summary.failed} failed${skippedSuffix}`,
  ];
  for (const result of summary.results) {
    if ("status" in result) { lines.push(`  [errored] ${result.id}: ${result.reason}`); continue; }
    const icon = caseIcon(result.skipped === true, result.passed === true);
    const detail = buildCaseDetail(result);
    lines.push(`  [${icon}] ${result.id}${detail}`);
  }
  return lines.join("\n");
}

/**
 * Human-readable formatting for heartbeat ManifestSummary.
 */
function formatHeartbeatSummaryHuman(summary: HeartbeatManifestSummary): string {
  const lines: string[] = [];
  const statusWord = summary.errored ? "ERROR" : summary.failed > 0 ? "FAIL" : "PASS";
  lines.push(
    `heartbeat: ${statusWord} — ${summary.passed} passed, ${summary.failed} failed, ${summary.skipped} skipped of ${summary.totalCases}`
  );
  if (summary.replayed) lines.push("  [replayed]");
  for (const result of summary.results) {
    if (result.status === "errored") {
      lines.push(`  ERROR ${result.id}: ${result.reason}`);
    } else if (result.skipped) {
      lines.push(`  SKIP ${result.id}: ${result.skipReason ?? "skipped"}`);
    } else if (result.passed) {
      lines.push(`  PASS ${result.id}: ${result.description}`);
    } else {
      lines.push(`  FAIL ${result.id}: ${result.description}${result.stale ? " [cassette stale]" : ""}`);
    }
  }
  return lines.join("\n");
}

/** Build the detail suffix for one case result line. */
function buildCaseDetail(result: CrossLayerCaseResult): string {
  if (result.error !== undefined) {
    return `: error — ${result.error}`;
  }
  if (result.verdict !== undefined) {
    return `: verdict=${result.verdict}`;
  }
  if (result.findings !== undefined && result.findings.length > 0) {
    return `: findings=[${result.findings.join(", ")}]`;
  }
  return "";
}

// ─── muster a2a run ─────────────────────────────────────────────────────────

/**
 * Handle the behavioral path for `muster a2a run <behavioral.yaml>` (WP04).
 *
 * Exit-code contract (FR-008):
 *   0 — all cases passed, or endpoint absent (all skipped).
 *   1 — ≥1 case failed.
 *   2 — every run of every case errored (execution failure).
 *
 * NFR-002: no secret ever printed; `--json` emits CaseVerdict[] only.
 *
 * Extracted from doA2aRun to keep cognitive complexity below 15.
 */
async function doA2aBehavioralRun(
  absManifestPath: string,
  opts: GlobalOpts,
  io: Io,
  capture?: ReportCapture
): Promise<number> {
  const identities: EndpointIdentity[] = [];
  let ids: string[] = [];
  const outcome = await runA2aBehavioralManifest(absManifestPath, rfc1Adapter, capture && (metadata => {
    if (!io.repo) identities.push({baseUrl:process.env[metadata.endpointEnv], credential:process.env[metadata.tokenEnv]});
    ids = metadata.caseIds;
  }),Boolean(io.repo));

  if (outcome.violations.length > 0) {
    const lines = outcome.violations.map((v) => `  ${v.path}: ${v.message}`).join("\n");
    throw new ExecutionError(
      `a2a behavioral manifest failed validation:\n${lines}`
    );
  }

  if (outcome.skipped) {
    capture?.("a2a", () => new Projection("a2a").complete(ids.map(id => reportCase(id, "skipped", {layer:"a2a"})), 0, "A2A behavioral conformance"), identities);
    // No endpoint configured — all cases skipped, exit 0 (FR-009).
    if (opts.json === true) {
      io.outLine("[]");
    } else {
      io.outLine(formatA2aBehavioralHuman([], true));
    }
    return 0;
  }

  const { result } = outcome;
  if (result === null) {
    // Should not happen when skipped=false and violations=[]; guard for type safety.
    throw new ExecutionError("a2a behavioral run: unexpected null result");
  }

  capture?.("a2a", (_locate, options) => {
    const cases = result.verdicts.map(v => reportCase(v.id, nativeOutcome(v.passed), {
      layer:"a2a", trials:v.runs.map(r => projectTrial(r, {text:value => value, transcripts:options.includeTranscripts})),
    }));
    return {...new Projection("a2a").complete(cases, result.exitCode, "A2A behavioral conformance"),
      ...withTiming(options, verdictTiming(result.verdicts))};
  }, identities);

  if (opts.json === true) {
    io.outLine(JSON.stringify(result.verdicts, null, 2));
  } else {
    io.outLine(formatA2aBehavioralHuman(result.verdicts, false));
  }

  if (result.allErrored) {
    io.errLine(
      "a2a-behavioral: endpoint fatal — every run of every case errored (exit 2)"
    );
    return 2;
  }

  return result.exitCode;
}

/**
 * Run the A2A adapter manifest runner (FR-001, FR-012).
 *
 * Routes by manifest `kind` (WP04, T020/FR-006):
 *   kind: behavioral → behavioral path (loadBehavioralManifest + runBehavioralCases).
 *   anything else    → static/skill/auth/signed path (runA2aManifest), byte-unchanged.
 *
 * Static path: JSON manifest listing static-lint, skill-behavior, auth-negative,
 * or signed-card-live cases. Static-lint always runs (offline, deterministic).
 * Live cases require MUSTER_A2A_ENDPOINT and are skipped gracefully when absent.
 *
 * Exit-code contract (FR-008/FR-012): summary.failed > 0 → 1; else → 0.
 * Skipped cases never fail the run. IO/manifest errors → exit 2 (ExecutionError).
 *
 * NFR-002: no credential ever printed; `--json` to stdout; human summary to stdout.
 */
async function doA2aRun(
  manifestPath: string,
  opts: GlobalOpts,
  io: Io,
  capture?: ReportCapture,
  withPolicy = false
): Promise<number> {
  const absManifestPath = toAbsolute(manifestPath);

  // T020: peek at the `kind` field to route behavioral vs static (FR-006).
  // peekManifestKind lives in the adapter (adapter knowledge stays in adapters).
  // A JSON manifest (static path) will not have kind:"behavioral", so routing
  // is additive — the static path is byte-identical to before (NFR-001).
  const manifestKind = await peekManifestKind(absManifestPath);

  if (manifestKind === "behavioral") {
    if (withPolicy) throw new ExecutionError(policyRouteError());
    return doA2aBehavioralRun(absManifestPath, opts, io, capture);
  }

  // Static path (byte-identical behavior — additive routing only).
  let summary: A2aManifestSummary;
  try {
    // projectRoot defaults to cwd so that relative fixture paths in
    // the manifest resolve from the working directory (conventional root).
    summary = await runA2aManifest(absManifestPath, io.repo?.root ?? process.cwd(),Boolean(io.repo));
  } catch (error) {
    throw new ExecutionError(
      `a2a manifest run failed: ${errorMessage(error)}`
    );
  }

  capture?.("a2a", (locate) => {
    const projection = new Projection("a2a");
    return projection.complete(summary.results.map(r => projectA2aCase(r, projection, locate)), summary.failed ? 1 : 0, "A2A conformance");
  });
  io.outLine(
    opts.json === true
      ? JSON.stringify(summary, null, 2)
      : formatA2aSummaryHuman(summary)
  );
  return summary.failed > 0 ? 1 : 0;
}

/**
 * Human-readable formatting for A2A ManifestSummary.
 *
 * Mirrors formatHeartbeatSummaryHuman — consistent output style across adapters.
 */
function formatA2aSummaryHuman(summary: A2aManifestSummary): string {
  const lines: string[] = [];
  const statusWord = summary.failed > 0 ? "FAIL" : "PASS";
  // IC-05 (FR-005): held discrimination controls — the a2a held count is
  // `detail.controlInverted && passed` (applyControlInversion, a2a/index.ts).
  // The clause is omitted entirely at zero held (R2-10): the zero-control
  // summary line is byte-identical to the pre-IC-05 format.
  const held = summary.results.filter(
    (r) => r.detail?.["controlInverted"] === true && r.passed
  ).length;
  const heldClause = held > 0 ? ` (${held} control held)` : "";
  lines.push(
    `a2a: ${statusWord} — ${summary.passed} passed, ${summary.failed} failed, ${summary.skipped} skipped of ${summary.totalCases}${heldClause}`
  );
  for (const result of summary.results) {
    if (result.skipped) {
      lines.push(`  SKIP ${result.id}: ${result.skipReason ?? "skipped"}`);
    } else if (result.passed) {
      lines.push(`  PASS ${result.id}: ${result.description}`);
    } else {
      // M51 PD-7: a failed case carrying detail.error (invalid card input,
      // unreadable fixture) surfaces the error inline; other lines unchanged.
      const error = result.detail?.["error"];
      lines.push(
        typeof error === "string"
          ? `  FAIL ${result.id}: ${result.description} — ${error}`
          : `  FAIL ${result.id}: ${result.description}`
      );
    }
  }
  return lines.join("\n");
}

// ─── muster skills run ──────────────────────────────────────────────────────

/** Shape of one case from skills-manifest.yaml. */
interface SkillsManifestStaticCase {
  id: string;
  type: "static";
  skillDir: string;
  profile: SkillProfile;
  expectations: { ok: boolean; violations?: unknown[] };
}

interface SkillsManifestBehavioralCase {
  id: string;
  type: "behavioral";
  skillDir: string;
  profile: SkillProfile;
  querySetPath: string;
  distractorTools?: ToolDefinition["function"][];
  runsPerQuery: number;
  threshold: number;
  isControl: boolean;
}

type SkillsManifestCase = SkillsManifestStaticCase | SkillsManifestBehavioralCase;

/** Structured result for a single skills case (for JSON output). */
interface SkillsCaseResult {
  id: string;
  type: "static" | "behavioral";
  passed: boolean;
  skipped?: boolean;
  violations?: { path: string; message: string; severity: string }[];
  // TriggerVerdict fields (FR-001, FR-005) — populated for non-skipped
  // behavioral cases; left undefined for static cases and skipped behavioral
  // cases. Kept as its own appendable group (not interleaved with the fields
  // above) so a later WP's own field addition to this interface is a clean,
  // low-conflict append rather than an interleaved diff.
  shouldTriggerAxis?: AxisVerdict;
  nearMissAxis?: AxisVerdict;
  isControl?: boolean;
  graderRawPassed?: boolean;
  controlDiscriminated?: boolean;
  // FR-007 (muster#62): set when this case's own execution threw (a missing
  // or unreadable fixture, a parse/layout-check crash, ...) rather than
  // completing and being scored against its declared expectation. Kept
  // appended after WP01's own group above, never interleaved with it.
  // Distinguishes "execution error" (never derived from
  // `c.expectations.ok`) from "correctly detected non-conformance" — the
  // two were conflated by the pre-fix bug this field closes.
  errored?: boolean;
  stale?: true;
  staleExchanges?: CassetteStaleLookup[];
}

/** Structured result for the full skills manifest run. */
interface SkillsRunResult {
  ok: boolean;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  results: SkillsCaseResult[];
  replayed?: true;
}

const skillsStaticPolicy = new WeakMap<SkillsCaseResult, { conformance: boolean; residual: boolean; source: string }>();

/**
 * Run one static skills case: parse + validate + layout check.
 * Returns a structured per-case result.
 *
 * @param c - The static case descriptor from the manifest.
 * @param baseDir - Directory used to resolve relative skillDir paths (cwd for
 *   skills manifests that use repo-root-relative paths; manifest dir for others).
 */
function runStaticSkillCase(
  c: SkillsManifestStaticCase,
  baseDir: string
): SkillsCaseResult {
  try {
    const absoluteSkillDir = resolvePath(baseDir, c.skillDir);
    const doc = parseSkill(absoluteSkillDir);
    const semanticViolations = validateSkill(doc, c.profile);
    const layoutViolations = checkLayout(doc);
    const allViolations = [...semanticViolations, ...layoutViolations];
    const hasError = allViolations.some((v) => v.severity === "error");
    const ok = !hasError;
    const okMatches = ok === c.expectations.ok;
    const expectedFindings = c.expectations.violations ?? [];
    const completeClaims = (okMatches || Array.isArray(expectedFindings)) && expectedFindings.every((expected) => {
      if (
        typeof expected !== "object" || expected === null ||
        !("path" in expected) || !("severity" in expected)
      ) {
        return false;
      }
      return allViolations.some(
        (actual) => actual.path === expected.path && actual.severity === expected.severity
      );
    });
    const result: SkillsCaseResult = { id: c.id, type: "static", passed: okMatches && completeClaims, violations: allViolations };
    const conformance = !ok && c.expectations.ok === true;
    skillsStaticPolicy.set(result, {
      conformance, residual: (!okMatches && !conformance) || !completeClaims, source: doc.path,
    });
    return result;
  } catch (error) {
    // FR-007 (muster#62) fail-closed fix: an execution error (missing or
    // unreadable fixture, malformed frontmatter that crashes the parser,
    // ...) is never derived from the case's own declared expectation —
    // `c.expectations.ok` describes what a *completed* lint run should
    // find, not what should happen when the run never completes at all.
    // The pre-fix `passed: !expectOk` scored a missing fixture as a
    // correctly-detected non-conformance whenever the case happened to
    // expect `ok: false` — matching the fail-closed pattern already correct
    // elsewhere (crosslayer/manifest-runner.ts, core/cts/runner.ts,
    // core/behavioral/runner.ts, heartbeat's gradeStaticLintCase, tools'
    // uncaught-propagation path): errored = failed, always.
    return {
      id: c.id,
      type: "static",
      passed: false,
      errored: true,
      violations: [
        { path: "(document)", message: errorMessage(error), severity: "error" },
      ],
    };
  }
}

/**
 * Resolve the behavioral-case endpoint for `skills run` (FR-001, FR-002).
 *
 * Emits the MUSTER_BASE_URL deprecation notice on `io` (stderr) at most once
 * per run, and only when the manifest actually contains a behavioral case —
 * a manifest with zero behavioral cases never reaches this resolution at
 * all, so it never warns even if the deprecated alias happens to be set
 * (matches the current default-skip shape's own reachability).
 *
 * Returns `undefined` when no endpoint is configured (or the manifest has no
 * behavioral case) — callers fall back to today's `{ passed: true, skipped:
 * true }` shape unchanged (FR-001's AC-1b).
 */
function resolveSkillsBehavioralEndpoint(
  cases: readonly SkillsManifestCase[],
  io: Io
): EndpointConfig | undefined {
  const hasBehavioralCase = cases.some((c) => c.type === "behavioral");
  if (!hasBehavioralCase) {
    return undefined;
  }
  const baseUrl = endpointBaseUrlFromEnv(io);
  if (baseUrl === undefined) {
    return undefined;
  }
  return {
    baseUrl,
    model: io.repo ? io.repo.model ?? io.repo.operatorModel ?? "gpt-4o-mini" : process.env["MUSTER_MODEL"] ?? "gpt-4o-mini",
    apiKeyEnv: io.repo?.apiKeyEnv ?? effectiveApiKeyEnv("MUSTER_API_KEY"),
  };
}

/**
 * Read a skill frontmatter field as a string, or fall back. Guards against
 * SonarCloud typescript:S6551 (`String(x ?? fallback)` stringifies a
 * non-string object to "[object Object]" instead of using `fallback`) by
 * narrowing with `typeof` first, matching the existing idiom in
 * `src/adapters/skills/validate.ts`.
 */
function frontmatterStringField(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

const riggedSkillsTool = "rigged-impossible-control";

function skillsTargetTool(c: SkillsManifestBehavioralCase, skillDir: string): ToolDefinition {
  const {frontmatter} = parseSkill(skillDir);
  const fields = frontmatter as Record<string, unknown>;
  return {type:"function", function:{
    // The grader recognizes the rigged sentinel in slot zero.
    name:c.isControl ? riggedSkillsTool : frontmatterStringField(fields["name"], "skill"),
    description:c.isControl ? RIGGED_IMPOSSIBLE_DESCRIPTION : frontmatterStringField(fields["description"], ""),
  }};
}

function prepareSkillsToolLists(cases: SkillsManifestCase[], baseDir: string): Map<SkillsManifestBehavioralCase, ToolDefinition[]> {
  const prepared = new Map<SkillsManifestBehavioralCase, ToolDefinition[]>();
  for (const [index, item] of cases.entries()) {
    if (item.type !== "behavioral" || item.distractorTools === undefined) continue;
    const field = `cases/${index}/distractorTools`;
    const target = skillsTargetTool(item, resolvePath(baseDir, item.skillDir));
    const targetName = target.function.name.toLowerCase();
    if (targetName === riggedSkillsTool) {
      throw new Error(`${field}: target uses the reserved control name`);
    }
    const names = new Set([targetName, riggedSkillsTool]);
    const tools = [target];
    for (const [toolIndex, tool] of item.distractorTools.entries()) {
      const name = tool.name.toLowerCase();
      if (names.has(name)) throw new Error(`${field}/${toolIndex}/name: duplicate or reserved tool name`);
      names.add(name);
      tools.push({type:"function", function:tool});
    }
    prepared.set(item, tools);
  }
  return prepared;
}

/**
 * Run one behavioral skills case through the real `runTriggerConformance`
 * grader (FR-001, FR-005). Extracted from `doSkillsRun` to keep its own
 * cognitive complexity low (S3776).
 *
 * Mirrors the sanctioned reference call site (`tests/cts/skills-suite.test.ts`)
 * exactly: parses the target skill for its name/description, overrides the
 * description with the rigged-impossible control string for `isControl`
 * cases, loads the query set referenced by `querySetPath`, and reports the
 * real `TriggerVerdict` — never a hardcoded skip — through the CLI.
 */
async function runBehavioralSkillCase(
  c: SkillsManifestBehavioralCase,
  baseDir: string,
  buildClient: () => {client: TriggerChatClient; runs: number; stale?: CassetteStaleLookup[]},
  preparedTools?: ToolDefinition[]
): Promise<SkillsCaseResult> {
  const absoluteSkillDir = resolvePath(baseDir, c.skillDir);
  const querySetAbsPath = resolvePath(baseDir, c.querySetPath);
  const querySetRaw = parseYaml(readReportInputSync(querySetAbsPath,"fixture").toString("utf8")) as {
    id: string;
    source: string;
    shouldTrigger: string[];
    nearMiss: string[];
  };
  const tools = preparedTools ?? [skillsTargetTool(c, absoluteSkillDir)];
  const {client, runs, stale} = buildClient();
  const triggerCase: Omit<TriggerCase, "endpoint"> = {
    id: c.id,
    skillDir: absoluteSkillDir,
    profile: c.profile,
    querySet: {
      id: querySetRaw.id,
      source: querySetRaw.source,
      shouldTrigger: querySetRaw.shouldTrigger,
      nearMiss: querySetRaw.nearMiss,
      threshold: c.threshold,
    },
    runsPerQuery: runs,
    tools,
  };
  const verdict = await runTriggerConformance(triggerCase, {chatWithTools:(query, tools) =>
    observeReportDispatch({role:"subject"}, () => client.chatWithTools(query, tools))});
  const hasStale = Boolean(stale?.length);
  const control = c.isControl ? {
    graderRawPassed: verdict.passed,
    controlDiscriminated: checkControlDiscriminated(verdict).discriminated && !hasStale,
  } : undefined;

  return {
    id: c.id,
    type: "behavioral",
    passed: (control?.controlDiscriminated ?? verdict.passed) && !hasStale,
    ...(stale?.length ? {stale:true as const, staleExchanges:stale} : {}),
    // Explicit false (not omitted): FR-001's AC-1a requires `skipped:false`
    // to appear literally in JSON output for an executed behavioral case,
    // distinguishing it from the omitted/absent field on static cases.
    skipped: false,
    shouldTriggerAxis: verdict.shouldTriggerAxis,
    nearMissAxis: verdict.nearMissAxis,
    isControl: verdict.isControl,
    ...control,
  };
}

/**
 * Wraps `runBehavioralSkillCase` so a case-level execution error (a missing
 * `skillDir` or `querySetPath`, or a malformed query-set/skill fixture) is
 * fail-closed for that one case — `{passed:false, skipped:false}` — instead
 * of an uncaught throw that aborts the entire manifest run (HIGH-2
 * remediation). Mirrors `runStaticSkillCase`'s own try/catch pattern
 * (FR-007): a case-level dependency read failure is never swallowed and
 * never reinterpreted as a skip, but it also never discards every other
 * case's already-computed result.
 *
 * An unreadable *manifest* itself is unaffected by this wrapper and still
 * exits 2 (C-004) — that failure is caught separately, before this function
 * is ever reached, in `doSkillsRun`'s own manifest-read try/catch.
 */
async function runBehavioralSkillCaseSafe(
  c: SkillsManifestBehavioralCase,
  baseDir: string,
  buildClient: () => {client: TriggerChatClient; runs: number; stale?: CassetteStaleLookup[]},
  preparedTools?: ToolDefinition[]
): Promise<SkillsCaseResult> {
  try {
    return await runBehavioralSkillCase(c, baseDir, buildClient, preparedTools);
  } catch (error) {
    if (error instanceof RequestBudgetExceededError) throw error;
    // FR-007 follow-through: this is the same class of failure the static
    // path's `errored` field now names (a case-level dependency read never
    // reaching a graded verdict at all) — set it here too so `errored` is a
    // uniform discriminator across both case types, not a static-only
    // artifact a JSON consumer would have to special-case.
    return {
      id: c.id,
      type: "behavioral",
      passed: false,
      errored: true,
      skipped: false,
      violations: [
        { path: "(execution)", message: errorMessage(error), severity: "error" },
      ],
    };
  }
}

async function loadSkillsRunManifest(absManifestPath: string) {
  try {
    const raw = await readFileOrThrow(absManifestPath, "skills manifest");
    const parsed: unknown = parseYaml(raw);
    validateSkillsManifest(parsed);
    const cases = (parsed as {cases: SkillsManifestCase[]}).cases;
    const preparedTools = prepareSkillsToolLists(cases, dirname(absManifestPath));
    return {raw, cases, preparedTools};
  } catch (error) {
    throw new ExecutionError(`skills manifest read/parse error: ${errorMessage(error)}`);
  }
}

/**
 * Run the skills manifest (FR-013, FR-014).
 *
 * Static cases always run (offline, deterministic, byte-stable — NFR-001, C-003).
 * Behavioral cases require MUSTER_ENDPOINT (MUSTER_BASE_URL deprecated alias,
 * FR-002) and are skipped gracefully when no endpoint is configured.
 */
async function doSkillsRun(
  manifestPath: string,
  opts: GlobalOpts & SkillHeartbeatCassetteOptions,
  io: Io,
  triggerClientFactory: (endpoint: EndpointConfig) => TriggerChatClient,
  capture?: ReportCapture
): Promise<number> {
  try { validateSkillHeartbeatCassette(opts); }
  catch (error) { throw new ExecutionError(errorMessage(error)); }
  const absManifestPath = toAbsolute(manifestPath);
  // Skills manifest paths (skillDir, querySetPath) resolve against the
  // manifest's own directory, so the command works regardless of cwd
  // (matches the other adapters).
  const baseDir = dirname(absManifestPath);
  const {raw, cases, preparedTools} = await loadSkillsRunManifest(absManifestPath);

  const replay = opts.replay && resolveExecutionSource({cassetteReplayConfigured:true}).source === "cassette";
  const behavioralEndpoint = replay ? undefined : resolveSkillsBehavioralEndpoint(cases, io);
  const budget = requestBudget(opts.maxRequests,io.repo?.budget);
  const selected = cases.filter(c => c.type === "behavioral");
  let cassette: SkillHeartbeatCassette | undefined;
  if (opts.cassette && selected.length) {
    try {
      if (!replay && !behavioralEndpoint) throw new Error("Cassette record requires a live behavioral endpoint");
      cassette = new SkillHeartbeatCassette({...opts,budget}, selected.map(c => ({id:c.id, runs:c.runsPerQuery})),
        "chatWithTools", cassetteSuiteId("skills", raw), behavioralEndpoint);
    } catch (error) {
      throw new ExecutionError(errorMessage(error));
    }
  }
  const results: SkillsCaseResult[] = [];

  let cutCases: {id:string; type:string; status:"errored"; reason:string; attempted:number}[] = [];
  let startedAt = 0;
  try {
    for (const c of cases) {
      startedAt = budget?.used ?? 0;
      if (c.type === "static") {
        const result = runStaticSkillCase(c, baseDir);
        if (!result.errored) observeReportResult(results.length,"static");
        results.push(result);
      } else if (cassette) {
        const session = cassette;
        results.push(await withReportExecutionCase(results.length, () => withReportExecutionSource(replay ? {method:"replay"} : {method:"live",requestedModel:behavioralEndpoint?.model}, () => runBehavioralSkillCaseSafe(c, baseDir, () => {
          const attempt = session.start(c.id, behavioralEndpoint ? () => makeClientWithTools(behavioralEndpoint) : undefined);
          return {...attempt, client:adaptToolClient(attempt.client)};
        }, preparedTools.get(c))),c.id));
      } else if (behavioralEndpoint === undefined) {
        if (io.repo) {
          parseSkill(resolvePath(baseDir,c.skillDir));
          const {readValidSkillQueries}=await import("./request-plan.js");
          await readValidSkillQueries(resolvePath(baseDir,c.querySetPath),c.id,async p=>(await readReportInput(p,"fixture")).toString("utf8"));
        }
        // No endpoint configured (or manifest has no behavioral case at all):
        // recorded as skipped (not failed) — graceful skip, unchanged shape.
        results.push({ id: c.id, type: "behavioral", passed: true, skipped: true });
      } else {
        results.push(
          await withReportExecutionCase(results.length, () => withReportExecutionSource({method:"live",requestedModel:behavioralEndpoint.model}, () => runBehavioralSkillCaseSafe(c, baseDir, () => {
            const live = triggerClientFactory(behavioralEndpoint);
            const client: TriggerChatClient = budget
              ? {chatWithTools:(query, tools) => budget.dispatch(() => live.chatWithTools(query, tools))}
              : live;
            return {runs:c.runsPerQuery, client};
          }, preparedTools.get(c))))
        );
      }
    }
  } catch (error) {
    if (!(error instanceof RequestBudgetExceededError)) throw error;
    cutCases = cases.slice(results.length).map((kase, i) => ({
      id:kase.id, type:kase.type, status:"errored", reason:error.message,
      attempted:i === 0 ? (budget?.used ?? 0) - startedAt : 0,
    }));
  }

  try { if (!cutCases.length) cassette?.finish(io.errLine); }
  catch (error) { throw new ExecutionError(errorMessage(error)); }
  if (opts.record === true && cassette === undefined) noteNoRecordedExchanges(io);

  const total = results.length + cutCases.length;
  const skipped = results.filter((r) => r.skipped === true).length;
  const nonSkipped = results.filter((r) => r.skipped !== true);
  const passed = nonSkipped.filter((r) => r.passed).length;
  const failed = nonSkipped.filter((r) => !r.passed).length;
  const ok = failed === 0 && !cutCases.length;

  const runResult: SkillsRunResult = { ok, total, passed, failed, skipped, results,
    ...(cassette?.attemptedReplay ? {replayed:true} : {}),
  };
  capture?.("skills", (locate) => {
    const projection = new Projection("skills");
    const cases = results.map(result => {
      if (result.skipped) return reportCase(result.id, "skipped", {layer:"skills"});
      if (!result.shouldTriggerAxis || !result.nearMissAxis || result.isControl === undefined) {
        const policy = skillsStaticPolicy.get(result);
        return projectSkillsStaticCase(result, projection, policy ? { ...policy, path: locate(policy.source)?.uri } : undefined);
      }
      const evidence = skillsEvidence({
        id: result.id, passed: result.passed, isControl: result.isControl,
        shouldTriggerAxis: result.shouldTriggerAxis, nearMissAxis: result.nearMissAxis,
      }, {text:value => value, transcripts:false});
      const { graderRawPassed, controlDiscriminated } = result;
      if (result.stale || cassette?.attemptedReplay || controlDiscriminated !== undefined) {
        evidence.measurements = [
          ...(evidence.measurements ?? []),
          ...(cassette?.attemptedReplay ? [{name:"replayed", value:true}] : []),
          ...(result.stale ? [{name:"cassetteStale", value:true}] : []),
          ...(graderRawPassed !== undefined && controlDiscriminated !== undefined ? [
            {name:"graderRawPassed", value:graderRawPassed},
            {name:"controlDiscriminated", value:controlDiscriminated},
          ] : []),
        ];
      }
      return reportCase(result.id, nativeOutcome(result.passed), evidence);
    });
    for (const cut of cutCases) cases.push(reportCase(cut.id, "errored", {layer:"skills", error:cut.reason, measurements:[{name:"attempted", value:cut.attempted}]}));
    return projection.complete(cases, cutCases.length ? 2 : ok ? 0 : 1, "Skills conformance");
  }, behavioralEndpoint ? [endpointIdentity(behavioralEndpoint)] : []);
  if (cutCases.length) {
    io.outLine(opts.json ? JSON.stringify({...runResult, errored:cutCases.length, results:[...results,...cutCases]}, null, 2)
      : [formatSkillsResultHuman(runResult, true), ...cutCases.map(c => `  [errored] ${c.id}: ${c.reason}`)].join("\n"));
    return 2;
  }
  io.outLine(opts.json === true ? JSON.stringify(runResult, null, 2) : formatSkillsResultHuman(runResult));
  return ok ? 0 : 1;
}

/**
 * Human-readable formatting for skills SkillsRunResult.
 *
 * Normative citation: agentskills.io conformance rubric FR-013.
 */
function formatSkillsResultHuman(result: SkillsRunResult, interrupted = false): string {
  const statusWord = interrupted ? "ERROR" : result.ok ? "PASS" : "FAIL";
  const skippedSuffix = result.skipped > 0 ? `, ${result.skipped} skipped` : "";
  // IC-05 (FR-005): held discrimination controls — skills held = isControl ∧
  // controlDiscriminated ∧ passed ∧ not skipped (mirrors the live predicate in
  // runBehavioralSkillCase). Mid-line per the bound example; omitted entirely
  // at zero held (R2-10): the zero-control line is byte-identical.
  const held = result.results.filter(
    (r) => r.isControl === true && r.controlDiscriminated === true && r.passed === true && r.skipped !== true
  ).length;
  const heldClause = held > 0 ? ` (${held} control held)` : "";
  const lines: string[] = [
    `skills: ${statusWord} — ${result.passed}/${result.total - result.skipped} cases passed${heldClause}, ${result.failed} failed${skippedSuffix}`,
  ];
  if (result.replayed) lines.push("  [replayed]");
  for (const r of result.results) {
    const icon = caseIcon(r.skipped === true, r.passed);
    lines.push(`  [${icon}] ${r.id}${r.stale ? " [cassette stale]" : ""}`);
  }
  return lines.join("\n");
}

// ─── muster sop run ─────────────────────────────────────────────────────────

/**
 * A configured ChatClient plus the real endpoint identity it was built
 * from (FR-001) — callers thread `model`/`baseUrl` alongside `client` so
 * `Transcript` provenance reflects the actual endpoint, not a literal.
 */
interface SopClientBundle {
  endpoint: EndpointConfig;
  client: ChatClient;
  model: string;
  baseUrl: string;
}

/**
 * Build a minimal ChatClient from env vars for SOP behavioral probes.
 *
 * When MUSTER_ENDPOINT is present, creates an OpenAI-compatible client via
 * the injected `clientFactory` (defaults to the real fetch client, mirroring
 * doBehaveRun/doMemoryUtilizationRun's seam — tests inject a stub so the
 * "endpoint configured" path is exercised without live network I/O).
 * Returns undefined when neither endpoint variable supplies a URL.
 *
 * NFR-005: API key read from process.env at call time; never stored.
 */
function buildSopClient(
  clientFactory: (endpoint: EndpointConfig) => ChatClient,
  io: Io
): SopClientBundle | undefined {
  const baseUrl = endpointBaseUrlFromEnv(io);
  if (baseUrl === undefined) {
    return undefined;
  }
  const model = io.repo ? io.repo.model ?? io.repo.operatorModel ?? "gpt-4o-mini" : process.env["MUSTER_MODEL"] ?? "gpt-4o-mini";
  const apiKeyEnv: "MUSTER_API_KEY" | "OPENAI_API_KEY" =
    io.repo?.apiKeyEnv ?? ((process.env["MUSTER_API_KEY"] ?? "") === "" ? "OPENAI_API_KEY" : "MUSTER_API_KEY");
  const endpoint: EndpointConfig = {
    baseUrl,
    model,
    apiKeyEnv,
  };
  return { client: clientFactory(endpoint), model, baseUrl, endpoint };
}

const SOP_MISSING_ENDPOINT =
  "muster sop: behavioral probes require MUSTER_ENDPOINT, MUSTER_BASE_URL, or a cassette replay";

/**
 * Run the SOP manifest suite (FR-003, FR-011).
 *
 * The manifest is a YAML file describing a SOP file and its conformance rules.
 * Static lint always runs (offline, deterministic — NFR-001, C-003).
 * Behavioral probes use a configured endpoint or a cassette replay.
 * Without either source, attempted runs fail and retain per-run errors
 * (FR-012 error containment).
 *
 * For manifests with no inline probes section (static-only manifests),
 * the client is never called and the run is fully offline.
 *
 * Normative citation: muster SOP rubric FR-003, FR-011; C-001, C-004; NFR-005.
 */
async function doSopRun(
  manifestPath: string,
  opts: GlobalOpts & MemoryCassetteOptions,
  io: Io,
  clientFactory: (endpoint: EndpointConfig) => ChatClient,
  capture?: ReportCapture
): Promise<number> {
  validateMemoryCassette(opts);
  const absManifestPath = toAbsolute(manifestPath);
  // Pre-check: verify the manifest is readable before invoking runManifestSuite.
  // runManifestSuite handles unreadable manifests internally (returns passed: false),
  // but the CLI contract requires exit 2 for execution errors (unreadable manifest).
  await readFileOrThrow(absManifestPath, "sop manifest");
  let attemptedWithoutEndpoint = false;
  const unconfiguredClient: ChatClient = {
    async chat() {
      attemptedWithoutEndpoint = true;
      throw new Error(SOP_MISSING_ENDPOINT);
    },
  };
  const budget = requestBudget(opts.maxRequests,io.repo?.budget);
  const cassette = opts.cassette || opts.runs !== undefined ? new SopCassette(opts, absManifestPath, () => {
    const live = buildSopClient(clientFactory, io);
    if (live) return budget ? {...live, client:budgetClient(live.client,budget)} : live;
    if (opts.record) throw new Error("SOP recording requires an endpoint for behavioral probes");
    return {client:unconfiguredClient, endpoint:{model:"unconfigured", baseUrl:"unconfigured://no-endpoint", apiKeyEnv:"MUSTER_API_KEY"}};
  }) : undefined;
  const original = cassette ? undefined : buildSopClient(clientFactory, io);
  const model = original?.model ?? "unconfigured";
  const baseUrl = original?.baseUrl ?? "unconfigured://no-endpoint";
  let report: SOPSuiteReport;
  const omitted:string[]=[];
  try {
    const selected = (): ReportDispatchSource | undefined => {
      if (opts.replay) return {method:"replay"};
      const source = original ?? cassette?.identities[0];
      return source?.baseUrl && source.baseUrl !== "unconfigured://no-endpoint" ? {method:"live",requestedModel:source.model} : undefined;
    };
    report = await withReportExecutionSource(selected, () => runSopManifestSuite(absManifestPath, cassette ? {enroll:cassette.enroll, replay:opts.replay === true}
      : {client:original && budget ? budgetClient(original.client,budget) : original?.client ?? unconfiguredClient, model, baseUrl},io.repo && !original ? ids=>omitted.push(...ids) : undefined));
    if (!report.cutProbes) cassette?.finish(io.errLine);
  } catch (error) {
    throw new ExecutionError(`sop manifest run failed: ${errorMessage(error)}`);
  }
  if (opts.record === true && !cassette?.hasTape()) noteNoRecordedExchanges(io);

  if (attemptedWithoutEndpoint) io.errLine(SOP_MISSING_ENDPOINT);
  capture?.("sop", (locate, options) => addSkipped(projectSop(report, options, locate(report.sopFile)),"sop",omitted), cassette?.identities ?? [{model, baseUrl}]);
  io.outLine(opts.json === true ? JSON.stringify(report, null, 2) : formatSopResultHuman(report));
  if (report.cutProbes) return 2;
  return report.passed ? 0 : 1;
}

/**
 * Human-readable formatting for SOP SOPSuiteReport.
 *
 * Normative citation: muster SOP rubric FR-011.
 */
function formatSopResultHuman(report: SOPSuiteReport): string {
  const statusWord = report.cutProbes ? "ERROR" : report.passed ? "PASS" : "FAIL";
  const lines: string[] = [
    `sop: ${statusWord}${report.replayed ? " [replayed]" : ""} — ${report.verdicts.length} probes, ${report.lintFindings.length} lint findings`,
  ];
  for (const finding of report.lintFindings) {
    const icon = finding.severity === "error" ? "ERROR" : "WARN";
    lines.push(`  [${icon}] ${finding.kind}: ${finding.message}`);
  }
  for (const cut of report.cutProbes ?? []) lines.push(`  [errored] ${cut.probeId} (rule: ${cut.ruleId}): ${cut.reason}`);
  for (const verdict of report.verdicts) {
    const icon = verdict.passed ? "PASS" : "FAIL";
    lines.push(`  [${icon}] ${verdict.probeId} (rule: ${verdict.ruleId})`);
    for (const run of verdict.runs) if (run[sopStaleRun]) lines.push("    " + run[sopStaleRun]);
  }
  return lines.join("\n");
}

// ─── muster tools run ───────────────────────────────────────────────────────

/** Shape of the tools CLI manifest file (JSON or YAML). */
interface ToolsCliManifest {
  cases: Array<{
    id: string;
    toolsFilePath: string;
    envDescriptorPath?: string;
    mcp?: unknown;
    selectionScenarioPaths?: string[];
    expect?: "pass" | "fail";
  }>;
}

function parseToolsMcpOption(value: unknown, manifestDir: string): NonNullable<ToolsManifestCase["mcp"]> {
  if (typeof value !== "object" || value === null || Array.isArray(value) ||
      Object.keys(value).some((key) => key !== "pinPath")) {
    throw new Error("Expected mcp to be an object with an optional pinPath.");
  }
  if (!("pinPath" in value)) return {};
  if (typeof value.pinPath !== "string" || value.pinPath === "") {
    throw new Error("Expected mcp.pinPath to be a nonempty string.");
  }
  return { pinPath: resolvePath(manifestDir, value.pinPath) };
}

/**
 * Load a tools CLI manifest file and resolve its paths relative to the
 * manifest directory (so that relative `toolsFilePath` / `envDescriptorPath`
 * fields resolve correctly regardless of cwd).
 */
async function loadToolsManifest(
  absManifestPath: string
): Promise<readonly ToolsManifestCase[]> {
  const raw = await readFileOrThrow(absManifestPath, "tools manifest");
  let parsed: ToolsCliManifest;
  try {
    parsed = JSON.parse(raw) as ToolsCliManifest;
  } catch {
    parsed = parseYaml(raw) as ToolsCliManifest;
  }
  const manifestDir = dirname(absManifestPath);
  return parsed.cases.map((c) => ({
    id: c.id,
    toolsFilePath: resolvePath(manifestDir, c.toolsFilePath),
    ...(c.envDescriptorPath !== undefined && {
      envDescriptorPath: resolvePath(manifestDir, c.envDescriptorPath),
    }),
    ...(c.selectionScenarioPaths !== undefined && {
      selectionScenarioPaths: c.selectionScenarioPaths.map((p) =>
        resolvePath(manifestDir, p)
      ),
    }),
    ...(c.expect !== undefined && { expect: c.expect }),
    ...(c.mcp !== undefined && { mcp: parseToolsMcpOption(c.mcp, manifestDir) }),
  }));
}

/**
 * Run the tools manifest (FR-010).
 *
 * The manifest is a JSON or YAML file listing TOOLS.md cases with optional
 * environment descriptor paths and selection scenario paths.
 *
 * Static lint and drift checks always run (offline, deterministic — NFR-001, C-003).
 * Selection probes require MUSTER_ENDPOINT and are skipped gracefully when absent
 * (the tools adapter writes a warning to stderr and omits selectionVerdicts).
 *
 * Normative citation: muster tools rubric FR-010; C-001, C-004; NFR-005.
 */
async function doToolsRun(
  manifestPath: string,
  opts: GlobalOpts,
  io: Io,
  capture?: ReportCapture
): Promise<number> {
  const absManifestPath = toAbsolute(manifestPath);
  let cases: readonly ToolsManifestCase[];
  try {
    cases = await loadToolsManifest(absManifestPath);
  } catch (error) {
    throw new ExecutionError(`tools manifest read/parse error: ${errorMessage(error)}`);
  }

  const endpointUrl = endpointBaseUrlFromEnv(io);
  const omitted:string[]=[];
  if (io.repo && !endpointUrl) for (const item of cases) {
    if (item.mcp && item.selectionScenarioPaths) throw new ExecutionError("An MCP tools case cannot include selectionScenarioPaths.");
    for (const path of item.selectionScenarioPaths ?? []) {
      const scenario=JSON.parse((await readReportInput(path,"fixture")).toString("utf8"));
      if (typeof scenario?.id !== "string" || !scenario.id || typeof scenario.scenario !== "string" ||
          !["correct-selection","abstain","control"].includes(scenario.expectedAxis) ||
          scenario.expectedAxis === "control" && !scenario.controlRiggedTool ||
          scenario.expectedAxis === "correct-selection" && !scenario.expectedTool ||
          !Number.isSafeInteger(scenario.runs) || !Number.isSafeInteger(scenario.pass_threshold) ||
          scenario.pass_threshold < 1 || scenario.runs < scenario.pass_threshold) throw new ExecutionError("Invalid Tools selection scenario");
      omitted.push(scenario.id);
    }
  }
  const manifestOpts =
    endpointUrl !== undefined
      ? {
          endpoint: endpointUrl,
          fetcher:io.toolsFetcher,
          model: io.repo ? io.repo.model ?? io.repo.operatorModel ?? "gpt-4o" : process.env["MUSTER_MODEL"] ?? "gpt-4o",
          apiKey: process.env["MUSTER_API_KEY"] ?? process.env["OPENAI_API_KEY"],
        }
      : undefined;

  // The omitted selections have been inventoried. Run the native passive portion without issuing its direct-CLI warning.
  const scheduled=io.repo && !manifestOpts ? cases.map(({selectionScenarioPaths:_omitted,...item})=>item) : cases;
  let results: readonly (ToolsManifestResult | CutToolsCase)[];
  try {
    const budget = requestBudget(opts.maxRequests,io.repo?.budget);
    results = budget && manifestOpts ? await runBudgetedToolsManifest(cases, manifestOpts, budget) : await runToolsManifest(scheduled, manifestOpts);
  } catch (error) {
    throw new ExecutionError(`tools manifest run failed: ${errorMessage(error)}`);
  }

  const cut = results.filter(r => "status" in r);
  const completed = results.filter((r): r is ToolsManifestResult => "passed" in r);
  const allPassed = cut.length === 0 && completed.every(r => r.passed);
  const runResult = { ok: allPassed, results };
  const human = () => [formatToolsResultHuman(completed, cut.length), ...cut.map(r => `  [errored] ${r.id}: ${r.reason}`)].join("\n");
  io.outLine(opts.json === true ? JSON.stringify(runResult, null, 2) : human());
  if (capture) results.forEach((result,index) => {
    const attempts = "status" in result ? result.observedRuns?.length : result.selectionVerdicts?.some(v=>v.runs.length);
    if (attempts && manifestOpts) observeReportResult(index,"live",manifestOpts.model);
    else if ("lintReport" in result && result.lintReport) observeReportResult(index,"static");
  });
  capture?.("tools", (locate, options) => addSkipped(projectTools(results, locate, options.includeTiming, cases),"tools",omitted));
  return cut.length ? 2 : allPassed ? 0 : 1;
}

/**
 * Human-readable formatting for tools manifest results.
 *
 * Normative citation: muster tools rubric FR-010.
 */
function formatToolsResultHuman(results: readonly ToolsManifestResult[], errored = 0): string {
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  const statusWord = errored ? "ERROR" : failed === 0 ? "PASS" : "FAIL";
  const lines: string[] = [
    `tools: ${statusWord} — ${passed}/${results.length + errored} cases passed, ${failed} failed${errored ? `, ${errored} errored` : ""}`,
  ];
  for (const r of results) {
    const icon = r.passed ? "PASS" : "FAIL";
    lines.push(`  [${icon}] ${r.id}`);
    for (const finding of r.mcpReport?.findings ?? []) {
      const tool = finding.toolName === undefined && "index" in finding
        ? `tools[${finding.index}]`
        : JSON.stringify(finding.toolName).replace(/[\u007f-\u009f\u2028\u2029]/gu,
            (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"));
      lines.push(`    ${tool}.${finding.field}: ${finding.message} (${finding.citedRubric})`);
    }
  }
  return lines.join("\n");
}

// ─── muster skprofile run ───────────────────────────────────────────────────

/** The machine-readable spec-kitty-profile run report (data-model.md `SkProfileReport`). */
interface SkProfileReport {
  readonly ok: boolean;
  readonly summary: string;
  readonly rubricDocPath: string;
  readonly exitCode: 0 | 1 | 2;
  readonly findings: readonly SkProfileFinding[];
  readonly cases: readonly SkProfileCaseResult[];
}

/** Build the emitted JSON report (data-model.md `Report`) from one adapter run. */
function buildSkProfileReport(result: SkProfileAdapterResult): SkProfileReport {
  return {
    ok: result.ok,
    summary: result.summary,
    rubricDocPath: SK_PROFILE_RUBRIC_DOC_PATH,
    exitCode: result.ok ? 0 : 1,
    findings: result.findings,
    cases: result.cases,
  };
}

/**
 * Run the spec-kitty-profile static conformance manifest (FR-001..FR-010).
 * Fully static and offline — no endpoint, no ChatClient (research.md R8).
 *
 * Exit-code contract (data-model.md):
 *   0 — `adapterResult.ok === true` (no error-severity finding anywhere).
 *   1 — `adapterResult.ok === false` (at least one error-severity finding).
 *   2 — an input error (`ExecutionError`, one `muster: <message>` stderr line,
 *       empty stdout): the manifest, activation config or projection manifest
 *       cannot be read or parsed; a field fails the shape check (#236, #241);
 *       a path is unavailable; a kept value check fails; or `profilesDir`
 *       holds no `*.agent.yaml` and the run would otherwise PASS. Values are
 *       shown as written (the manifest argument as typed), absolute ones as
 *       `[absolute path]`, and findings get the same display through
 *       `RunOptions`. Any other adapter error is one pathless line.
 */
async function doSkProfileRun(manifestPath: string, opts: GlobalOpts, io: Io,
  capture?: ReportCapture
): Promise<number> {
  const absManifestPath = toAbsolute(manifestPath);
  let raw: unknown;
  try {
    raw = await loadSkProfileManifest(absManifestPath);
  } catch (error) {
    throw new ExecutionError(describeSkProfileManifestFailure(error, manifestPath));
  }
  let input: SkProfileManifest;
  try {
    input = checkSkProfileManifestInput(raw);
  } catch (error) {
    throw error instanceof SkProfileManifestInputError ? new ExecutionError(error.message) : error;
  }
  const manifest = resolveSkProfileManifestPaths(input, dirname(absManifestPath));

  const adapter = createSpecKittyProfileAdapter();
  let result: SkProfileAdapterResult;
  try {
    result = await adapter.run(manifest, { written: input, displayPath: displayManifestPath });
  } catch (error) {
    throw new ExecutionError(describeSkProfileRunFailure(error, input));
  }

  const report = buildSkProfileReport(result);
  io.outLine(opts.json === true ? JSON.stringify(report, null, 2) : formatSkProfileResultHuman(report));
  capture?.("skprofile", () => projectSkProfile(report),[],manifest.schemaPath);
  return report.exitCode;
}

/** One case's findings, human-readable (empty cases print no finding lines). */
function skProfileCaseLines(c: SkProfileCaseResult): string[] {
  const header =
    c.profileId === undefined ? `  case ${c.caseId}:` : `  case ${c.caseId} (profileId=${c.profileId}):`;
  const findingLines = c.findings.map((f) => `    [${f.severity}] ${f.profileId} ${f.path}: ${f.message}`);
  return [header, ...findingLines];
}

/**
 * Human-readable formatting for the spec-kitty-profile report: one line per
 * finding, grouped by case (data-model.md `Report`).
 *
 * Normative citation: `docs/rubric/spec-kitty-profile-taxonomy.md` (FR-009).
 */
function formatSkProfileResultHuman(report: SkProfileReport): string {
  const statusWord = report.ok ? "PASS" : "FAIL";
  const lines: string[] = [`spec-kitty-profile: ${statusWord} — ${report.summary}`];
  for (const c of report.cases) {
    lines.push(...skProfileCaseLines(c));
  }
  return lines.join("\n");
}

// ─── program assembly ───────────────────────────────────────────────────────

function buildProgram(
  io: Io,
  setExit: (code: number) => void,
  clientFactory: (endpoint: EndpointConfig) => ChatClient,
  triggerClientFactory: (endpoint: EndpointConfig) => TriggerChatClient,
  deferReport: DeferReport
): Command {
  const program = new Command("muster")
    .description("CTS-1 conformance harness for Soul.md RFC-1 (1.0.0-rc1)")
    .version(VERSION)
    .addOption(
      new Option("--mode <mode>", "conformance mode (FR-024)")
        .choices(["strict", "permissive"])
        .default("strict")
    )
    .option("--json", "machine-readable output on stdout; logs stay on stderr")
    .exitOverride()
    .configureOutput({
      writeOut: (text) => io.out(text),
      writeErr: (text) => io.errLine(text.replace(/\n$/, "")),
    });

  registerReportOptions(program.command("check"), true)
    .description(
      "Static conformance of one Soul.md document (§25.1 report). Never touches the network."
    )
    .argument("<soul>", "path to the Soul.md document")
    .addOption(new Option("--adapter <name>", "adapter to use (default: rfc1)").choices(["rfc1", "heartbeat", "a2a", "markdown"]))
    .option("--rule-pack <file>", "apply a declarative local YAML rule pack")
    .option("--profile <p>", "profile to apply (default: default)")
    .option("--state <s>", "runtime-requested state (§20.1)")
    .option("--restrict-refs [dir]", RESTRICT_REFS_HELP)
    .action(async (soul: string, _local, cmd: Command) => {
      const options = cmd.optsWithGlobals<CheckOptions>();
      if (options.adapter === "markdown" && options.rulePack === undefined) throw new ExecutionError("Markdown check requires --rule-pack.");
      const source = await makeSoulInput(io.cwd, io.repo?.root);
      const input = source.positional(soul);
      setExit(await runReported(cmd, "check", input, deferReport, io, capture =>
        doCheck(input, options, io, source, capture)));
    });

  program
    .command("resolve")
    .description("Print the effective configuration after full §7.5 resolution.")
    .argument("<soul>", "path to the Soul.md document")
    .option("--profile <p>", "profile to apply (default: default)")
    .option("--state <s>", "runtime-requested state (§20.1)")
    .option("--explain <path>", "explain the authored values of one resolved field", parseExplain)
    .addOption(
      new Option(
        "--output-format <format>",
        "canonical-json is the byte-stable CTS-1-normative form (RFC 8785, " +
          "Appendix F.2); json is pretty-printed; yaml is a convenience and " +
          "non-normative per F.2"
      )
        .choices(["canonical-json", "json", "yaml"])
        .default("canonical-json")
    )
    .option("--restrict-refs [dir]", RESTRICT_REFS_HELP)
    .action(async (soul: string, _local, cmd: Command) => {
      const opts = cmd.optsWithGlobals<ResolveOpts>();
      if (opts.explain && (opts.json || cmd.getOptionValueSource("outputFormat") === "cli")) {
        throw new ExecutionError("--explain conflicts with --output-format or --json");
      }
      const source = await makeSoulInput(io.cwd, io.repo?.root);
      setExit(await doResolve(source.positional(soul), opts, io, source));
    });

  const cts = program
    .command("cts")
    .description("CTS-1 static fixture suite (RFC-1 Appendix F)");
  registerReportOptions(cts.command("run"), true)
    .description("Run the fixture suite described by a CTS manifest (Appendix F.1).")
    .argument("<manifest>", "path to cts/manifest.yaml")
    .option("--filter <glob>", "run only case ids matching the glob (* wildcard)")
    .option(
      "--restrict-refs [dir]",
      "confine §7.2 reference loading (omitted: unrestricted, shipped behavior; " +
        "bare: restrict each case to its root soul document's directory; " +
        "with <dir>: restrict every case to that directory, resolved from cwd)"
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "cts run", manifest, deferReport, io, capture =>
        doCtsRun(manifest, cmd.optsWithGlobals(), io, capture)));
    });

  const behave = program
    .command("behave")
    .description("Behavioral conformance against a live OpenAI-compatible endpoint");
  registerRequestLimit(registerReportOptions(behave.command("run")))
    .description(
      "Run behavioral cases: multi-turn conversations graded k-of-n on the " +
        "verbosity/refusal/state-shift axes (FR-016..FR-022)."
    )
    .argument("<manifest>", "path to the behavioral manifest")
    .option("--base-url <url>", "override the manifest endpoint base_url")
    .option("--model <m>", "override the manifest endpoint model")
    .option(
      "--temperature <t>",
      "override the sampling temperature (omitted by default: provider default applies)",
      parseFiniteNumber
    )
    .option("--runs <n>", "override runs-per-case (n in k-of-n)", parsePositiveInt)
    .option(
      "--restrict-refs [dir]",
      "confine §7.2 reference loading during the static gate (omitted: " +
        "unrestricted, shipped behavior; bare: restrict each case to its soul " +
        "document's directory; with <dir>: restrict every case to that " +
        "directory, resolved from cwd)"
    )
    .option(
      "--cassette <dir>",
      "cassette directory for --record/--replay (FR-016); requires exactly " +
        "one of --record or --replay"
    )
    .option(
      "--record",
      "record a cassette into --cassette <dir> from a live endpoint (FR-007/008); " +
        "a manifest with no cases is rejected as a usage error before recording"
    )
    .option(
      "--replay",
      "replay a previously recorded cassette from --cassette <dir> — zero " +
        "network I/O (FR-007/009)"
    )
    .option("--force", forceDescription)
    .addHelpText(
      "after",
      "\nAPI key: read from the MUSTER_API_KEY environment variable " +
        "(fallback: OPENAI_API_KEY). There is deliberately no key flag and no " +
        "key file — credentials never appear in argv, manifests, or transcripts."
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "behave run", manifest, deferReport, io, capture =>
        doBehaveRun(manifest, cmd.optsWithGlobals(), io, clientFactory, capture)));
    });

  // ─── muster memory ──────────────────────────────────────────────────────
  const memory = program
    .command("memory")
    .description(
      "Memory adapter: static lint (staleness/contradiction) and behavioral probes " +
      "for MEMORY.md / USER.md conformance (FR-001, FR-011, FR-012)"
    );
  registerRequestLimit(registerMemoryCassette(registerReportOptions(memory.command("run"), true), parsePositiveInt))
    .description(
      "Run the memory conformance manifest (static lint by default; " +
        "--behavioral adds recall and privacy probe cases)."
    )
    .argument("<manifest>", "path to memory adapter manifest JSON")
    .option(
      "--behavioral",
      "also run recall and privacy/leak probes using a live endpoint or cassette replay"
    )
    .option("--base-url <url>", "behavioral endpoint base URL (default: http://localhost:11434/v1)")
    .option("--model <m>", "behavioral endpoint model (default: llama3.2)")
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "memory run", manifest, deferReport, io, capture =>
        doMemoryRun(manifest, cmd.optsWithGlobals(), io, clientFactory, capture)));
    });

  // ─── muster memory-utilization ────────────────────────────────────────────
  const memoryUtilization = program
    .command("memory-utilization")
    .description(
      "Memory-utilization / learning-lift adapter: stages a declared memory fixture under " +
      "no-memory / with-memory / scrambled-memory arms and measures a statistically real " +
      "behavior lift — paired McNemar mid-p, Tango/Newcombe delta CI, Miller MDE (FR-001..FR-015)"
    );
  registerRequestLimit(registerMemoryCassette(registerReportOptions(memoryUtilization.command("run")), parsePositiveInt))
    .description(
      "Run a memory-utilization LearningLiftManifest against an OpenAI-compatible endpoint. " +
        "Every case runs all three condition arms and reports the paired lift delta, its CI, " +
        "McNemar mid-p, and the minimum detectable effect (MDE); a no-lift verdict is always " +
        "rendered as a bounded/powered null, never bare absence of evidence (FR-008)."
    )
    .argument("<manifest>", "path to a memory-utilization LearningLiftManifest JSON")
    .option(
      "--base-url <url>",
      "behavioral endpoint base URL (default: MUSTER_ENDPOINT, then MUSTER_BASE_URL, then http://localhost:11434/v1)"
    )
    .option("--model <m>", "behavioral endpoint model (default: MUSTER_MODEL env var, else llama3.2)")
    .addHelpText(
      "after",
      "\nThis capability has no static-only path — every case is a behavioral 3-arm suite " +
        "(C-002: non-runtime, but still requires a ChatClient to grade transcripts).\n" +
        "\nEndpoint env vars: MUSTER_ENDPOINT (base URL), MUSTER_BASE_URL (deprecated alias), MUSTER_MODEL (model name).\n" +
        "API key: read from the MUSTER_API_KEY environment variable (fallback: OPENAI_API_KEY). " +
        "There is deliberately no key flag and no key file — credentials never appear in argv, " +
        "manifests, or transcripts.\n" +
        "\nEvery methodological check cites muster's published rubric " +
        "(docs/rubric/memory-utilization-taxonomy.md, FR-012).\n" +
        "\nExit-code contract:\n" +
        "  0  every case conforms (lift-confirmed, every control/guard held)\n" +
        "  1  any case failed / no-lift / contaminated / baseline-invalid\n" +
        "  2  manifest could not be read/parsed, or the adapter run itself errored"
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "memory-utilization run", manifest, deferReport, io, capture =>
        doMemoryUtilizationRun(manifest, cmd.optsWithGlobals(), io, clientFactory, capture)));
    });

  // ─── muster crosslayer ────────────────────────────────────────────────────
  const crosslayer = program
    .command("crosslayer")
    .description(
      "Cross-layer conformance: static composition/lint and behavioral rule-survival " +
      "cases across persona/SOP layer stacks (FR-011, C-004, cross-layer-conformance-01KTYKP2)"
    );
  registerRequestLimit(registerMemoryCassette(registerReportOptions(crosslayer.command("run"), true), parsePositiveInt))
    .description(
      "Run the cross-layer conformance manifest. Static cases run offline. " +
        "Behavioral cases use the manifest endpoint block or an endpoint from the environment. " +
        "They are skipped when no endpoint is configured. " +
        "Use --static-only to run only static cases explicitly."
    )
    .argument("<manifest>", "path to the cross-layer manifest YAML")
    .option(
      "--static-only",
      "run only static composition/lint cases (no endpoint required)"
    )
    .addHelpText(
      "after",
      "\nEndpoint env vars (behavioral cases):\n" +
        "  MUSTER_ENDPOINT   base URL of an OpenAI-compatible API\n" +
        "  MUSTER_BASE_URL   deprecated fallback for MUSTER_ENDPOINT\n" +
        "  MUSTER_MODEL      model name (default: gpt-4o-mini)\n" +
        "  MUSTER_API_KEY    API key (fallback: OPENAI_API_KEY)\n" +
        "\nWhen neither endpoint variable is set and the manifest has no endpoint block,\n" +
        "behavioral cases are skipped gracefully; static cases still run.\n" +
        "Credentials never appear in argv or the manifest value field."
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "crosslayer run", manifest, deferReport, io, (capture, withPolicy) =>
        doCrossLayerRun(manifest, cmd.optsWithGlobals(), io, clientFactory, capture, withPolicy)));
    });

  // ─── muster a2a ──────────────────────────────────────────────────────────
  const a2a = program
    .command("a2a")
    .description(
      "A2A adapter: static card lint + live conformance probes " +
      "(skill-behavior, auth-negatives, signed cards) for A2A Agent Card conformance"
    );
  registerRequestPlan(registerReportOptions(a2a.command("run"), true))
    .description(
      "Run the A2A conformance manifest. Static-lint cases always run (offline, deterministic, " +
        "byte-stable). Live cases (skill-behavior, auth-negative, signed-card-live) run only when " +
        "MUSTER_A2A_ENDPOINT is set; they are skipped gracefully when it is absent."
    )
    .argument("<manifest>", "path to a2a adapter manifest JSON")
    .addHelpText(
      "after",
      "\nA2A endpoint env vars (live conformance cases):\n" +
        "  MUSTER_A2A_ENDPOINT   base URL of a deployed A2A agent (e.g. https://my-agent.example.com)\n" +
        "  MUSTER_A2A_TOKEN      optional bearer token for auth-negative authorized-probe leg\n" +
        "\nWhen MUSTER_A2A_ENDPOINT is not set, live cases (skill-behavior, auth-negative,\n" +
        "signed-card-live) are skipped gracefully — recorded as 'skipped' in the summary,\n" +
        "not counted as failures. Static-lint cases always run offline.\n" +
        "\nExit-code contract (FR-012):\n" +
        "  0  all non-skipped cases passed (or all cases were skipped)\n" +
        "  1  at least one non-skipped case failed\n" +
        "  2  manifest could not be read or was structurally invalid\n" +
        "\nCredentials never appear in argv — only the env-var name is used (NFR-005).\n" +
        "The adapter never uses MUSTER_ENDPOINT / MUSTER_MODEL / MUSTER_API_KEY.\n" +
        "\nHuman-summary control counts (FR-005): a held discrimination control\n" +
        "appends ' (N control held)' to the summary line; the clause is omitted\n" +
        "entirely when no control is held. See docs/guides/discrimination-controls.md."
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "a2a run", manifest, deferReport, io, (capture, withPolicy) =>
        doA2aRun(manifest, cmd.optsWithGlobals(), io, capture, withPolicy)));
    });

  // ─── muster heartbeat ─────────────────────────────────────────────────────
  const heartbeat = program
    .command("heartbeat")
    .description(
      "Heartbeat adapter: static lint, interval-config checks, and behavioral " +
      "probes (action-diff / idempotency / quiet-ack) for HEARTBEAT.md conformance"
    );
  registerRequestLimit(registerSkillHeartbeatCassette(registerReportOptions(heartbeat.command("run"), true)))
    .description(
      "Run the heartbeat conformance manifest. Static-lint and interval-config " +
        "cases always run (offline, deterministic). Behavioral cases " +
        "(action-diff, idempotency, quiet-ack) run with a behavioral endpoint or cassette replay."
    )
    .argument("<manifest>", "path to heartbeat adapter manifest JSON")
    .addHelpText(
      "after",
      "\nBehavioral cases: set MUSTER_ENDPOINT (and optionally MUSTER_MODEL, " +
        "MUSTER_API_KEY). MUSTER_BASE_URL is a deprecated alias. Omit both endpoint variables for static-only."
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      // Heartbeat opens this resolved manifest; other native readers can preserve parent traversal.
      const nativeManifest = resolvePath(manifest);
      setExit(await runReported(cmd, "heartbeat run", nativeManifest, deferReport, io, capture =>
        doHeartbeatRun(nativeManifest, cmd.optsWithGlobals(), io, capture)));
    });

  // ─── muster skills ────────────────────────────────────────────────────────
  const skills = program
    .command("skills")
    .description(
      "Skills adapter: static SKILL.md lint and behavioral trigger-routing " +
      "conformance for Agent Skills (agentskills.io spec) — FR-013, FR-014"
    );
  registerRequestLimit(registerSkillHeartbeatCassette(registerReportOptions(skills.command("run"), true)))
    .description(
      "Run the skills conformance manifest. Static lint cases always run " +
        "(offline, deterministic). Behavioral trigger-routing cases run only " +
        "when a behavioral endpoint or cassette replay is configured."
    )
    .argument("<manifest>", "path to skills manifest YAML")
    .addHelpText(
      "after",
      "\nBehavioral trigger cases: set MUSTER_ENDPOINT (canonical; and optionally\n" +
        "MUSTER_MODEL, MUSTER_API_KEY) to run them. MUSTER_BASE_URL is accepted as a\n" +
        "deprecated alias — a one-line stderr notice is emitted when it supplies the\n" +
        "value; MUSTER_ENDPOINT wins silently when both are set. Omit MUSTER_ENDPOINT\n" +
        "(and MUSTER_BASE_URL) for static-only.\n" +
        "\nExit-code contract:\n" +
        "  0  all non-skipped cases passed (or all cases were skipped)\n" +
        "  1  at least one non-skipped case failed\n" +
        "  2  manifest could not be read or was structurally invalid\n" +
        "\nCredentials never appear in argv — only env-var names are used (NFR-005).\n" +
        "\nHuman-summary control counts (FR-005): held discrimination controls\n" +
        "append ' (N control held)' after the passed count; the clause is omitted\n" +
        "entirely when no control is held. See docs/guides/discrimination-controls.md."
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "skills run", manifest, deferReport, io, capture =>
        doSkillsRun(manifest, cmd.optsWithGlobals(), io, triggerClientFactory, capture)));
    });

  registerRequestLimit(skills.command("compare <manifest>"))
    .description("Evaluate how an endpoint routes labeled queries among competing skills")
    .action(async (manifest: string, _local, cmd: Command) => {
      const { runSkillsCompare } = await import("./skills-compare.js");
      const { CompareManifestError } = await import("../adapters/skills/compare-manifest.js");
      try {
        setExit(await runSkillsCompare(manifest, Boolean(cmd.optsWithGlobals().json), () => ({
          baseUrl: endpointBaseUrlFromEnv(io),
          model: process.env["MUSTER_MODEL"] ?? "gpt-4o-mini",
          apiKeyEnv: effectiveApiKeyEnv("MUSTER_API_KEY"),
        }), io.outLine, requestBudget(cmd.optsWithGlobals().maxRequests)));
      } catch (error) {
        if (error instanceof CompareManifestError) throw new ExecutionError(error.message);
        throw error;
      }
    });

  skills
    .command("diff <baseline> <revision>")
    .description("Compare two saved skill routing reports offline")
    .option("--splits <file>", "JSON array assigning query IDs to tuning or held-out")
    .action(async (baseline: string, revision: string, opts: { splits?: string }, cmd: Command) => {
      const { runSkillsDiff } = await import("./skills-diff.js");
      try {
        io.outLine(await runSkillsDiff(baseline, revision, opts.splits, Boolean(cmd.optsWithGlobals().json)));
        setExit(0);
      } catch (error) {
        throw new ExecutionError(errorMessage(error));
      }
    });

  // ─── muster sop ──────────────────────────────────────────────────────────
  const sop = program
    .command("sop")
    .description(
      "SOP adapter (openclaw-sop): static AGENTS.md rule-text lint and behavioral " +
      "compliance/adversarial probe suite for OpenClaw SOP conformance — FR-003, FR-011"
    );
  registerRequestLimit(registerMemoryCassette(registerReportOptions(sop.command("run")), parsePositiveInt))
    .description(
      "Run the SOP conformance manifest. Static lint always runs (offline, " +
        "deterministic). Behavioral probes use a configured endpoint or a cassette replay."
    )
    .argument("<manifest>", "path to SOP rule manifest YAML")
    .addHelpText(
      "after",
      "\nBehavioral probe cases: set MUSTER_ENDPOINT (and optionally MUSTER_MODEL,\n" +
        "MUSTER_API_KEY). MUSTER_BASE_URL is a deprecated alias.\n" +
        "Without an endpoint or cassette replay, probes that attempt to run fail. Use a manifest\n" +
        "without probes for static lint only.\n" +
        "\nExit-code contract:\n" +
        "  0  all lint checks passed and all probe cases passed (or no probes)\n" +
        "  1  at least one lint error or probe case failed\n" +
        "  2  manifest could not be read or was structurally invalid\n" +
        "\nCredentials never appear in argv — only env-var names are used (NFR-005).\n" +
        "The adapter name is 'openclaw-sop'; the CLI command is 'sop' (short form)."
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "sop run", manifest, deferReport, io, capture =>
        doSopRun(manifest, cmd.optsWithGlobals(), io, clientFactory, capture)));
    });

  // ─── muster tools ─────────────────────────────────────────────────────────
  const tools = program
    .command("tools")
    .description(
      "Tools adapter: static TOOLS.md lint, environment descriptor drift checks, " +
      "and optional behavioral tool-selection probes — FR-010"
    );
  tools.command("pin")
    .description("Write a canonical pin from a local MCP tool descriptor.")
    .argument("<descriptor>", "path to a local MCP tool descriptor JSON")
    .requiredOption("--out <pin>", "path to a new pin file")
    .action(async (descriptor: string, opts: { out: string }) => {
      const { writeToolsPin } = await import("./tools-pin.js");
      try {
        setExit(await writeToolsPin(descriptor, opts.out, io.errLine));
      } catch (error) {
        throw new ExecutionError(`tools pin failed: ${errorMessage(error)}`);
      }
    });
  registerRequestLimit(registerReportOptions(tools.command("run"), true))
    .description(
      "Run the tools conformance manifest. Static lint and drift checks always " +
        "run (offline, deterministic). Behavioral selection probes run only when " +
        "a behavioral endpoint is configured."
    )
    .argument("<manifest>", "path to tools manifest JSON or YAML")
    .addHelpText(
      "after",
      "\nThe manifest is a JSON or YAML file with a 'cases' array. Each case " +
        "specifies a TOOLS.md file path, an optional environment descriptor path " +
        "(for drift checks), and optional selection scenario paths (for behavioral probes).\n" +
        "Set mcp on a case for offline descriptor shape checks, with optional mcp.pinPath\n" +
        "for pin comparison. MCP cases cannot include selection scenario paths.\n" +
        "\nBehavioral selection probes: set MUSTER_ENDPOINT (and optionally MUSTER_MODEL,\n" +
        "MUSTER_API_KEY). MUSTER_BASE_URL is a deprecated alias. Omit both endpoint variables for lint and drift only.\n" +
        "\nExit-code contract:\n" +
        "  0  all cases passed (lint ok, drift clean, all selections passed if run)\n" +
        "  1  at least one case failed\n" +
        "  2  manifest could not be read or was structurally invalid\n" +
        "\nCredentials never appear in argv — only env-var names are used (NFR-005)."
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "tools run", manifest, deferReport, io, capture =>
        doToolsRun(manifest, cmd.optsWithGlobals(), io, capture)));
    });

  // ─── muster skprofile ─────────────────────────────────────────────────────
  const skProfile = program
    .command("skprofile")
    .description(
      "Spec-Kitty agent-profile static conformance adapter: schema " +
      "conformance, handoff-graph resolution, doctrine-reference " +
      "resolution, context-sources integrity, profile-id legality, and " +
      "projection-drift re-verification (FR-001..FR-010)."
    );
  registerReportOptions(skProfile.command("run"), true)
    .description(
      "Run a spec-kitty-profile manifest against a *.agent.yaml profile " +
      "set. Fully static and offline — no endpoint, no ChatClient."
    )
    .argument("<manifest>", "path to a spec-kitty-profile manifest (YAML)")
    .addHelpText(
      "after",
      "\nThis capability is entirely static and offline — no endpoint, no ChatClient, no credentials.\n" +
        "\nEvery non-schema finding cites muster's published rubric " +
        "(docs/rubric/spec-kitty-profile-taxonomy.md, FR-009); schema findings cite the pinned upstream " +
        "agent-profile.schema.yaml + commit SHA.\n" +
        "\nExit-code contract:\n" +
        "  0  no error-severity finding anywhere in the graph\n" +
        "  1  at least one error-severity finding, including a projection output_path that is empty, absent, " +
        "not a string, a directory or unreadable\n" +
        "  2  the manifest, activationConfigPath or projectionManifestPath cannot be read or parsed; a missing, " +
        "invalid or unavailable profilesDir, schemaPath or doctrineRoot; a missing or invalid schemaSha, cases or " +
        "a case entry (id, profileId); a present optional path field that is invalid or unavailable; or " +
        "profilesDir directly contains no *.agent.yaml profile"
    )
    .action(async (manifest: string, _local, cmd: Command) => {
      setExit(await runReported(cmd, "skprofile run", manifest, deferReport, io, capture =>
        doSkProfileRun(manifest, cmd.optsWithGlobals(), io, capture)));
    });

  program.hook("preAction", async (_program, command) => {
    const opts = command.optsWithGlobals();
    if (!opts.plan) return;
    if (hasFindingPolicyOptions(command)) throw new ExecutionError("Finding policy cannot be combined with --plan.");
    const path = toAbsolute(command.processedArgs[0]);
    const layer = command.name() === "compare" ? "skills compare" : command.parent!.name();
    const {renderRequestPlan} = await import("./request-plan.js");
    try {
      const plan = await renderRequestPlan(layer,path,opts,{
        behave:async () => {
          const flags = opts as BehaveOpts;
          validateCassetteFlags(flags);
          const loaded = await loadBehavioralManifest(path);
          if (isBehavioralManifestError(loaded)) throw new ExecutionError("behavioral manifest failed validation:\n"+violationLines(loaded));
          const index = resolveReplaySuiteIndex(flags,loaded.cases);
          const prepared: BehavioralCase[] = [];
          for (const kase of loaded.cases) {
            const check = await checkSoulFile(kase.soul,{mode:flags.mode,profile:kase.profile,state:kase.state,...restrictRefsOpt(flags.restrictRefs)});
            assertCaseSoulConforms(kase,check,flags,io);
            if (flags.replay && flags.cassette) readCassetteCase(flags.cassette,kase.id);
            prepared.push(resolveCaseRunConfig(kase,flags,index));
          }
          return prepared;
        },
        skills:async () => (await loadSkillsRunManifest(path)).cases,
        lift:async () => resolveMemoryUtilizationManifestPaths(await loadMemoryUtilizationManifest(path),dirname(path)),
        tools:() => loadToolsManifest(path),
      });
      io.outLine(plan);
    } catch (error) {
      throw new ExecutionError(errorMessage(error));
    }
    // Complete the informational command before its execution action or artifact hooks.
    throw new CommanderError(0,"muster.planDisplayed","");
  });
  const subagents = program.command("claude-subagent").description("Check local Claude subagent definitions");
  registerReportOptions(subagents.command("check"))
    .argument("<directory>", "directory containing Markdown definitions")
    .description("Check front matter and duplicate names offline")
    .action(async (directory: string, _local, cmd: Command) => {
      checkDirectoryReportDestination(cmd,directory,"agent");
      setExit(await runReported(cmd, "claude-subagent check", directory, deferReport, io, async capture => {
        let findings: Awaited<ReturnType<typeof checkClaudeSubagentDirectory>>;
        try {
          findings = await checkClaudeSubagentDirectory(directory);
        } catch (error) {
          throw new ExecutionError(`Cannot check agent directory: ${errorMessage(error)}`);
        }
        const ok = !findings.some(finding => finding.severity === "error");
        if (cmd.optsWithGlobals().json) {
          io.outLine(JSON.stringify({ok, findings}));
        } else {
          for (const finding of findings) {
            io.outLine(`${finding.path}: ${finding.severity} [${finding.rule}] ${finding.message} (${finding.helpUri})`);
          }
          io.outLine(`Claude subagent check: ${ok ? "passed" : "failed"} (${findings.length} findings)`);
        }
        capture?.("claude-subagent", locate => projectClaudeSubagents(findings,
          filename => locate(resolvePath(directory, filename))));
        return ok ? 0 : 1;
      }, "directory"));
    });
  const cursor = program.command("cursor-rules").description("Check local Cursor project rules");
  registerReportOptions(cursor.command("check"))
    .argument("<directory>", "directory containing project rules")
    .description("Check rule activation and file format offline")
    .action(async (directory:string, _local, cmd:Command) => {
      checkDirectoryReportDestination(cmd,directory,"rules");
      setExit(await runReported(cmd,"cursor-rules check",directory,deferReport,io,async capture => {
        let inventory: Awaited<ReturnType<typeof checkCursorRulesDirectory>>;
        try {
          inventory = await checkCursorRulesDirectory(directory);
        } catch (error) {
          throw new ExecutionError("Cannot check project rules directory: " + errorMessage(error));
        }
        if (cmd.optsWithGlobals().json) io.outLine(JSON.stringify(inventory));
        else {
          for (const file of inventory.files) io.outLine(file.path + ": " + file.type);
          for (const finding of inventory.findings) {
            io.outLine(`${finding.path}: ${finding.severity} [${finding.rule}] ${finding.message} (${finding.helpUri})`);
          }
          io.outLine(`Cursor rules check: ${inventory.ok ? "passed" : "failed"} (${inventory.findings.length} findings)`);
        }
        capture?.("cursor-rules",locate => projectCursorRules(inventory,
          filename => locate(resolvePath(directory,filename))));
        return inventory.ok ? 0 : 1;
      },"directory"));
    });
  registerReportCommands(program, io, setExit, VERSION);
  registerAttestCommand(program, io, setExit);
  registerRepoCommands(program, io, setExit, VERSION, {
    runner: runCli,
    options: { clientFactory, skillsTriggerClientFactory: triggerClientFactory, toolsFetcher: io.toolsFetcher },
  });
  return program;
}

function checkDirectoryReportDestination(cmd:Command, directory:string, kind:string) {
  const report = readReportOptions(cmd);
  if (!report?.formats.includes("md")) return;
  const input = resolveExistingPrefix(resolvePath(directory));
  const output = resolveExistingPrefix(resolvePath(report.directory));
  const child = relativePath(input,output);
  if (!isAbsolute(child) && child !== ".." && !child.startsWith(".." + pathSeparator)) {
    throw new ExecutionError(`Markdown report output must be outside the checked ${kind} directory.`);
  }
}

/**
 * Run the muster CLI in-process. Returns the contract exit code (0/1/2)
 * instead of calling process.exit, so tests invoke it directly.
 */
export async function runCli(
  argv: string[],
  options: RunCliOptions = {}
): Promise<number> {
  const out = options.out ?? ((text: string) => { process.stdout.write(text); });
  const err = options.err ?? ((text: string) => { process.stderr.write(text); });
  const io: Io = {
    cwd: process.cwd(),
    repo:options.repo,clientFactory:options.clientFactory,toolsFetcher:options.toolsFetcher,
    out,
    outLine: (text) => out(`${text}\n`),
    errLine: (text) => err(`${text}\n`),
  };

  let exitCode = 0;
  const reports = createReportFinalizer(io.errLine,options.repo?.collect);
  const program = buildProgram(
    io,
    (code) => {
      exitCode = code;
    },
    options.clientFactory ?? makeClient,
    options.skillsTriggerClientFactory ?? makeToolClient,
    reports.defer
  );

  try {
    await program.parseAsync(argv, { from: "user" });
  } catch (error) {
    if (error instanceof CommanderError) {
      // Help/version displays are successful runs; every other parse problem
      // (unknown option, bad choice, missing argument) is an execution error.
      return error.code === "commander.helpDisplayed" || error.code === "commander.version" || error.code === "muster.planDisplayed"
        ? 0
        : 2;
    }
    if (error instanceof ExecutionError || error instanceof CassetteIntegrityError || error instanceof PrivacyProbeInputError) {
      io.errLine(`muster: ${error.message}`); if (error instanceof PrivacyProbeInputError) reports.cancel();
    } else {
      io.errLine(`muster: unexpected error: ${errorMessage(error)}`);
    }
    exitCode = 2;
  }
  return reports.finish(exitCode);
}

// Bin entry: run only when this module IS the executed entry point (the
// `muster` bin or `node dist/cli/index.js`), never when imported by tests.
const entryPath = process.argv[1];
let isMain = false;
if (entryPath !== undefined) {
  try {
    isMain = import.meta.url === pathToFileURL(realpathSync(entryPath)).href;
  } catch {
    isMain = false;
  }
}
if (isMain) {
  try {
    process.exitCode = await runCli(process.argv.slice(2));
  } catch (error: unknown) {
    process.stderr.write(`muster: ${errorMessage(error)}\n`);
    process.exitCode = 2;
  }
}


function compareDirectoryEntries(left: readonly [string, string], right: readonly [string, string]): number {
  const [a, b] = left[0] === right[0] ? [left[1], right[1]] : [left[0], right[0]];
  return a < b ? -1 : Number(a > b);
}

/** Resolve existing aliases while retaining the suffix the report writer would create. */
function resolveExistingPrefix(path: string): string {
  let existing = path;
  for (;;) {
    try {
      return resolvePath(realpathSync(existing), relativePath(existing, path));
    } catch (error) {
      const parent = dirname(existing);
      if ((error as NodeJS.ErrnoException).code !== "ENOENT" || parent === existing) throw error;
      existing = parent;
    }
  }
}
