import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { canonicalJson } from "../canonical-json.js";
import { countOutcomes, type ReportV1, type Rule } from "./types.js";
import { validateReport } from "./validate.js";

export interface ReportMergeSource {
  /** Direct-child basename in the source report directory. */
  filename: string;
  report: unknown;
}

function compareCodeUnits(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function digest(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function requireReport(value: unknown, description: string): asserts value is ReportV1 {
  const result = validateReport(value);
  if (!result.valid) {
    const diagnostics = result.issues.map(issue => `${issue.path || "/"} ${issue.message}`);
    throw new Error(`${description}: ${diagnostics.join("; ")}`);
  }
}

function sourceReport({ filename, report }: ReportMergeSource) {
  const description = `Report ${JSON.stringify(filename)}`;
  if (report !== null && typeof report === "object" && "schemaVersion" in report && report.schemaVersion !== "1") {
    const version = report.schemaVersion;
    const numericVersion = (typeof version === "string" || typeof version === "number") &&
      /^v?[0-9]{1,3}(?:\.[0-9]{1,3}){0,2}$/.test(String(version));
    const observed = numericVersion ? JSON.stringify(version) : "(unrecognized)";
    throw new Error(`${description}: unsupported schemaVersion ${observed}; expected "1"`);
  }
  requireReport(report, description);
  return { filename, token: digest(filename), report };
}

type Source = ReturnType<typeof sourceReport>;

function unionRules(sources: Source[]): Rule[] {
  const catalog = new Map<string, { rule: Rule; filename: string }>();
  for (const { filename, report } of sources) {
    for (const [index, rule] of report.rules.entries()) {
      const existing = catalog.get(rule.id);
      if (!existing) {
        catalog.set(rule.id, { rule, filename });
      } else if (canonicalJson(existing.rule) !== canonicalJson(rule)) {
        throw new Error(`Conflicting rule metadata at /rules/${index}/id in ${JSON.stringify(existing.filename)} and ${JSON.stringify(filename)}`);
      }
    }
  }
  return [...catalog.keys()].sort(compareCodeUnits).map(id => structuredClone(catalog.get(id)!.rule));
}

function mergeSuites({ token, report }: Source): ReportV1["suites"] {
  return report.suites.map((original, suiteIndex) => {
    const suite = structuredClone(original);
    suite.id = canonicalJson([token, suiteIndex, original.id]);
    suite.cases.forEach((item, caseIndex) => {
      item.id = canonicalJson([token, item.evidence.layer, suiteIndex, caseIndex, item.id]);
    });
    return suite;
  });
}

function nativeExit(report: ReportV1): ReportV1["exitCode"] {
  if (report.exitCode === 2) return 2;
  if (report.exitCode === 1 || !report.ok || report.counts.failed > 0 || report.counts.errored > 0) return 1;
  return 0;
}

/** Merge existing v1 envelopes; projection and filesystem discovery belong to the caller. */
export function mergeReports(inputs: readonly ReportMergeSource[], toolVersion: string): ReportV1 {
  if (inputs.length === 0) throw new Error("No reports to merge");
  const files = new Map<string, ReportMergeSource>();
  for (const input of inputs) {
    if (files.has(input.filename)) throw new Error(`Duplicate report filename ${JSON.stringify(input.filename)}`);
    files.set(input.filename, input);
  }

  const sources = [...files.keys()].sort(compareCodeUnits).map(name => sourceReport(files.get(name)!));
  const counts = countOutcomes([]);
  let exitCode: ReportV1["exitCode"] = 0;
  for (const { report } of sources) {
    for (const key of ["total", "passed", "failed", "skipped", "errored"] as const) counts[key] += report.counts[key];
    const status = nativeExit(report);
    if (status > exitCode) exitCode = status;
  }
  const result: ReportV1 = {
    schemaVersion: "1",
    command: "report merge",
    toolName: (createRequire(import.meta.url)("../../../package.json") as { name: string }).name,
    toolVersion,
    inputId: "merge:" + digest(canonicalJson(sources.map(source => source.token))),
    ok: exitCode === 0,
    summary: `${counts.total} cases: ${counts.passed} passed, ${counts.failed} failed, ${counts.skipped} skipped, ${counts.errored} errored (exit ${exitCode})`,
    exitCode,
    counts,
    rules: unionRules(sources),
    suites: sources.flatMap(mergeSuites),
  };
  if (result.suites.length > 0 && result.suites.every(suite => suite.waivedFindings !== undefined)) {
    result.waivedFindings = result.suites.reduce((sum, suite) => sum + suite.waivedFindings!, 0);
  }
  if (sources.every(({ report }) => report.nondeterministic !== undefined)) {
    result.nondeterministic = {
      observations: sources.flatMap(({ report, token }) => report.nondeterministic!.observations.map(observation => ({
        ...observation, subject: canonicalJson([token, observation.subject]),
      }))),
    };
  }
  requireReport(result, "Merged report");
  return result;
}
