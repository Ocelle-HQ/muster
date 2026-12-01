import { createRequire } from "node:module";
import { Ajv, type AnySchema, type ValidateFunction } from "ajv";
import { countOutcomes, type Counts, type Finding, type Outcome, type ReportV1, type Trial } from "./types.js";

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

  const ruleIds = new Set<string>();
  value.rules.forEach((rule, index) => {
    if (ruleIds.has(rule.id)) issue(`/rules/${index}/id`, "duplicate rule ID");
    ruleIds.add(rule.id);
  });

  function checkFindings(findings: Finding[] | undefined, path: string) {
    findings?.forEach((finding, index) => {
      if (!ruleIds.has(finding.ruleId)) issue(`${path}/${index}/ruleId`, "unregistered rule ID");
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
    const population = suite.cases.map(item => item.status);
    checkCounts(suite.counts, population, `${path}/counts`);
    for (const status of population) all.push(status);

    suite.cases.forEach((item, caseIndex) => {
      const casePath = `${path}/cases/${caseIndex}`;
      checkCounts(item.counts, [item.status], `${casePath}/counts`);
      const evidence = item.evidence;
      const ep = `${casePath}/evidence`;
      checkFindings(evidence.findings, `${ep}/findings`);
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
  return { valid: issues.length === 0, issues };
}
