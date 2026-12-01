import { createRequire } from "node:module";
import { Ajv, type AnySchema, type ValidateFunction } from "ajv";
import { canonicalJson } from "../canonical-json.js";
import {
  countOutcomes, type Counts, type Finding, type Outcome, type ReportLayer, type ReportSuite, type ReportV1, type Trial,
} from "./types.js";

/** Source and emitted modules are both three directories below the package root. */
export function loadReportSchema(): AnySchema {
  return createRequire(import.meta.url)("../../../schemas/report-v1.json");
}

let structuralValidator: ValidateFunction<ReportV1> | undefined;

export interface ValidationIssue {
  stage: "structure" | "semantics";
  /** RFC 6901 instance pointer; an empty pointer denotes the report root. */
  path: string;
  message: string;
}
export interface ReportValidation {
  valid: boolean;
  issues: ValidationIssue[];
}

type Issue = (path: string, message: string) => void;

function compareCodeUnits(left: string, right: string): number {
  if (left < right) return -1;
  return Number(left > right);
}

function checkBinding(suite: ReportSuite, path: string, ruleLayers: ReadonlyMap<string, ReportLayer>, issue: Issue): void {
  const rulePackFindings = new Set(suite.cases.flatMap(item =>
    item.evidence.layer === "rule-pack" ? (item.evidence.findings ?? []).map(finding => finding.ruleId) : []));
  const { binding } = suite;
  if (!binding) {
    if (rulePackFindings.size) issue(path, "rule-pack findings require an originating revision binding");
    return;
  }

  binding.artifacts.forEach((artifact, i, artifacts) => {
    const row = `${path}/artifacts/${i}`;
    if (/^(?:[/\\]|[a-z]:|file:|[a-z][a-z0-9+.-]*:\/\/)/iu.test(artifact.id)) {
      issue(`${row}/id`, "expected a portable artifact identity");
    }
    const previous = artifacts[i - 1];
    if (previous && (compareCodeUnits(previous.role, artifact.role) ||
      compareCodeUnits(previous.id, artifact.id) || compareCodeUnits(previous.sha256, artifact.sha256)) >= 0) {
      issue(row, "expected unique artifact triples ordered by role, ID and digest");
    }
  });

  binding.executions?.forEach((execution, i, executions) => {
    const row = `${path}/executions/${i}`;
    if (execution.caseIndex >= suite.cases.length) issue(`${row}/caseIndex`, "case index outside its suite");
    if (binding.method && execution.method !== binding.method) {
      issue(`${row}/method`, "execution method differs from the suite method");
    }
    const previous = executions[i - 1];
    if (previous && (previous.caseIndex - execution.caseIndex || compareCodeUnits(previous.method, execution.method)) >= 0) {
      issue(row, "expected unique execution pairs ordered by case index and method");
    }
    execution.models?.forEach((model, j, models) => {
      const earlier = models[j - 1];
      if (earlier && (compareCodeUnits(earlier.role, model.role) ||
        compareCodeUnits(canonicalJson(earlier), canonicalJson(model))) >= 0) {
        issue(`${row}/models/${j}`, "expected unique model observations ordered by role and canonical value");
      }
    });
  });

  binding.ruleRevisions?.forEach(({ ruleId, rulePackSha256 }, i, revisions) => {
    const row = `${path}/ruleRevisions/${i}/ruleId`;
    if (!ruleLayers.has(ruleId)) issue(row, "unregistered rule ID");
    if (rulePackSha256 !== undefined) {
      if (ruleLayers.get(ruleId) !== "rule-pack") issue(row, "expected a rule-pack catalog rule");
      if (!rulePackFindings.delete(ruleId)) issue(row, "rule-pack revision is outside its finding's suite");
      if (!binding.artifacts.some(artifact => artifact.role === "rule-pack" && artifact.sha256 === rulePackSha256)) {
        issue(`${path}/ruleRevisions/${i}/rulePackSha256`, "expected a consumed rule-pack artifact digest");
      }
    }
    const previous = revisions[i - 1];
    if (previous && compareCodeUnits(previous.ruleId, ruleId) >= 0) {
      issue(row, "expected unique rule revisions ordered by rule ID");
    }
  });
  if (rulePackFindings.size) issue(`${path}/ruleRevisions`, "every rule-pack finding requires an originating revision");
}

function checkWaivedFindings(report: ReportV1, issue: Issue): void {
  const complete = report.suites.every(suite => suite.waivedFindings !== undefined);
  const sum = report.suites.reduce((total, suite) => total + (suite.waivedFindings ?? 0), 0);
  if (!complete && report.waivedFindings !== undefined) {
    issue("/waivedFindings", "aggregate requires waived finding counts on all suites");
  } else if (complete && (report.suites.length > 0 || report.waivedFindings !== undefined) &&
    report.waivedFindings !== sum) {
    issue("/waivedFindings", `expected ${sum} waived findings from suites`);
  }
}

function validCalendarDate(date: string): boolean {
  const parsed = new Date(date + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function validateReport(value: unknown): ReportValidation {
  const matchesShape: ValidateFunction<ReportV1> = structuralValidator ??= new Ajv({ allErrors: true })
    .compile<ReportV1>(loadReportSchema());
  if (!matchesShape(value)) {
    return {
      valid: false,
      issues: (matchesShape.errors ?? []).map(error => ({
        stage: "structure", path: error.instancePath, message: error.message ?? error.keyword,
      })),
    };
  }

  const issues: ValidationIssue[] = [];
  function issue(path: string, message: string) {
    issues.push({ stage: "semantics", path, message });
  }

  const ruleLayers = new Map<string, ReportLayer>();
  value.rules.forEach((rule, index) => {
    if (ruleLayers.has(rule.id)) issue(`/rules/${index}/id`, "duplicate rule ID");
    ruleLayers.set(rule.id, rule.layer);
  });

  function checkFindings(findings: Finding[] | undefined, path: string, layer?: ReportLayer) {
    findings?.forEach((finding, index) => {
      const ruleLayer = ruleLayers.get(finding.ruleId);
      if (ruleLayer === undefined) issue(`${path}/${index}/ruleId`, "unregistered rule ID");
      else if ((layer === "rule-pack") !== (ruleLayer === "rule-pack")) {
        issue(`${path}/${index}/ruleId`, "expected a catalog rule from the matching rule-pack layer");
      }
      if (finding.suppression && !validCalendarDate(finding.suppression.expires)) {
        issue(`${path}/${index}/suppression/expires`, "expected an ISO calendar date");
      }
    });
  }

  function checkTrials(trials: Trial[], path: string) {
    trials.forEach((trial, index) => checkFindings(trial.findings, `${path}/${index}/findings`));
  }

  function checkCounts(counts: Counts, population: Outcome[], path: string) {
    const expected = countOutcomes(population);
    for (const key of ["total", "passed", "failed", "skipped", "errored"] as const) {
      if (counts[key] !== expected[key]) issue(`${path}/${key}`, `expected ${expected[key]} ${key} cases`);
    }
  }

  const all: Outcome[] = [];
  value.suites.forEach((suite, suiteIndex) => {
    const path = `/suites/${suiteIndex}`;
    checkFindings(suite.findings, `${path}/findings`);
    checkBinding(suite, `${path}/binding`, ruleLayers, issue);
    const population = suite.cases.map(item => item.status);
    checkCounts(suite.counts, population, `${path}/counts`);
    for (const status of population) all.push(status);

    suite.cases.forEach((item, caseIndex) => {
      const casePath = `${path}/cases/${caseIndex}`;
      checkCounts(item.counts, [item.status], `${casePath}/counts`);
      const evidence = item.evidence;
      const ep = `${casePath}/evidence`;
      checkFindings(evidence.findings, `${ep}/findings`, evidence.layer);
      if ("trials" in evidence && evidence.trials) checkTrials(evidence.trials, `${ep}/trials`);
      if ("runGroups" in evidence && evidence.runGroups) {
        const groups = evidence.runGroups;
        const labels = groups.map(group => group.label);
        const required = evidence.layer === "crosslayer"
          ? ["baseline", "composed", "adversarial"] : ["composed"];
        if (required.length !== labels.length || required.some((label, i) => label !== labels[i])) {
          issue(`${ep}/runGroups`, `expected labels in order: ${required.join(", ")}`);
        }
        groups.forEach((group, i) => {
          if (group.kind === "observed") checkTrials(group.runs, `${ep}/runGroups/${i}/runs`);
          if (group.kind === "aggregate" && evidence.layer !== "skills") {
            issue(`${ep}/runGroups/${i}/kind`, "aggregate groups are reserved for skills");
          }
        });
      }
    });
  });
  checkCounts(value.counts, all, "/counts");
  checkWaivedFindings(value, issue);
  return { valid: issues.length === 0, issues };
}
