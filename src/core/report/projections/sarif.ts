import { createHash } from "node:crypto";
import { canonicalJson } from "../../canonical-json.js";
import type { ExecutionMethod, Finding, ReportCase, ReportLayer, ReportLocation, ReportSuite, ReportV1, Rule } from "../types.js";

type Identity = Pick<ReportV1, "schemaVersion" | "command" | "inputId">;
const schema = "https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json";
const passiveLayers = new Set<ReportLayer>(["rfc1", "skprofile", "claude-subagent", "cursor-rules", "rule-pack"]);
const reportContextLayers = new Set<ReportLayer>(["tools", "a2a", "sop", "skprofile", "rfc1"]);
const excludedLayers = new Set<ReportLayer>(["behave", "memory-utilization", "crosslayer"]);

// A Tools case can grade selection and lint the descriptor in one invocation.
// These are the native lint, drift, MCP shape and pin-difference findings.
const staticToolsRuleIds = new Set([
  "tools/missing-required-section", "tools/duplicate-tool-name", "tools/empty-description",
  "tools/documented-but-missing", "tools/present-but-undocumented", "tools/schema-mismatch",
  "tools/mcp-tool-shape", "tools/mcp-tool-name", "tools/mcp-tool-name-duplicate",
  "tools/mcp-tool-description", "tools/mcp-input-schema", "tools/mcp-output-schema",
  "tools/mcp-pin-empty-name", "tools/mcp-pin-tool-added", "tools/mcp-pin-tool-removed",
  "tools/mcp-pin-description-changed", "tools/mcp-pin-input-schema-changed",
]);

function hash(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function identityKey(report: Identity): string {
  return hash(canonicalJson(["muster-sarif-v1", report.schemaVersion, report.command, report.inputId]));
}

function artifactUri(location: ReportLocation | undefined): string | undefined {
  const path = location?.uri;
  if (!path || /[\uD800-\uDFFF]/u.test(path) || (location.uriBaseId && location.uriBaseId !== "projectRoot") ||
      /^[a-z][a-z0-9+.-]*:/iu.test(path) || /[\\\u0000-\u001f]/u.test(path)) return undefined;
  const segments = path.split("/");
  if (segments.some(part => part === "" || part === "." || part === "..")) return undefined;
  return segments.map(encodeURIComponent).join("/");
}

function findingLocation(finding: Finding, fallback?: ReportLocation) {
  const primary = finding.location;
  const source = primary?.uri ? primary : fallback;
  const uri = artifactUri(source);
  const line = primary?.uri && uri && primary.region?.startLine;
  const logical = primary?.logicalPath;
  if (!uri && !logical) return undefined;
  return {
    ...(uri && {physicalLocation: {artifactLocation: {uri},
      ...(typeof line === "number" && Number.isSafeInteger(line) && line > 0 && {region: {startLine:line}})}}),
    ...(logical && {logicalLocations: [{fullyQualifiedName:logical}]}),
  };
}

function result(finding: Finding, fallback?: ReportLocation, caseId?: string) {
  const location = findingLocation(finding, fallback);
  const suppression = finding.suppression;
  return {
    ruleId: finding.ruleId, level: finding.level, message: {text:finding.message},
    partialFingerprints: {"musterFinding/v1":finding.fingerprint},
    ...(location && {locations:[location]}),
    ...(finding.baselineState && {baselineState:finding.baselineState}),
    ...(suppression && {suppressions:[{kind:"external", justification:suppression.reason,
      properties:{owner:suppression.owner,expires:suppression.expires}}]}),
    properties: {...(caseId !== undefined && {caseId}),
      ...(finding.nativeSeverity !== undefined && {nativeSeverity:finding.nativeSeverity})},
  };
}

function graded(item: ReportCase): boolean {
  const evidence = item.evidence;
  return "trials" in evidence || "runGroups" in evidence || "survival" in evidence ||
    excludedLayers.has(evidence.layer) || evidence.layer === "sop";
}

/** Historical envelopes predate observed methods. Recognize affirmative passive evidence only. */
function historicalStatic(item: ReportCase): boolean {
  const {layer, measurements} = item.evidence;
  if (passiveLayers.has(layer) || layer === "cts") return true;
  if (layer === "heartbeat") return measurements?.some(m => m.name === "itemCount" || m.name === "intervalMinutes") ?? false;
  if (layer === "a2a") return measurements?.some(m => m.name === "signature" || m.name === "schemaValidation") ?? false;
  return false;
}

function passive(finding: Finding, rule: Rule, methods: ReadonlySet<ExecutionMethod>, item?: ReportCase): boolean {
  if (excludedLayers.has(rule.layer) || finding.contradiction) return false;
  if (!item) {
    // SOP's suite findings are produced by manifest lint, even in a graded suite.
    return rule.layer === "sop" || passiveLayers.has(rule.layer) ||
      (methods.size === 1 && methods.has("static"));
  }
  const layer = item.evidence.layer;
  if (layer !== rule.layer) return false;
  if (layer === "tools" && staticToolsRuleIds.has(rule.id)) return true;
  if (layer === "memory") return rule.id === "memory/staleness" || rule.id === "memory/contradiction";
  if (layer === "cts" && rule.id === "cts/expectation-mismatch") return false;
  if (graded(item) || methods.has("live") || methods.has("replay")) return false;
  if (methods.has("static") || historicalStatic(item)) return true;
  // Historical direct lint findings carry the native severity; opaque mixed adapter
  // outcomes without positive evidence cannot establish a static finding.
  if (layer === "heartbeat") return finding.nativeSeverity === "advisory" || finding.nativeSeverity === "info";
  if (layer === "skills") return finding.nativeSeverity === "warning" || finding.nativeSeverity === "error";
  if (layer === "a2a") return finding.nativeSeverity === "error" || finding.nativeSeverity === "info";
  return false;
}

function descriptor(rule: Rule) {
  let helpUri: string | undefined;
  if (rule.helpUri && URL.canParse(rule.helpUri)) {
    const url = new URL(rule.helpUri);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) helpUri = url.href;
  }
  return {id:rule.id, ...(rule.name && {name:rule.name}),
    ...(rule.shortDescription && {shortDescription:{text:rule.shortDescription}}),
    defaultConfiguration:{level:rule.defaultLevel}, ...(helpUri && {helpUri})};
}

function caseMethods(suite: ReportSuite) {
  const byIndex = new Map<number, Set<ExecutionMethod>>();
  for (const {caseIndex, method} of suite.binding?.executions ?? []) {
    const methods = byIndex.get(caseIndex) ?? new Set<ExecutionMethod>();
    methods.add(method);
    byIndex.set(caseIndex,methods);
  }
  return byIndex;
}

/** Project a validated public envelope; no private paths, clocks or native adapter inputs are needed. */
export function renderSARIF(report: ReportV1): string {
  const rules = new Map(report.rules.map(rule => [rule.id, rule]));
  const results: ReturnType<typeof result>[] = [];
  let excluded = ["behave run", "memory-utilization run", "crosslayer run"].includes(report.command);
  for (const suite of report.suites) {
    const byIndex = caseMethods(suite);
    const suiteMethod = suite.binding?.method;
    const methods = new Set(suiteMethod ? [suiteMethod] : []);
    if (suiteMethod === "live" || suiteMethod === "replay") excluded = true;
    function project(finding: Finding, observed: ReadonlySet<ExecutionMethod>, item?: ReportCase) {
      const rule = rules.get(finding.ruleId);
      if (!rule) throw new Error("Unresolved SARIF finding rule");
      if (!passive(finding,rule,observed,item)) {
        excluded = true;
        return;
      }
      const root = report.command !== "report merge" && reportContextLayers.has(rule.layer) ? report.location : undefined;
      const fallback = [item?.location,item?.evidence.location,suite.location,root].find(location=>location?.uri);
      results.push(result(finding,fallback,item?.id));
    }
    for (const finding of suite.findings ?? []) project(finding,methods);
    for (const [index,item] of suite.cases.entries()) {
      const observed = byIndex.get(index) ?? (item.status === "skipped" ? new Set<ExecutionMethod>() : methods);
      if (graded(item) || observed.has("live") || observed.has("replay") ||
          (item.status === "skipped" && !observed.has("static") && !passiveLayers.has(item.evidence.layer))) excluded = true;
      const findings = item.evidence.findings ?? [];
      if (observed.size === 0 && findings.length === 0 && !historicalStatic(item)) excluded = true;
      for (const finding of findings) project(finding,observed,item);
    }
  }
  const invocation = {executionSuccessful:report.exitCode !== 2,
    ...(excluded && {toolExecutionNotifications:[{level:"warning",message:{
      text:"Behavioral, crosslayer or unattributed evidence was excluded from this static findings projection."}}]})};
  const run = {tool:{driver:{name:report.toolName ?? "muster",version:report.toolVersion,rules:report.rules.map(descriptor)}},
    invocations:[invocation],results,properties:{musterSarifIdentity:identityKey(report)}};
  const log = {$schema:schema,version:"2.1.0",runs:[run]};
  const bodyHash = hash(canonicalJson(log));
  return canonicalJson({...log,runs:[{...run,properties:{...run.properties,musterSarifBody:bodyHash}}]}) + "\n";
}

/** Authenticate both the rendered identity and the complete canonical bytes before replacement. */
export function hasSARIFIdentity(bytes: Uint8Array, identity: Identity): boolean {
  try {
    const source = new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);
    const log = JSON.parse(source);
    if (log.version !== "2.1.0" || log.$schema !== schema || log.runs?.length !== 1 ||
        canonicalJson(log) + "\n" !== source) return false;
    const properties = log.runs[0].properties;
    if (properties?.musterSarifIdentity !== identityKey(identity)) return false;
    const checksum = properties.musterSarifBody;
    delete properties.musterSarifBody;
    return checksum === hash(canonicalJson(log));
  } catch {
    return false;
  }
}
