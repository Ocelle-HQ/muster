import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { renderJUnit, validateReport, type ReportV1 } from "../../src/core/report/index.js";
import { runCli } from "../../src/cli/index.js";

const hooks = vi.hoisted(() => ({
  cleanup: vi.fn<(path: string) => void>(),
  nativePath: vi.fn<(path: string) => string | undefined>(),
  discoveredName: vi.fn<(name: string) => string | undefined>(),
  open: vi.fn<(path: string) => Promise<void>>(),
  publish: vi.fn<(path: string) => Promise<void>>(),
  write: vi.fn<(path: string) => Promise<void>>(),
}));
vi.mock("node:fs/promises", async importOriginal => {
  const real = await importOriginal<typeof import("node:fs/promises")>();
  return {...real,
    unlink: async (path: string) => { hooks.cleanup(path); return real.unlink(path); },
    readdir: async (path: string) => (await real.readdir(path)).map(name => hooks.discoveredName(name) ?? name),
    lstat: async (...args: Parameters<typeof real.lstat>) => real.lstat(hooks.nativePath(String(args[0])) ?? args[0], args[1]),
    open: async (...args: Parameters<typeof real.open>) => {
      await hooks.open(String(args[0]));
      const handle = await real.open(hooks.nativePath(String(args[0])) ?? args[0], args[1], args[2]);
      if (String(args[0]).endsWith(".tmp")) await hooks.write(String(args[0]));
      return handle;
    },
    link: async (...args: Parameters<typeof real.link>) => {
      await hooks.publish(String(args[1]));
      return real.link(...args);
    },
    rename: async (...args: Parameters<typeof real.rename>) => {
      await hooks.publish(String(args[1]));
      return real.rename(...args);
    },
  };
});

let root: string;
let dir: string;
const golden = new URL("../../fixtures/report/skills.json", import.meta.url);
async function command(...args: string[]) {
  let stdout = "";
  let stderr = "";
  const status = await runCli(["report", "merge", ...args], {out: s => {stdout += s;}, err: s => {stderr += s;}});
  return {status, stdout, stderr};
}
beforeEach(async () => {
  root = await fs.mkdtemp(join(tmpdir(), "report-merge-cli-"));
  dir = join(root,"reports");
  await fs.mkdir(dir);
});
afterEach(async () => {
  vi.resetAllMocks();
  await fs.rm(root,{recursive:true,force:true});
});

it("uses deterministic candidate order, warns on unrelated entries and prints only canonical bytes", async () => {
  await fs.copyFile(golden, join(dir,"b.json"));
  await fs.copyFile(golden, join(dir,"a.json"));
  await fs.writeFile(join(dir,"unrelated.json"), '{"hello":true}');
  await fs.mkdir(join(dir,"nested"));
  await fs.writeFile(join(dir,"notes.md"), "not a report");
  await fs.writeFile(join(dir,"nested","bad.json"), "{");
  const first = await command(dir);
  expect(first.status).toBe(0);
  const report = JSON.parse(first.stdout) as ReportV1;
  expect(validateReport(report).valid).toBe(true);
  expect(first.stdout).toBe(canonicalJson(report));
  expect(report.counts.total).toBe(6);
  expect(first.stderr.match(/nested|notes\.md|unrelated\.json/g)).toEqual(["nested","notes.md","unrelated.json"]);
  expect(await command(dir,"--report-format","json")).toEqual(first);
});

it("writes only a side file and safely replaces its own previous output without recounting it", async () => {
  await fs.copyFile(golden,join(dir,"a.json"));
  const run = () => command(dir,"--output","stack.json");
  expect(await run()).toEqual({status:0,stdout:"",stderr:""});
  const single = await fs.readFile(join(dir,"stack.json"),"utf8");
  expect(await run()).toEqual({status:0,stdout:"",stderr:""});
  expect(await fs.readFile(join(dir,"stack.json"),"utf8")).toBe(single);
  await fs.copyFile(new URL("../../fixtures/report/check.json", import.meta.url),join(dir,"b.json"));
  expect(await run()).toEqual({status:1,stdout:"",stderr:""});
  const current = JSON.parse(await fs.readFile(join(dir,"stack.json"),"utf8")) as ReportV1;
  expect(current.counts.total).toBe(4);
});

it("emits a valid fatal report but no output on input, format or directory errors", async () => {
  expect((await command(dir)).status).toBe(2);
  expect((await command(join(root,"absent"))).status).toBe(2);
  const native = JSON.parse(await fs.readFile(golden,"utf8")) as ReportV1;
  native.exitCode=2; native.ok=false; native.suites=[];
  native.counts={total:0,passed:0,failed:0,skipped:0,errored:0};
  await fs.writeFile(join(dir,"fatal.json"),JSON.stringify(native));
  const valid = await command(dir);
  expect(valid.status).toBe(2);
  expect(validateReport(JSON.parse(valid.stdout)).valid).toBe(true);
  for (const [contents,pattern] of [
    ["{",/bad.json/], ['{"schemaVersion":"9"}',/bad.json.*9.*1/], ['{"suites":[]}',/bad.json/],
  ] as const) {
    await fs.writeFile(join(dir,"bad.json"),contents);
    const failing = await command(dir,"--output","stack.json");
    expect(failing.status).toBe(2); expect(failing.stdout).toBe(""); expect(failing.stderr).toMatch(pattern);
    expect(await fs.readdir(dir)).not.toContain("stack.json");
  }
  expect((await command(dir,"--report-format","md")).status).toBe(2);
});

it("preserves inputs, unrelated output, aliases and external files", async () => {
  const a = join(dir,"a.json");
  await fs.copyFile(golden,a);
  const original = await fs.readFile(a);
  const outside = join(root,"outside");
  await fs.writeFile(outside,"outside marker");
  await fs.symlink(outside,join(dir,"alias.json"));
  await fs.symlink(dir,join(root,"linked-dir"));
  const ignored = await command(dir);
  expect(ignored.status).toBe(0); expect(ignored.stderr).toContain("alias.json");
  expect((await command(join(root,"linked-dir"))).status).toBe(2);
  await fs.link(a,join(dir,"hard.json"));
  await fs.writeFile(join(dir,"unrelated.json"),'{"other":1}');
  for (const target of ["../outside.json",outside,"a.json","alias.json","hard.json","unrelated.json"]) {
    expect((await command(dir,"--output",target)).status,target).toBe(2);
  }
  expect(await fs.readFile(a)).toEqual(original);
  expect(await fs.readFile(outside,"utf8")).toBe("outside marker");
  expect(await fs.readFile(join(dir,"unrelated.json"),"utf8")).toBe('{"other":1}');
});

it.each(["regular","symlink"])("rejects a %s substitution between discovery and handle read", async kind => {
  const a = join(dir,"a.json");
  const replacement = join(root,"replacement");
  await fs.copyFile(golden,a); await fs.copyFile(golden,replacement);
  hooks.open.mockImplementationOnce(async path => {
    expect(path).toBe(a);
    await fs.unlink(a);
    if (kind === "symlink") await fs.symlink(replacement,a);
    else await fs.rename(replacement,a);
  });
  const result = await command(dir);
  expect(result.status).toBe(2); expect(result.stdout).toBe("");
});

it("preserves a destination changed after temporary creation and cleans only owned files", async () => {
  await fs.copyFile(golden,join(dir,"a.json"));
  const output = join(dir,"stack.json");
  expect((await command(dir,"--output","stack.json")).status).toBe(0);
  const other = join(dir,".keep.tmp");
  await fs.writeFile(other,"keep");
  hooks.write.mockImplementationOnce(async () => {
    await fs.writeFile(output,"unrelated replacement");
  });
  const failed = await command(dir,"--output","stack.json");
  expect(failed.status).toBe(2); expect(failed.stdout).toBe("");
  expect(await fs.readFile(output,"utf8")).toBe("unrelated replacement");
  expect((await fs.readdir(dir)).sort()).toEqual([".keep.tmp","a.json","stack.json"]);
});

it("retains the previous report and unrelated temp after a publication fault", async () => {
  await fs.copyFile(golden,join(dir,"a.json"));
  const output = join(dir,"stack.json");
  await command(dir,"--output","stack.json");
  const old = await fs.readFile(output);
  hooks.publish.mockRejectedValueOnce(new Error("injected publication failure"));
  expect((await command(dir,"--output","stack.json")).status).toBe(2);
  expect(await fs.readFile(output)).toEqual(old);
  expect((await fs.readdir(dir)).sort()).toEqual(["a.json","stack.json"]);
});

it("keeps a concurrently created output and rejects a forged prior merge marker", async () => {
  await fs.copyFile(golden,join(dir,"a.json"));
  const destination = join(dir,"stack.json");
  hooks.write.mockImplementationOnce(async () => { await fs.writeFile(destination,"other writer",{flag:"wx"}); });
  expect((await command(dir,"--output","stack.json")).status).toBe(2);
  expect(await fs.readFile(destination,"utf8")).toBe("other writer");
  const other = JSON.parse(await fs.readFile(golden,"utf8")) as ReportV1;
  other.command = "report merge";
  const bytes = canonicalJson(other);
  await fs.writeFile(destination,bytes);
  expect((await command(dir,"--output","stack.json")).status).toBe(2);
  expect(await fs.readFile(destination,"utf8")).toBe(bytes);
});

it("rejects invalid UTF-8 within otherwise valid JSON without printing report data", async () => {
  const report = JSON.parse(await fs.readFile(golden,"utf8")) as ReportV1;
  report.inputId = "synthetic-private-marker";
  const [before, after] = JSON.stringify(report).split("synthetic-private-marker");
  await fs.writeFile(join(dir,"invalid.json"),Buffer.concat([Buffer.from(before!), Buffer.from([0xff]), Buffer.from(after!)]));
  const result = await command(dir);
  expect(result).toMatchObject({status:2,stdout:""});
  expect(result.stderr).toMatch(/UTF-8.*invalid.json/);
});

it("excludes a prior output discovered under a different native spelling", async () => {
  await fs.copyFile(golden,join(dir,"a.json"));
  const run = () => command(dir,"--output","stack.json");
  expect((await run()).status).toBe(0);
  const original = await fs.readFile(join(dir,"stack.json"));
  hooks.nativePath.mockImplementation(path => path === join(dir,"STACK.json") ? join(dir,"stack.json") : path);
  hooks.discoveredName.mockImplementation(name => name === "stack.json" ? "STACK.json" : name);
  expect(await run()).toEqual({status:0,stdout:"",stderr:""});
  expect(await fs.readFile(join(dir,"stack.json"))).toEqual(original);
});

it.each([".tmp",".lock"])("preserves a published failing report's exit after %s cleanup fails", async suffix => {
  await fs.copyFile(new URL("../../fixtures/report/check.json",import.meta.url),join(dir,"input.json"));
  hooks.cleanup.mockImplementation(path => { if (path.endsWith(suffix)) throw new Error("synthetic-private-marker"); });
  const result = await command(dir,"--output","stack.json");
  expect(result).toMatchObject({status:1,stdout:""});
  expect(result.stderr).toMatch(/published.*cleanup/i);
  expect(result.stderr).not.toContain("synthetic-private-marker");
  expect(JSON.parse(await fs.readFile(join(dir,"stack.json"),"utf8")).exitCode).toBe(1);
});


it("projects the merged report through stdout, named XML and the deterministic --report side file", async () => {
  await fs.copyFile(golden, join(dir, "input.json"));
  const native = JSON.parse((await command(dir)).stdout) as ReportV1;
  const xml = renderJUnit(native);
  expect(await command(dir, "--report-format", "junit")).toEqual({status:0, stdout:xml, stderr:""});
  const reports = join(root, "junit");
  expect(await command(dir, "--report", reports, "--report-format", "junit")).toEqual({status:0, stdout:"", stderr:""});
  const filename = native.inputId.replace("merge:", "report-merge-") + ".junit.xml";
  expect(await fs.readdir(reports)).toEqual([filename]);
  expect(await fs.readFile(join(reports, filename), "utf8")).toBe(xml);
  expect(await command(dir, "--report-format", "junit", "--output", "named.junit.xml")).toEqual({status:0, stdout:"", stderr:""});
  expect(await fs.readFile(join(dir, "named.junit.xml"), "utf8")).toBe(xml);
  expect(await command(dir, "--report-format", "junit", "--output", "named.junit.xml")).toMatchObject({status:2, stdout:""});
  expect(await fs.readFile(join(dir, "named.junit.xml"), "utf8")).toBe(xml);
  const rerun = await command(dir);
  expect(rerun.stdout).toBe(canonicalJson(native));
  expect(rerun.stderr).toContain("ignored");
});


it("rejects incompatible JUnit path options before reading merge inputs", async () => {
  await fs.copyFile(golden, join(dir, "a.json"));
  await fs.symlink(dir, join(root, "linked"));
  for (const options of [
    ["--report", root],
    ["--report-format", "junit", "--report", root, "--output", "named.junit.xml"],
    ["--report-format", "junit", "--report", " "],
    ["--report-format", "junit", "--report", join(root, "linked", "nested")],
    ["--report-format", "junit", "--output", "../outside.junit.xml"],
    ["--report-format", "junit", "--output", "named.json"],
  ]) {
    const result = await command(dir, ...options);
    expect(result).toMatchObject({status:2, stdout:""});
    expect(result.stderr).toMatch(/--report|--output|real directory/u);
    expect(hooks.open).not.toHaveBeenCalled();
  }
  expect(await fs.readdir(dir)).toEqual(["a.json"]);
});

it("leaves no XML or temporary after a pre-publication JUnit destination fault", async () => {
  await fs.copyFile(golden, join(dir, "input.json"));
  const output = join(root, "results");
  hooks.publish.mockRejectedValueOnce(Object.assign(new Error("synthetic-private-marker"), {code:"EACCES"}));
  const result = await command(dir, "--report", output, "--report-format", "junit");
  expect(result).toMatchObject({status:2, stdout:""});
  expect(result.stderr).toContain("EACCES");
  expect(result.stderr).not.toContain("synthetic-private-marker");
  expect(await fs.readdir(output)).toEqual([]);
});

it.each([0, 1, 2] as const)("preserves native JUnit exit %s and exact XML after a cleanup fault", async exitCode => {
  const source = exitCode === 1 ? new URL("../../fixtures/report/check.json", import.meta.url) : golden;
  const native = JSON.parse(await fs.readFile(source, "utf8")) as ReportV1;
  if (exitCode === 2) {
    native.exitCode = 2;
    native.ok = false;
    native.suites = [];
    native.counts = {total:0, passed:0, failed:0, skipped:0, errored:0};
  }
  await fs.writeFile(join(dir,"input.json"), canonicalJson(native));
  const expected = await command(dir, "--report-format", "junit");
  expect(expected).toMatchObject({status:exitCode, stderr:""});
  if (exitCode === 2) {
    expect(expected.stdout).toContain('tests="0"');
    expect(expected.stdout).not.toContain("<testcase");
  }

  const output = join(root, "xml");
  hooks.cleanup.mockImplementation(path => {
    if (path.endsWith(exitCode === 1 ? ".lock" : ".tmp")) throw new Error("synthetic-private-marker");
  });
  const result = await command(dir, "--report", output, "--report-format", "junit");
  expect(result).toMatchObject({status:exitCode, stdout:""});
  expect(result.stderr).toMatch(/published.*cleanup/u);
  expect(result.stderr).not.toContain("synthetic-private-marker");
  const [file] = (await fs.readdir(output)).filter(name => name.endsWith(".junit.xml"));
  expect(file).toBeDefined();
  expect(await fs.readFile(join(output,file!), "utf8")).toBe(expected.stdout);
});
