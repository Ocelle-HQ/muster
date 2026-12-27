import { createHash } from "node:crypto";
import { canonicalJson } from "../../canonical-json.js";
import type { Counts, Finding, ReportCase, ReportSuite, ReportV1, RunGroup, Trial } from "../types.js";

type JUnitIdentity = Pick<ReportV1, "schemaVersion" | "command" | "inputId">;

const declaration = '<?xml version="1.0" encoding="UTF-8"?>\n';
const marker = /^<!-- muster-junit-v1 ([a-f0-9]{64}) ([a-f0-9]{64}) -->\n/u;
const entities: Readonly<Record<string, string>> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;", "\r": "&#xD;",
};

function sha256(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function identityDigest({ schemaVersion, command, inputId }: JUnitIdentity): string {
  return sha256(canonicalJson(["muster-junit-v1", schemaVersion, command, inputId]));
}

/** Verify the renderer-owned identity and exact UTF-8 body before replacing a layer artifact. */
export function hasJUnitIdentity(bytes: Uint8Array, identity: JUnitIdentity): boolean {
  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return false;
  }
  if (!source.startsWith(declaration)) return false;
  const match = marker.exec(source.slice(declaration.length));
  if (!match || match[1] !== identityDigest(identity)) return false;

  // The declaration and marker are ASCII, so their string lengths are their byte lengths.
  return sha256(bytes.subarray(declaration.length + match[0].length)) === match[2];
}

function validXmlCodePoint(code: number): boolean {
  return code === 0x9 || code === 0xa || code === 0xd ||
    (code >= 0x20 && code <= 0xd7ff) ||
    (code >= 0xe000 && code <= 0xfffd) ||
    (code >= 0x10000 && code <= 0x10ffff);
}

function escapeXml(value: string, attribute = false): string {
  let escaped = "";
  for (const character of value) {
    if (!validXmlCodePoint(character.codePointAt(0)!)) {
      escaped += "�";
    } else if (attribute && character === "\t") {
      escaped += "&#x9;";
    } else if (attribute && character === "\n") {
      escaped += "&#xA;";
    } else {
      escaped += entities[character] ?? character;
    }
  }
  return escaped;
}

function attr(name: string, value: string | number | boolean): string {
  return ` ${name}="${escapeXml(String(value), true)}"`;
}

function countAttributes({ total, failed, errored, skipped }: Counts): string {
  return ` tests="${total}" failures="${failed}" errors="${errored}" skipped="${skipped}"`;
}

function element(indent: string, name: string, lines: readonly string[]): string {
  if (!lines.length) return `${indent}<${name}/>\n`;
  return `${indent}<${name}>${escapeXml(lines.join("\n"))}</${name}>\n`;
}

function findingText({ level, ruleId, message, contradiction }: Finding): string {
  const title = `${level} [${ruleId}]: ${message}`;
  if (!contradiction) return title;
  const clauseA = contradiction.clauseA === "" ? "Clause A:" : `Clause A: ${contradiction.clauseA}`;
  const clauseB = contradiction.clauseB === "" ? "Clause B:" : `Clause B: ${contradiction.clauseB}`;
  return [title, clauseA, clauseB].join("\n");
}

interface CaseText {
  verdict: string[];
  diagnostics: string[];
}

function appendFindings(
  text: CaseText, findings: readonly Finding[], toVerdict: boolean, keepTrialContext = false
): void {
  for (const finding of findings) {
    const line = findingText(finding);
    if (toVerdict && finding.level === "error") {
      text.verdict.push(line);
      if (!keepTrialContext) continue;
    }
    text.diagnostics.push(line);
  }
}

function appendTrials(text: CaseText, trials: readonly Trial[], toVerdict: boolean): void {
  for (const [index, trial] of trials.entries()) {
    text.diagnostics.push(`Run ${index + 1}: ${trial.status}`);
    if (trial.error !== undefined) text.diagnostics.push(`Error: ${trial.error}`);
    appendFindings(text, trial.findings ?? [], toVerdict, true);
    for (const turn of trial.transcript ?? []) {
      text.diagnostics.push(`${turn.role}: ${turn.content}`);
    }
  }
}

function appendGroup(text: CaseText, group: RunGroup, toVerdict: boolean): void {
  text.diagnostics.push(`Group ${group.label}: ${group.kind}`);
  if (group.kind === "unavailable") return;
  if (group.passRate !== undefined) text.diagnostics.push(`Pass rate: ${group.passRate}`);
  if (group.threshold !== undefined) text.diagnostics.push(`Threshold: ${group.threshold.value}`);
  if (group.kind === "observed") appendTrials(text, group.runs, toVerdict);
}

function renderCase({ id, status, evidence }: ReportCase): string {
  const text: CaseText = { verdict: [], diagnostics: [] };
  const toVerdict = status === "failed" || status === "errored";
  if (evidence.error !== undefined) {
    const target = toVerdict ? text.verdict : text.diagnostics;
    target.push(`Error: ${evidence.error}`);
  }
  appendFindings(text, evidence.findings ?? [], toVerdict);
  if ("trials" in evidence) appendTrials(text, evidence.trials ?? [], toVerdict);
  if ("runGroups" in evidence) {
    for (const group of evidence.runGroups ?? []) appendGroup(text, group, toVerdict);
  }

  let xml = `    <testcase${attr("name", id)}${attr("classname", `muster.${evidence.layer}`)}>\n`;
  if (status === "failed") xml += element("      ", "failure", text.verdict);
  if (status === "errored") xml += element("      ", "error", text.verdict);
  if (status === "skipped") xml += element("      ", "skipped", []);
  if (text.diagnostics.length) xml += element("      ", "system-out", text.diagnostics);
  return xml + "    </testcase>\n";
}

function suiteProperties(suite: ReportSuite): string {
  const properties: string[] = [];
  for (const [index, { evidence }] of suite.cases.entries()) {
    if (!("runGroups" in evidence)) continue;
    for (const group of evidence.runGroups ?? []) {
      if (group.kind === "unavailable") continue;
      const name = `muster.case.${index + 1}.group.${group.label}`;
      if (group.passRate !== undefined) {
        properties.push(`      <property${attr("name", name + ".passRate")}${attr("value", group.passRate)}/>\n`);
      }
      if (group.threshold !== undefined) {
        properties.push(`      <property${attr("name", name + ".threshold")}${attr("value", group.threshold.value)}/>\n`);
      }
    }
  }
  return properties.length ? `    <properties>\n${properties.join("")}    </properties>\n` : "";
}

function seconds(durationMs: number): string {
  // Shift the shortest decimal for the supplied milliseconds by three places.
  const [coefficient = "0", power = "0"] = String(durationMs).split("e");
  const [whole = "0", fraction = ""] = coefficient.split(".");
  const digits = whole + fraction;
  const point = whole.length + Number(power) - 3;
  const decimal = point <= 0 ? `0.${"0".repeat(-point)}${digits}`
    : point >= digits.length ? `${digits}${"0".repeat(point - digits.length)}`
      : `${digits.slice(0, point)}.${digits.slice(point)}`;
  const separator = decimal.indexOf(".");
  const integerEnd = separator === -1 ? decimal.length : separator;
  let start = 0;
  while (start + 1 < integerEnd && decimal[start] === "0") start++;
  if (separator === -1) return decimal.slice(start);

  let end = decimal.length;
  while (end > separator + 1 && decimal[end - 1] === "0") end--;
  return decimal.slice(start, end === separator + 1 ? separator : end);
}

function suiteTiming(report: ReportV1, id: string): string {
  if (!report.nondeterministic) return "";

  const uniqueId = report.suites.filter(suite => suite.id === id).length === 1;
  const reservedSubject = report.command !== "report merge" && report.suites.length === 1;
  const timing = report.nondeterministic.observations.filter(({ subject }) =>
    (uniqueId && subject === id) || (reservedSubject && subject === "suite"));
  const [observation] = timing;
  if (timing.length !== 1 || !observation) return "";
  const { timestamp, durationMs } = observation;
  let attributes = "";
  if (timestamp !== undefined) attributes += attr("timestamp", timestamp);
  if (durationMs !== undefined) attributes += attr("time", seconds(durationMs));
  return attributes;
}

function renderSuite(report: ReportV1, suite: ReportSuite): string {
  let xml = `  <testsuite${attr("name", suite.id)}${countAttributes(suite.counts)}${suiteTiming(report, suite.id)}>\n`;
  xml += suiteProperties(suite);
  for (const item of suite.cases) xml += renderCase(item);
  if (suite.findings?.length) {
    xml += element("    ", "system-out", suite.findings.map(findingText));
  }
  return xml + "  </testsuite>\n";
}

/** Project a v1 report to deterministic JUnit XML under the One Case, Text Evidence rule. */
export function renderJUnit(report: ReportV1): string {
  let body = `<testsuites${attr("name", report.command)}${countAttributes(report.counts)}>\n`;
  for (const suite of report.suites) body += renderSuite(report, suite);
  body += "</testsuites>\n";
  return `${declaration}<!-- muster-junit-v1 ${identityDigest(report)} ${sha256(body)} -->\n${body}`;
}
