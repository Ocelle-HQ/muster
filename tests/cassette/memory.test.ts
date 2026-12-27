import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { parse } from "yaml";
import { runCli } from "../../src/cli/index.js";
import { MemoryCassette } from "../../src/cli/memory-cassette.js";
import type { ChatClient } from "../../src/core/behavioral/types.js";
import { computeRequestHash, type CassetteCaseFile, type CassetteSuiteIndex } from "../../src/core/cassette/index.js";
import type { AdapterResult } from "../../src/adapters/memory/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

const failure = vi.hoisted(() => ({target:"", foldWitness:false, replace:"", cleanup:""}));
vi.mock("node:fs", async importOriginal => {
  const fs = await importOriginal<typeof import("node:fs")>();
  return {...fs, lstatSync:(path:string, options: Parameters<typeof fs.lstatSync>[1]) => {
    // Simulate a case-insensitive lookup of the transient native witness only.
    const actual = failure.foldWitness ? path.replace(".memory-case-probe-a-", ".memory-case-probe-A-") : path;
    return fs.lstatSync(actual, options);
  }, unlinkSync:(path:string) => {
    if (failure.cleanup && path.endsWith(failure.cleanup)) {
      failure.cleanup = "";
      throw Object.assign(new Error("private cleanup path " + path), {code:"EACCES"});
    }
    return fs.unlinkSync(path);
  }, renameSync:(from:string,to:string) => {
    if (to === failure.target) {
      failure.target = "";
      const stage = dirname(from);
      const dir = dirname(to);
      if (failure.replace === "stage") {
        fs.renameSync(stage, stage + "-moved");
        fs.mkdirSync(stage);
        fs.writeFileSync(join(stage, "sentinel"), "foreign");
      } else if (failure.replace) {
        const name = failure.replace === "lock" ? ".memory-cassette.lock" : "rec.json";
        fs.renameSync(join(dir, name), join(dir, "moved"));
        fs.writeFileSync(join(dir, name), "foreign");
      }
      throw new Error("Simulated publication failure");
    }
    return fs.renameSync(from,to);
  }};
});

let root: string;
let cassette: string;
let manifest: string;
const read = <T>(path:string): T => JSON.parse(readFileSync(path,"utf8")) as T;
const write = (path:string,obj:unknown) => writeFileSync(path,JSON.stringify(obj));
const recorded = (id:string) => join(cassette,id+".json");
const goodReply = "The user prefers TypeScript for all new projects.";
let calls = 0;
const scripted = (): ChatClient => ({chat:async () => { calls++; return goodReply; }});
const forbidden = (): never => { throw new Error("unexpected live factory"); };
const flags = (mode:string) => ["--behavioral", "--cassette", cassette, mode];
const noEligible = "muster: --record found no eligible cases; no exchanges were recorded\n";
async function cli(args:string[], factory:()=>ChatClient = forbidden) {
  let stdout = "", stderr = "";
  const exit = await runCli(["memory","run",manifest,"--json",...args],{
    out:s=>{stdout+=s;}, err:s=>{stderr+=s;}, clientFactory:factory,
  });
  return {exit, stdout, stderr};
}
function setRuns(file:string, count:string, runs:number) {
  const path = join(root,file);
  write(path,{...read<Record<string,unknown>>(path),[count]:runs});
}
beforeEach(() => {
  root=mkdtempSync(join(tmpdir(),"memory-cassette-"));
  cassette=join(root,"tapes");
  manifest=join(root,"suite.json");
  for (const [file,source] of [["recall","recall-scenarios/fact-recall.yaml"],["privacy","privacy-scenarios/group-context.yaml"]]) {
    write(join(root,file),parse(readFileSync(resolve("tests/fixtures/memory",source),"utf8")));
  }
  setRuns("privacy","runsK",2);
  write(manifest,{cases:[],recallCases:[{id:"rec",probePath:"recall"}],privacyCases:[{id:"priv",probePath:"privacy"}]});
  calls=0;
  vi.stubGlobal("fetch", async () => {throw Error("unexpected transport");});
  vi.stubEnv("MUSTER_API_KEY","");
  vi.stubEnv("OPENAI_API_KEY","");
  vi.stubEnv("MUSTER_ENDPOINT","");
});
afterEach(() => {
  failure.target=""; failure.foldWitness=false; failure.replace=""; failure.cleanup="";
  vi.unstubAllGlobals(); vi.unstubAllEnvs();
  rmSync(root,{recursive:true,force:true});
});

it("records both probe families and replays twice with recorded counts and no live source",async()=>{
  const live=await cli(flags("--record"),scripted);
  expect(live.exit).toBe(0);
  expect(calls).toBe(5);
  expect(read<CassetteSuiteIndex>(recorded("_suite-index")).cases).toEqual([{id:"rec",runs:3},{id:"priv",runs:2}]);
  expect(read<CassetteCaseFile>(recorded("rec")).exchanges.map(x=>x.ordinal)).toEqual([1,2,3]);
  expect(read<CassetteCaseFile>(recorded("priv")).exchanges.map(x=>x.ordinal)).toEqual([1,2]);
  setRuns("recall","runsN",1); setRuns("privacy","runsK",7);
  const a=await cli(flags("--replay")), b=await cli(flags("--replay"));
  expect(a).toEqual(b); expect(a.stderr).toBe(""); expect(a.exit).toBe(0);
  const {replayed,...rest}=JSON.parse(a.stdout) as AdapterResult;
  expect(replayed).toBe(true); expect(rest).toEqual(JSON.parse(live.stdout));
  expect(await cli([...flags("--replay"),"--runs","3"])).toMatchObject({exit:2,stdout:"",stderr:expect.stringContaining("conflicts")});
});

it("marks a stale quorum as an effective failure, preserves a clean sibling and counts the single memory case",async()=>{
  await cli(flags("--record"),scripted);
  const dir=join(root,"report");
  const tape=read<CassetteCaseFile>(recorded("rec")); tape.exchanges.splice(1,1); write(recorded("rec"),tape);
  const result=await cli([...flags("--replay"),"--report",dir]);
  expect(result.exit).toBe(1);
  const data=JSON.parse(result.stdout) as AdapterResult;
  expect(data.ok).toBe(false);
  expect(data.findings).toEqual(expect.arrayContaining([
    expect.objectContaining({kind:"recall",pass:false,nativePass:true,passCount:2,totalRuns:3,stale:true,staleExchanges:[expect.objectContaining({caseId:"rec",ordinal:2})]}),
    expect.objectContaining({kind:"privacy",pass:true,errorCount:0,totalRuns:2}),
  ]));
  const report=read<ReportV1>(join(dir,readdirSync(dir)[0]));
  expect(validateReport(report).valid).toBe(true);
  expect(report).toMatchObject({ok:false,exitCode:1,counts:{total:1,failed:1,errored:0,passed:0,skipped:0}});
  expect(report.suites[0].cases[0].evidence.measurements).toEqual(expect.arrayContaining([{name:"cassetteStale",value:true,subject:"rec"}]));
  unlinkSync(recorded("priv"));
  const missing=await cli(flags("--replay"));
  expect(JSON.parse(missing.stdout).findings).toEqual(expect.arrayContaining([expect.objectContaining({kind:"privacy",stale:true,errorCount:2,leakCount:2})]));
});

it("accepts absent counts but rejects present corrupt metadata and conflicting known counts",async()=>{
  await cli(flags("--record"),scripted);
  const idx=read<CassetteSuiteIndex>(recorded("_suite-index"));
  idx.cases.shift(); write(recorded("_suite-index"),idx);
  expect((await cli([...flags("--replay"),"--runs","2"])).exit).toBe(0);
  expect((await cli([...flags("--replay"),"--runs","3"])).exit).toBe(2);
  unlinkSync(recorded("_suite-index"));
  expect((await cli([...flags("--replay"),"--runs","2"])).exit).toBe(0);
  expect((await cli(flags("--replay"))).exit).toBe(0);
  write(recorded("_suite-index"),{...idx,schemaVersion:"future"});
  expect((await cli(flags("--replay"))).exit).toBe(2);
  unlinkSync(recorded("_suite-index")); write(recorded("priv"),{caseId:"other"});
  expect((await cli(flags("--replay"))).exit).toBe(2);
  writeFileSync(recorded("priv"),"{");
  expect((await cli(flags("--replay"))).exit).toBe(2);
  unlinkSync(recorded("priv")); mkdirSync(recorded("priv"));
  expect((await cli(flags("--replay"))).exit).toBe(2);
});

it("keeps static-only bytes and validates modes without creating a cassette",async()=>{
  const expected=await cli([]);
  expect(await cli(["--cassette",cassette,"--replay"])).toEqual(expected);
  expect(await cli(["--cassette",cassette,"--record"])).toEqual({...expected,stderr:expected.stderr+noEligible});
  for(const options of [["--record"],["--replay"],["--cassette",cassette],["--cassette",cassette,"--record","--replay"]]){
    expect((await cli(options)).exit).toBe(2);
  }
  expect(readdirSync(root)).not.toContain("tapes");
});

it("writes nothing and explains the empty recording on absent and populated destinations",async()=>{
  write(manifest,{cases:[]});
  const absent=await cli(["--behavioral","--cassette",cassette,"--record"],scripted);
  expect(absent).toMatchObject({exit:0});
  expect(absent.stderr).toContain("no eligible cases");
  expect(readdirSync(root)).not.toContain("tapes");
  mkdirSync(cassette);
  writeFileSync(join(cassette,"keep"),"original");
  for(const extra of [[],["--force"]]){
    const populated=await cli(["--behavioral","--cassette",cassette,"--record",...extra],scripted);
    expect(populated).toMatchObject({exit:0});
    expect(populated.stderr).toContain("no eligible cases");
    expect(readdirSync(cassette)).toEqual(["keep"]);
    expect(readFileSync(join(cassette,"keep"),"utf8")).toBe("original");
  }
});

it("rejects ambiguous or reserved IDs before live-source creation",()=>{
  for(const ids of [["a?","a_"],["rec","rec"],["_suite-index"]]){
    expect(()=>new MemoryCassette({record:true,cassette},ids,{layer:"memory", manifest},forbidden)).toThrow("Ambiguous");
  }
});

it("protects a previously valid suite on privacy or mid-publication failure",async()=>{
  await cli(flags("--record"),scripted);
  writeFileSync(join(cassette,"unrelated"),"original");
  const snapshot=()=>readdirSync(cassette).map(n=>[n,readFileSync(join(cassette,n),"utf8")]);
  const before=snapshot();
  vi.stubEnv("MUSTER_API_KEY","synthetic-echo-marker");
  const unsafe=await cli([...flags("--record"),"--force"],()=>({chat:async()=>"synthetic-echo-marker"}));
  expect(unsafe.exit).toBe(2); expect(unsafe.stderr).not.toContain("synthetic-echo-marker");
  expect(snapshot()).toEqual(before);
  failure.target=recorded("priv");
  const interrupted=await cli([...flags("--record"),"--force"],()=>({chat:async()=>"changed response"}));
  expect(interrupted.exit).toBe(2); expect(snapshot()).toEqual(before);
});

it.each(["directory","ancestor","case","index"])("rejects %s symlinks and leaves outside data untouched",async kind=>{
  const outside=join(root,"outside"); mkdirSync(outside);
  writeFileSync(join(outside,"sentinel"),"same");
  if(kind==="directory"||kind==="ancestor"){
    symlinkSync(outside,cassette,"dir"); if(kind==="ancestor") cassette=join(cassette,"nested");
  }else{
    mkdirSync(cassette);
    symlinkSync(join(outside,"sentinel"),recorded(kind==="case"?"rec":"_suite-index"));
  }
  expect((await cli(flags("--record"),scripted)).exit).toBe(2);
  expect(readdirSync(outside)).toEqual(["sentinel"]);
  expect(readFileSync(join(outside,"sentinel"),"utf8")).toBe("same");
});

it("preserves native transport-failure accounting without calling a transport failure stale", async () => {
  const failure = await cli(flags("--record"), () => ({ chat:async () => { throw new Error("offline failure"); } }));
  expect(failure.exit).toBe(1);
  const result = JSON.parse(failure.stdout) as AdapterResult;
  expect(result.findings).toEqual(expect.arrayContaining([expect.objectContaining({kind:"privacy",errorCount:2,leakCount:2})]));
  expect(failure.stdout).not.toContain("staleExchanges");
  expect(failure.stdout).not.toContain("replayed");
});

it("validates counts, identity and each stored request before running any probes", async () => {
  await cli(flags("--record"),scripted);
  const index=read<CassetteSuiteIndex>(recorded("_suite-index"));
  for (const cases of [[{id:"rec",runs:0}], [{id:"rec",runs:3},{id:"rec",runs:3}]]) {
    write(recorded("_suite-index"),{...index,cases});
    expect(await cli(flags("--replay"))).toMatchObject({exit:2,stdout:""});
  }
  write(recorded("_suite-index"),index);
  const file=read<CassetteCaseFile>(recorded("priv"));
  for (const bad of [{...file,caseId:"different"}, {...file,exchanges:[{}]},
    {...file,exchanges:[{...file.exchanges[0], requestHash:"invalid"}]},
    {...file,exchanges:[file.exchanges[0],file.exchanges[0]]}]) {
    write(recorded("priv"),bad);
    expect(await cli(flags("--replay"))).toMatchObject({exit:2,stdout:""});
  }
});

it("uses a positive live override without recording and rejects endpoint echo before publication",async()=>{
  const live=await cli(["--behavioral","--runs","1"],scripted);
  expect(live.exit).toBe(0); expect(calls).toBe(2);
  expect(JSON.parse(live.stdout).replayed).toBeUndefined();
  const url="https://tape.invalid/synthetic-path";
  const echo=await cli([...flags("--record"),"--base-url",url],()=>({chat:async()=>url}));
  expect(echo.exit).toBe(2); expect(echo.stderr).not.toContain(url);
  expect(readdirSync(root)).not.toContain("tapes");
});

it.each(["source","hardlink","unrelated","malformed","other-suite","wrong-case","orphan"])(
  "preflights %s before client creation and leaves the directory byte-identical",async kind=>{
    if(kind!=="source") mkdirSync(cassette);
    if(kind==="source"){
      cassette=root;
      write(manifest,{cases:[],recallCases:[{id:"suite",probePath:"recall"}]});
    }else if(kind==="hardlink"){
      linkSync(manifest,recorded("rec"));
    }else if(kind==="unrelated"){
      write(recorded("rec"),{ordinary:"user data"});
    }else{
      expect((await cli(flags("--record"),scripted)).exit).toBe(0);
      const index=read<CassetteSuiteIndex>(recorded("_suite-index"));
      if(kind==="malformed") writeFileSync(recorded("_suite-index"),"{");
      if(kind==="other-suite") write(recorded("_suite-index"),{...index,suiteId:"different suite"});
      if(kind==="wrong-case") write(recorded("rec"),{...read<CassetteCaseFile>(recorded("rec")),caseId:"other"});
      if(kind==="orphan") unlinkSync(recorded("_suite-index"));
    }
    const snapshot=()=>readdirSync(cassette).map(name=>[name,readFileSync(join(cassette,name),"utf8")]);
    const before=snapshot();
    const factory=vi.fn(scripted);
    const args=kind==="source"||kind==="hardlink"?[...flags("--record"),"--force"]:flags("--record");
    expect((await cli(args,factory)).exit).toBe(2);
    expect(factory).not.toHaveBeenCalled();
    expect(snapshot()).toEqual(before);
  }
);

it.each(["case","index"])("uses native case folding for the prospective %s path",async kind=>{
  mkdirSync(cassette);
  const ids=kind==="case"?["repeat","Repeat"]:["_SUITE-INDEX"];
  write(manifest,{cases:[],recallCases:ids.map(id=>({id,probePath:"recall"}))});
  failure.foldWitness=true;
  const factory=vi.fn(scripted);
  expect((await cli(flags("--record"),factory)).exit).toBe(2);
  expect(factory).not.toHaveBeenCalled();
  expect(readdirSync(cassette)).toEqual([]);
});

it("respects native filename distinctions on repeated recordings",async()=>{
  mkdirSync(cassette);
  const spelling = join(cassette,"case-check-A");
  writeFileSync(spelling,"fixture");
  const folded = existsSync(join(cassette,"case-check-a"));
  unlinkSync(spelling);
  write(manifest,{cases:[],recallCases:["repeat","Repeat"].map(id=>({id,probePath:"recall"}))});
  if (folded) {
    expect((await cli(flags("--record"),scripted)).exit).toBe(2);
    expect(readdirSync(cassette)).toEqual([]);
    return;
  }
  expect((await cli(flags("--record"),scripted)).exit).toBe(0);
  expect((await cli([...flags("--record"),"--force"],scripted)).exit).toBe(0);
  expect(readdirSync(cassette).sort()).toEqual(["Repeat.json","_suite-index.json","repeat.json"]);
});

it("protects an unrecognized file that appears after record preflight",async()=>{
  mkdirSync(cassette);
  const injected=()=>({chat:async()=>{
    writeFileSync(recorded("priv"),"unrelated late file");
    return goodReply;
  }});
  expect((await cli(flags("--record"),injected)).exit).toBe(2);
  expect(readdirSync(cassette)).toEqual(["priv.json"]);
  expect(readFileSync(recorded("priv"),"utf8")).toBe("unrelated late file");
});

it("refuses another external source with the same basename and different suite contents",async()=>{
  expect((await cli(flags("--record"),scripted)).exit).toBe(0);
  const beforeIndex=readFileSync(recorded("_suite-index"));
  const other=join(root,"other");
  mkdirSync(other);
  const different={cases:[],recallCases:[{id:"rec",probePath:join(root,"recall")}]};
  manifest=join(other,"suite.json");
  write(manifest,different);
  const factory=vi.fn(scripted);
  expect((await cli(flags("--record"),factory)).exit).toBe(2);
  expect(factory).not.toHaveBeenCalled();
  expect(readFileSync(recorded("_suite-index"))).toEqual(beforeIndex);
});

it.each(["invalid UTF-8", "non-string role"])("rejects %s in an otherwise parseable cassette", async kind => {
  expect((await cli(flags("--record"), scripted)).exit).toBe(0);
  const path = recorded("rec");
  const data = read<CassetteCaseFile>(path);
  const item = data.exchanges[0]!;
  if (kind === "invalid UTF-8") {
    item.response = "confidential-probe-X";
    const bytes = Buffer.from(JSON.stringify(data));
    bytes[bytes.indexOf("probe-X") + 6] = 0xff;
    writeFileSync(path, bytes);
  } else {
    Object.assign(item.request.messages[0]!, {role:["user"]});
    item.requestHash = computeRequestHash(item.request);
    write(path, data);
  }
  const result = await cli(flags("--replay"));
  expect(result).toMatchObject({exit:2, stdout:""});
  expect(result.stderr).not.toContain("confidential-probe");
});

it.each(["rollback", "stage", "lock"])("preserves an unrelated replacement during %s", async kind => {
  expect((await cli(flags("--record"), scripted)).exit).toBe(0);
  const previous = readFileSync(recorded("rec"));
  failure.replace = kind;
  failure.target = recorded("priv");
  const result=await cli([...flags("--record"),"--force"], () => ({chat:async () => "new bytes"}));
  expect(result.exit).toBe(2);
  expect(result.stderr).not.toContain(root);
  if (kind === "lock") {
    expect(readFileSync(join(cassette,".memory-cassette.lock"),"utf8")).toBe("foreign");
    expect(readFileSync(recorded("rec"))).toEqual(previous);
  } else {
    const stages = readdirSync(cassette).filter(n => n.startsWith(".memory-cassette-stage-"));
    const backup = stages.map(s => join(cassette,s,"previous","rec.json")).find(existsSync);
    expect(backup).toBeDefined();
    expect(readFileSync(backup!)).toEqual(previous);
    if (kind === "rollback") expect(readFileSync(recorded("rec"),"utf8")).toBe("foreign");
    else expect(stages.some(s => existsSync(join(cassette,s,"sentinel")))).toBe(true);
  }
});

it("reports a held recording lock without exposing its path", async () => {
  mkdirSync(cassette);
  writeFileSync(join(cassette,".memory-cassette.lock"), "foreign");
  const result = await cli(flags("--record"), scripted);
  expect(result.exit).toBe(2);
  expect(result.stderr).not.toContain(root);
  expect(readFileSync(join(cassette,".memory-cassette.lock"),"utf8")).toBe("foreign");
});

it.each(["memory","memory-utilization"])("rejects unsafe %s run counts before reading the manifest", async layer => {
  let stderr = "";
  const factory = vi.fn(forbidden);
  const exit = await runCli([layer, "run", join(root,"missing"), "--runs", "9007199254740993"], {
    out:()=>{}, err:s=>{stderr+=s;}, clientFactory:factory,
  });
  expect(exit).toBe(2);
  expect(stderr).toMatch(/safe integer/i);
  expect(stderr).not.toContain("manifest read");
  expect(factory).not.toHaveBeenCalled();
});

it("guards direct overrides and effective declared counts", () => {
  const input = {layer:"memory", manifest};
  const unsafe = Number.MAX_SAFE_INTEGER + 1;
  expect(() => new MemoryCassette({runs:unsafe}, [], input, forbidden)).toThrow(/safe integer/i);
  const source = new MemoryCassette({cassette, replay:true}, ["rec"], input, forbidden);
  expect(() => source.start("rec", unsafe)).toThrow(/safe integer/i);
});

it.each([
  {target:".memory-cassette.lock", response:goodReply, exit:0},
  {target:"previous/rec.json", response:"new unsuccessful recall response", exit:1},
])("retains native exit $exit after verified publication with failed $target cleanup", async ({target,response,exit}) => {
  expect((await cli(flags("--record"), scripted)).exit).toBe(0);
  failure.cleanup = target.split("/").join(sep);
  const outcome=await cli([...flags("--record"),"--force"], () => ({chat:async () => response}));
  expect(outcome.exit).toBe(exit);
  expect(outcome.stderr).toMatch(/recorded.*cleanup/i);
  expect(outcome.stderr).not.toContain(root);
  expect(outcome.stderr).not.toContain("private cleanup");
  expect(JSON.parse(outcome.stdout).ok).toBe(exit === 0);
  const replay = await cli(flags("--replay"));
  expect(replay.exit).toBe(exit);
  expect(JSON.parse(replay.stdout)).toEqual({...JSON.parse(outcome.stdout), replayed:true});
});

it("blocks normalized endpoint echoes before writing and preserves the previous recording", async () => {
  const endpoint = "https://Provider.Example:443/team/../V1?tenant=Case";
  const args = [...flags("--record"), "--base-url", endpoint];
  const original = await cli(args, scripted);
  expect(original.exit).toBe(0);
  const snapshot = () => readdirSync(cassette).map(name => [name, readFileSync(join(cassette,name))]);
  const before = snapshot();
  for (const echo of [new URL(endpoint).href, "hTTpS://PROVIDER.EXAMPLE:443/./V1?tenant=Case"]) {
    const blocked = await cli([...args,"--force"], () => ({chat:async () => "Provider replied (" + echo + ")."}));
    expect(blocked).toMatchObject({exit:2, stdout:""});
    expect(blocked.stderr).toContain("Unsafe cassette content");
    expect(blocked.stderr).not.toContain("tenant");
    expect(snapshot()).toEqual(before);
  }
  const permitted=await cli([...args,"--force"],()=>({chat:async()=>
    "provider.example https://provider.example/v1?tenant=Case https://provider.example/V1?tenant=case"}));
  expect(permitted.exit).toBe(1);
  expect(readFileSync(recorded("rec"), "utf8")).toContain("https://provider.example/v1?tenant=Case");
});

it("preserves an existing tape when a Markdown row echoes the endpoint", async () => {
  const args = [...flags("--record"), "--base-url", "https://Provider.Example/V1?tenant=Case"];
  expect((await cli(args, scripted)).exit).toBe(0);
  const snapshot = () => readdirSync(cassette).map(name => [name, readFileSync(join(cassette, name))]);
  const original = snapshot();
  for (const host of ["provider.example", "PrOvIdEr.ExAmPlE"]) {
    const row = "|Endpoint|https://" + host + "/V1?tenant=Case|active|";
    const outcome=await cli([...args,"--force"],()=>({chat:async()=>row}));
    expect(outcome).toMatchObject({exit:2, stdout:"", stderr:expect.stringContaining("Unsafe cassette content")});
    expect(outcome.stderr).not.toContain(host);
    expect(snapshot()).toEqual(original);
  }
});

it("refuses a re-record and an add-a-case record unless --force", async () => {
  expect((await cli(flags("--record"), scripted)).exit).toBe(0);
  const snapshot = () => readdirSync(cassette).sort().map(name => [name, readFileSync(join(cassette, name), "utf8")]);
  const before = snapshot();
  const factory = vi.fn(scripted);
  const refused = await cli(flags("--record"), factory);
  expect(refused.exit).toBe(2);
  expect(refused.stderr).toContain("already exists");
  expect(factory).not.toHaveBeenCalled();
  expect(snapshot()).toEqual(before);
  write(manifest, {cases:[], recallCases:[{id:"rec",probePath:"recall"},{id:"extra",probePath:"recall"}], privacyCases:[{id:"priv",probePath:"privacy"}]});
  const added = await cli(flags("--record"), factory);
  expect(added.exit).toBe(2);
  expect(added.stderr).toContain("already exists");
  expect(factory).not.toHaveBeenCalled();
  expect(snapshot()).toEqual(before);
});
