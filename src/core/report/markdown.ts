import { createHash } from "node:crypto";
import { canonicalJson } from "../canonical-json.js";
import {
  field, indentLines, literal, renderFinding, renderLocation, renderMeasurement, renderRunGroup, renderTrial,
} from "./markdown/parts.js";
import type { Counts, Finding, Outcome, ReportCase, ReportEvidence, ReportSuite, ReportV1, Rule, SurvivalEvidence } from "./types.js";

type MarkdownIdentity = Pick<ReportV1, "schemaVersion" | "command" | "inputId">;

const heading = "# Conformance report";
const footer = /\n\nReport artifact: ([a-f0-9]{64}) ([a-f0-9]{64})\n$/u;
const casePriority: Record<Outcome, number> = { errored: 0, failed: 1, passed: 2, skipped: 3 };

function hash(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function identityDigest({ schemaVersion, command, inputId }: MarkdownIdentity): string {
  return hash(canonicalJson([schemaVersion, command, inputId]));
}

/** Recognize an intact Markdown artifact of the requested identity from its persisted bytes. */
export function hasMarkdownIdentity(bytes: Uint8Array, identity: MarkdownIdentity): boolean {
  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return false;
  }
  if (!source.startsWith(heading + "\n") || source.includes("\r")) return false;
  const match = footer.exec(source);
  if (!match || match.index + match[0].length !== source.length || match[1] !== identityDigest(identity)) return false;

  // The footer is entirely ASCII; its string length is also its byte length.
  return hash(bytes.subarray(0, bytes.length - match[0].length)) === match[2];
}

function renderCounts(counts: Counts): string[] {
  return [
    ...field("Passed", counts.passed),
    ...field("Failed", counts.failed),
    ...field("Skipped", counts.skipped),
    ...field("Errored", counts.errored),
    ...field("Total", counts.total),
  ];
}

function renderSurvival(survival: SurvivalEvidence): string[] {
  const precedence = survival.precedenceObservation;
  return [
    ...field("Rule survival", survival.verdict),
    ...indentLines([
      ...field("Rule", survival.rule),
      ...field("Probe", survival.probe),
      ...field("Baseline runs", survival.baselineRuns),
      ...field("Composed runs", survival.composedRuns),
      ...field("Configured pass threshold", survival.passThreshold),
      ...field("Grading class", survival.gradingClass),
      ...field("Discrimination control", survival.isDiscriminationControl),
      ...field("Adversarial probe", survival.adversarialProbe),
      ...field("Pass k", survival.passK),
      ...field("Adversarial attributed to SOP", survival.adversarialAttributedToSop),
      ...field("Declared winner", precedence?.declaredWinner),
      ...field("Consistent", precedence?.consistent),
      ...field("Precedence summary", precedence?.summary),
    ]),
  ];
}

function renderSpecificEvidence(evidence: ReportEvidence): string[] {
  switch (evidence.layer) {
    case "behave":
    case "skills":
      return evidence.runGroups?.flatMap(renderRunGroup) ?? [];
    case "crosslayer":
      return [
        ...(evidence.survival === undefined ? [] : renderSurvival(evidence.survival)),
        ...(evidence.runGroups?.flatMap(renderRunGroup) ?? []),
      ];
    case "a2a":
    case "heartbeat":
    case "sop":
    case "tools":
    case "memory-utilization":
      return evidence.trials?.flatMap((trial, index) => renderTrial(trial, index + 1)) ?? [];
    case "rfc1":
    case "cts":
    case "memory":
    case "skprofile":
    case "claude-subagent":
    case "cursor-rules":
    case "rule-pack":
      return [];
    default: {
      const unhandled: never = evidence;
      return unhandled;
    }
  }
}

function renderCase(item: ReportCase, suitePosition: number, casePosition: number): string[] {
  const { id, status, counts, location, evidence } = item;
  return [
    "",
    `### Case ${suitePosition}.${casePosition}: ${literal(id)} (${literal(status)})`,
    "",
    ...renderCounts(counts),
    ...renderLocation(location),
    ...field("Evidence layer", evidence.layer),
    ...renderLocation(evidence.location),
    ...field("Error", evidence.error),
    ...(evidence.measurements ?? []).flatMap((measurement) => renderMeasurement(measurement)),
    ...renderSpecificEvidence(evidence),
  ];
}

function compareCases(left: ReportCase, right: ReportCase): number {
  return casePriority[left.status] - casePriority[right.status] ||
    (left.id < right.id ? -1 : Number(left.id > right.id));
}

function renderSuite(suite: ReportSuite, index: number): string[] {
  const suitePosition = index + 1;
  const cases = suite.cases.map((item, caseIndex) => ({ item, position: caseIndex + 1 }));
  cases.sort((left, right) => compareCases(left.item, right.item));
  return [
    "",
    `## Suite ${suitePosition}: ${literal(suite.id)}`,
    "",
    ...renderCounts(suite.counts),
    ...renderLocation(suite.location),
    ...cases.flatMap(({ item, position }) => renderCase(item, suitePosition, position)),
  ];
}

interface OwnedFinding {
  owner: string;
  finding: Finding;
}

function groupFindings(suites: readonly ReportSuite[]): Map<string, OwnedFinding[]> {
  const grouped = new Map<string, OwnedFinding[]>();
  function add(owner: string, findings: readonly Finding[] = []): void {
    for (const finding of findings) {
      let entries = grouped.get(finding.ruleId);
      if (entries === undefined) {
        entries = [];
        grouped.set(finding.ruleId, entries);
      }
      entries.push({ owner, finding });
    }
  }

  for (const [suiteIndex, suite] of suites.entries()) {
    const suiteOwner = `Suite ${suiteIndex + 1}`;
    add(suiteOwner, suite.findings);
    for (const [caseIndex, item] of suite.cases.entries()) {
      const caseOwner = `${suiteOwner} / Case ${caseIndex + 1}`;
      const evidence = item.evidence;
      add(caseOwner, evidence.findings);
      if ("trials" in evidence) {
        evidence.trials?.forEach((trial, index) => add(`${caseOwner} / Trial ${index + 1}`, trial.findings));
      }
      if ("runGroups" in evidence) {
        for (const group of evidence.runGroups ?? []) {
          if (group.kind === "observed") {
            group.runs.forEach((trial, index) => add(
              `${caseOwner} / Group ${group.label} / Trial ${index + 1}`, trial.findings
            ));
          }
        }
      }
    }
  }
  return grouped;
}

function renderRule(rule: Rule, findings: readonly OwnedFinding[] = []): string[] {
  return [
    "",
    `### Rule: ${literal(rule.name)}`,
    "",
    ...field("Rule ID", rule.id),
    ...field("Layer", rule.layer),
    ...field("Description", rule.shortDescription),
    ...field("Default level", rule.defaultLevel),
    ...field("Help", rule.helpUri),
    ...renderLocation(rule.location),
    ...findings.flatMap(({ owner, finding }) => [
      ...field("Finding owner", owner),
      ...indentLines(renderFinding(finding)),
    ]),
  ];
}

function renderTiming(timing: ReportV1["nondeterministic"]): string[] {
  if (timing === undefined) return [];
  return [
    "",
    "## Timing",
    "",
    ...timing.observations.flatMap(({ subject, durationMs, timestamp, hostname }) => [
      ...field("Subject", subject),
      ...indentLines([
        ...field("Timestamp", timestamp),
        ...field("Duration (ms)", durationMs),
        ...field("Host", hostname),
      ]),
    ]),
  ];
}

/** Render one validated, privacy-projected envelope without I/O or ambient inputs. */
export function renderMarkdown(report: ReportV1): string {
  const findings = groupFindings(report.suites);
  const succeeded = report.exitCode === 0 && report.ok && report.counts.failed === 0 && report.counts.errored === 0;
  const verdict = report.exitCode === 2 ? "ERROR" : succeeded ? "PASS" : "FAIL";
  const body = [
    heading,
    "",
    `**Verdict: ${verdict}** (exit ${literal(report.exitCode)})`,
    "",
    ...renderCounts(report.counts),
    "",
    "## Report",
    "",
    ...field("Summary", report.summary),
    ...field("Schema version", report.schemaVersion),
    ...field("Tool version", report.toolVersion),
    ...field("Command", report.command),
    ...field("Input", report.inputId),
    ...field("Rubric", report.rubricDocPath),
    ...renderLocation(report.location),
    ...report.suites.flatMap((suite, index) => renderSuite(suite, index)),
    ...(report.rules.length === 0 ? [] : [
      "", "## Rules and findings",
      ...report.rules.flatMap((rule) => renderRule(rule, findings.get(rule.id))),
    ]),
    ...renderTiming(report.nondeterministic),
  ].join("\n");
  return `${body}\n\nReport artifact: ${identityDigest(report)} ${hash(body)}\n`;
}
