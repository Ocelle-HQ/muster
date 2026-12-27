import { createHash } from "node:crypto";
import { lintTOOLSFile } from "../../src/adapters/tools/lint.js";
import { expect, it } from "vitest";
import { Projection, projectCts, projectCrossLayerStaticCase, projectHeartbeatCheck, projectTools, withFindingIdentity } from "../../src/cli/report/static.js";
import { canonicalJson } from "../../src/core/canonical-json.js";

function heartbeat(uri: string, lines: number[]) {
  return projectHeartbeatCheck({path:uri,ok:true,isEmpty:false,itemCount:lines.length,
    findings:lines.map(line=>({rule:"heartbeat/check",message:"An observation",severity:"advisory",
      citation:"rubric",location:{line}}))}, {uri,uriBaseId:"projectRoot"}).suites[0].cases[0].evidence.findings!;
}

it("retains diagnostic lines while line insertion preserves a known path-bound hash", () => {
  const uri = "checklists/today.md";
  const [before] = heartbeat(uri,[3]);
  const [after] = heartbeat(uri,[4]);
  expect(after.location?.region?.startLine).toBe(4);
  expect(after.fingerprint).toBe(before.fingerprint);
  const tuple = ["muster-finding-v2","heartbeat","heartbeat/check",["projectRoot",uri],"heartbeat","checklist",null,null,1];
  expect(after.fingerprint).toBe(createHash("sha256").update(canonicalJson(tuple)).digest("hex"));
  expect(heartbeat("checklists/renamed.md",[4])[0].fingerprint).not.toBe(after.fingerprint);
});

it("numbers indistinguishable duplicates within their key and shifts after deletion", () => {
  const original = heartbeat("a.md",[2,3,7]);
  expect(new Set(original.map(f=>f.fingerprint)).size).toBe(3);
  const after = heartbeat("a.md",[3,7]);
  expect(after.map(f=>f.fingerprint)).toEqual(original.slice(0,2).map(f=>f.fingerprint));
});

it("uses the original input, suite and case when a portable physical owner is unavailable", () => {
  function hash(inputId:string, suite:string, caseId?:string, uri?:string) {
    return withFindingIdentity({inputId,projectId:value => value.includes("private-test") ? null : value}, () =>
      new Projection("heartbeat",suite).finding({rule:"check",level:"note",message:"text",caseId,location:{uri}}).fingerprint);
  }
  const input = "heartbeat:project:one.yaml";
  const first = hash(input,"suite","a");
  expect(hash(input,"suite","a","/outside/file")).toBe(first);
  expect(hash(input,"suite","a","private-test/file")).toBe(first);
  expect(hash(input,"suite","a","C:\\outside\\file")).toBe(first);
  expect(hash(input,"suite","a","../outside")).toBe(first);
  expect(new Set([first,hash(input,"other","a"),hash(input,"suite","b"),hash(input,"suite"),
    hash("heartbeat:project:two.yaml","suite","a")]).size).toBe(5);
  expect(hash(input,"suite","a","local/file")).toBe(hash("another-input","suite","a","local/file"));
});

it("uses only projected aliases and stable native members in a protected identity", () => {
  function hash(value:string) {
    const projectId = (id:string) => id.startsWith("private-") ? "safe-alias" : id;
    return withFindingIdentity({inputId:"safe-input", projectId}, () =>
      new Projection("skills").finding({rule:value,caseId:value,member:value,discriminator:[value],
        location:{uri:value},level:"warning",message:value}).fingerprint);
  }
  expect(hash("private-first")).toBe(hash("private-second"));
  const expected = ["muster-finding-v2","skills","safe-alias","safe-input","skills","safe-alias","safe-alias",["safe-alias"],1];
  expect(hash("private-first")).toBe(createHash("sha256").update(canonicalJson(expected)).digest("hex"));
});

it("keeps unnamed MCP locations accurate without binding fingerprints to their array positions", () => {
  function mcp(indices:number[]) {
    return projectTools([{id:"tools-case",passed:false,mcpReport:{ok:false,findings:indices.map(index=>({
      kind:"mcp-tool-name",index,field:"name",message:"Missing name",citedRubric:"MCP",
    }))}}]).suites[0].cases[0].evidence.findings!;
  }
  const original = mcp([0,2]);
  const shifted = mcp([1,3]);
  expect(original.map(f=>f.fingerprint)).toEqual(shifted.map(f=>f.fingerprint));
  expect(shifted.map(f=>f.location?.logicalPath)).toEqual(["tools[1].name","tools[3].name"]);
  expect(new Set(original.map(f=>f.fingerprint)).size).toBe(2);
});

it("isolates each crosslayer layer pair from unrelated siblings and clause or winner changes", () => {
  type Native = Parameters<typeof projectCrossLayerStaticCase>[1][number];
  const base:Native = {type:"resolved-by-precedence",severity:"warning",layers:["persona","sop"],
    winner:"sop",clauseA:"Clause one",clauseB:"Clause two",citedSource:"rubric"};
  const other:Native = {...base,layers:["sop","skill"]};
  function keys(rows:Native[]) {
    return projectCrossLayerStaticCase({id:"case",passed:true},rows,new Projection("crosslayer"))
      .evidence.findings!.map(f=>f.fingerprint);
  }
  expect(keys([other,{...base,winner:"persona",clauseA:"Changed text"}])).toEqual(keys([base,other]).reverse());
});

it("derives CTS mismatches from their owner's per-key ordinal, excluding exception text and position", () => {
  const native = {spec:"1",soul_id:"example",mode:"strict" as const,profile:"default",state:null,
    ok:true,errors:[],warnings:[]};
  const rows = projectCts([{id:"c",passed:false,mismatches:["first","second"],report:native}])
    .suites[0].cases[0].evidence.findings!;
  const expected = [1,2].map(ordinal => createHash("sha256").update(canonicalJson([
    "muster-finding-v2","cts","expectation-mismatch","cts","cts","c",null,null,ordinal,
  ])).digest("hex"));
  expect(rows.map(f=>f.fingerprint)).toEqual(expected);
});

it("retains a logical field through severity changes and shifts in a displayed array subscript", () => {
  function one(index:number, warning:boolean) {
    return new Projection("a2a").finding({rule:"structure",caseId:"card",
      location:{uri:"card.json",logicalPath:`skills[${index}].description`},
      level:warning ? "warning" : "error",message:warning ? "warning text" : "error text"});
  }
  expect(one(0,true).fingerprint).toBe(one(2,false).fingerprint);
  expect(one(2,false).location?.logicalPath).toBe("skills[2].description");
});

it("retains the missing tools section identity after restoring the required overview", () => {
  function missing(headings:string[]) {
    const lintReport = lintTOOLSFile({path:"TOOLS.md",tools:[],sections:new Map(headings.map(h=>[h,""]))});
    const result = projectTools([{id:"lint",passed:false,lintReport}],uri=>({uri}));
    return result.suites[0].cases[0].evidence.findings!;
  }
  const [overview, tools] = missing([]);
  const [remaining] = missing(["overview"]);
  expect(remaining.message).toBe("missing-required-section: tools");
  expect(remaining.fingerprint).toBe(tools.fingerprint);
  expect(remaining.fingerprint).not.toBe(overview.fingerprint);
});
