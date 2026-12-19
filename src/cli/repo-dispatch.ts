import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {assembleReport} from "../core/report/index.js";
import {identifyReportInput} from "./report/writer.js";
import {reportTextRedactor} from "./report/privacy.js";
import {dirname,resolve} from "node:path";
import {parse as parseYaml} from "yaml";
import {resolveEndpointBaseUrl} from "../core/endpoint-env.js";
import {RequestBudget} from "../core/behavioral/request-budget.js";
import {repoRoutes,type RepoConfig,type RepoLayer} from "./repo-config.js";
import type {CapturedRepoLayer} from "./repo-inputs.js";
import type {RunCliOptions} from "./index.js";
import type {ReportWriteRequest} from "./report/writer.js";

export function createRepoInvocation(config:RepoConfig, env:NodeJS.ProcessEnv=process.env) {
  const baseUrl=config.endpoint ? resolveEndpointBaseUrl(env).baseUrl : undefined;
  return {baseUrl,model:config.model,operatorModel:baseUrl ? env.MUSTER_MODEL : undefined,
    apiKeyEnv:baseUrl && env.MUSTER_API_KEY ? "MUSTER_API_KEY" as const : "OPENAI_API_KEY" as const,
    budget:new RequestBudget(config.maxRequests),
    asOf:new Date().toISOString().slice(0,10)};
}
export type RepoInvocation=ReturnType<typeof createRepoInvocation>;
export interface NativeRepoContext extends RepoInvocation {
  root:string;
  layer:RepoLayer;
  collect(request:ReportWriteRequest):Promise<void>;
}

/** Classify the validated snapshot, without consulting provider settings from the manifest. */
export async function hasRepoModelCases(layer:RepoLayer,input:string):Promise<boolean> {
  if (!["skills","tools","heartbeat","crosslayer","memory"].includes(layer)) return false;
  const data=parseYaml(await readFile(input,"utf8"));
  if (layer==="memory") return Boolean(data.recallCases?.length || data.privacyCases?.length);
  for (const entry of data.cases) {
    if (layer==="skills" && entry.type === "behavioral" ||
      layer==="tools" && entry.selectionScenarioPaths?.length ||
      layer==="heartbeat" && ["action-diff","idempotency","quiet-ack"].includes(entry.gradingClass)) return true;
    if (layer==="crosslayer") {
      const kase=entry.$ref ? parseYaml(await readFile(resolve(dirname(input),entry.$ref),"utf8")) : entry;
      if (kase.testClass==="behavioral") return true;
    }
  }
  return false;
}

/** No native report could be prepared. No case, result or binding is inferred. */
export async function repoOperationalReport(layer:RepoLayer,root:string,logicalInput:string,directory:string):Promise<ReportWriteRequest> {
  const command=repoRoutes[layer][0] === "check" ? "check" : repoRoutes[layer].join(" ");
  const adapter=layer === "markdown" ? "rule-pack" : layer === "heartbeat-check" ? "heartbeat" : layer === "a2a-check" ? "a2a" : layer;
  const scrub=reportTextRedactor([]);
  const identity=await identifyReportInput(adapter,command,logicalInput,root,value=>scrub(value)!==value,command === "check" ? "missing" : undefined);
  const pkg=createRequire(import.meta.url)("../../package.json") as {name:string;version:string};
  return {directory,formats:["json"],identity,report:assembleReport({command,inputId:identity.inputId,toolName:pkg.name,
    toolVersion:pkg.version,ok:false,exitCode:2,summary:"Execution stopped before grading",rules:[],suites:[]})};
}

export async function dispatchRepoLayer(layer:RepoLayer,captured:CapturedRepoLayer,invocation:RepoInvocation,
  directory:string,options:RunCliOptions={}, runner?:typeof import("./index.js").runCli) {
  const runCli=runner ?? (await import("./index.js")).runCli;
  const argv=[...repoRoutes[layer],captured.inputPath,"--report",directory];
  const {baseline,waivers,rulePack}=captured.policyPaths;
  if (baseline) argv.push("--baseline",baseline);
  if (waivers) argv.push("--waivers",waivers,"--as-of",invocation.asOf);
  if (rulePack) argv.push("--rule-pack",rulePack);
  const collected:{request?:ReportWriteRequest}={};
  const repo:NativeRepoContext={...invocation,layer,root:captured.root,collect:async prepared=>{collected.request=prepared;}};
  const exitCode=await runCli(argv,{out:()=>{},err:()=>{},...options,repo});
  if (!collected.request && exitCode === 2) {
    return {exitCode,request:await repoOperationalReport(layer,captured.root,captured.logicalInput,directory)};
  }
  return {exitCode,request:collected.request};
}
