import type { Finding, Measurement, ReportLocation, RunGroup, Trial } from "../types.js";

type Scalar = string | number | boolean;

const lineBreaks = /\r\n|[\r\n\u2028\u2029]/gu;
// Encode punctuation rather than backslash-escaping it: GFM's bare URL and
// email recognition can start in ordinary text without any link delimiters.
const punctuation = /[!-\/:-@\[-`{-~]/gu;
const controls = /[\u0000-\u001f\u007f-\u009f]/gu;

/** One inline value; only callers supply Markdown structure. */
export function literal(value: Scalar): string {
  return String(value)
    .replace(lineBreaks, "[line break]")
    .replace(controls, (character) => {
      const code = character.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0");
      return `[U+${code}]`;
    })
    .replace(punctuation, (character) => `&#${character.charCodeAt(0)};`);
}

/** Each item is one LF-free source line. Blank list separators stay blank. */
export function indentLines(lines: readonly string[]): string[] {
  return lines.map((line) => line === "" ? "" : `  ${line}`);
}

export function field(label: string, value: Scalar | undefined): string[] {
  if (value === undefined) return [];
  const [first, ...rest] = String(value).split(lineBreaks);
  const suffix = (line: string) => line === "" ? "" : ` ${literal(line)}`;
  return [
    `- ${literal(label)}:${suffix(first)}`,
    ...rest.map((line) => `  - Continuation:${suffix(line)}`),
  ];
}

function relativeUri(uri: string | undefined): string | undefined {
  if (uri === undefined || uri.trim() === "") return undefined;
  if (/^(?:[/\\]|[a-z][a-z\d+.-]*:)/iu.test(uri.trimStart())) return undefined;
  try {
    const decoded = decodeURIComponent(uri).trimStart();
    if (/^(?:[/\\]|[a-z][a-z\d+.-]*:)/iu.test(decoded)) return undefined;
  } catch {
    // A literal percent in a relative source path is also valid display text.
  }
  return uri;
}

export function renderLocation(location: ReportLocation | undefined): string[] {
  if (location === undefined) return [];
  const { uri, uriBaseId, logicalPath, region } = location;
  const file = relativeUri(uri);
  return [
    ...field("File", file),
    ...field("URI base", uriBaseId),
    ...field("Logical path", logicalPath),
    ...field("Start line", region?.startLine),
    ...field("Start column", region?.startColumn),
    ...field("End line", region?.endLine),
    ...field("End column", region?.endColumn),
  ];
}

export function renderMeasurement(measurement: Measurement, label = "Measurement"): string[] {
  const { name, value, unit, threshold, passed, subject, location } = measurement;
  return [
    ...field(label, name),
    ...indentLines([
      ...field("Value", value),
      ...field("Unit", unit),
      ...field("Threshold", threshold),
      ...field("Passed", passed),
      ...field("Subject", subject),
      ...renderLocation(location),
    ]),
  ];
}

function renderContradiction(contradiction: NonNullable<Finding["contradiction"]>): string[] {
  return [
    ...field("Contradiction", contradiction.type),
    ...indentLines([
      ...field("Layers", contradiction.layers.join(", ")),
      ...field("Clause A", contradiction.clauseA),
      ...field("Clause B", contradiction.clauseB),
      ...field("Winner", contradiction.winner),
      ...field("Citation", contradiction.citedSource),
    ]),
  ];
}

export function renderFinding(finding: Finding): string[] {
  const { ruleId, level, nativeSeverity, fingerprint, message, location, contradiction } = finding;
  return [
    ...field("Finding", level),
    ...indentLines([
      ...field("Rule", ruleId),
      ...field("Native severity", nativeSeverity),
      ...field("Fingerprint", fingerprint),
      ...field("Message", message),
      ...renderLocation(location),
      ...(contradiction === undefined ? [] : renderContradiction(contradiction)),
    ]),
  ];
}

function renderTranscript(turns: NonNullable<Trial["transcript"]>): string[] {
  return [
    "",
    "<details>",
    "<summary>Transcript</summary>",
    "",
    ...turns.flatMap(({ role, content }) => field(role, content)),
    "",
    "</details>",
    "",
  ];
}

/** Findings stay with their rule catalog entry; the envelope supplies their owner context. */
export function renderTrial(trial: Trial, position: number): string[] {
  return [
    ...field(`Trial ${position}`, trial.status),
    ...indentLines([
      ...renderLocation(trial.location),
      ...field("Error", trial.error),
      ...(trial.measurements ?? []).flatMap((measurement) => renderMeasurement(measurement)),
      ...(trial.transcript === undefined ? [] : renderTranscript(trial.transcript)),
    ]),
  ];
}

export function renderRunGroup(group: RunGroup): string[] {
  const lines = [
    `- Group: ${literal(group.label)} (${literal(group.kind)})`,
    ...indentLines(renderLocation(group.location)),
  ];
  if (group.kind === "unavailable") return lines;

  return [
    ...lines,
    ...indentLines([
      ...field("Pass rate", group.passRate),
      ...(group.threshold === undefined ? [] : renderMeasurement(group.threshold, "Applied threshold")),
      ...(group.kind === "aggregate"
        ? group.measurements.flatMap((measurement) => renderMeasurement(measurement))
        : group.runs.flatMap((trial, index) => renderTrial(trial, index + 1))),
    ]),
  ];
}
