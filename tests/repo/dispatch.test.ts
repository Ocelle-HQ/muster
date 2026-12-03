import {expect,it} from "vitest";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {captureRepoLayer} from "../../src/cli/repo-inputs.js";
import {createRepoInvocation,dispatchRepoLayer} from "../../src/cli/repo-dispatch.js";
import {validateReport} from "../../src/core/report/validate.js";
import type {RepoConfig} from "../../src/cli/repo-config.js";

it("grades the captured persona with its logical native identity, never the replaced original",async()=>{
  const root=await mkdtemp(join(tmpdir(),"repo-dispatch-"));
  const file=join(root,"Soul.md");
  const config:RepoConfig={version:1,layers:{rfc1:"Soul.md"}};
  await writeFile(file,"# Empty persona\n");
  const capture=await captureRepoLayer(root,"rfc1",config);
  try {
    await rm(file);
    const result=await dispatchRepoLayer("rfc1",capture,createRepoInvocation(config,{}),root);
    expect(result.exitCode).toBe(1);
    expect(result.request?.report.inputId).toBe("rfc1:project:Soul.md");
    expect(JSON.stringify(result.request?.report)).not.toContain(capture.root);
  } finally {await capture.cleanup();await rm(root,{recursive:true,force:true});}
});

it("reports native model-only cases as skipped before constructing clients, including an inline destination",async()=>{
  const {copyFile}=await import("node:fs/promises");
  const root=await mkdtemp(join(tmpdir(),"repo-dispatch-"));
  await copyFile("cts/fixtures/minimal/valid/Soul.md",join(root,"Soul.md"));
  const file=join(root,"behave.json");
  await writeFile(file,JSON.stringify({endpoint:{base_url:"https://unused.invalid/v1",model:"native-default",api_key_env:"UNRELATED"},
    defaults:{runs:1,pass_threshold:1},cases:[{id:"sample",soul:"Soul.md",turns:[{content:"Describe the weather."}],
    axes:[{axis:"verbosity",turns:"all"}]}]}));
  const config:RepoConfig={version:1,layers:{behave:"behave.json"}};
  const capture=await captureRepoLayer(root,"behave",config);
  try {
    let calls=0;
    const result=await dispatchRepoLayer("behave",capture,createRepoInvocation(config,{MUSTER_ENDPOINT:"https://unused.invalid"}),root,
      {clientFactory:()=>{calls++; throw Error("unexpected factory");}});
    expect(calls).toBe(0);
    expect(result.request?.report.counts).toMatchObject({total:1,skipped:1,passed:0});
    expect(result.request?.report.suites[0]?.binding?.executions ?? []).toEqual([]);
  } finally {await capture.cleanup();await rm(root,{recursive:true,force:true});}
});

it.each([
  ["skills","fixtures/cassettes/skills/manifest.yaml",2],
  ["heartbeat","fixtures/cassettes/heartbeat/manifest.json",3],
  ["sop","fixtures/cassettes/sop/manifest.yaml",2],
  ["memory-utilization","fixtures/cassettes/memory-utilization/manifest.json",2],
  ["tools","examples/tools/mcp/manifest.yaml",0],
  ["a2a","examples/a2a/manifest.json",0],
  ["a2a","examples/a2a/behavioral-explicit.yaml",1],
  ["memory","fixtures/cassettes/memory/manifest.json",2],
  ["crosslayer","fixtures/crosslayer/manifest.yaml",2],
  ["cts","cts/manifest.yaml",0],
  ["a2a-check","examples/a2a/cards/example-agent.json",0],
  ["heartbeat-check","examples/heartbeat/checklists/daily-tasks.md",0],
  ["skprofile","fixtures/skprofile/manifest.yaml",0],
  ["claude-subagent","examples/claude-subagent/agents",0],
  ["cursor-rules","examples/cursor-rules/rules",0],
] as const)("runs %s offline from a minimal capture and uses only actual observations",async(layer,input,minSkipped)=>{
  const config:RepoConfig={version:1,layers:{[layer]:input}};
  const capture=await captureRepoLayer(process.cwd(),layer,config);
  try {
    let calls=0;
    const unused=()=>{calls++; throw Error("unexpected transport factory");};
    const run=await dispatchRepoLayer(layer,capture,createRepoInvocation(config,{}),capture.root,
      {clientFactory:unused,skillsTriggerClientFactory:unused,toolsFetcher:unused});
    expect(calls).toBe(0);
    expect(run.exitCode).toBeLessThan(2);
    expect(run.request?.report.counts.skipped).toBeGreaterThanOrEqual(minSkipped);
    expect(validateReport(run.request?.report)).toMatchObject({valid:true});
    for(const suite of run.request!.report.suites) {
      expect(suite.binding?.executions?.filter(e=>e.method!=="static") ?? []).toEqual([]);
      expect(suite.binding?.executions?.filter(e=>suite.cases[e.caseIndex]?.status==="skipped") ?? []).toEqual([]);
    }
    expect(JSON.stringify(run.request?.report)).not.toContain(capture.root);
  } finally {await capture.cleanup();}
});

it("retains static tools lint and separately counts the actual unexecuted selection scenario",async()=>{
  const {copyFile}=await import("node:fs/promises");
  const root=await mkdtemp(join(tmpdir(),"repo-selection-"));
  await copyFile("examples/tools/TOOLS.md",join(root,"TOOLS.md"));
  await writeFile(join(root,"scenario.json"),JSON.stringify({id:"weather",scenario:"Describe the weather.",expectedAxis:"abstain",runs:1,pass_threshold:1}));
  await writeFile(join(root,"tools.json"),JSON.stringify({cases:[{id:"lint",toolsFilePath:"TOOLS.md",selectionScenarioPaths:["scenario.json"]}]}));
  const config:RepoConfig={version:1,layers:{tools:"tools.json"}};
  const capture=await captureRepoLayer(root,"tools",config);
  try {
    const run=await dispatchRepoLayer("tools",capture,createRepoInvocation(config,{}),root);
    expect(run.request?.report.suites[0]?.cases.map(c=>[c.id,c.status])).toEqual([["lint","passed"],["weather","skipped"]]);
  } finally {await capture.cleanup();await rm(root,{recursive:true,force:true});}
});

it("gates the native RFC finding population without replacing the native verdict",async()=>{
  const {copyFile}=await import("node:fs/promises");
  const root=await mkdtemp(join(tmpdir(),"repo-policy-"));
  const file=join(root,"Soul.md");
  await copyFile("cts/fixtures/minimal/missing_mandatory/Soul.md",file);
  const config:RepoConfig={version:1,layers:{rfc1:"Soul.md"},endpoint:{baseUrlEnv:"MUSTER_ENDPOINT"}};
  const invocation=createRepoInvocation(config,{MUSTER_ENDPOINT:"https://unused.invalid"});
  try {
    const captured=await captureRepoLayer(root,"rfc1",config);
    const native=await dispatchRepoLayer("rfc1",captured,invocation,root);
    await captured.cleanup();
    const fingerprints=native.request!.report.suites.flatMap(s=>s.cases.flatMap(c=>c.evidence.findings?.map(f=>f.fingerprint) ?? []));
    expect(fingerprints.length).toBeGreaterThan(0);
    await writeFile(join(root,"baseline.json"),JSON.stringify({fingerprintScheme:"muster-finding-v2",fingerprints}));
    config.policies={rfc1:{baseline:"baseline.json"}};
    const withPolicy=await captureRepoLayer(root,"rfc1",config);
    try {
      const covered=await dispatchRepoLayer("rfc1",withPolicy,invocation,root);
      expect(covered.exitCode).toBe(0);
      expect(covered.request?.report.exitCode).toBe(1);
    } finally {await withPolicy.cleanup();}
  } finally {await rm(root,{recursive:true,force:true});}
});

it("diagnoses a policy mapped to admitted model work before consulting the baseline or client",async()=>{
  const {cp,unlink}=await import("node:fs/promises");
  const root=await mkdtemp(join(tmpdir(),"repo-policy-"));
  await cp("fixtures/cassettes/heartbeat",join(root,"heartbeat"),{recursive:true});
  await writeFile(join(root,"baseline.json"),"{}");
  const config:RepoConfig={version:1,layers:{heartbeat:"heartbeat/manifest.json"},endpoint:{baseUrlEnv:"MUSTER_ENDPOINT"},
    policies:{heartbeat:{baseline:"baseline.json"}}};
  const capture=await captureRepoLayer(root,"heartbeat",config);
  try {
    await unlink(capture.policyPaths.baseline!);
    let diagnostics="",calls=0;
    const run=await dispatchRepoLayer("heartbeat",capture,createRepoInvocation(config,{MUSTER_ENDPOINT:"https://unused.invalid"}),root,
      {clientFactory:()=>{calls++; throw Error("unexpected factory");},err:s=>{diagnostics+=s;}});
    expect(calls).toBe(0);
    expect(diagnostics).toContain("passive configured layer");
    expect(run.exitCode).toBe(2);
    expect(run.request?.report.counts.total).toBe(0);
  } finally {await capture.cleanup();await rm(root,{recursive:true,force:true});}
});

it("reports the exact staged Markdown rule-pack digest",async()=>{
  const {createHash}=await import("node:crypto");
  const {readFile}=await import("node:fs/promises");
  const config:RepoConfig={version:1,layers:{markdown:"examples/rule-pack/AGENTS.md"},
    policies:{markdown:{rulePack:"examples/rule-pack/rules.yaml"}}};
  const capture=await captureRepoLayer(process.cwd(),"markdown",config);
  try {
    const run=await dispatchRepoLayer("markdown",capture,createRepoInvocation(config,{}),capture.root);
    expect(run.exitCode).toBeLessThan(2);
    const digest=createHash("sha256").update(await readFile(capture.policyPaths.rulePack!)).digest("hex");
    expect(JSON.stringify(run.request?.report.suites)).toContain(digest);
  } finally {await capture.cleanup();}
});

it.each(["recallCases","privacyCases"] as const)("rejects an incomplete offline Memory %s declaration before reporting any skip",async kind=>{
  const root=await mkdtemp(join(tmpdir(),"repo-probe-shape-"));
  const config:RepoConfig={version:1,layers:{memory:"manifest.json"}};
  try {
    await writeFile(join(root,"manifest.json"),JSON.stringify({cases:[],[kind]:[{id:"sample",probePath:"probe.json"}]}));
    await writeFile(join(root,"probe.json"),"{}");
    const cap=await captureRepoLayer(root,"memory",config);
    try {
      const result=await dispatchRepoLayer("memory",cap,createRepoInvocation(config,{}),root);
      let factories=0;
      const live=await dispatchRepoLayer("memory",cap,createRepoInvocation({...config,endpoint:{baseUrlEnv:"MUSTER_ENDPOINT"}},
        {MUSTER_ENDPOINT:"https://unused.invalid"}),root,{clientFactory:()=>{factories++;throw Error("unexpected factory");}});
      expect(live.exitCode).toBe(2);
      expect(factories).toBe(0);
      expect(result.exitCode).toBe(2);
      expect(result.request?.report.counts).toMatchObject({total:0,skipped:0});
    } finally {await cap.cleanup();}
  } finally {await rm(root,{recursive:true,force:true});}
});

it.each(["sop","skills","heartbeat"] as const)("validates the native offline %s population",async layer=>{
  const {cp,readFile}=await import("node:fs/promises");
  const root=await mkdtemp(join(tmpdir(),"repo-offline-"));
  try {
    await cp("fixtures/cassettes/"+layer,join(root,"suite"),{recursive:true});
    const manifest=layer==="heartbeat" ? "suite/manifest.json" : "suite/manifest.yaml";
    if (layer==="sop") {
      const path=join(root,manifest);
      await writeFile(path,(await readFile(path,"utf8")).replace("[judge-sample]","[judge-sample, unregistered]"));
    } else if (layer==="heartbeat") {
      await writeFile(join(root,"suite/nothing-due.json"),"{");
    } else {
      const path=(await readFile(join(root,manifest),"utf8")).match(/querySetPath:\s*(\S+)/)?.[1];
      await writeFile(join(root,"suite",path!),"{}");
    }
    const config:RepoConfig={version:1,layers:{[layer]:manifest}};
    const cap=await captureRepoLayer(root,layer,config);
    try {
      const result=await dispatchRepoLayer(layer,cap,createRepoInvocation(config,{}),root);
      if (layer==="sop") {
        expect(result.request?.report.suites.flatMap(s=>s.cases.map(c=>c.id))).toEqual(["judge-sample","binary-sample"]);
      } else {
        expect(result.exitCode).toBe(2);
        expect(result.request?.report.counts.skipped).toBe(0);
      }
    } finally {await cap.cleanup();}
  } finally {await rm(root,{recursive:true,force:true});}
});
