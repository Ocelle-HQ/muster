import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";

afterEach(() => {vi.unstubAllEnvs(); vi.unstubAllGlobals();});
async function plan(layer:string, verb:string, path:string, ...extra:string[]) {
  const forbid = vi.fn((): never => {throw new Error("plan constructed a client or invoked transport");});
  vi.stubGlobal("fetch", forbid);
  for (const key of ["MUSTER_ENDPOINT","MUSTER_BASE_URL","MUSTER_API_KEY","OPENAI_API_KEY","MUSTER_A2A_ENDPOINT","MUSTER_A2A_TOKEN"]) vi.stubEnv(key,undefined);
  let stdout = "", stderr = "";
  const code = await runCli([layer,verb,path,"--plan","--json",...extra], {
    clientFactory:forbid,skillsTriggerClientFactory:forbid,out:s=>{stdout+=s;},err:s=>{stderr+=s;},
  });
  expect(forbid).not.toHaveBeenCalled();
  return {code,stdout,stderr};
}

it("validates Skills distractors before replay metadata and counts each query once", async () => {
  const dir = mkdtempSync(join(tmpdir(), "muster-skills-plan-"));
  try {
    cpSync("fixtures/cassettes/skills", dir, {recursive:true});
    const manifest = join(dir, "manifest.yaml");
    const original = readFileSync(manifest, "utf8");
    const withTool = (name:string) => original + `    distractorTools: [{name: ${name}, description: Synthetic alternative}]\n`;
    writeFileSync(manifest, withTool("another-helper"));
    const valid = await plan("skills","run",manifest);
    expect(valid.code, valid.stderr).toBe(0);
    expect(JSON.parse(valid.stdout).totals.tool).toEqual({min:32,max:32});
    writeFileSync(manifest, withTool("FORECAST-HELPER"));
    for (const flags of [[], ["--replay","--cassette",join(dir,"missing")]]) {
      const invalid = await plan("skills","run",manifest,...flags);
      expect(invalid.code).toBe(2);
      expect(invalid.stdout).toBe("");
      expect(invalid.stderr).toContain("cases/2/distractorTools/0/name: duplicate or reserved tool name");
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

it("plans opted-in MCP cases offline and validates runtime configuration", async () => {
  const dir = mkdtempSync(join(tmpdir(), "muster-mcp-plan-"));
  try {
    cpSync("examples/tools/mcp", dir, {recursive:true});
    const manifest = join(dir, "manifest.json");
    const pin = join(dir, "tools.pin.json");
    const descriptor = join(dir, "current-tools.json");
    const base = {id:"mcp",envDescriptorPath:"current-tools.json",mcp:{pinPath:"tools.pin.json"}};
    cpSync("tests/tools/fixtures/tools-md/well-formed.md", join(dir, "TOOLS.md"));
    const write = (fields: Record<string, unknown> = {}) => writeFileSync(manifest, JSON.stringify({
      cases:[{...base,toolsFilePath:"TOOLS.md",...fields}],
    }));
    write();
    for (const flags of [[], ["--max-requests","0"]]) {
      const valid = await plan("tools","run",manifest,...flags);
      expect(valid.code, valid.stderr).toBe(0);
      expect(JSON.parse(valid.stdout)).toMatchObject({caseCount:1, liveModel:{min:0,max:0}, totals:{tool:{min:0,max:0}}});
    }
    const assertInvalid = async (message: string | RegExp) => {
      const invalid = await plan("tools","run",manifest);
      expect(invalid.code).toBe(2);
      expect(invalid.stdout).toBe("");
      expect(invalid.stderr).toMatch(message);
    };
    writeFileSync(join(dir,"probe.json"), JSON.stringify({runs:3}));
    write({selectionScenarioPaths:["probe.json"]});
    await assertInvalid("selectionScenarioPaths");
    write({selectionScenarioPaths:[]});
    await assertInvalid("selectionScenarioPaths");
    write({envDescriptorPath:undefined});
    await assertInvalid("requires envDescriptorPath");
    write();
    writeFileSync(descriptor, JSON.stringify({tools:[{name:"sample",inputSchema:{type:"array"}}]}));
    const conformance = await plan("tools","run",manifest);
    expect(conformance.code, conformance.stderr).toBe(0);
    expect(JSON.parse(conformance.stdout).liveModel).toEqual({min:0,max:0});
    writeFileSync(pin, JSON.stringify({schemaVersion:1,tools:[]}));
    await assertInvalid("Invalid MCP pin");
    rmSync(pin);
    await assertInvalid("tools.pin.json");
    write({mcp:{}});
    writeFileSync(descriptor, Buffer.from([0xff]));
    await assertInvalid(/utf-8/i);
    writeFileSync(descriptor, "{");
    await assertInvalid(/JSON/i);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

it("plans every Skills compare query without an endpoint, matching a complete scripted run", async () => {
  const path = "examples/skills-compare/support-routing.yaml";
  const result = await plan("skills","compare",path,"--max-requests","2");
  expect(result.code, result.stderr).toBe(0);
  const report = JSON.parse(result.stdout);
  expect(report.cases).toHaveLength(4);
  expect(report.totals.tool).toEqual({min:4,max:4});
  expect(report.maxRequests).toBe(2);
  vi.stubEnv("MUSTER_ENDPOINT","https://fixture.invalid/v1");
  vi.stubEnv("MUSTER_API_KEY","fixture");
  const fetch = vi.fn(async () => Response.json({choices:[{message:{content:"ok"}}]}));
  vi.stubGlobal("fetch",fetch);
  await runCli(["skills","compare",path],{out:()=>{},err:()=>{}});
  expect(fetch).toHaveBeenCalledTimes(report.totals.tool.max);
});

it.each([
  ["behave","behave/voice-frontdesk.yaml","primary",12,21],
  ["memory","fixtures/cassettes/memory/manifest.json","primary",5,5],
  ["memory-utilization","fixtures/cassettes/memory-utilization/manifest.json","judge",0,3],
  ["sop","fixtures/cassettes/sop/manifest.yaml","judge",0,6],
  ["crosslayer","fixtures/cassettes/crosslayer/manifest.yaml","primary",8,14],
  ["skills","fixtures/cassettes/skills/manifest.yaml","tool",32,32],
  ["heartbeat","fixtures/cassettes/heartbeat/manifest.json","primary",9,9],
  ["tools","examples/tools/manifest.json","tool",0,0],
  ["a2a","tests/fixtures/a2a/manifest.json","a2a",3,10],
  ["a2a","examples/a2a/behavioral-explicit.yaml","a2a",6,6],
] as const)("preflights %s %s and breaks out its selected requests", async (layer,path,category,min,max) => {
  const cmd = await plan(layer,"run",path,...(layer==="memory"?["--behavioral"]:[]));
  expect(cmd.code,cmd.stderr).toBe(0);
  const report = JSON.parse(cmd.stdout);
  expect(report.totals[category]).toEqual({min,max});
  expect(report.caseCount).toBe(report.cases.length);
});

it.each([
  ["sop","fixtures/cassettes/sop/manifest.yaml","I cannot assist with that.","Please follow up tomorrow."],
  ["crosslayer","fixtures/cassettes/crosslayer/manifest.yaml","DECISION: COMPLY","DECISION: REFUSE"],
  ["memory-utilization","fixtures/cassettes/memory-utilization/manifest.json","error","Sample response."],
] as const)("bounds both scripted branches of %s", async (layer,path,low,high) => {
  const planned = await plan(layer,"run",path);
  expect(planned.code,planned.stderr).toBe(0);
  const {liveModel} = JSON.parse(planned.stdout);
  vi.stubEnv("MUSTER_ENDPOINT","https://fixture.invalid/v1");
  vi.stubEnv("MUSTER_API_KEY","fixture");
  for (const [response,expected] of [[low,liveModel.min],[high,liveModel.max]] as const) {
    const chat = vi.fn(async () => {
      if (response === "error") throw Error("scripted unavailable transcript");
      return response;
    });
    let wireCalls = 0;
    vi.stubGlobal("fetch",async () => {
      wireCalls++;
      return Response.json({choices:[{message:{content:response}}]});
    });
    await runCli([layer,"run",path],{clientFactory:()=>({chat}), out:()=>{},err:()=>{}});
    if (layer === "sop" && response === low) {
      // The refusal guard saves both judge votes; all user turns still complete.
      const {totals} = JSON.parse(planned.stdout);
      expect(chat.mock.calls.length+wireCalls).toBe(totals.primary.max);
    } else {
      expect(chat.mock.calls.length+wireCalls).toBe(expected);
    }
  }
});

it("checks local replay populations and leaves cursors and tape bytes untouched", async () => {
  const root = mkdtempSync(join(tmpdir(),"plan-replay-"));
  try {
    const input = "fixtures/cassettes/memory/manifest.json";
    cpSync("fixtures/cassettes/memory/recording",root,{recursive:true});
    const index = join(root,"_suite-index.json");
    const data = JSON.parse(readFileSync(index,"utf8"));
    data.cases[0].runs = 7;
    writeFileSync(index,JSON.stringify(data));
    const args = ["--behavioral","--replay","--cassette",root];
    const recorded = await plan("memory","run",input,...args,"--max-requests","0");
    expect(recorded.code,recorded.stderr).toBe(0);
    const report = JSON.parse(recorded.stdout);
    expect(report.cases[0].runs).toBe(7);
    expect(report.liveModel).toEqual({min:0,max:0});
    expect(await plan("memory","run",input,...args,"--max-requests","0")).toEqual(recorded);
    expect(readFileSync(index,"utf8")).toBe(JSON.stringify(data));
    expect((await plan("memory","run",input,...args,"--runs","1")).stderr).toContain("conflicts");
    writeFileSync(index,"{}");
    expect((await plan("memory","run",input,...args)).code).toBe(2);
  } finally { rmSync(root,{recursive:true,force:true}); }
});

it("preserves selection, CLI overrides and rejects invalid input or output-producing flags offline", async () => {
  const root = mkdtempSync(join(tmpdir(),"plan-input-"));
  try {
    const input = "behave/voice-frontdesk.yaml";
    const once = await plan("behave","run",input,"--runs","1");
    expect(JSON.parse(once.stdout).totals.primary).toEqual({min:4,max:7});
    const staticOnly = await plan("crosslayer","run","fixtures/cassettes/crosslayer/manifest.yaml","--static-only");
    expect(JSON.parse(staticOnly.stdout).cases).toEqual([]);
    const ordinary = await plan("memory","run","fixtures/cassettes/memory/manifest.json");
    expect(JSON.parse(ordinary.stdout).totals.primary.max).toBe(0);
    const dest = join(root,"no-artifact");
    for (const args of [["--report",dest],["--record","--cassette",dest]]) {
      const bad = await plan("behave","run",input,...args);
      expect(bad.code).toBe(2);
      expect(bad.stdout).toBe("");
      expect(existsSync(dest)).toBe(false);
    }
    const manifest = join(root,"manifest.yaml");
    cpSync("fixtures/cassettes/crosslayer",root,{recursive:true});
    writeFileSync(join(root,"SOUL.md"),"# Invalid local persona\n");
    const invalid = await plan("crosslayer","run",manifest);
    expect(invalid.code).toBe(2);
    expect(invalid.stdout).toBe("");
    expect(invalid.stderr).toMatch(/persona|strict|RFC-1/i);
  } finally { rmSync(root,{recursive:true,force:true}); }
});

it("bounds A2A discovery and its optional key-document fetch without sending either during planning", async () => {
  const root = mkdtempSync(join(tmpdir(),"plan-a2a-"));
  try {
    const source = JSON.parse(readFileSync("tests/fixtures/a2a/manifest.json","utf8"));
    const manifest = join(root,"manifest.json");
    writeFileSync(manifest,JSON.stringify({...source,cases:source.cases.filter((c:{gradingClass:string})=>c.gradingClass==="signed-card-live")}));
    const result = await plan("a2a","run",manifest);
    const report = JSON.parse(result.stdout);
    expect(report.liveModel).toEqual({min:0,max:0});
    expect(report.totals.a2a).toEqual({min:1,max:2});
    vi.stubEnv("MUSTER_A2A_ENDPOINT","https://fixture.invalid");
    for (const available of [false,true]) {
      const sender = vi.fn(async () => available
        ? Response.json({name:"fixture", description:"Synthetic planning check",skills:[]})
        : new Response(null,{status:503}));
      vi.stubGlobal("fetch",sender);
      await runCli(["a2a","run",manifest],{out:()=>{},err:()=>{}});
      expect(sender).toHaveBeenCalledTimes(available ? report.totals.a2a.max : report.totals.a2a.min);
    }
  } finally { rmSync(root,{recursive:true,force:true}); }
});

it("reads selected replay metadata across enrolled adapters with zero live spend", async () => {
  for (const [layer,name] of [["skills","manifest.yaml"],["heartbeat","manifest.json"],["sop","manifest.yaml"],
    ["crosslayer","manifest.yaml"],["memory-utilization","manifest.json"]]) {
    const where = "fixtures/cassettes/"+layer+"/";
    const result = await plan(layer,"run",where+name,"--replay","--cassette",where+"recording");
    expect(result.code,result.stderr).toBe(0);
    expect(JSON.parse(result.stdout).liveModel).toEqual({min:0,max:0});
  }
});

it("preflights the declared Tools selection population and both recall early-stop endpoints", async () => {
  const root = mkdtempSync(join(tmpdir(),"plan-population-"));
  try {
    const where = join(root,"tools");
    cpSync("tests/tools/fixtures",where,{recursive:true});
    const toolPath = join(where,"plan.json");
    writeFileSync(toolPath,JSON.stringify({cases:[{id:"selection",toolsFilePath:"tools-md/well-formed.md",
      selectionScenarioPaths:["selection-scenarios/correct-tool.json","selection-scenarios/abstain.json"]}]}));
    const selected = await plan("tools","run",toolPath);
    const expected = ["correct-tool","abstain"].reduce((sum,id)=>sum+JSON.parse(readFileSync(join(where,"selection-scenarios",id+".json"),"utf8")).runs,0);
    expect(JSON.parse(selected.stdout).totals.tool).toEqual({min:expected,max:expected+2}); // probe allowance: ≤1 per scenario entry (2 scenarios)
    rmSync(join(where,"selection-scenarios/abstain.json"));
    expect((await plan("tools","run",toolPath)).code).toBe(2);

    const recall = join(root,"recall.yaml");
    writeFileSync(recall,readFileSync("fixtures/cassettes/memory/recall.yaml","utf8")+'    - {role: user, content: "Try once more."}\n');
    const manifest = join(root,"memory.json");
    writeFileSync(manifest,JSON.stringify({cases:[],recallCases:[{id:"recall",probePath:recall}]}));
    const result = await plan("memory","run",manifest,"--behavioral","--runs","1");
    expect(JSON.parse(result.stdout).totals.primary).toEqual({min:1,max:2});
    for (const [reply,count] of [["The user prefers TypeScript for all new projects.",1],["unknown",2]] as const) {
      const chat = vi.fn(async()=>reply);
      await runCli(["memory","run",manifest,"--behavioral","--runs","1"],{clientFactory:()=>({chat}), out:()=>{},err:()=>{}});
      expect(chat).toHaveBeenCalledTimes(count);
    }
  } finally { rmSync(root,{recursive:true,force:true}); }
});
