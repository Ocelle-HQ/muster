import { lstat, readdir } from "node:fs/promises";
import { join, parse, resolve, sep } from "node:path";
import { isMap, isScalar, parseDocument } from "yaml";
import { readReportInput } from "../../core/report/binding.js";

export type CursorRuleType = "always" | "auto-attached" | "agent-requested" | "manual" | "ignored" | "indeterminate";

/** Fixed messages are also suitable for report projections that must omit quoted user input. */
export const cursorRuleMessages = {
  "ignored-extension": "A plain .md file in the project rules directory is ignored in the Agents Window. Use .mdc for a project rule.",
  encoding: "Expected valid UTF-8 for a project rule.",
  frontmatter: "Expected a closing frontmatter delimiter on its own line.",
  yaml: "Expected a YAML mapping with distinct string keys.",
  "always-apply": "Expected a literal boolean for alwaysApply.",
  description: "Expected a direct text value for description.",
  globs: "Expected a comma-separated glob string with a nonempty pattern in every list position.",
  "manual-only": "This rule is manual-only. Mention it by name to apply it.",
} as const;

export interface CursorRuleFinding {
  path: string;
  rule: keyof typeof cursorRuleMessages;
  helpUri: string;
  severity: "error" | "warning";
  message: string;
  field?: string;
}

export interface CursorRuleInventory {
  ok: boolean;
  files: {path:string;type:CursorRuleType}[];
  findings: CursorRuleFinding[];
}

const rubric = "https://github.com/Ocelle-HQ/muster/blob/main/docs/rubric/cursor-rules.md";

function compare(a:string,b:string) {
  return a < b ? -1 : Number(a > b);
}

async function candidatePaths(directory:string) {
  if (!directory.trim()) throw new Error("An explicit rules directory is required.");
  const root = resolve(directory);
  let ancestor = parse(root).root;
  for (const part of root.slice(ancestor.length).split(sep).filter(Boolean)) {
    ancestor = join(ancestor,part);
    if (!(await lstat(ancestor)).isDirectory()) throw new Error("Expected a directory without symbolic links.");
  }
  const paths: string[] = [];
  const pending = [""];
  while (pending.length) {
    const parent = pending.pop()!;
    for (const entry of await readdir(join(root,parent),{withFileTypes:true})) {
      if (!entry.isDirectory() && !entry.isFile()) continue;
      const path = parent ? parent + "/" + entry.name : entry.name;
      if (entry.isDirectory()) pending.push(path);
      else if (path.endsWith(".mdc") || path.endsWith(".md")) paths.push(path);
    }
  }
  return {root,paths:paths.sort(compare)};
}

/** Validate only the list separators; Muster neither expands nor matches these patterns. */
function hasPatterns(value:string):boolean {
  const close: Record<string,string> = {"[":"]","{":"}","(":")"};
  const pending: string[] = [];
  let start = 0;
  for (let i=0;i<value.length;i++) {
    const char = value[i]!;
    if (char === "\\") { i++; continue; }
    if (pending.length && char === pending.at(-1)) { pending.pop(); continue; }
    if (pending.at(-1) === "]") continue;
    if (Object.hasOwn(close,char)) { pending.push(close[char]!); continue; }
    if (char === "," && !pending.length) {
      if (!value.slice(start,i).trim()) return false;
      start = i+1;
    }
  }
  return value.slice(start).trim().length > 0;
}

function quoted(value:string) {
  // Bound even the escaped representation of a long control-character sequence.
  const text = JSON.stringify(value.slice(0,128));
  return text.length <= 160 && value.length <= 128 ? text : JSON.stringify(value.slice(0,24) + "…");
}

function classify(path:string,bytes:Buffer,findings:CursorRuleFinding[]):CursorRuleType {
  function add(rule:CursorRuleFinding["rule"], field?:string, detail?:string) {
    findings.push({path,rule,helpUri:rubric + "#" + rule,severity:rule === "manual-only" ? "warning" : "error",
      message:cursorRuleMessages[rule] + (detail === undefined ? "" : " Received " + quoted(detail) + "."),
      ...(field && {field})});
  }
  if (path.endsWith(".md")) { add("ignored-extension"); return "ignored"; }
  let text:string;
  try { text = new TextDecoder("utf-8",{fatal:true}).decode(bytes); }
  catch { add("encoding"); return "indeterminate"; }

  const opening = /^---(?:\r?\n|$)/u.exec(text);
  let header = "";
  if (opening) {
    const after = text.slice(opening[0].length);
    const closing = /^---\r?$/mu.exec(after);
    if (!closing) { add("frontmatter"); return "indeterminate"; }
    header = after.slice(0,closing.index);
  }
  const doc = parseDocument(header,{uniqueKeys:true});
  const map = doc.contents;
  if (doc.errors.length || (map !== null && (!isMap(map) ||
      map.items.some(pair => !isScalar(pair.key) || typeof pair.key.value !== "string")))) {
    add("yaml"); return "indeterminate";
  }
  const field = (name:string) => isMap(map) ? map.get(name,true) : undefined;
  const flag = field("alwaysApply"), glob = field("globs"), description = field("description");
  const always: unknown = isScalar(flag) ? flag.value : undefined;
  const patterns: unknown = isScalar(glob) ? glob.value : undefined;
  const desc: unknown = isScalar(description) ? description.value : undefined;
  const validFlag = flag === undefined || typeof always === "boolean" && isScalar(flag) && (!flag.tag || flag.tag === "tag:yaml.org,2002:bool");
  const validGlobs = glob === undefined || (typeof patterns === "string" && isScalar(glob) && (!glob.tag || glob.tag === "tag:yaml.org,2002:str") && hasPatterns(patterns));
  const validDescription = description === undefined || (typeof desc === "string" && isScalar(description) && (!description.tag || description.tag === "tag:yaml.org,2002:str"));
  if (!validFlag) add("always-apply","alwaysApply");
  if (!validDescription) add("description","description");
  if (!validGlobs) {
    // Quote just the offending field, without converting an alias or consuming body content.
    const range = glob && typeof glob === "object" && "range" in glob ? glob.range : undefined;
    const rendered = typeof patterns === "string" ? patterns :
      Array.isArray(range) ? header.slice(range[0],Math.min(range[1],range[0]+129)) : "(non-string value)";
    add("globs","globs",rendered);
  }
  if (!validFlag) return "indeterminate";
  if (always === true) return "always";
  if (!validGlobs) return "indeterminate";
  if (glob !== undefined) return "auto-attached";
  if (!validDescription) return "indeterminate";
  if (typeof desc === "string" && desc.trim()) return "agent-requested";
  add("manual-only");
  return "manual";
}

/** Inspect only the selected directory's regular rule files. */
export async function checkCursorRulesDirectory(directory:string):Promise<CursorRuleInventory> {
  const {root,paths} = await candidatePaths(directory);
  const files: CursorRuleInventory["files"] = [];
  const findings: CursorRuleFinding[] = [];
  for (const path of paths) {
    const bytes = await readReportInput(join(root,path),"checked-file");
    files.push({path,type:classify(path,bytes,findings)});
  }
  findings.sort((a,b) => compare(a.path,b.path) || compare(a.rule,b.rule));
  return {ok:!findings.some(f => f.severity === "error"),files,findings};
}
