import {expect,it,vi} from "vitest";
import {copyFile,cp,mkdtemp,readFile,rm,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {captureRepoLayer} from "../../src/cli/repo-inputs.js";
import {createRepoInvocation,dispatchRepoLayer} from "../../src/cli/repo-dispatch.js";
import type {RepoConfig} from "../../src/cli/repo-config.js";

it.each([0,1])("shares %i admissions across Behave and Heartbeat, including a failed transport",async limit=>{
  const root=await mkdtemp(join(tmpdir(),"repo-budget-"));
  try {
    await copyFile("cts/fixtures/minimal/valid/Soul.md",join(root,"Soul.md"));
    await cp("fixtures/cassettes/heartbeat",join(root,"heartbeat"),{recursive:true});
    await writeFile(join(root,"behave.json"),JSON.stringify({endpoint:{base_url:"https://manifest.invalid/v1",model:"native-model"},
      defaults:{runs:1,pass_threshold:1},cases:[{id:"greeting",soul:"Soul.md",turns:[{content:"Hello."}],axes:[{axis:"verbosity",turns:"all"}]}]}));
    const config:RepoConfig={version:1,layers:{behave:"behave.json",heartbeat:"heartbeat/manifest.json"},
      endpoint:{baseUrlEnv:"MUSTER_ENDPOINT"},maxRequests:limit};
    const invocation=createRepoInvocation(config,{MUSTER_ENDPOINT:"https://operator.invalid/v1"});
    const chat=vi.fn(async()=>{throw new Error("synthetic transport");});
    const clientFactory=vi.fn(()=>({chat}));
    for (const layer of ["behave","heartbeat"] as const) {
      const capture=await captureRepoLayer(root,layer,config);
      try {
        const run=await dispatchRepoLayer(layer,capture,invocation,root,{clientFactory});
        expect(run.exitCode).toBe(2);
        expect(run.request?.report.command).toBe(layer+" run");
      } finally {await capture.cleanup();}
    }
    expect(chat).toHaveBeenCalledTimes(limit);
    expect(invocation.budget?.used).toBe(limit);
    for(const args of clientFactory.mock.calls) expect(args).toEqual([expect.objectContaining({baseUrl:"https://operator.invalid/v1"})]);
  } finally {await rm(root,{recursive:true,force:true});}
});

it("charges actual subject and judge calls to the same budget with the explicit model",async()=>{
  const config:RepoConfig={version:1,layers:{sop:"fixtures/cassettes/sop/manifest.yaml"},endpoint:{baseUrlEnv:"MUSTER_ENDPOINT"},model:"configured-model",maxRequests:2};
  const invocation=createRepoInvocation(config,{MUSTER_ENDPOINT:"https://operator.invalid/v1",MUSTER_MODEL:"env-model"});
  const capture=await captureRepoLayer(process.cwd(),"sop",config);
  const chat=vi.fn(async()=>"Please review the next step.");
  const factory=vi.fn((_endpoint:unknown)=>({chat}));
  try {
    const run=await dispatchRepoLayer("sop",capture,invocation,capture.root,{clientFactory:factory});
    expect(run.exitCode).toBe(2);
    expect(chat).toHaveBeenCalledTimes(2);
    expect(invocation.budget.used).toBe(2);
    expect(factory).toHaveBeenCalledWith(expect.objectContaining({model:"configured-model",baseUrl:"https://operator.invalid/v1"}));
    expect(run.request?.report.counts.errored).toBeGreaterThan(0);
  } finally {await capture.cleanup();}
});

it("runs declared Memory probes against their captured root and the shared limit",async()=>{
  const root=await mkdtemp(join(tmpdir(),"probe-root-"));
  await cp("fixtures/cassettes/memory",join(root,"suite"),{recursive:true});
  await cp("tests/fixtures/memory/consistent",join(root,"scoped-inputs"),{recursive:true});
  for (const filename of ["recall.yaml","privacy.yaml"]) {
    const path=join(root,"suite",filename);
    await writeFile(path,(await readFile(path,"utf8")).replaceAll("tests/fixtures/memory/consistent","scoped-inputs"));
  }
  const config:RepoConfig={version:1,layers:{memory:"suite/manifest.json"},
    endpoint:{baseUrlEnv:"MUSTER_ENDPOINT"},maxRequests:1};
  const capture=await captureRepoLayer(root,"memory",config);
  try {
    await rm(join(root,"scoped-inputs"),{recursive:true});
    const invocation=createRepoInvocation(config,{MUSTER_ENDPOINT:"https://operator.invalid/v1"});
    const chat=vi.fn(async()=>"A synthetic answer.");
    const run=await dispatchRepoLayer("memory",capture,invocation,capture.root,{clientFactory:()=>({chat})});
    expect(chat).toHaveBeenCalledOnce();
    expect(invocation.budget.used).toBe(1);
    expect(run.exitCode).toBe(2);
  } finally {await capture.cleanup();await rm(root,{recursive:true,force:true});}
});
