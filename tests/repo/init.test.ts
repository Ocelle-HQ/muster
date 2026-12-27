import { copyFile, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join,resolve } from "node:path";
import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { initRepository } from "../../src/cli/repo-init.js";
import { loadRepoConfig } from "../../src/cli/repo-config.js";
import { runCli } from "../../src/cli/index.js";

const io = vi.hoisted(() => ({beforeLink:undefined as undefined | ((destination:string)=>Promise<void>)}));
vi.mock("node:fs/promises", async original => {
  const fs = await original<typeof import("node:fs/promises")>();
  return {...fs, link:async (existing:string,destination:string) => {
    await io.beforeLink?.(destination);
    return fs.link(existing,destination);
  }};
});

let root:string;
beforeEach(async () => {root=await mkdtemp(join(tmpdir(),"muster-init-test-"));});
afterEach(async () => {io.beforeLink=undefined;vi.unstubAllEnvs();vi.restoreAllMocks();await rm(root,{recursive:true,force:true});});

async function inputs(dir:string, reverse=false) {
  const fixtures = [
    ["cts/fixtures/minimal/valid/Soul.md","nested/Soul.md"],
    ["examples/skills/valid/minimal/SKILL.md","nested/minimal/SKILL.md"],
    ["examples/tools/TOOLS.md","nested/TOOLS.md"],
  ];
  await mkdir(join(dir,"nested/minimal"),{recursive:true});
  for (const [source,dest] of reverse ? fixtures.reverse() : fixtures) await copyFile(resolve(source!),join(dir,dest!));
}

it("creates three runnable static layers with identical bytes under changed order and root",async () => {
  const first=join(root,"first"),second=join(root,"second");
  vi.stubEnv("MUSTER_ENDPOINT","https://unused.invalid/credential-marker");
  vi.stubEnv("MUSTER_API_KEY","credential-marker");
  for (const [i,dir] of [first,second].entries()) {
    await inputs(dir,i===1);
    const result=await initRepository(dir);
    expect(result.created.at(-1)).toBe("muster.yaml");
    const {config}=await loadRepoConfig(join(dir,"muster.yaml"));
    expect(Object.keys(config.layers)).toEqual(["cts","skills","tools"]);
    for (const [layer,path] of Object.entries(config.layers)) {
      let out="";
      const status=await runCli([layer,"run",join(dir,path),"--json"],{out:s=>{out+=s;},err:()=>{}});
      expect(status,layer).toBe(0);
      expect(out).not.toContain("credential-marker");
    }
    const before=await Promise.all(result.created.map(async file=>(await stat(join(dir,file),{bigint:true})).mtimeNs));
    expect((await initRepository(dir)).created).toEqual([]);
    expect(await Promise.all(result.created.map(async file=>(await stat(join(dir,file),{bigint:true})).mtimeNs))).toEqual(before);
    for(const file of result.created) {
      const bytes=await readFile(join(dir,file),"utf8");
      expect(bytes).not.toContain("credential-marker");
      if(i) expect(bytes).toBe(await readFile(join(first,file),"utf8"));
    }
  }
});

it("preserves an existing conventional manifest, ignores hidden/build inputs and names incomplete layers",async () => {
  await mkdir(join(root,"tools"));
  const native='{"cases":[]}\n';
  await writeFile(join(root,"tools/manifest.json"),native);
  await writeFile(join(root,"TOOLS.md"),"not a prescribed manifest");
  for(const name of ["dist",".private","node_modules"]) {
    await mkdir(join(root,name));await writeFile(join(root,name,"SKILL.md"),"ignored");
  }
  await writeFile(join(root,"MEMORY.md"),"private text");
  await writeFile(join(root,"AGENTS.md"),"private text");
  const result=await initRepository(root);
  expect(result.created).toEqual(["muster.yaml"]);
  expect(result.diagnostics.join(" ")).toMatch(/sop/i);
  expect(result.diagnostics.join(" ")).toMatch(/memory/i);
  expect(result.diagnostics.join(" ")).not.toContain("private text");
  expect((await loadRepoConfig(join(root,"muster.yaml"))).config.layers).toEqual({tools:"tools/manifest.json"});
  expect(await readFile(join(root,"tools/manifest.json"),"utf8")).toBe(native);
});

it("publishes an honest empty config and leaves already-existing config untouched",async () => {
  expect((await initRepository(root)).created).toEqual(["muster.yaml"]);
  expect((await loadRepoConfig(join(root,"muster.yaml"))).config.layers).toEqual({});
  await writeFile(join(root,"muster.yaml"),"handwritten marker");
  expect((await initRepository(root)).created).toEqual([]);
  expect(await readFile(join(root,"muster.yaml"),"utf8")).toBe("handwritten marker");
});

it("rejects ambiguous existing choices, foreign target files and a linked config without overwriting",async () => {
  const sentinel="sentinel";
  await writeFile(join(root,"muster-tools.json"),sentinel);
  await writeFile(join(root,"TOOLS.md"),"source");
  await expect(initRepository(root)).rejects.toThrow(/tools/);
  expect(await readFile(join(root,"muster-tools.json"),"utf8")).toBe(sentinel);
  await writeFile(join(root,"muster-tools.yaml"),"cases: []");
  await expect(initRepository(root)).rejects.toThrow(/ambiguous/i);
  await symlink(join(root,"muster-tools.json"),join(root,"muster.yaml"));
  await expect(initRepository(root)).rejects.toThrow();
  expect(await readFile(join(root,"muster-tools.json"),"utf8")).toBe(sentinel);
});

it.each(["replace","edit","throw"])("rolls back only its own receipts after an intervening %s",async mode=>{
  await inputs(root);
  const target=join(root,"muster-cts.yaml");
  const sentinel="unrelated replacement";
  io.beforeLink=async name=>{
    if(name!==join(root,"muster-skills.yaml")) return;
    if(mode==="replace"){await rename(target,target+".saved");await writeFile(target,sentinel);}
    if(mode==="edit") await writeFile(target,sentinel);
    if(mode==="throw") throw new Error("test interruption");
  };
  await expect(initRepository(root)).rejects.toThrow();
  expect(await readdir(root)).not.toContain("muster.yaml");
  if(mode==="throw") expect(await readdir(root)).not.toContain("muster-cts.yaml");
  else expect(await readFile(target,"utf8")).toBe(sentinel);
});

it("discovers single direct checks and refuses ambiguous direct sources",async () => {
  await mkdir(join(root,"app/.well-known"),{recursive:true});
  await mkdir(join(root,"app/.claude/agents"),{recursive:true});
  await mkdir(join(root,".cursor/rules"),{recursive:true});
  await writeFile(join(root,"app/.well-known/agent-card.json"),"{}");
  await writeFile(join(root,"app/HEARTBEAT.md"),"checklist");
  await symlink(join(root,"app"),join(root,"alias"));
  await initRepository(root);
  expect((await loadRepoConfig(join(root,"muster.yaml"))).config.layers).toEqual({
    "a2a-check":"app/.well-known/agent-card.json","claude-subagent":"app/.claude/agents",
    "cursor-rules":".cursor/rules","heartbeat-check":"app/HEARTBEAT.md",
  });
  await rm(join(root,"muster.yaml"));
  await writeFile(join(root,"HEARTBEAT.md"),"another");
  await expect(initRepository(root)).rejects.toThrow(/ambiguous.*heartbeat/i);
  expect(await readdir(root)).not.toContain("muster.yaml");
});

it("keeps unique relative IDs for duplicate source basenames and does not synthesize probes",async () => {
  await mkdir(join(root,"one"));await mkdir(join(root,"two"));
  for(const name of ["two","one"]) await writeFile(join(root,name,"TOOLS.md"),"endpoint-marker");
  await initRepository(root);
  const bytes=await readFile(join(root,"muster-tools.json"),"utf8");
  expect(JSON.parse(bytes).cases).toEqual(["one/TOOLS.md","two/TOOLS.md"].map(path=>({id:path,toolsFilePath:path,expect:"pass"})));
  expect(bytes).not.toContain("endpoint-marker");
});

it("leaves a complete config and no lock after concurrent initialization",async () => {
  await inputs(root);
  const attempts = await Promise.allSettled([initRepository(root),initRepository(root)]);
  expect(attempts.some(r=>r.status==="fulfilled")).toBe(true);
  const {config}=await loadRepoConfig(join(root,"muster.yaml"));
  expect(Object.keys(config.layers)).toEqual(["cts","skills","tools"]);
  expect((await readdir(root)).filter(name=>name.startsWith("."))).toEqual([]);
  expect((await initRepository(root)).created).toEqual([]);
});

it("retains a foreign config arriving during publication and rolls back only generated manifests",async () => {
  await inputs(root);
  io.beforeLink = async destination => {
    if (destination === join(root,"muster.yaml")) await writeFile(destination,"independent config");
  };
  await expect(initRepository(root)).rejects.toThrow();
  expect(await readFile(join(root,"muster.yaml"),"utf8")).toBe("independent config");
  expect((await readdir(root)).sort()).toEqual(["muster.yaml","nested"]);
});

it("checks its dependencies again when publishing config",async () => {
  await inputs(root);
  io.beforeLink = async destination => {
    if (destination === join(root,"muster.yaml")) await writeFile(join(root,"muster-cts.yaml"),"independent manifest");
  };
  await expect(initRepository(root)).rejects.toThrow(/changed/);
  expect(await readFile(join(root,"muster-cts.yaml"),"utf8")).toBe("independent manifest");
  expect((await readdir(root)).sort()).toEqual(["muster-cts.yaml","nested"]);
});

it("reuses a native heartbeat manifest even with several checklists, without reading credentials",async () => {
  await mkdir(join(root,"other"));
  await writeFile(join(root,"HEARTBEAT.md"),"a");
  await writeFile(join(root,"other/HEARTBEAT.md"),"b");
  await writeFile(join(root,"muster-heartbeat.json"),'{"cases":[]}');
  const environment = process.env;
  const reads:string[] = [];
  process.env = new Proxy(environment,{get(target,key) {
    if(typeof key === "string" && /^(MUSTER_|OPENAI_)/u.test(key)) reads.push(key);
    return Reflect.get(target,key);
  }});
  try {await initRepository(root);} finally {process.env=environment;}
  expect(reads).toEqual([]);
  expect((await loadRepoConfig(join(root,"muster.yaml"))).config.layers).toEqual({heartbeat:"muster-heartbeat.json"});
});

it("requires JSON bytes for passive A2A discovery irrespective of the extension",async () => {
  const name = "muster-a2a.yaml";
  const path = join(root,name);
  const native = async () => runCli(["a2a","run",path,"--json"],{out:()=>{},err:()=>{}});
  for (const kind of ["", "kind: static\n"]) {
    await writeFile(path,"adapter: a2a\n"+kind+"cases: []\n");
    expect(await native()).toBe(2);
    await expect(initRepository(root)).rejects.toThrow(/Unrecognized native a2a/);
    expect(await readdir(root)).toEqual([name]);
  }
  await writeFile(path,'{"adapter":"a2a","cases":[]}');
  expect(await native()).toBe(0);
  expect((await initRepository(root)).created).toEqual(["muster.yaml"]);
  expect((await loadRepoConfig(join(root,"muster.yaml"))).config.layers).toEqual({a2a:name});
});

it.each(["yaml","json"])("preserves native behavioral A2A YAML bytes under the %s extension",async extension => {
  const name = "muster-a2a."+extension;
  const path = join(root,name);
  vi.stubEnv("MUSTER_A2A_ENDPOINT",undefined);
  await copyFile(resolve("examples/a2a/behavioral-explicit.yaml"),path);
  const bytes = await readFile(path);
  expect(await runCli(["a2a","run",path,"--json"],{out:()=>{},err:()=>{}})).toBe(0);
  expect((await initRepository(root)).created).toEqual(["muster.yaml"]);
  expect((await loadRepoConfig(join(root,"muster.yaml"))).config.layers).toEqual({a2a:name});
  expect(await readFile(path)).toEqual(bytes);
});

it.each(["cts","behave","sop","skprofile","tools","skills","crosslayer"])("preserves %s YAML manifest bytes under a JSON suffix as its native loader does",async layer => {
  const name = "muster-"+layer+".json";
  const source = layer === "tools" ? "tools/mcp" : layer;
  const bytes = await readFile(resolve("examples",source,"manifest.yaml"));
  await writeFile(join(root,name),bytes);
  expect((await initRepository(root)).created).toEqual(["muster.yaml"]);
  expect((await loadRepoConfig(join(root,"muster.yaml"))).config.layers).toEqual({[layer]:name});
  expect(await readFile(join(root,name))).toEqual(bytes);
});

it.each(["heartbeat","memory","memory-utilization"])("preserves JSON-only %s admission even for a YAML filename",async layer => {
  const name = "muster-"+layer+".yaml";
  await writeFile(join(root,name),"cases: []\n");
  await expect(initRepository(root)).rejects.toThrow("Unrecognized native "+layer);
  expect(await readdir(root)).toEqual([name]);
  await writeFile(join(root,name),'{"cases":[]}');
  expect((await initRepository(root)).created).toEqual(["muster.yaml"]);
  expect((await loadRepoConfig(join(root,"muster.yaml"))).config.layers).toEqual({[layer]:name});
});
