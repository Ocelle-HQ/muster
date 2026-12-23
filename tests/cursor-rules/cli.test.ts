import { mkdtemp, mkdir, writeFile, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

let root:string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(),"muster-project-rules-"));
  vi.stubGlobal("fetch", () => { throw new Error("Offline test"); });
});
afterEach(async () => {
  vi.unstubAllGlobals(); vi.unstubAllEnvs();
  await rm(root,{recursive:true,force:true});
});

async function invoke(directory:string,...flags:string[]) {
  let out = "", err = "";
  const code = await runCli(["cursor-rules","check",directory,...flags],{
    out:text => {out += text;}, err:text => {err += text;},
  });
  return {code,out,err};
}
async function report(directory:string) {
  const name = (await readdir(directory)).find(n => n.endsWith(".json"))!;
  const value = JSON.parse(await readFile(join(directory,name),"utf8")) as ReportV1;
  expect(validateReport(value)).toEqual({valid:true,issues:[]});
  return value;
}

it("preserves native inventory and quotes the offending glob only in native diagnostics", async () => {
  const input = join(root,"rules"), output = join(root,"reports");
  await mkdir(input);
  const nonce = "only-in-invalid-pattern";
  const privateName = "protected-filename";
  vi.stubEnv("MUSTER_API_KEY",privateName);
  await writeFile(join(input,privateName + ".mdc"),"---\nglobs: 'src/**,," + nonce + "'\n---\nbody-private");
  await writeFile(join(input,"manual.mdc"),"manual");
  await writeFile(join(input,"always.mdc"),"---\nalwaysApply: true\n---\n");
  await writeFile(join(input,"ignored.md"),"not a rule");
  const native = await invoke(input,"--json");
  expect(native.code).toBe(1);
  expect(JSON.parse(native.out).files.map((f:{type:string})=>f.type)).toEqual(["always","ignored","manual","indeterminate"]);
  expect(JSON.parse(native.out).findings.some((f:{message:string})=>f.message.includes(JSON.stringify("src/**,,"+nonce)))).toBe(true);
  expect(await invoke(input,"--json","--report",output,"--report-format","json,md,junit")).toEqual(native);
  const saved = await report(output), suite = saved.suites[0]!;
  expect(saved.counts).toEqual({total:4,passed:2,failed:2,skipped:0,errored:0});
  expect(suite.cases.map(c=>c.evidence.measurements?.[0]?.value).sort()).toEqual(["always","ignored","indeterminate","manual"]);
  expect(suite.binding?.artifacts).toHaveLength(4);
  expect(suite.binding?.executions?.map(e=>e.method)).toEqual(["static","static","static","static"]);
  expect(suite.binding?.ruleRevisions).toHaveLength(3);
  for (const filename of await readdir(output)) {
    const bytes = await readFile(join(output,filename),"utf8");
    for (const token of [nonce,privateName,"body-private"]) expect(bytes).not.toContain(token);
  }
  expect((await invoke(input)).out).toContain("indeterminate");
});

it("keeps warning-only, clean empty directory and preflight errors distinct", async () => {
  const input = join(root,"rules");
  await mkdir(input);
  const output = join(root,"reports");
  expect((await invoke(input,"--report",output)).code).toBe(0);
  expect((await report(output)).counts.total).toBe(0);
  await writeFile(join(input,"one.mdc"),"---\nalwaysApply: false\n---\n");
  expect(await invoke(input)).toMatchObject({code:0});
  expect((await invoke(input)).out).toContain("manual-only");
  expect((await invoke(input,"--report",input,"--report-format","md")).code).toBe(2);
  expect(await readdir(input)).toEqual(["one.mdc"]);
  const fatal = join(root,"fatal");
  expect((await invoke(join(root,"missing"),"--report",fatal)).code).toBe(2);
  const failed = await report(fatal);
  expect(failed.exitCode).toBe(2);
  expect(failed.suites[0]!.cases).toEqual([]);
  expect(failed.suites[0]!.binding!.executions).toBeUndefined();
});
