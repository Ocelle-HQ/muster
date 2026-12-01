import { expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
const gate = await import(new URL("../../scripts/release-smoke-evidence.mjs",import.meta.url).href);
const source = "a".repeat(40), version = "2.0.0", integrity = "sha512-"+Buffer.alloc(64,7).toString("base64");
const expected = {source, version, integrity, mode:"rehearsal", run:"11", attempt:"2"};
const receipt = {...expected, ready:true};
const upload = {result:"success", id:"12", digest:"e".repeat(64)};
it("admits a measured rehearsal to the stub and blocks every incomplete boundary", () => {
  const publish = vi.fn();
  gate.admitCandidate(expected,receipt,upload); publish();
  for (const change of [{source:"b".repeat(40)}, {version:"1.0.0"}, {integrity:"other"}, {ready:false},
    {mode:"controlled"}, {run:"10"}, {attempt:"1"}]) {
    expect(()=>{gate.admitCandidate(expected,{...receipt,...change},upload);publish();}).toThrow();
  }
  for(const bad of [{...upload,result:"cancelled"},{...upload,result:"skipped"},{...upload,result:"failure"},
    {...upload,id:""},{...upload,digest:""}]) expect(()=>{gate.admitCandidate(expected,receipt,bad);publish();}).toThrow();
  expect(publish).toHaveBeenCalledOnce();
  expect(()=>gate.admitCandidate({...expected,mode:"controlled"},{...receipt,mode:"controlled"},upload)).toThrow(/native QA/i);
});
it("restricts release writes to the original job, with a successful explicit smoke handoff", () => {
  const workflow = parse(readFileSync(new URL("../../.github/workflows/release.yml",import.meta.url),"utf8"));
  expect(workflow.jobs.smoke.permissions).toEqual({contents:"read",actions:"read"});
  expect(workflow.jobs.release.needs).toEqual(["plan","smoke"]);
  expect(JSON.stringify(workflow.jobs.smoke)).not.toMatch(/NPM_BOOTSTRAP_TOKEN|id-token/);
  expect(workflow.jobs.smoke.steps.some((step:{uses?:string,if?:string})=>step.uses?.includes("upload-artifact@") && step.if?.includes("always()"))).toBe(true);
});

it("reports an unavailable runner without inventing executed assertions or exposing file contents", async () => {
  const {mkdtempSync, writeFileSync, rmSync} = await import("node:fs");
  const {tmpdir} = await import("node:os");
  const {join} = await import("node:path");
  const root = mkdtempSync(join(tmpdir(),"release-evidence-"));
  try {
    writeFileSync(join(root,"smoke.json"),"private-fixture-content");
    const dir = join(root,"measured");
    expect(gate.measure({input:root,dir,pack:root,python:"unused",expected}).ready).toBe(false);
    expect(readFileSync(join(dir,"cases.xml"),"utf8")).toContain('skipped="4"');
    const report = readFileSync(join(dir,"test-report.md"),"utf8");
    expect(report).toContain("no-go"); expect(report).not.toContain("private-fixture-content");
    expect(()=>gate.measure({input:root,dir,pack:root,python:"unused",expected})).toThrow();
  } finally { rmSync(root,{recursive:true,force:true}); }
});

it("refuses direct controlled inspection before opening the consumer", async () => {
  const runner = await import(new URL("../../scripts/release-smoke.mjs",import.meta.url).href);
  expect(()=>runner.inspectCandidate("unused","2.0.0","controlled",{},{},[])).toThrow("Smoke assertion failed");
});
