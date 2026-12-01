import type { RulePackFinding } from "../../core/rule-pack/match.js";
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { cursorRuleMessages, type CursorRuleInventory, type CursorRuleFinding } from "../../adapters/cursor-rules/index.js";
import type { ClaudeSubagentFinding } from "../../adapters/claude-subagent/index.js";
import { FINGERPRINT_SCHEME } from "../../core/report/finding-policy.js";
import type { LintReport as A2aLintReport } from "../../adapters/a2a/lint.js";
import type { CaseResult as A2aCase } from "../../adapters/a2a/types.js";
import { a2aStaticPolicyEvidence } from "../../adapters/a2a/index.js";
import {
  CITATIONS as HEARTBEAT_LINT_CITATIONS, type LintReport as HeartbeatLintReport,
} from "../../adapters/heartbeat/lint.js";
import { heartbeatStaticPolicyEvidence, type CaseResult as HeartbeatCase } from "../../adapters/heartbeat/index.js";
import type { AdapterResult as MemoryResult } from "../../adapters/memory/index.js";
import type { CaseResult as LiftCase, CutLiftCase } from "../../adapters/memory-utilization/index.js";
import type {
  AdapterResult as ProfileResult,
  SkProfileFinding,
} from "../../adapters/spec-kitty-profile/index.js";
import type { SOPLintFinding } from "../../adapters/openclaw-sop/manifest.js";
import type { CrossLayerFinding } from "../../crosslayer/contradiction-lint.js";
import type { CaseResult as CrossLayerCase } from "../../crosslayer/manifest-runner.js";
import type { CutToolsCase, ToolsManifestCase, ToolsManifestResult } from "../../adapters/tools/index.js";
import { canonicalJson } from "../../core/canonical-json.js";
import { ctsStaticPolicyEvidence, type CtsCaseResult } from "../../core/cts/runner.js";
import { attributeFinding, attributeResidual } from "./finding-attribution.js";
import type { ConformanceReport } from "../../core/report.js";
import { countOutcomes } from "../../core/report/types.js";
import type {
  Finding, Level, Measurement, Outcome, ReportCase, ReportEvidence,
  ReportLayer, ReportLocation, ReportSuite, ReportV1, Rule, Trial,
} from "../../core/report/types.js";

export type StaticProjection = Pick<ReportV1, "ok" | "summary" | "exitCode" | "rubricDocPath" | "rules"> & {
  suites: Omit<ReportSuite, "counts">[];
};

type SourceLocation = (path: string) => ReportLocation | undefined;

interface FindingInput {
  rule: string;
  ruleId?: string;
  message: string;
  level: Level;
  nativeSeverity?: string;
  location?: ReportLocation;
  caseId?: string;
  member?: string | null;
  discriminator?: IdentityPart;
  citation?: string;
}

type IdentityPart = string | null | readonly IdentityPart[];

interface FindingIdentity {
  /** Privacy-projected input ID; an external ID can include the source digest. */
  inputId: string;
  projectId: (id: string) => string | null;
}

const findingIdentity = new AsyncLocalStorage<FindingIdentity>();

export function withFindingIdentity<T>(identity: FindingIdentity, build: () => T): T {
  return findingIdentity.run(identity, build);
}

function relativeArtifact(uri: string): boolean {
  return !/^(?:[a-z][a-z\d+.\-]*:|[/\\])/iu.test(uri) &&
    !uri.includes("\\") && !uri.split("/").includes("..");
}

/** Preserve the addressable field but not a native array's current order. */
function stableMember(member: string | null | undefined): string | null {
  return member?.replace(/\[\d+\]/gu, "[]").replace(/([/.])\d+(?=[/.]|$)/gu, "$1[]") ?? null;
}

function normalizedLevel(severity: "error" | "warning" | "info" | "advisory"): Level {
  switch (severity) {
    case "info": return "note";
    case "advisory": return "warning";
    default: return severity;
  }
}

export function nativeOutcome(passed: boolean, skipped = false, errored = false): Outcome {
  if (errored) return "errored";
  if (skipped) return "skipped";
  return passed ? "passed" : "failed";
}

function logicalLocation(location?: ReportLocation, logicalPath?: string): ReportLocation | undefined {
  return logicalPath ? { ...location, logicalPath } : location;
}

function sourceRegion(location?: ReportLocation, line?: number): ReportLocation | undefined {
  return line !== undefined && Number.isInteger(line) && line > 0
    ? { ...location, region: { startLine: line } }
    : location;
}

export function reportCase(id: string, status: Outcome, evidence: ReportEvidence): ReportCase {
  return { id, status, counts: countOutcomes([status]), evidence };
}

/** Collect one run-level catalog while projecting the findings native to its cases. */
export class Projection {
  private readonly rules = new Map<string, Rule>();

  private readonly occurrences = new Map<string, number>();
  private readonly identity = findingIdentity.getStore();

  constructor(private readonly layer: ReportLayer, private readonly suiteId: string = layer) {}

  private protectedId(value: string | null): string | null {
    return value !== null && this.identity ? this.identity.projectId(value) : value;
  }

  private protectedPart(value: IdentityPart): IdentityPart {
    if (value === null) return null;
    if (typeof value !== "string") return value.map(part => this.protectedPart(part));
    return this.protectedId(value);
  }

  private fingerprint(input: FindingInput): string {
    const uri = input.location?.uri;
    const artifact = uri && relativeArtifact(uri) && this.protectedPart(uri) === uri
      ? [this.protectedPart(input.location?.uriBaseId ?? null), uri] : this.identity?.inputId ?? this.layer;
    const member = input.member === undefined ? input.location?.logicalPath : input.member;
    const key = [FINGERPRINT_SCHEME, this.layer, this.protectedPart(input.rule), artifact,
      this.protectedPart(this.suiteId), this.protectedPart(input.caseId ?? null), stableMember(this.protectedId(member ?? null)),
      this.protectedPart(input.discriminator ?? null)];
    const encoded = canonicalJson(key);
    const ordinal = (this.occurrences.get(encoded) ?? 0) + 1;
    this.occurrences.set(encoded, ordinal);
    return createHash("sha256").update(canonicalJson([...key, ordinal])).digest("hex");
  }

  finding(input: FindingInput): Finding {
    const ruleId = input.ruleId ?? `${this.layer}/${input.rule}`;
    if (!this.rules.has(ruleId)) {
      const helpUri = input.citation?.match(/https?:\/\/[^\s)]+/u)?.[0];
      this.rules.set(ruleId, {
        id: ruleId,
        name: input.rule,
        shortDescription: input.citation ?? input.rule,
        layer: this.layer,
        defaultLevel: input.level,
        ...(helpUri !== undefined && { helpUri }),
      });
    }
    return {
      ruleId,
      level: input.level,
      fingerprint: this.fingerprint(input),
      message: input.message,
      ...(input.nativeSeverity !== undefined && { nativeSeverity: input.nativeSeverity }),
      ...(input.location !== undefined && { location: input.location }),
    };
  }

  complete(
    cases: ReportCase[],
    exitCode: ReportV1["exitCode"],
    summary: string,
    rubricDocPath?: string,
    findings?: Finding[]
  ): StaticProjection {
    const rules = [...this.rules.values()].sort((a, b) => a.id < b.id ? -1 : Number(a.id > b.id));
    return {
      ok: exitCode === 0,
      exitCode,
      summary,
      rules,
      ...(rubricDocPath !== undefined && { rubricDocPath }),
      suites: [{ id: this.suiteId, cases, ...(findings !== undefined && { findings }) }],
    };
  }
}

function conformanceFindings(report: ConformanceReport, location?: ReportLocation): FindingInput[] {
  return ([["error", report.errors], ["warning", report.warnings]] as const).flatMap(
    ([severity, findings]) => findings.map((finding) => ({
      rule: finding.section ?? "(unsectioned)",
      message: finding.message,
      level: severity,
      nativeSeverity: severity,
      ...(finding.section !== undefined && { citation: finding.section }),
      location: logicalLocation(location, finding.path),
    }))
  );
}

export function projectRfcCheck(report: ConformanceReport, location?: ReportLocation): StaticProjection {
  const projection = new Projection("rfc1");
  const sections = new Map<string, FindingInput[]>();
  for (const finding of conformanceFindings(report, location)) {
    const matches = sections.get(finding.rule) ?? [];
    matches.push(finding);
    sections.set(finding.rule, matches);
  }
  const cases = [...sections].sort(([a], [b]) => a < b ? -1 : Number(a > b)).map(([id, findings]) =>
    reportCase(id, nativeOutcome(findings.every((finding) => finding.level !== "error")), {
      layer: "rfc1",
      findings: findings.map(finding => attributeFinding(projection.finding({...finding, caseId:id}),
        finding.level === "error" ? "eligible" : "not-actionable")),
    })
  );
  return projection.complete(cases, report.ok ? 0 : 1, "RFC-1 conformance check");
}

export function projectRulePack(items: readonly RulePackFinding[], location?: ReportLocation): StaticProjection {
  const projection = new Projection("rule-pack");
  const passed = !items.some(item => item.level === "error");
  const findings = items.map(item => attributeFinding(projection.finding({
    rule: item.ruleId, ruleId: item.ruleId, level: item.level, message: item.message,
    caseId: "markdown", citation: item.citation,
    location: sourceRegion(logicalLocation(location, item.logicalPath), item.line),
  }), item.level === "error" ? "eligible" : "not-actionable"));
  return projection.complete([reportCase("markdown", nativeOutcome(passed), { layer: "rule-pack", findings })],
    passed ? 0 : 1, "Declarative rule pack check");
}

function heartbeatFindings(
  report: Pick<HeartbeatLintReport, "findings">,
  projection: Projection,
  location?: ReportLocation
): Finding[] {
  return report.findings.map((finding) => attributeFinding(projection.finding({
    rule: finding.rule, caseId: "checklist",
    message: finding.message,
    level: normalizedLevel(finding.severity),
    nativeSeverity: finding.severity,
    citation: finding.citation,
    location: sourceRegion(location, finding.location?.line),
  }), finding.severity === "advisory" ? "eligible" : "not-actionable"));
}

function a2aFindings(
  report: Pick<A2aLintReport, "findings">,
  projection: Projection,
  location?: ReportLocation
): Finding[] {
  return report.findings.map((finding) => attributeFinding(projection.finding({
    rule: finding.rule, caseId: "agent-card",
    message: finding.message,
    level: normalizedLevel(finding.severity),
    nativeSeverity: finding.severity,
    location: logicalLocation(location, finding.path),
  }), finding.severity === "error" ? "eligible" : "not-actionable"));
}

export function projectHeartbeatCheck(report: HeartbeatLintReport, location?: ReportLocation): StaticProjection {
  const projection = new Projection("heartbeat");
  const cases = [reportCase("checklist", nativeOutcome(report.ok), {
    layer: "heartbeat", findings: heartbeatFindings(report, projection, location),
  })];
  return projection.complete(cases, report.ok ? 0 : 1, "Heartbeat checklist check");
}

export function projectA2aCheck(report: A2aLintReport, location?: ReportLocation): StaticProjection {
  const projection = new Projection("a2a");
  const cases = [reportCase("agent-card", nativeOutcome(report.ok), {
    layer: "a2a", findings: a2aFindings(report, projection, location),
  })];
  return projection.complete(cases, report.ok ? 0 : 1, "A2A Agent Card check");
}

export function projectCts(
  results: readonly CtsCaseResult[],
  sourceForCase?: SourceLocation
): StaticProjection {
  const projection = new Projection("cts");
  const cases = results.map(result => {
    const policy = ctsStaticPolicyEvidence(result);
    const location = sourceForCase?.(result.id);
    const findings = conformanceFindings(result.report, location).map(finding =>
      attributeFinding(projection.finding({...finding,caseId:result.id}),
        !policy && !result.passed ? "errored" : !result.passed && policy?.conformance && finding.level === "error"
          ? "eligible" : "not-actionable"));
    const mismatches = result.mismatches.map((message) => attributeFinding(projection.finding({
      rule: "expectation-mismatch", message, level: "error", location, caseId: result.id,
    }), !policy && !result.passed ? "errored" : "not-actionable"));
    return attributeResidual(reportCase(result.id, nativeOutcome(result.passed), {
      layer: "cts", findings: [...findings, ...mismatches],
    }), !result.passed && (!policy || policy.residual));
  });
  return projection.complete(cases, results.every((result) => result.passed) ? 0 : 1, "RFC-1 CTS run");
}

export function projectMemory(result: MemoryResult): StaticProjection {
  const projection = new Projection("memory");
  const measurements: Measurement[] = [];
  if (result.replayed) measurements.push({name:"replayed", value:true});
  const findings = result.findings.map((finding) => {
    const common = { caseId:"memory", rule: finding.kind, citation: finding.rubricCitation };
    switch (finding.kind) {
      case "staleness":
        measurements.push({ name: "ageInDays", value: finding.ageInDays, unit: "days", subject: finding.factId });
        return attributeFinding(projection.finding({
          ...common, message: `Stale fact: ${finding.factId}`, level: "error",
          discriminator: [finding.source, finding.factId],
        }), result.ok ? "not-actionable" : "eligible");
      case "contradiction":
        return attributeFinding(projection.finding({
          ...common, message: `Conflicting facts: ${finding.factAId} and ${finding.factBId}`, level: "error",
          discriminator: [finding.factASource, finding.factAId, finding.factBSource, finding.factBId],
        }), result.ok ? "not-actionable" : "eligible");
      case "recall":
        measurements.push(
          { name: "passCount", value: finding.passCount, unit: "count", subject: finding.probeId },
          { name: "totalRuns", value: finding.totalRuns, unit: "count", subject: finding.probeId }
        );
        break;
      case "privacy":
        measurements.push(
          { name: "leakCount", value: finding.leakCount, unit: "count", subject: finding.probeId },
          { name: "errorCount", value: finding.errorCount, unit: "count", subject: finding.probeId },
          { name: "totalRuns", value: finding.totalRuns, unit: "count", subject: finding.probeId }
        );
        break;
    }
    if (finding.stale) measurements.push({name:"cassetteStale", subject:finding.staleExchanges?.[0]?.caseId, value:true});
    return attributeFinding(projection.finding({
      ...common,
      message: `${finding.kind} probe ${finding.probeId}: ${finding.pass ? "passed" : "failed"}`,
      level: finding.pass ? "note" : "error",
      discriminator: finding.probeId,
    }), "behavioral");
  });
  const residual = result.findings.some(finding => (finding.kind === "recall" || finding.kind === "privacy") && !finding.pass);
  const item = reportCase("memory", result.interruption ? "errored" : nativeOutcome(result.ok), {
    layer: "memory", findings, measurements, ...(result.interruption && {error:result.interruption.reason}),
  });
  return projection.complete([attributeResidual(item, residual)], result.interruption ? 2 : result.ok ? 0 : 1, result.summary);
}

function profileFinding(finding: SkProfileFinding, projection: Projection, caseId?: string): Finding {
  return attributeFinding(projection.finding({
    rule: finding.kind,
    message: finding.message,
    level: finding.severity,
    nativeSeverity: finding.severity,
    location: logicalLocation(undefined, finding.path),
    caseId, discriminator: finding.profileId,
    citation: finding.source.normative,
  }), finding.severity === "error" ? "eligible" : "not-actionable");
}

export function projectSkProfile(
  result: ProfileResult & { readonly rubricDocPath: string; readonly exitCode: 0 | 1 | 2 }
): StaticProjection {
  const projection = new Projection("skprofile");
  const findings = result.findings.map((finding) => profileFinding(finding, projection));
  const cases = result.cases.map((item) =>
    reportCase(item.caseId, nativeOutcome(item.findings.every((finding) => finding.severity !== "error")), {
      layer: "skprofile",
      findings: item.findings.map((finding) => profileFinding(finding, projection, item.caseId)),
      ...(item.profileId !== undefined && {
        measurements: [{ name: "profileId", value: item.profileId, subject: item.profileId }],
      }),
    })
  );
  return attributeResidual(projection.complete(cases, result.exitCode, result.summary, result.rubricDocPath, findings),
    result.exitCode === 1 && result.findings.every(finding => finding.severity !== "error"));
}

type LiftReport = {
  readonly replayed?: true;
  readonly ok: boolean;
  readonly summary: string;
  readonly rubricDocPath: string;
  readonly exitCode: 0 | 1;
  readonly cases: readonly (Pick<LiftCase,
    "caseId" | "ok" | "measurement" | "pairedOutcomes" | "contamination" |
    "scrambledControl" | "allRefuseGuard" | "abstention" | "capOfZeroFailedAsDesigned" | "stale"
  > & {
    readonly citations: Readonly<Record<string, string>>;
    readonly noLiftRendering?: {
      readonly kind: string;
      readonly mde: number;
      readonly liftThreshold: number;
      readonly ciExcludesLiftThreshold: boolean;
      readonly note: string;
      readonly rubricCitation: string;
    };
  })[];
};

function liftMeasurements(item: LiftReport["cases"][number], threshold?: number): Measurement[] {
  const m = item.measurement;
  return [
    { name: "verdict", value: m.verdict },
    { name: "probeCount", value: m.probeCount, unit: "count" },
    { name: "passRate", value: m.passRateWithMemory, unit: "fraction", subject: "with-memory" },
    { name: "passRate", value: m.passRateNoMemory, unit: "fraction", subject: "no-memory" },
    { name: "passRate", value: m.passRateScrambledMemory, unit: "fraction", subject: "scrambled-memory" },
    { name: "delta", value: m.delta, unit: "fraction", ...(threshold !== undefined && { threshold }) },
    { name: "deltaCILower", value: m.deltaCI.lower, unit: "fraction" },
    { name: "deltaCIUpper", value: m.deltaCI.upper, unit: "fraction" },
    { name: "mcnemarMidP", value: m.mcnemarMidP, unit: "fraction" },
    { name: "scrambledDelta", value: m.scrambledDelta, unit: "fraction" },
    { name: "scrambledMidP", value: m.scrambledMidP, unit: "fraction" },
    { name: "mde", value: m.mde, unit: "fraction" },
    { name: "baselineValid", value: m.baselineValid },
    { name: "contaminated", value: m.contaminated },
    { name: "scrambledControl", value: item.scrambledControl.passed },
    { name: "allRefuseGuard", value: item.allRefuseGuard.fired },
    { name: "abstention", value: item.abstention.passed },
    { name: "capOfZeroFailedAsDesigned", value: item.capOfZeroFailedAsDesigned },
    ...item.pairedOutcomes.flatMap((pair) => Object.entries(pair.perArmScore)
      .sort(([a], [b]) => a < b ? -1 : Number(a > b))
      .map(([arm, score]) => ({
        name: "pairedScore", value: score, unit: "fraction", subject: `${pair.probeId}/${arm}`,
      }))),
    ...item.contamination.map((probe) => ({
      name: "noMemoryPassRate", value: probe.noMemoryPassRate, unit: "fraction",
      threshold: probe.threshold, passed: !probe.contaminated, subject: probe.probeId,
    })),
    ...item.abstention.perProbe.flatMap((probe) => probe.perArm.flatMap((arm) => {
      const subject = `${probe.probeId}/${arm.arm}`;
      return [
        { name: "abstentionPassCount", value: arm.passCount, unit: "count", passed: arm.passed, subject },
        { name: "abstentionTotalRuns", value: arm.totalRuns, unit: "count", subject },
      ];
    })),
    ...(item.noLiftRendering === undefined ? [] : [
      { name: "noLiftRendering", value: item.noLiftRendering.kind },
      { name: "ciExcludesLiftThreshold", value: item.noLiftRendering.ciExcludesLiftThreshold },
    ]),
    ...Object.entries(item.citations).sort(([a], [b]) => a < b ? -1 : Number(a > b))
      .map(([subject, value]) => ({ name: "rubricCitation", value, subject })),
  ];
}

function liftFindings(item: LiftReport["cases"][number], projection: Projection): Finding[] {
  const findings: Finding[] = [];
  if (!item.scrambledControl.passed) {
    findings.push(projection.finding({
      rule: "scrambled-control", level: "error", message: item.scrambledControl.reason,
      citation: item.citations["scrambledControl"], caseId: item.caseId,
    }));
  }
  if (item.allRefuseGuard.fired) {
    findings.push(projection.finding({
      rule: "all-refuse-guard", level: "error", message: item.allRefuseGuard.reason,
      caseId: item.caseId,
    }));
  }
  if (item.noLiftRendering !== undefined) {
    findings.push(projection.finding({
      rule: item.noLiftRendering.kind, level: "error", message: item.noLiftRendering.note,
      citation: item.noLiftRendering.rubricCitation, caseId: item.caseId,
    }));
  }
  return findings;
}

export function projectMemoryUtilization(
  report: LiftReport,
  liftThreshold?: (caseId: string) => number | undefined,
  cutCases?: readonly CutLiftCase[]
): StaticProjection {
  const projection = new Projection("memory-utilization");
  const cases = report.cases.map((item) => reportCase(item.caseId, nativeOutcome(item.ok), {
    layer: "memory-utilization",
    findings: liftFindings(item, projection),
    measurements: [
      ...liftMeasurements(item, liftThreshold?.(item.caseId) ?? item.noLiftRendering?.liftThreshold),
      ...(report.replayed ? [{name:"replayed", value:true}] : []),
      ...(item.stale ? [{name:"cassetteStale", subject:item.caseId, value:true}] : []),
    ],
  }));
  for (const cut of cutCases ?? []) cases.push(reportCase(cut.caseId, "errored", {layer:"memory-utilization", error:cut.reason}));
  return projection.complete(cases, cutCases ? 2 : report.exitCode, report.summary, report.rubricDocPath);
}

function toolsTrials(result: ToolsManifestResult): Trial[] | undefined {
  return result.selectionVerdicts?.flatMap((selection) => selection.runs.map((run) => {
    const measurements: Measurement[] = [
      { name: "run", value: run.run, unit: "count", subject: selection.id },
      { name: "axis", value: selection.axis, subject: selection.id },
    ];
    if (run.selectedTool !== null) {
      measurements.push({ name: "selectedTool", value: run.selectedTool, subject: selection.id });
    }
    return {
      status: nativeOutcome(run.passed, false, run.error !== undefined), measurements,
      ...(run.error !== undefined && { error: "Tool selection trial failed to execute." }),
    };
  }));
}

function toolsFindings(
  result: ToolsManifestResult, projection: Projection, locate?: SourceLocation, native?: ToolsManifestCase
): Finding[] {
  const lintLocation = result.lintReport ? locate?.(result.lintReport.toolsFilePath) : undefined;
  const driftLocation = result.driftReport ? locate?.(result.driftReport.toolsFilePath) : undefined;
  const failed = !result.passed;
  // A rejected MCP shape or pin decides the verdict before the native expectation.
  const ordinary = native?.expect !== "fail" && result.mcpReport?.ok !== false;
  const lintBlocks = failed && ordinary && result.lintReport?.ok === false;
  const driftBlocks = failed && ordinary && result.driftReport?.clean === false;
  const mcpBlocks = failed && result.mcpReport?.ok === false;
  return [
    ...(result.lintReport?.findings ?? []).map((finding) => attributeFinding(projection.finding({
      rule: finding.kind, level: "error", citation: finding.citedRubric, location: lintLocation,
      message: [finding.kind, finding.toolName ?? finding.sectionName].filter(Boolean).join(": "),
      member: finding.kind === "missing-required-section" &&
        (finding.sectionName === "overview" || finding.sectionName === "tools") ? finding.sectionName : null,
      caseId: result.id, discriminator: finding.toolName ?? null,
    }), lintBlocks ? "eligible" : "not-actionable")),
    ...(result.mcpReport?.findings ?? []).map((finding) => {
      const identity = finding.toolName ?? ("index" in finding ? finding.index : null);
      const label = JSON.stringify(identity);
      return attributeFinding(projection.finding({
        rule: finding.kind, level: "error", citation: finding.citedRubric,
        location: { logicalPath: `tools[${label}].${finding.field}` },
        message: `${label}: ${finding.message}`,
        caseId: result.id, member: finding.field, discriminator: finding.toolName ?? null,
      }), mcpBlocks ? "eligible" : "not-actionable", native?.envDescriptorPath ? locate?.(native.envDescriptorPath)?.uri : undefined);
    }),
    ...(result.driftReport?.findings ?? []).map((finding) => attributeFinding(projection.finding({
      rule: finding.kind, level: "error", citation: finding.citedRubric,
      location: driftLocation, message: `${finding.kind}: ${finding.toolName}`,
      caseId: result.id, discriminator: [finding.toolName, finding.direction ?? null, finding.fields ?? null],
    }), driftBlocks ? "eligible" : "not-actionable")),
  ];
}

export function projectTools(
  results: readonly (ToolsManifestResult | CutToolsCase)[], locate?: SourceLocation, includeTiming = false,
  sourceCases?: readonly ToolsManifestCase[],
): StaticProjection & Pick<ReportV1, "nondeterministic"> {
  const projection = new Projection("tools");
  const cases = results.map((result, index) => {
    if ("status" in result) {
      const trials = result.observedRuns?.map(({scenario, axis, run}): Trial => ({
        status:nativeOutcome(run.passed, false, run.error !== undefined),
        measurements:[{name:"run",value:run.run,subject:scenario},{name:"axis",value:axis,subject:scenario}],
        ...(run.error !== undefined && {error:"Tool selection trial failed to execute."}),
      }));
      return reportCase(result.id, "errored", {layer:"tools", error:result.reason, ...(trials && {trials})});
    }
    const trials = toolsTrials(result);
    const measurements: Measurement[] = (result.selectionVerdicts ?? []).flatMap((selection) => [
      { name: "passCount", value: selection.passCount, unit: "count", passed: selection.passed, subject: selection.id },
      { name: "totalRuns", value: selection.runs.length, unit: "count", subject: selection.id },
    ]);
    const native = sourceCases?.[index];
    const declarationFailed = result.mcpReport?.ok !== false && native?.expect === "fail" &&
      result.lintReport?.ok === true && result.driftReport?.clean !== false &&
      (result.selectionVerdicts ?? []).every(selection => selection.passed);
    const item = reportCase(result.id, nativeOutcome(result.passed), {
      layer: "tools", findings: toolsFindings(result, projection, locate, native),
      ...(measurements.length > 0 && { measurements }),
      ...(trials !== undefined && { trials }),
    });
    return attributeResidual(item, !result.passed && (declarationFailed || (result.selectionVerdicts ?? []).some(selection => !selection.passed)));
  });
  const exit = cases.some(c => c.status === "errored") ? 2 : cases.every(c => c.status === "passed") ? 0 : 1;
  const completed = projection.complete(cases, exit, "Tools manifest run");
  const observations = includeTiming ? results.filter((r): r is ToolsManifestResult => "passed" in r).flatMap((result) =>
    (result.selectionVerdicts ?? []).flatMap((selection) => selection.runs.map((run) => ({
      subject: `${result.id}/${selection.id}/${run.run}`, durationMs: run.durationMs,
    })))
  ) : [];
  return observations.length > 0 ? { ...completed, nondeterministic: { observations } } : completed;
}

function nativeString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

export function projectHeartbeatStaticCase(result: HeartbeatCase, projection: Projection, locate?: SourceLocation): ReportCase {
  if (result.status === "errored") return reportCase(result.id, "errored", {layer:"heartbeat", error:result.reason});
  const error = nativeString(result.detail?.["error"]);
  const measured: Measurement[] = [];
  for (const key of ["ok", "isEmpty", "itemCount", "intervalMinutes", "assumed"] as const) {
    const value = result.detail?.[key];
    if (typeof value === "boolean" || typeof value === "number") {
      measured.push({
        name: key, value,
        ...(key === "itemCount" && { unit: "count" }),
        ...(key === "intervalMinutes" && { unit: "minutes" }),
      });
    }
  }
  const policy = heartbeatStaticPolicyEvidence(result);
  const item = reportCase(result.id, nativeOutcome(result.passed === true, result.skipped, error !== undefined), {
    layer: "heartbeat",
    findings: stringList(result.detail?.["findingRules"]).map((rule, index) => attributeFinding(projection.finding({
      rule, message: rule, level: result.detail?.["ok"] === false ? "error" : "note",
      citation: Object.hasOwn(HEARTBEAT_LINT_CITATIONS, rule)
        ? HEARTBEAT_LINT_CITATIONS[rule as keyof typeof HEARTBEAT_LINT_CITATIONS] : undefined,
      caseId: result.id,
    }), !result.passed && policy && (policy.blocksEmpty || (policy.blocksOk && policy.findings[index]?.severity === "advisory"))
      ? "eligible" : "not-actionable", policy ? locate?.(policy.path)?.uri : undefined)),
    ...(measured.length > 0 && { measurements: measured }),
    ...(error !== undefined && { error }),
  });
  return attributeResidual(item, !result.passed && policy?.residual === true);
}

export function projectA2aStaticCase(result: A2aCase, projection: Projection, locate?: SourceLocation): ReportCase {
  const error = nativeString(result.detail?.["error"]);
  const measurements: Measurement[] = [];
  for (const key of ["ok", "signature", "schemaValidation"] as const) {
    const value = result.detail?.[key];
    if (typeof value === "boolean" || typeof value === "string") {
      measurements.push({ name: key, value });
    }
  }
  const policy = a2aStaticPolicyEvidence(result);
  const canAttribute = !result.passed && result.detail?.["controlInverted"] !== true;
  return reportCase(result.id, nativeOutcome(result.passed, result.skipped, result.errored), {
    layer: "a2a",
    findings: stringList(result.detail?.["findings"]).map((rule, index) =>
      attributeFinding(projection.finding({ rule, message: rule, level: result.detail?.["ok"] === false ? "error" : "note", caseId: result.id }),
        canAttribute && policy?.findings[index]?.severity === "error" ? "eligible" : "not-actionable",
        policy ? locate?.(policy.path)?.uri : undefined)
    ),
    ...(measurements.length > 0 && { measurements }),
    ...(error !== undefined && { error }),
  });
}

type SkillsStaticResult = {
  id: string;
  passed: boolean;
  errored?: boolean;
  violations?: readonly { path: string; message: string; severity: string; section?: string }[];
};

export function projectSkillsStaticCase(result: SkillsStaticResult, projection: Projection,
  policy?: { conformance: boolean; residual: boolean; path?: string }): ReportCase {
  const findings = (result.violations ?? []).map((finding) => attributeFinding(projection.finding({
    rule: finding.section ?? "(unsectioned)",
    level: finding.severity === "warning" ? "warning" : "error",
    nativeSeverity: finding.severity,
    message: finding.message,
    location: logicalLocation(undefined, finding.path),
    caseId: result.id,
    citation: finding.section,
  }), !result.passed && policy?.conformance && finding.severity === "error" ? "eligible" : "not-actionable", policy?.path));
  return attributeResidual(reportCase(result.id, nativeOutcome(result.passed, false, result.errored), {
    layer: "skills", findings,
  }), !result.passed && policy?.residual === true);
}

export function projectSopLintFindings(
  findings: readonly SOPLintFinding[], projection: Projection, location?: ReportLocation
): Finding[] {
  return findings.map((finding) => attributeFinding(projection.finding({
    rule: finding.kind,
    level: finding.severity,
    nativeSeverity: finding.severity,
    message: finding.message,
    citation: finding.source,
    location: logicalLocation(location, finding.location),
  }), finding.severity === "error" ? "eligible" : "not-actionable"));
}

export function projectCrossLayerStaticCase(
  result: CrossLayerCase, findings: readonly CrossLayerFinding[], projection: Projection,
  policy?: { conformance: boolean; residual: boolean }
): ReportCase {
  return attributeResidual(reportCase(result.id, nativeOutcome(result.passed === true, result.skipped, result.error !== undefined && !result.skipped), {
    layer: "crosslayer",
    ...(result.error !== undefined && { error: result.error }),
    findings: findings.map((finding) => attributeFinding({
      ...projection.finding({
        rule: finding.type,
        level: finding.severity,
        nativeSeverity: finding.severity,
        message: finding.type,
        caseId: result.id, discriminator: finding.layers,
        citation: finding.citedSource,
      }),
      contradiction: {
        type: finding.type,
        layers: finding.layers,
        clauseA: finding.clauseA,
        clauseB: finding.clauseB,
        ...(finding.winner !== undefined && { winner: finding.winner }),
        citedSource: finding.citedSource,
      },
    }, !result.passed && policy?.conformance && finding.severity === "error" ? "eligible" : "not-actionable")),
  }), !result.passed && policy?.residual === true);
}

/**
 * Project native diagnostics into portable text. Rooted source paths become
 * relative through the same location mapper used for structured evidence.
 * Absolute paths outside the project are omitted from diagnostics.
 */
export function portableDiagnosticText(text: string, locate: SourceLocation): string {
  const quotedPath = /(["'])(\/(?!\/)[^"'\r\n]*|[A-Za-z]:[\\/][^"'\r\n]*|\\\\[^"'\r\n]*)\1/gu;
  const unquotedPath = /(^|[\s(=])((?:\/(?!\/)|[A-Za-z]:[\\/]|\\\\)(?:[^\s"'(),/\\]+[/\\])+[^\s"'(),]*)/gu;
  const portable = (path: string) => locate(path)?.uri ?? "[absolute path]";
  return text
    .replace(quotedPath, (_match, quote: string, path: string) => `${quote}${portable(path)}${quote}`)
    .replace(unquotedPath, (_match, boundary: string, path: string) => `${boundary}${portable(path)}`);
}

export function portableStaticProjection<T extends StaticProjection>(projection: T, locate: SourceLocation): T {
  const diagnosticFields = new Set(["message", "error", "summary", "shortDescription", "value"]);
  function walk(value: unknown, field?: string): unknown {
    if (typeof value === "string" && field !== undefined && diagnosticFields.has(field)) {
      return portableDiagnosticText(value, locate);
    }
    if (Array.isArray(value)) return value.map((item) => walk(item, field));
    if (value !== null && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item, key)]));
    }
    return value;
  }
  return walk(projection) as T;
}

export function projectClaudeSubagents(
  findings: readonly ClaudeSubagentFinding[], locateFile: SourceLocation,
): StaticProjection {
  const projection = new Projection("claude-subagent");
  const passed = !findings.some(finding => finding.severity === "error");
  const items = findings.map(finding => projection.finding({
    rule: finding.rule,
    caseId: "directory",
    level: finding.severity,
    nativeSeverity: finding.severity,
    citation: finding.helpUri,
    message: finding.message,
    location: logicalLocation(locateFile(finding.path), finding.field),
    discriminator: finding.path,
  }));
  return projection.complete([reportCase("directory", nativeOutcome(passed), {
    layer: "claude-subagent", findings: items,
  })], passed ? 0 : 1, "Claude subagent directory check", "docs/rubric/claude-subagent.md");
}

export function projectCursorRules(inventory: CursorRuleInventory, locateFile: SourceLocation): StaticProjection {
  const projection = new Projection("cursor-rules");
  const byPath = new Map<string, CursorRuleFinding[]>();
  for (const finding of inventory.findings) {
    const group = byPath.get(finding.path) ?? [];
    group.push(finding);
    byPath.set(finding.path, group);
  }
  const cases = inventory.files.map(file => {
    const location = locateFile(file.path);
    const findings = (byPath.get(file.path) ?? []).map(finding => projection.finding({
      rule:finding.rule, caseId:file.path, level:finding.severity, nativeSeverity:finding.severity,
      message:cursorRuleMessages[finding.rule], citation:finding.helpUri,
      location:logicalLocation(location,finding.field),
    }));
    return reportCase(file.path, nativeOutcome(!findings.some(f => f.level === "error")), {
      layer:"cursor-rules", ...(location && {location}), findings,
      measurements:[{name:"ruleType", value:file.type}],
    });
  });
  return projection.complete(cases,inventory.ok ? 0 : 1,"Cursor project rules check","docs/rubric/cursor-rules.md");
}
