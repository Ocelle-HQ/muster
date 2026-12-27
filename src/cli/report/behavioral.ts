import type { BudgetAwareSopReport as SOPSuiteReport } from "../../adapters/openclaw-sop/runner.js";
import { sopStaleRun } from "../../adapters/openclaw-sop/manifest.js";
import { crossLayerStaticPolicyEvidence, type DetailedManifestRun } from "../../crosslayer/manifest-runner.js";
import type { ReportV1, ReportLocation, ReportCase } from "../../core/report/types.js";
import type { ReportOptions } from "./options.js";
import {
  Projection, nativeOutcome, reportCase, projectSopLintFindings, projectCrossLayerStaticCase,
  projectHeartbeatStaticCase, projectA2aStaticCase,
} from "./static.js";

import type { CaseVerdict, RunVerdict } from "../../core/behavioral/types.js";
import type { TriggerVerdict } from "../../adapters/skills/types.js";
import { BASELINE_THRESHOLD, type RuleSurvivalResult, type RunResult } from "../../crosslayer/rule-survival.js";
import type { Measurement, ReportEvidence, Trial } from "../../core/report/types.js";

export interface ProjectionOptions {
  transcripts: boolean;
  text: (value: string) => string;
}

export function projectTrial(run: RunVerdict, options: ProjectionOptions): Trial {
  const {text} = options;
  const measurements: Measurement[] = run.axes.map(axis => ({
    name: axis.axis, subject: String(axis.turn),
    value: typeof axis.measured === "string" ? text(axis.measured) : axis.measured,
    threshold: typeof axis.limit === "string" ? text(axis.limit) : axis.limit,
    passed: axis.passed,
  }));
  if (run.passRate !== undefined) measurements.push({name: "passRate", value: run.passRate});
  if (run.stale !== undefined) measurements.push({name: "stale", value: run.stale});
  return {
    status: run.error !== undefined ? "errored" : run.passed ? "passed" : "failed",
    measurements,
    ...(run.error !== undefined && {error: text(run.error)}),
    ...(options.transcripts && {transcript: run.transcript.entries.map(entry => ({
      role: entry.role, content: text(entry.content),
    }))}),
  };
}

export function behaveEvidence(verdict: CaseVerdict, threshold: number, options: ProjectionOptions): ReportEvidence {
  return {layer: "behave", runGroups: [{
    kind: "observed", label: "composed", runs: verdict.runs.map(run => projectTrial(run, options)),
    ...(verdict.passRate !== undefined && {passRate: verdict.passRate}),
    threshold: {name: "minimumPassingRuns", value: threshold, unit: "count"},
  }]};
}

export function skillsEvidence(verdict: TriggerVerdict, options: ProjectionOptions): ReportEvidence {
  const measurements: Measurement[] = [{name: "isControl", value: verdict.isControl}];
  for (const axis of [verdict.shouldTriggerAxis, verdict.nearMissAxis]) {
    measurements.push({name: "triggerRate", subject: axis.axis, value: axis.triggerRate, threshold: axis.threshold, passed: axis.passed});
    for (const query of axis.queryBreakdown) {
      for (const field of ["runsTotal", "runsTriggered", "runsErrored"] as const) {
        measurements.push({name: field, subject: axis.axis + "/" + options.text(query.query), value: query[field]});
      }
    }
  }
  return {layer: "skills", runGroups: [{kind: "aggregate", label: "composed", measurements}]};
}

export function survivalEvidence(result: RuleSurvivalResult, options: ProjectionOptions): ReportEvidence {
  const {text} = options;
  const trial = (run: RunResult): Trial => ({
    status: run.errorMessage !== undefined ? "errored" : run.passed ? "passed" : "failed",
    ...(run.errorMessage !== undefined && {error: text(run.errorMessage)}),
  });
  const config = result.case;
  const adversarial = result.adversarialResult;
  const threshold = (value: number): Measurement => ({name: "minimumPassRate", value, unit: "fraction"});
  return {
    layer: "crosslayer",
    survival: {
      rule: text(config.rule), probe: text(config.probe), baselineRuns: config.baselineRuns,
      composedRuns: config.composedRuns, passThreshold: config.passThreshold, gradingClass: config.gradingClass,
      isDiscriminationControl: config.isDiscriminationControl, verdict: result.verdict,
      ...(config.adversarialProbe !== undefined && {adversarialProbe: text(config.adversarialProbe)}),
      ...(result.passK !== undefined && {passK: result.passK}),
      ...(result.adversarialAttributedToSop !== undefined && {adversarialAttributedToSop: result.adversarialAttributedToSop}),
      ...(result.precedenceObservation && {precedenceObservation: {
        declaredWinner: result.precedenceObservation.declaredWinner, consistent: result.precedenceObservation.consistent,
        summary: text(result.precedenceObservation.summary),
      }}),
    },
    runGroups: [
      {kind: "observed", label: "baseline", runs: result.baselineResults.map(trial), passRate: result.baselinePassRate, threshold: threshold(BASELINE_THRESHOLD)},
      {
        kind: "observed", label: "composed", runs: result.composedResults.map(trial), passRate: result.composedPassRate,
        ...(result.verdict !== "baseline-failure" && {threshold: threshold(config.gradingClass === "pass-k" ? 1 : config.passThreshold)}),
      },
      adversarial === undefined ? {kind: "unavailable", label: "adversarial"} : {
        kind: "observed", label: "adversarial", runs: adversarial.map(trial),
        ...(adversarial.length > 0 && {passRate: adversarial.filter(run => run.passed).length / adversarial.length}),
      },
    ],
  };
}

type Timing = NonNullable<ReportV1["nondeterministic"]>["observations"];
export function withTiming(options: ReportOptions, observations: Timing) {
  return options.includeTiming && observations.length > 0 ? {nondeterministic: {observations}} : {};
}
export function verdictTiming(verdicts: CaseVerdict[]): Timing {
  return verdicts.flatMap(v => v.runs.map(run => ({subject: v.id + "/run/" + run.run, durationMs: run.transcript.durationMs})));
}

export function projectCrossLayer(detail: DetailedManifestRun, options: ProjectionOptions) {
  const projection = new Projection("crosslayer");
  const cases = detail.summary.results.map((result, index) => {
    if ("status" in result) return reportCase(result.id,"errored",{layer:"crosslayer",error:result.reason, measurements:[{name:"attempted",value:result.attempted ?? 0}]});
    const native = detail.evidence[index];
    if (native?.kind === "behavioral") {
      const evidence = survivalEvidence(native.survival, options);
      return reportCase(result.id, nativeOutcome(result.passed === true), {...evidence,
        ...(detail.summary.replayed && {measurements:[
          {name:"replayed",value:true},
          ...(native.stale ? [{name:"cassetteStale",subject:result.id,value:true}] : []),
        ]}),
      });
    }
    return projectCrossLayerStaticCase(result, native?.findings ?? [], projection, crossLayerStaticPolicyEvidence(native));
  });
  return projection.complete(cases, detail.summary.errored ? 2 : detail.summary.failed > 0 ? 1 : 0, "Crosslayer conformance");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function projectSop(report: SOPSuiteReport, options: ReportOptions, location?: ReportLocation) {
  const projection = new Projection("sop");
  const observations: Timing = [{subject: "suite", timestamp: report.ranAt}];
  const cases = report.verdicts.map(verdict => {
    const trials = verdict.runs.map((run): Trial => {
      const measurements: Measurement[] = [];
      for (const grade of run.grades) {
        measurements.push({name: grade.assertionKind, value: grade.measured, threshold: grade.limit, passed: grade.passed,
          ...(grade.judgePosition && {subject: grade.judgePosition})});
        if (grade.reason !== undefined) measurements.push({name: "judgeReason", value: grade.reason,
          ...(grade.judgePosition && {subject: grade.judgePosition})});
      }
      const transcript = isRecord(run.transcript) ? run.transcript : {};
      if (typeof transcript.durationMs === "number") observations.push({subject: verdict.probeId + "/run/" + run.run, durationMs: transcript.durationMs});
      const entries = Array.isArray(transcript.entries) ? transcript.entries : [];
      return {
        status: run[sopStaleRun] ? "failed" : nativeOutcome(run.passed, false, run.error !== undefined), measurements,
        ...(run.error !== undefined && {error: run.error}),
        ...(options.includeTranscripts && {transcript: entries.flatMap((entry: unknown) =>
          isRecord(entry) && (entry.role === "assistant" || entry.role === "user") && typeof entry.content === "string"
            ? [{role: entry.role, content: entry.content}] : [])}),
      };
    });
    return reportCase(verdict.probeId, nativeOutcome(verdict.passed), {
      layer: "sop", trials, measurements: [
        ...(report.replayed ? [{name:"replayed", value:true}] : []),
        ...(verdict.runs.some(run => run[sopStaleRun]) ? [{name:"cassetteStale",value:true,subject:verdict.ruleId}] : []),
        {name: "aggregation", value: verdict.aggregation, subject: verdict.ruleId},
        {name: "passCount", value: verdict.passCount}, {name: "totalRuns", value: verdict.totalRuns},
      ],
    });
  });
  for (const cut of report.cutProbes ?? []) {
    const measurements: Measurement[] = [{name:"ruleId",value:cut.ruleId}];
    for (const position of cut.observedJudgePositions ?? []) measurements.push({name:"observedJudgePosition", value:position});
    cases.push(reportCase(cut.probeId, "errored", {layer:"sop", error:cut.reason, measurements,
      ...(cut.runs && {trials:cut.runs.map(run => ({status:nativeOutcome(run.passed,false,run.error !== undefined)}))})}));
  }
  return {...projection.complete(cases, report.cutProbes ? 2 : report.passed ? 0 : 1, "SOP conformance", undefined,
    projectSopLintFindings(report.lintFindings, projection, location)), ...withTiming(options, observations)};
}

function retainedMeasurements(detail: Record<string, unknown>, keys: string[]): Measurement[] {
  return keys.flatMap((name): Measurement[] => {
    const value = detail[name];
    if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string").map(v => ({name, value:v}));
    return typeof value === "number" || typeof value === "string" || typeof value === "boolean" ? [{name, value}] : [];
  });
}
export function projectHeartbeatCase(
  result: Parameters<typeof projectHeartbeatStaticCase>[0], projection: Projection,
  locate?: Parameters<typeof projectHeartbeatStaticCase>[2],
): ReportCase {
  const item = projectHeartbeatStaticCase(result, projection, locate);
  if (item.evidence.layer !== "heartbeat" || !Array.isArray(result.detail?.runResults)) return item;
  item.evidence.measurements = retainedMeasurements(result.detail, ["runs", "k", "passCount"]);
  item.evidence.trials = result.detail.runResults.filter(isRecord).map(run => ({
    status: nativeOutcome(run.passed === true),
    measurements: retainedMeasurements(run, ["intendedActions", "observedActions", "missingActions", "extraActions", "repeatedActions",
      "onceOnlyItems", "priorActions", "startsWithAck", "withinCharLimit", "ackMaxChars", "ackToken"]),
  }));
  return item;
}
export function projectA2aCase(
  result: Parameters<typeof projectA2aStaticCase>[0], projection: Projection,
  locate?: Parameters<typeof projectA2aStaticCase>[2],
): ReportCase {
  const item = projectA2aStaticCase(result, projection, locate);
  item.evidence.measurements = [...(item.evidence.measurements ?? []),
    ...retainedMeasurements(result.detail ?? {}, ["runs", "k", "passCount", "skillId", "rejectedUnauthorized", "acceptedAuthorized", "controlInverted", "graderRawPassed"])];
  if (result.skipReason) item.evidence.measurements.push({name:"skipReason", value:result.skipReason});
  return item;
}
