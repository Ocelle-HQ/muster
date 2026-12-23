import { createHash } from "node:crypto";
import type { Command } from "commander";
import { canonicalJson } from "../../core/canonical-json.js";
import { alignReportEvidence, compareBehavioralEvidence, compareStaticFindings } from "../../core/report/diff.js";
import type { ReportV1 } from "../../core/report/types.js";
import { readReportDiffInput, registerMergeCommand } from "./merge.js";

interface DiffIo {
  out(text:string):void;
  errLine(text:string):void;
}

// Saved files are untrusted and a credential can look exactly like a case or model name.
// Keep comparisons on the originals, then project only finite public labels or opaque references.
function opaque(kind: string, value: string) {
  return kind + "-" + createHash("sha256").update(value).digest("hex");
}

const publicSuites = new Set(["rfc1","cts","behave","sop","tools","skills","crosslayer","heartbeat",
  "memory","memory-utilization","skprofile","a2a","claude-subagent","cursor-rules","rule-pack"]);
function publicSuite(value: string) {
  return publicSuites.has(value) ? value : opaque("suite",value);
}

function publicRule(value: string) {
  return /^(?:rfc1|cts)\/(?:Appendix [A-Z]|§[0-9]+(?:\.[0-9]+)*)$/u.test(value) ? value : opaque("rule",value);
}

function publicVersion(value: string | null) {
  if (value === null) return null;
  return /^\d{1,4}\.\d{1,4}\.\d{1,4}(?:-(?:alpha|beta|rc)\.?\d{0,3})?$/u.test(value) ? value : opaque("version",value);
}

function projectOwner<T extends {inputId:string|null;suiteId:string;caseId?:string;ruleSubject?:string|null}>(row:T): T {
  return {...row,inputId:row.inputId === null ? null : opaque("input",row.inputId),suiteId:publicSuite(row.suiteId),
    ...(row.caseId !== undefined && {caseId:opaque("case",row.caseId)}),
    ...(row.ruleSubject && {ruleSubject:publicRule(row.ruleSubject)})};
}

type RawPopulation = ReturnType<typeof compareBehavioralEvidence>[number];
function publicSettings(settings: RawPopulation["baseSettings"]) {
  return {...settings,
    toolName:settings.toolName === null || settings.toolName === "@ocelle/muster" ? settings.toolName : opaque("producer",settings.toolName),
    toolVersion:publicVersion(settings.toolVersion),
    models:settings.models.map(m => ({...m,requestedModel:m.requestedModel === null ? null : opaque("model",m.requestedModel)})),
    ruleRevisions:settings.ruleRevisions.map(r => ({...r,ruleId:publicRule(r.ruleId),
      ...(r.specVersion !== undefined && {specVersion:publicVersion(r.specVersion)!})})),
  };
}

type Sources = ReturnType<typeof alignReportEvidence>[number];
type FindingSide = ReturnType<typeof compareStaticFindings>[number]["base"];
function publicFindingSide(side: FindingSide, sources: Sources["base"], version: string): FindingSide {
  if (!side) return undefined;
  const source = sources.length === 1 ? sources[0] : undefined;
  const binding = source?.suite.binding;
  const uri = side.location?.uri;
  const location = side.location?.region ? {region:side.location.region} : {};
  const recognized = source?.identifiable && binding?.toolName === "@ocelle/muster" &&
    (binding.toolVersion === version || binding.toolVersion === "0.0.0") &&
    (source.report.command === "report merge" || (source.report.toolName === binding.toolName && source.report.toolVersion === binding.toolVersion));
  if (uri && recognized && side.location?.uriBaseId === "projectRoot" && binding.artifacts.some(a => a.id === uri)) {
    const leaf = uri.split("/").at(-1)!;
    const filename = ["Soul.md","SOUL.md","SKILL.md","HEARTBEAT.md","TOOLS.md","AGENTS.md"].includes(leaf) ? "/" + leaf : "";
    return {ruleId:publicRule(side.ruleId),level:side.level,location:{...location,uri:opaque("artifact",uri) + filename}};
  }
  return {ruleId:publicRule(side.ruleId),level:side.level,...(side.location?.region && {location})};
}

function compare(base: ReportV1[], head: ReportV1[], version: string) {
  const aligned = alignReportEvidence(base,head);
  const owners = new Map(aligned.map(s => [s.key,s]));
  const findings = compareStaticFindings(base,head,version).map(f => {
    const source = owners.get(canonicalJson([f.inputId,f.suiteId]))!;
    return {...projectOwner(f), fingerprint:/^[a-f0-9]{64}$/u.test(f.fingerprint) ? f.fingerprint : opaque("finding",f.fingerprint),
      base:publicFindingSide(f.base,source.base,version),head:publicFindingSide(f.head,source.head,version)};
  });
  const populations = compareBehavioralEvidence(base,head,version).map(p => ({
    ...projectOwner(p),baseSettings:publicSettings(p.baseSettings),headSettings:publicSettings(p.headSettings),
  }));
  const suites = aligned.map(s => {
    const artifacts = (rows:typeof s.base) => {
      if (rows.length !== 1 || !rows[0]!.suite.binding?.artifacts.length) return null;
      return rows[0]!.suite.binding.artifacts.map(a => canonicalJson([a.role,a.id,a.sha256])).sort(compareText);
    };
    const a = artifacts(s.base), b = artifacts(s.head);
    return {
      inputId:s.inputId === null ? null : opaque("input",s.inputId),suiteId:publicSuite(s.suiteId),alignment:s.status,
      inputs:a === null || b === null ? "unknown" : canonicalJson(a) === canonicalJson(b) ? "same" : "different",
      cases:s.cases.map(c => ({
        layer:c.layer,caseId:opaque("case",c.caseId),ruleSubject:c.ruleSubject ? publicRule(c.ruleSubject) : null,alignment:c.status,
        base:c.base.map(v => v.item.status).sort(compareText),
        head:c.head.map(v => v.item.status).sort(compareText),
      })),
    };
  });
  const counts = {new:0,fixed:0,unchanged:0,uncomparable:0,regressions:0,improvements:0,inconclusive:0};
  for (const f of findings) {
    counts[f.state]++;
    if (f.state === "uncomparable") counts.inconclusive++;
  }
  for (const p of populations) if (p.outcome === "inconclusive") counts.inconclusive++;
  for (const s of suites) {
    if (s.alignment !== "matched") counts.inconclusive++;
    for (const c of s.cases) {
      if (c.alignment !== "matched" || [...c.base,...c.head].some(status => status === "errored" || status === "skipped"))
        counts.inconclusive++;
    }
  }
  const incompleteSources = {base:base.filter(r => r.exitCode === 2).length, head:head.filter(r => r.exitCode === 2).length};
  counts.inconclusive += incompleteSources.base + incompleteSources.head;
  return {counts,incompleteSources,suites,findings,populations};
}

function compareText(a:string,b:string) {
  return a < b ? -1 : Number(a > b);
}

type Comparison = ReturnType<typeof compare>;
type Population = Comparison["populations"][number];

function describePopulation(side: Population["base"]) {
  if (!side) return "absent";
  if ("n" in side) {
    return `${side.passed}/${side.n} passed, ${side.failed} failed, ${side.skipped} skipped, ${side.errored} errored`;
  }
  if ("totalRuns" in side) return `${side.triggered}/${side.totalRuns} triggered, ${side.errored} errored`;
  return `${side.metric ?? side.kind} ${side.proportion ?? "unavailable"}`;
}

function describeSettings(settings: Population["baseSettings"]) {
  const models = settings.models.map(m => `${m.role}=${m.requestedModel ?? "unknown"}` +
    (m.sampling ? " " + JSON.stringify(m.sampling) : ""));
  const parts = [settings.toolName ?? "unknown producer", settings.toolVersion ?? "unknown version",
    settings.methods.join(", ") || "unknown method", models.join(", ") || "unknown model"];
  if (settings.cassetteDigests.length) parts.push("cassette " + settings.cassetteDigests.join(", "));
  if (settings.ruleRevisions.length) parts.push("rule revisions " + JSON.stringify(settings.ruleRevisions));
  return parts.join(" / ");
}

function findingSide(side: Comparison["findings"][number]["base"]) {
  if (!side) return "absent";
  const location = side.location;
  const line = location?.region?.startLine;
  return [side.ruleId,side.level,location?.uri,location?.logicalPath,line === undefined ? undefined : "line " + line]
    .filter(Boolean).join(" ");
}

function human(result: Comparison) {
  const {counts} = result;
  const lines = [
    `Static findings: ${counts.new} new, ${counts.fixed} fixed, ${counts.unchanged} unchanged, ${counts.uncomparable} uncomparable`,
    `Behavioral changes: ${counts.regressions} confirmed regressions, ${counts.improvements} confirmed improvements`,
    `Inconclusive observations: ${counts.inconclusive}`,
  ];
  if (result.incompleteSources.base || result.incompleteSources.head)
    lines.push(`Incomplete source executions: base ${result.incompleteSources.base}, head ${result.incompleteSources.head}`);
  for (const s of result.suites) {
    lines.push(`Suite ${s.inputId ?? "(unknown input)"} / ${s.suiteId}: ${s.alignment}, inputs ${s.inputs}`);
    for (const c of s.cases) {
      const label = [c.layer,c.caseId,c.ruleSubject].filter(Boolean).join(" / ");
      lines.push(`  Case ${label}: ${c.alignment}, ${c.base.join(",") || "absent"} → ${c.head.join(",") || "absent"}`);
    }
  }
  for (const f of result.findings) {
    const owner = [f.inputId,f.suiteId,f.caseId,f.ruleSubject].filter(Boolean).join(" / ");
    lines.push(`${f.state} ${f.fingerprint} (${owner})`,
      `  ${findingSide(f.base)} → ${findingSide(f.head)}${f.reason ? " (" + f.reason + ")" : ""}`);
  }
  for (const p of result.populations) {
    const owner = [p.inputId,p.suiteId,p.caseId,p.ruleSubject,p.label].filter(Boolean).join(" / ");
    lines.push(`${p.outcome} ${owner}: ${p.mode} (${p.reason})`,
      `  Base ${describePopulation(p.base)} → head ${describePopulation(p.head)}, difference ${p.difference ?? "unavailable"}`,
      `  Execution settings: ${describeSettings(p.baseSettings)} → ${describeSettings(p.headSettings)}`,
      `  Authority: ${p.authorityBasis}. Sampling: ${p.samplingBasis}.`);
    const q = p.statistics;
    if (q) lines.push(
      `  Descriptive paired statistics: both passed ${q.bothPass}, both failed ${q.bothFail}, head only ${q.headOnlyPass}, base only ${q.baseOnlyPass}`,
      `  Mid-p ${q.pValue}, 95% Tango interval [${q.interval.lower}, ${q.interval.upper}]. MDE unavailable (${q.mdeReason}).`,
    );
    if (p.confounders.length) lines.push("  Comparison limitations: " + p.confounders.join(", "));
  }
  return lines.join("\n") + "\n";
}

export function registerReportCommands(program: Command, io: DiffIo, setExit: (code:number) => void, version:string) {
  const group = program.command("report").description("Work with versioned report files");
  registerMergeCommand(group,io,setExit,version);
  group.command("diff <base> <head>").description("Compare two saved reports or report directories offline")
    .option("--fail-on-inconclusive", "also exit 1 when comparisons are inconclusive")
    .action(async (base:string,head:string,options:{failOnInconclusive?:boolean}, command:Command) => {
      try {
        const before = await readReportDiffInput(base,io,name => opaque("file",name));
        const after = await readReportDiffInput(head,io,name => opaque("file",name));
        const result = compare(before,after,version);
        io.out(command.optsWithGlobals().json ? JSON.stringify(result,null,2) + "\n" : human(result));
        setExit(result.counts.new || result.counts.regressions || (options.failOnInconclusive && result.counts.inconclusive) ? 1 : 0);
      } catch (error) {
        const reason = error instanceof Error && "code" in error ? "filesystem error (" + String(error.code) + ")" :
          error instanceof Error ? error.message : "comparison failed";
        io.errLine("muster: report diff: " + reason);
        setExit(2);
      }
    });
}
