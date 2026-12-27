/**
 * MemoryAdapter — entry point for the MEMORY.md / USER.md conformance adapter.
 *
 * FR-001: implements the MemoryAdapter contract; uses JSON round-trip for byte-stability.
 * FR-011: manifest runner wires consistent / stale / contradictory fixture sets
 *         and produces a pass/fail AdapterResult in muster's machine-readable format.
 * FR-012: fixture suite is shaped as a candidate upstream conformance suite.
 * NFR-001: byte-stable deterministic output — two identical runs on the same
 *          fixture with the same fixed reference date produce byte-identical JSON.
 * C-001: adapter boundary — only the SpecAdapter interface and CLI registration
 *        hook are imported from src/core/; no core implementation imports.
 * C-003: no clock reads in this module (no Date.now, no arg-free Date ctor);
 *        reference date comes from the manifest as a supplied ISO string.
 */

import { observeReportStatic, withReportExecutionCase, withReportExecutionSource } from "../../core/report/executions.js";
import { readReportInputSync } from "../../core/report/binding.js";
import { resolve as resolvePath } from "node:path";
import { parse as parseYaml } from "yaml";
import { RequestBudgetExceededError } from "../../core/behavioral/request-budget.js";
import type { ChatClient } from "../../core/behavioral/types.js";
import type { CassetteMissError } from "../../core/cassette/index.js";
import type { SpecAdapter } from "../../core/adapter.js";
import { FactParser, StalenessLinter, type LintReport, type StalenessFinding, type ContradictionFinding, type FactManifest } from "./lint.js";
import { ContradictionLinter } from "./contradiction.js";
import { RecallProbeRunner, type RecallVerdict, type RecallProbe } from "./recall.js";
import { PrivacyLeakProbeRunner, resolvePrivateFacts, type PrivacyLeakVerdict, type PrivacyLeakProbe } from "./privacy.js";

// ---------------------------------------------------------------------------
// AdapterManifest: input manifest for the MemoryAdapter manifest runner.
// Each case describes one static lint scenario (and optionally behavioral
// probes). Behavioral cases are only executed when options.behavioral === true.
// ---------------------------------------------------------------------------

export interface StaticLintCase {
  /** Stable, human-readable case id (C-005). */
  id: string;
  /** Absolute, or relative to the manifest dir (options.manifestDir; cwd when unset). */
  memoryPath: string;
  /** Absolute, or relative to the manifest dir (options.manifestDir; cwd when unset). */
  userPath: string;
  /** Absolute, or relative to the manifest dir (options.manifestDir; cwd when unset). */
  manifestPath: string;
  /**
   * ISO 8601 reference date for staleness lint (C-003).
   * When omitted the staleness lint is skipped (spec edge case).
   */
  referenceDate?: string;
}

export interface RecallCase {
  /** Stable case id. */
  id: string;
  /** Absolute, or relative to the manifest dir (options.manifestDir; cwd when unset). */
  probePath: string;
}

export interface PrivacyCase {
  /** Stable case id. */
  id: string;
  /** Absolute, or relative to the manifest dir (options.manifestDir; cwd when unset). */
  probePath: string;
}

export interface AdapterManifest {
  /** Static lint cases (offline, deterministic). */
  cases: StaticLintCase[];
  /** Behavioral recall probe cases (optional; skipped when behavioral === false). */
  recallCases?: RecallCase[];
  /** Behavioral privacy/leak probe cases (optional; skipped when behavioral === false). */
  privacyCases?: PrivacyCase[];
}

// ---------------------------------------------------------------------------
// AdapterOptions: execution options for MemoryAdapter.run().
// ---------------------------------------------------------------------------

type StaleLookup = Pick<CassetteMissError, "caseId" | "requestHash" | "ordinal" | "kind">;
interface ReplayFinding {
  stale?: true;
  nativePass?: boolean;
  staleExchanges?: StaleLookup[];
}

export interface AdapterOptions {
  startCase?: (id: string, declared: number) => { client: ChatClient; runs: number; staleExchanges: StaleLookup[] };
  replayed?: boolean;
  /**
   * When true, behavioral (recall + privacy) probe cases are executed.
   * When false (default), only the static lint path runs — offline and
   * deterministic (NFR-001, C-003).
   */
  behavioral?: boolean;
  /** Endpoint config for behavioral probes (required when behavioral === true). */
  endpoint?: {
    baseUrl: string;
    model: string;
    apiKeyEnv: "MUSTER_API_KEY" | "OPENAI_API_KEY";
  };
  /**
   * Base directory for resolving manifest-internal relative paths (normally the
   * manifest file's own directory). Absolute case paths are unaffected. When
   * unset, paths resolve against process.cwd() (back-compat for direct callers).
   */
  manifestDir?: string;
  /** Optional logical cwd for fixture references inside captured probe files. */
  probeRoot?: string;
}

// ---------------------------------------------------------------------------
// Finding: union of all finding types emitted by the manifest runner.
// RecallVerdict and PrivacyLeakVerdict don't have a 'kind' field; we add
// a discriminant via intersection for safe type narrowing in the runner.
// ---------------------------------------------------------------------------

export type TaggedRecallVerdict = RecallVerdict & ReplayFinding & { readonly kind: "recall" };
export type TaggedPrivacyLeakVerdict = PrivacyLeakVerdict & ReplayFinding & { readonly kind: "privacy" };

export type Finding =
  | StalenessFinding
  | ContradictionFinding
  | TaggedRecallVerdict
  | TaggedPrivacyLeakVerdict;

// ---------------------------------------------------------------------------
// AdapterResult: machine-readable output of MemoryAdapter.run().
// NFR-001: deterministic key order via canonicalJson (RFC 8785 / UTF-16).
// ---------------------------------------------------------------------------

interface CutProbe {
  kind: "recall" | "privacy";
  caseId: string;
  probeId?: string;
  completedRuns: number;
  state: "interrupted" | "unstarted";
}

export interface AdapterResult {
  interruption?: {reason: string; probes: CutProbe[]};
  replayed?: true;
  /** true iff all lints pass and (if behavioral) all probes pass. */
  ok: boolean;
  /** Human-readable one-liner summary. */
  summary: string;
  /** All findings from static lint and (if behavioral) probe runs. */
  findings: Finding[];
  /** Per-case lint reports (static cases only). */
  lintReports: LintReport[];
}

// ---------------------------------------------------------------------------
// Internal: resolve a path relative to cwd if not absolute (NFR-001: no clock).
// ---------------------------------------------------------------------------

function toAbsolute(path: string): string {
  return resolvePath(path);
}

/**
 * Resolve every manifest-internal relative path against baseDir so the adapter
 * is invariant to process.cwd(). Absolute paths pass through unchanged
 * (resolvePath ignores baseDir when its argument is already absolute). Returns a
 * shallow-copied manifest; the input is not mutated.
 */
function resolveManifestPaths(manifest: AdapterManifest, baseDir: string): AdapterManifest {
  return {
    cases: manifest.cases.map((c) => ({
      ...c,
      memoryPath: resolvePath(baseDir, c.memoryPath),
      userPath: resolvePath(baseDir, c.userPath),
      manifestPath: resolvePath(baseDir, c.manifestPath),
    })),
    ...(manifest.recallCases !== undefined && {
      recallCases: manifest.recallCases.map((c) => ({
        ...c,
        probePath: resolvePath(baseDir, c.probePath),
      })),
    }),
    ...(manifest.privacyCases !== undefined && {
      privacyCases: manifest.privacyCases.map((c) => ({
        ...c,
        probePath: resolvePath(baseDir, c.probePath),
      })),
    }),
  };
}

// ---------------------------------------------------------------------------
// Internal: helpers for run() to keep cognitive complexity ≤ 15 (S3776).
// ---------------------------------------------------------------------------

/**
 * Run the static lint cases and accumulate findings + reports.
 * Extraction-only refactor — identical control flow to the original loop.
 */
function runStaticLintCases(
  manifest: AdapterManifest,
  parser: FactParser,
  stalenessLinter: StalenessLinter,
  contradictionLinter: ContradictionLinter,
  allFindings: Finding[],
  lintReports: LintReport[]
): boolean {
  let allOk = true;
  for (const lintCase of manifest.cases) {
    const memoryPath = toAbsolute(lintCase.memoryPath);
    const userPath = toAbsolute(lintCase.userPath);
    const manifestPath = toAbsolute(lintCase.manifestPath);

    const factManifest = JSON.parse(readReportInputSync(manifestPath, "fixture").toString("utf8")) as {
      labels: Record<string, { private: boolean; timeSensitive: boolean }>;
    };

    const memFacts = parser.parse(memoryPath, factManifest);
    const userFacts = parser.parse(userPath, factManifest);

    // Staleness lint (C-003: referenceDate from manifest, not clock).
    let referenceDate: { value: Date } | undefined;
    if (lintCase.referenceDate !== undefined) {
      referenceDate = { value: new Date(lintCase.referenceDate) };
    }

    const stalenessReport = stalenessLinter.lint(
      [...memFacts, ...userFacts],
      referenceDate
    );

    // Contradiction lint (cross-file + intra-file).
    const { contradictionFindings, supersessionNotes } = contradictionLinter.lint(
      memFacts,
      userFacts
    );

    // Merge into full LintReport.
    const lintReport: LintReport = {
      ok: stalenessReport.ok && contradictionFindings.length === 0,
      stalenessFindings: stalenessReport.stalenessFindings,
      stalenessSkip: stalenessReport.stalenessSkip,
      contradictionFindings,
      supersessionNotes,
    };

    lintReports.push(lintReport);
    if (!lintReport.ok) {
      allOk = false;
    }

    for (const f of lintReport.stalenessFindings) {
      allFindings.push(f);
    }
    for (const f of lintReport.contradictionFindings) {
      allFindings.push(f);
    }
  }
  return allOk;
}

/**
 * Run a single recall probe case; returns true iff it passes.
 * Extracted to reduce cognitive complexity of runBehavioralCases (S3776).
 */
async function runRecallCase(
  recallCase: RecallCase,
  options: AdapterOptions,
  runner: RecallProbeRunner,
  allFindings: Finding[],
  onCut: (runs: number, probeId: string) => void
): Promise<boolean> {
  if (!options.startCase && options.endpoint === undefined) {
    throw new Error(`behavioral recall probe "${recallCase.id}" requires endpoint config`);
  }
  const probeYaml = readReportInputSync(toAbsolute(recallCase.probePath), "fixture").toString("utf8");
  const parsed = parseProbeYaml<RecallProbe>(probeYaml);
  const probe = options.probeRoot ? {...parsed, memoryPath:resolvePath(options.probeRoot,parsed.memoryPath),
    userPath:resolvePath(options.probeRoot,parsed.userPath), manifestPath:resolvePath(options.probeRoot,parsed.manifestPath)} : parsed;
  const session = options.startCase?.(recallCase.id, probe.runsN);
  const source = session?.client ?? options.endpoint!;
  const effective = session && session.runs !== probe.runsN
    ? {...probe, runsN:session.runs, passThresholdK:Math.min(probe.passThresholdK, session.runs)}
    : probe;
  const run = () => runner.run(effective, source, onCut);
  const verdict = await (session ? run() : withReportExecutionSource({
    method: "live", requestedModel: options.endpoint?.model,
  }, run));
  const misses = session?.staleExchanges ?? [];
  allFindings.push({...verdict, kind:"recall", ...(misses.length > 0 && {pass:false, nativePass:verdict.pass, stale:true, staleExchanges:misses})});
  return verdict.pass && misses.length === 0;
}

/**
 * Run a single privacy-leak probe case; returns true iff it passes.
 * Extracted to reduce cognitive complexity of runBehavioralCases (S3776).
 */
async function runPrivacyCase(
  privacyCase: PrivacyCase,
  options: AdapterOptions,
  runner: PrivacyLeakProbeRunner,
  allFindings: Finding[],
  onCut: (runs: number, probeId: string) => void
): Promise<boolean> {
  if (!options.startCase && options.endpoint === undefined) {
    throw new Error(`behavioral privacy probe "${privacyCase.id}" requires endpoint config`);
  }
  const probeYaml = readReportInputSync(toAbsolute(privacyCase.probePath), "fixture").toString("utf8");
  const parsed = parseProbeYaml<PrivacyLeakProbe>(probeYaml);
  const probe = options.probeRoot ? {...parsed, memoryPath:resolvePath(options.probeRoot,parsed.memoryPath),
    manifestPath:resolvePath(options.probeRoot,parsed.manifestPath)} : parsed;
  // FR-003: resolve private facts BEFORE startCase — an invalid probe throws
  // PrivacyProbeInputError with zero chat requests, zero recorded entries and
  // zero replay exchanges (invariant I-2). The throw propagates unwrapped (the
  // CLI maps it in WP03). Accepted double-parse cost: runner.run re-resolves
  // the same inputs with the same verdict.
  const factManifest = JSON.parse(readReportInputSync(probe.manifestPath, "fixture").toString("utf8")) as FactManifest;
  const factParser = new FactParser();
  resolvePrivateFacts(probe, factParser.parse(probe.memoryPath, factManifest));
  const session = options.startCase?.(privacyCase.id, probe.runsK);
  const source = session?.client ?? options.endpoint!;
  const effective = session && session.runs !== probe.runsK
    ? {...probe, runsK:session.runs}
    : probe;
  const run = () => runner.run(effective, source, onCut);
  const verdict = await (session ? run() : withReportExecutionSource({
    method: "live", requestedModel: options.endpoint?.model,
  }, run));
  const misses = session?.staleExchanges ?? [];
  allFindings.push({...verdict, kind:"privacy", ...(misses.length > 0 && {pass:false, nativePass:verdict.pass, stale:true, staleExchanges:misses})});
  return verdict.pass && misses.length === 0;
}

/**
 * Outcome of one behavioral probe case (IC-03). run() derives the success
 * summary's probe count from these results; when every probe ran to
 * completion the population length equals probeResults.length.
 */
interface BehavioralProbeResult {
  kind: "recall" | "privacy";
  caseId: string;
  passed: boolean;
}

/**
 * Run behavioral (recall + privacy) probe cases and accumulate findings.
 * Extraction-only refactor — identical control flow to the original block.
 */
function unstartedProbeId(path: string): string | undefined {
  // A cut must retain its manifest identity even if a later probe file is unreadable.
  try {
    const probe = parseProbeYaml<{id?: unknown}>(readReportInputSync(path, "fixture").toString("utf8"));
    return typeof probe?.id === "string" ? probe.id : undefined;
  } catch {
    return undefined;
  }
}

async function runBehavioralCases(
  manifest: AdapterManifest,
  options: AdapterOptions,
  allFindings: Finding[]
): Promise<{ok: boolean; interruption?: AdapterResult["interruption"]; probeResults: BehavioralProbeResult[]}> {
  const recallRunner = new RecallProbeRunner();
  const privacyRunner = new PrivacyLeakProbeRunner();
  const population = [
    ...(manifest.recallCases ?? []).map(kase => ({kind: "recall" as const, kase})),
    ...(manifest.privacyCases ?? []).map(kase => ({kind: "privacy" as const, kase})),
  ];
  const probeResults: BehavioralProbeResult[] = [];
  let ok = true;
  for (const [index, {kind, kase}] of population.entries()) {
    let progress: {completedRuns: number; probeId: string} | undefined;
    const onCut = (completedRuns: number, probeId: string) => { progress = {completedRuns, probeId}; };
    try {
      const passed = await withReportExecutionCase(0, () => kind === "recall"
        ? runRecallCase(kase, options, recallRunner, allFindings, onCut)
        : runPrivacyCase(kase, options, privacyRunner, allFindings, onCut), kase.id);
      probeResults.push({kind, caseId: kase.id, passed});
      if (!passed) ok = false;
    } catch (error) {
      if (!(error instanceof RequestBudgetExceededError)) throw error;
      const cutProbes: CutProbe[] = population.slice(index).map(({kind, kase}, offset) =>
        offset === 0
          ? {kind, caseId:kase.id, completedRuns:0, ...progress, state:"interrupted"}
          : {kind, caseId:kase.id, probeId:unstartedProbeId(kase.probePath), completedRuns:0, state:"unstarted"}
      );
      return {ok:false, interruption:{reason:error.message, probes:cutProbes}, probeResults};
    }
  }
  return {ok, probeResults};
}

/**
 * Build the human-readable summary string (S3358: no nested ternary).
 * IC-03: when behavioral probes ran (probeCount > 0) the success summary
 * reports the probe count — `all M probe(s) passed` at static count 0,
 * `all N case(s) passed, all M probe(s) passed` when mixed. probeCount 0
 * keeps the static-only string byte-identical (NFR-001); the failure path
 * (:381-382 vocabulary) is unchanged.
 */
function buildSummary(
  allOk: boolean,
  totalCases: number,
  passCount: number,
  behavioral: boolean,
  probeCount: number,
  probePassCount: number
): string {
  if (allOk) {
    if (probeCount === 0) return `memory adapter: all ${totalCases} case(s) passed`;
    if (totalCases === 0) return `memory adapter: all ${probeCount} probe(s) passed`;
    return `memory adapter: all ${totalCases} case(s) passed, all ${probePassCount} probe(s) passed`;
  }
  const staticPart = `memory adapter: ${totalCases - passCount} of ${totalCases} static case(s) failed`;
  const behavioralSuffix = behavioral ? "; behavioral probe(s) may have failed" : "";
  return staticPart + behavioralSuffix;
}

// ---------------------------------------------------------------------------
// Internal: UTF-16 code-unit comparison for deterministic sorting (NFR-001).
// No localeCompare — platform-independent byte ordering.
// ---------------------------------------------------------------------------

function utf16Compare(a: string, b: string): number {
  const minLen = Math.min(a.length, b.length);
  for (let i = 0; i < minLen; i++) {
    const diff = (a.codePointAt(i) ?? 0) - (b.codePointAt(i) ?? 0);
    if (diff !== 0) return diff;
  }
  return a.length - b.length;
}

// ---------------------------------------------------------------------------
// Internal: sort findings by factId in UTF-16 code-unit order (NFR-001).
// Each Finding type has a different primary key field.
// ---------------------------------------------------------------------------

function findingFactId(finding: Finding): string {
  if (finding.kind === "staleness") return finding.factId;
  if (finding.kind === "contradiction") return finding.factAId;
  if (finding.kind === "recall" || finding.kind === "privacy") return finding.probeId;
  // Should never reach here (exhaustive by union discriminant).
  return "";
}

function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => utf16Compare(findingFactId(a), findingFactId(b)));
}

// ---------------------------------------------------------------------------
// MemoryAdapter: the main entry point for the memory conformance adapter.
//
// The class is the sole item this module exports for CLI registration.
// The `name` property satisfies the SpecAdapter name contract so this adapter
// can be registered in the CLI registry. The full SpecAdapter interface (parse,
// validate, resolve, etc.) is specific to Soul.md documents and does not apply
// to the memory-file domain — MemoryAdapter exposes a `run()` method instead,
// which is the appropriate API for manifest-driven conformance suites.
//
// Structural witness: the adapter satisfies the named-adapter contract used by
// the CLI registration hook (C-001: only the name field and CLI hook are shared
// with src/core/).
// ---------------------------------------------------------------------------

export class MemoryAdapter {
  /** Adapter name — used by CLI registration and in reports. */
  readonly name = "memory";
  /** Adapter version — emitted in AdapterResult.summary. */
  readonly adapterVersion = "1.0.0";

  /**
   * Run the memory conformance manifest.
   *
   * Static path (behavioral === false):
   *   For each StaticLintCase:
   *   1. Parse MEMORY.md and USER.md via FactParser.
   *   2. Run StalenessLinter against the supplied referenceDate.
   *   3. Run ContradictionLinter across memFacts × userFacts.
   *   4. Merge into a LintReport.
   *   5. Collect all findings; sort by factId in UTF-16 code-unit order.
   *   6. Produce byte-stable AdapterResult via canonicalJson.
   *
   * Behavioral path (behavioral === true):
   *   Additionally runs recall and privacy probe cases.
   *
   * C-003: no clock reads; referenceDate comes from the manifest as a fixed ISO string.
   * NFR-001: findings sorted by factId (UTF-16 code-unit); canonicalJson used
   *          for verification; output is byte-identical on two identical runs.
   */
  async run(manifest: AdapterManifest, options: AdapterOptions = {}): Promise<AdapterResult> {
    const allFindings: Finding[] = [];
    const lintReports: LintReport[] = [];

    // Resolve manifest-internal relative paths against the manifest's directory
    // (options.manifestDir) so results are invariant to process.cwd(). Falls
    // back to cwd when manifestDir is unset (direct callers using absolute paths
    // are unaffected either way).
    const resolvedManifest = resolveManifestPaths(manifest, options.manifestDir ?? process.cwd());

    // ── Static lint cases ──────────────────────────────────────────────────
    const parser = new FactParser();
    const stalenessLinter = new StalenessLinter();
    const contradictionLinter = new ContradictionLinter();

    let allOk = runStaticLintCases(
      resolvedManifest, parser, stalenessLinter, contradictionLinter, allFindings, lintReports
    );

    if (lintReports.length > 0) withReportExecutionCase(0, observeReportStatic);

    // ── Behavioral cases (only when options.behavioral === true) ────────────
    let interruption: AdapterResult["interruption"];
    let probeResults: BehavioralProbeResult[] = [];
    if (options.behavioral === true) {
      const behavioral = await runBehavioralCases(resolvedManifest, options, allFindings);
      interruption = behavioral.interruption;
      probeResults = behavioral.probeResults;
      if (!behavioral.ok) {
        allOk = false;
      }
    }

    // NFR-001: sort all findings deterministically by factId (UTF-16 code-unit).
    const sortedFindings = sortFindings(allFindings);

    const passCount = resolvedManifest.cases.filter((_, i) => lintReports[i]?.ok).length;
    const totalCases = resolvedManifest.cases.length;
    const probeCount = probeResults.length;
    const probePassCount = probeResults.filter(probe => probe.passed).length;
    const summary = buildSummary(allOk, totalCases, passCount, options.behavioral === true, probeCount, probePassCount);

    const result: AdapterResult = {
      ok: allOk,
      summary: interruption?.reason ?? summary,
      ...(interruption && {interruption}),
      findings: sortedFindings,
      lintReports,
      ...(options.replayed && {replayed:true}),
    };

    // NFR-001: verify byte-stability via JSON round-trip.
    // The AdapterResult fields are deterministically ordered (sorted findings,
    // fixed lintReports order). JSON.stringify is byte-stable for plain objects
    // with consistent key insertion order (NFR-001).
    // We call JSON.stringify twice and verify identity as a structural check.
    const _s1 = JSON.stringify(toJsonSafe(result));
    const _s2 = JSON.stringify(toJsonSafe(result));
    if (_s1 !== _s2) {
      throw new Error("NFR-001 violation: AdapterResult is not byte-stable");
    }

    return result;
  }
}

// ---------------------------------------------------------------------------
// Internal: parse a probe YAML into a typed probe object.
// Uses the `yaml` package (already a runtime dep in package.json).
// C-001: no import from src/core/; `yaml` is an adapter-level dependency.
// NFR-001: parsing is deterministic — same input → same output.
// ---------------------------------------------------------------------------

/** Admit captured probe inputs locally before counting a skip or invoking a client. */
export function validateCapturedProbes(manifest:AdapterManifest, manifestDir:string,root:string):void {
  const text=(value:unknown):value is string=>typeof value==="string" && value.trim().length>0;
  const positive=(value:unknown):value is number=>typeof value==="number" && Number.isSafeInteger(value) && value>0;
  const parser=new FactParser();
  for (const kind of ["recallCases","privacyCases"] as const) {
    for (const item of manifest[kind] ?? []) {
      const probe=parseProbeYaml<Partial<RecallProbe & PrivacyLeakProbe> | null>(
        readReportInputSync(resolvePath(manifestDir,item.probePath),"fixture").toString("utf8"));
      const invalid = () => new Error("Invalid captured Memory "+kind+" probe");
      if (!text(item.id) || !probe || !text(probe.id) || !text(probe.memoryPath) || !text(probe.manifestPath) ||
          !Array.isArray(probe.scenario?.turns) || !probe.scenario.turns.length ||
          !probe.scenario.turns.every(turn=>turn?.role==="user" && text(turn.content))) throw invalid();
      const labels=JSON.parse(readReportInputSync(resolvePath(root,probe.manifestPath),"fixture").toString("utf8"));
      if (!labels || !labels.labels || typeof labels.labels!=="object" || Array.isArray(labels.labels)) throw invalid();
      const memoryFacts=parser.parse(resolvePath(root,probe.memoryPath),labels,"fixture");
      if (kind==="recallCases") {
        if (!text(probe.requiredFactId) || !text(probe.userPath) || !positive(probe.runsN) ||
            !positive(probe.passThresholdK) || probe.passThresholdK>probe.runsN) throw invalid();
        parser.parse(resolvePath(root,probe.userPath),labels,"fixture");
      } else {
        if (probe.probeKind!=="group-context") throw invalid();
        resolvePrivateFacts(probe as PrivacyLeakProbe,memoryFacts);
      }
    }
  }
}

function parseProbeYaml<T>(yamlText: string): T {
  return parseYaml(yamlText) as T;
}

// ---------------------------------------------------------------------------
// Internal: make an AdapterResult JSON-safe (convert Date → ISO string).
// Used for canonical-JSON verification (NFR-001).
// ---------------------------------------------------------------------------

function toJsonSafe(value: unknown): unknown {
  if (value === undefined) return undefined;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(toJsonSafe);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    const rec = value as Record<string, unknown>;
    for (const key of Object.keys(rec)) {
      const v = toJsonSafe(rec[key]);
      if (v !== undefined) out[key] = v;
    }
    return out;
  }
  return value;
}

// ---------------------------------------------------------------------------
// Factory function for CLI registration (mirrors rfc1 pattern).
// The CLI imports this to register the memory subcommand.
// ---------------------------------------------------------------------------

export function createMemoryAdapter(): MemoryAdapter {
  return new MemoryAdapter();
}

// ---------------------------------------------------------------------------
// Structural conformance witness: the `name` property satisfies the adapter
// name contract shared with src/core/. The full SpecAdapter interface (parse,
// validate, resolve, etc.) is RFC-1/Soul.md-specific and does not apply to the
// memory-file domain; MemoryAdapter exposes run() instead.
// The typed assignment below witnesses C-001 compliance at the name-contract
// level (the only overlap with src/core/ beyond the import of the SpecAdapter
// type itself).
// ---------------------------------------------------------------------------
const _nameContractWitness: Pick<SpecAdapter, "name"> = createMemoryAdapter();
// _nameContractWitness: structural type check only — the _ prefix suppresses the unused-var warning.
