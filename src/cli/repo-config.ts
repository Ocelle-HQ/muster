import { createRequire } from "node:module";
import { basename, dirname, resolve } from "node:path";
import { Ajv, type ValidateFunction } from "ajv";
import { isAlias, isPair, isScalar, parseDocument, visit } from "yaml";
import { checkRepoPath, readRepoFile } from "./repo-inputs.js";

/** Only these native entry points are selectable through repository data. */
export const repoRoutes = {
  cts:["cts","run"], skills:["skills","run"], heartbeat:["heartbeat","run"], tools:["tools","run"],
  memory:["memory","run"], behave:["behave","run"], "memory-utilization":["memory-utilization","run"],
  sop:["sop","run"], crosslayer:["crosslayer","run"], a2a:["a2a","run"], skprofile:["skprofile","run"],
  rfc1:["check"], markdown:["check","--adapter","markdown"], "heartbeat-check":["check","--adapter","heartbeat"],
  "a2a-check":["check","--adapter","a2a"], "claude-subagent":["claude-subagent","check"], "cursor-rules":["cursor-rules","check"],
} as const;
export type RepoLayer = keyof typeof repoRoutes;
export interface RepoPolicy { baseline?: string; waivers?: string; rulePack?: string }
export interface RepoConfig {
  version: 1;
  layers: Partial<Record<RepoLayer,string>>;
  endpoint?: {baseUrlEnv:"MUSTER_ENDPOINT"};
  model?: string;
  maxRequests?: number;
  policies?: Partial<Record<RepoLayer,RepoPolicy>>;
}

let configValidator: ValidateFunction<RepoConfig> | undefined;

export function parseRepoConfig(text: string): RepoConfig {
  let value: unknown;
  try {
    const doc = parseDocument(text,{uniqueKeys:true,merge:false});
    if (doc.errors.length || doc.warnings.length) throw new Error();
    visit(doc, (_key,node)=>{
      if (isAlias(node) || (typeof node === "object" && node !== null && ("tag" in node && node.tag || "anchor" in node && node.anchor)) ||
          (isPair(node) && (!isScalar(node.key) || typeof node.key.value !== "string" || node.key.value === "<<"))) throw new Error();
    });
    value = doc.toJS({maxAliasCount:0});
  } catch {throw new Error("Invalid repository YAML: use a single data document with distinct string keys and no tags, anchors or aliases.");}
  const validate = configValidator ??= new Ajv({strictRequired:false,allErrors:true}).compile<RepoConfig>(
    createRequire(import.meta.url)("../../schemas/muster-config-v1.json"),
  );
  if (!validate(value)) {
    const errors = (validate.errors ?? []).filter(e=>e.keyword !== "if").map(e=>{
      const key = e.params.additionalProperty ?? e.params.missingProperty;
      return (e.instancePath || "") + (key ? "/" + String(key) : "") + " " + e.message;
    });
    if (value && typeof value === "object" && "layers" in value && value.layers && typeof value.layers === "object" && "markdown" in value.layers &&
      !("policies" in value && value.policies && typeof value.policies === "object" && "markdown" in value.policies &&
        value.policies.markdown && typeof value.policies.markdown === "object" && "rulePack" in value.policies.markdown)) {
      errors.push("layers/markdown requires policies/markdown/rulePack");
    }
    throw new Error("Invalid repository configuration: " + errors.join(", "));
  }
  return value;
}

/** Validate direct references before any layer is dispatched; nested native inputs are captured per layer. */
export async function loadRepoConfig(configPath: string): Promise<{ root:string; config:RepoConfig }> {
  const full = resolve(configPath);
  const root = dirname(full);
  const config = parseRepoConfig(new TextDecoder("utf-8",{fatal:true}).decode(await readRepoFile(root,basename(full),configPath)));
  for (const [layer,path] of Object.entries(config.layers)) {
    await checkRepoPath(root,path,layer === "claude-subagent" || layer === "cursor-rules" ? "directory" : "file");
  }
  for(const policy of Object.values(config.policies ?? {})) {
    for(const path of Object.values(policy)) await checkRepoPath(root,path,"file");
  }
  return {root,config};
}
