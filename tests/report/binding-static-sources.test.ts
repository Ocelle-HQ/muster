import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, relative, resolve } from "node:path";
import { expect, it, vi } from "vitest";
import { rfc1Adapter } from "../../src/adapters/rfc1/index.js";
import { loadManifest as loadCtsManifest, isManifestError, ManifestParseError, ManifestReadError } from "../../src/core/cts/manifest.js";
import { runCts } from "../../src/core/cts/runner.js";
import { runManifest as runHeartbeat, type CaseResult as HeartbeatResult } from "../../src/adapters/heartbeat/index.js";
import { loadMcpCaseInputs, runManifest as runTools, runBudgetedManifest as runBudgetedTools } from "../../src/adapters/tools/index.js";
import { createSpecKittyProfileAdapter } from "../../src/adapters/spec-kitty-profile/index.js";
import { loadSkProfileManifest, resolveSkProfileManifestPaths, type SkProfileManifest } from "../../src/adapters/spec-kitty-profile/manifest.js";
import { parseSkill } from "../../src/adapters/skills/index.js";
import { createReportInputCapture, projectReportArtifacts, type ReportInputObservation } from "../../src/core/report/binding.js";
import { RequestBudget } from "../../src/core/behavioral/request-budget.js";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("observes the exact ordinary SKILL.md bytes read by the native parser", () => {
  const skillDir = resolve("examples/skills/valid/weather-lookup");
  const path = resolve(skillDir,"SKILL.md");
  const capture = createReportInputCapture();
  const native = parseSkill(skillDir);
  expect(capture.run(() => parseSkill(skillDir))).toEqual(native);
  expect(capture.snapshot()).toEqual([{path,role:"checked-file",sha256:digest(readFileSync(path))}]);
});

function observedFile(path: string, role: ReportInputObservation["role"]) {
  const full = resolve(path);
  return {path:full, role, sha256:digest(readFileSync(full))};
}

it("records CTS manifest, selected root, actual reference and expected bytes only", async () => {
  const capture = createReportInputCapture();
  const result = await capture.run(async () => {
    const cases = await loadCtsManifest("cts/manifest.yaml");
    if (isManifestError(cases)) throw new Error("expected valid CTS fixture");
    return runCts(rfc1Adapter,cases,{filter:id => id === "merge_scalar_replace"});
  });
  expect(result).toMatchObject([{id:"merge_scalar_replace", passed:true}]);
  const dir = "cts/fixtures/merge/scalar_replace/";
  const expected = [
    observedFile("cts/manifest.yaml","manifest"),
    observedFile(dir+"Soul.md","checked-file"),
    observedFile(dir+"base.md","fixture"),
    observedFile(dir+"expected.json","fixture"),
  ];
  expect(capture.snapshot()).toEqual(expected);
  const projected = projectReportArtifacts(capture.snapshot(), input => relative(process.cwd(),input.path).replaceAll("\\","/"));
  expect(projected.map(artifact => artifact.id)).toEqual([
    dir+"Soul.md",dir+"base.md",dir+"expected.json","cts/manifest.yaml",
  ]);
});

it("includes complete malformed manifest bytes but omits an unreadable source", async () => {
  const dir = await mkdtemp(resolve(tmpdir(),"muster-binding-bad-"));
  try {
    const path = resolve(dir,"invalid.yaml");
    await writeFile(path,Buffer.from("\ufeffnot: [valid\r\n","utf8"));
    const capture = createReportInputCapture();
    const [malformed, missing] = await capture.run(() =>
      Promise.allSettled([loadCtsManifest(path),loadCtsManifest(resolve(dir,"missing.yaml"))]));
    expect(malformed.status).toBe("rejected");
    expect(missing.status).toBe("rejected");
    expect(malformed.status === "rejected" ? malformed.reason : undefined).toBeInstanceOf(ManifestParseError);
    expect(missing.status === "rejected" ? missing.reason : undefined).toBeInstanceOf(ManifestReadError);
    expect(capture.snapshot()).toEqual([observedFile(path,"manifest")]);
  } finally { await rm(dir,{recursive:true,force:true}); }
});

it("keeps skipped Heartbeat inputs unread and records tick/config bytes only after dispatch", async () => {
  const dir = "fixtures/cassettes/heartbeat/";
  const path = dir+"manifest.json";
  vi.stubEnv("MUSTER_ENDPOINT", undefined);
  vi.stubEnv("MUSTER_BASE_URL", undefined);
  try {
    const offline = createReportInputCapture();
    const skipped = await offline.run(() => runHeartbeat(path));
    expect(skipped.skipped).toBe(3);
    expect(offline.snapshot()).toEqual([
      observedFile(path,"manifest"),observedFile(dir+"interval.json","fixture"),
      observedFile(dir+"HEARTBEAT.md","checked-file"),
    ]);

    const measured = createReportInputCapture();
    const chat = vi.fn(async () => "HEARTBEAT_OK");
    const result = await measured.run(() => runHeartbeat(path,undefined,{
      configureBehavioral:() => () => ({client:{chat},runs:1,stale:[]}),
    }));
    expect(chat).toHaveBeenCalledTimes(3);
    expect(result.skipped).toBe(0);
    expect(measured.snapshot()).toEqual(expect.arrayContaining([
      observedFile(dir+"nothing-due.json","fixture"),
      observedFile(dir+"due.json","fixture"),
      observedFile(dir+"repeat.json","fixture"),
    ]));
    expect(measured.snapshot().filter(input => input.role === "manifest")).toHaveLength(1);
  } finally { vi.unstubAllEnvs(); }
});

it("reports only admitted Heartbeat attempts with the exact requested model and final result identity", async () => {
  const pattern = "fixtures/cassettes/heartbeat/manifest.json";
  vi.stubEnv("MUSTER_ENDPOINT","http://synthetic.invalid/v1");
  vi.stubEnv("MUSTER_BASE_URL",undefined);
  vi.stubEnv("MUSTER_API_KEY",undefined);
  vi.stubEnv("MUSTER_MODEL","offline-heartbeat");
  const fetcher = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    expect(body.model).toBe("offline-heartbeat");
    expect(body).not.toHaveProperty("temperature");
    return Response.json({choices:[{message:{content:"HEARTBEAT_OK"}}]});
  });
  vi.stubGlobal("fetch",fetcher);
  try {
    const live = new Map<HeartbeatResult,string>();
    const observeLive = (result: HeartbeatResult, model: string) => { live.set(result,model); };
    const full = await runHeartbeat(pattern,undefined,{observeLive});
    expect(full.results.filter(result => live.has(result)).map(result => result.id)).toEqual([
      "hb-action","hb-idempotency","hb-quiet",
    ]);
    expect([...live.values()]).toEqual(["offline-heartbeat","offline-heartbeat","offline-heartbeat"]);
    expect(fetcher).toHaveBeenCalledTimes(9);

    live.clear();
    fetcher.mockClear();
    const denied = await runHeartbeat(pattern,undefined,{budget:new RequestBudget(0),observeLive});
    expect(denied.results[0]?.status).toBe("errored");
    expect(live.size).toBe(0);
    expect(fetcher).not.toHaveBeenCalled();

    const cut = await runHeartbeat(pattern,undefined,{budget:new RequestBudget(1),observeLive});
    expect(cut.results[0]).toMatchObject({id:"hb-quiet",status:"errored"});
    expect([...live.keys()]).toEqual([cut.results[0]]);
    expect(live.has(cut.results[0]!)).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(1);
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});

it("records the original tools scenario after the injected provider replaces it", async () => {
  const root = await mkdtemp(resolve(tmpdir(),"muster-tool-read-"));
  const scenario = resolve(root,"selected.json");
  const toolsPath = resolve("tests/tools/fixtures/tools-md/well-formed.md");
  const caseInput = {id:"selected",toolsFilePath:toolsPath,selectionScenarioPaths:[scenario]};
  const raw = Buffer.from('{"id":"weather","scenario":"Check the town forecast.","expectedAxis":"abstain","runs":1,"pass_threshold":1}\r\n');
  try {
    await writeFile(scenario,raw);
    const offline = createReportInputCapture();
    const send = vi.fn(async () => {
      await writeFile(scenario,'{"replacement":true}');
      return Response.json({choices:[{message:{content:"Forecast noted.",tool_calls:[]}}]});
    });
    const quiet = await offline.run(() => runTools([caseInput], {fetcher:send}));
    expect(quiet[0]?.selectionVerdicts).toBeUndefined();
    expect(send).not.toHaveBeenCalled();
    expect(offline.snapshot()).toEqual([observedFile(toolsPath,"checked-file")]);

    const live = createReportInputCapture();
    const selected = await live.run(() => runTools([caseInput], {endpoint:"http://synthetic.invalid/v1",fetcher:send}));
    expect(send).toHaveBeenCalledTimes(1);
    expect(selected[0]?.selectionVerdicts).toMatchObject([{id:"weather",axis:"abstain",passed:true}]);
    expect(live.snapshot()).toEqual([observedFile(toolsPath,"checked-file"),
      {path:scenario,role:"fixture",sha256:digest(raw)},
    ]);
    expect(digest(readFileSync(scenario))).not.toBe(digest(raw));

    // A cut after an admitted request preserves that run. Rejected requests and
    // unexecuted suffix cases leave no measured selection attempts.
    await writeFile(scenario,raw.toString().replace('"runs":1','"runs":2'));
    send.mockClear();
    const cut = await runBudgetedTools([caseInput,{...caseInput,id:"suffix"}],
      {endpoint:"http://synthetic.invalid/v1",fetcher:send},new RequestBudget(1));
    expect(send).toHaveBeenCalledTimes(1);
    expect(cut).toMatchObject([
      {id:"selected",status:"errored",observedRuns:[{scenario:"weather",run:{passed:true}}]},
      {id:"suffix",status:"errored"},
    ]);
    expect(cut[1]).not.toHaveProperty("observedRuns");

    send.mockClear();
    await writeFile(scenario,raw);
    const denied = await runBudgetedTools([caseInput],
      {endpoint:"http://synthetic.invalid/v1",fetcher:send},new RequestBudget(0));
    expect(send).not.toHaveBeenCalled();
    expect(denied[0]).not.toHaveProperty("observedRuns");
  } finally { await rm(root,{recursive:true,force:true}); }
});

it("observes only the MCP descriptor and pin actually read and retains strict decoding", async () => {
  const path = "examples/tools/mcp/";
  const descriptor = resolve(path+"current-tools.json");
  const pin = resolve(path+"tools.pin.json");
  const kase = {id:"sample",toolsFilePath:"unused.md",envDescriptorPath:descriptor,mcp:{pinPath:pin}};
  const capture = createReportInputCapture();
  const result = await capture.run(() => loadMcpCaseInputs(kase));
  expect(result.descriptor.ok).toBe(true);
  expect(result.approved).toBeDefined();
  expect(capture.snapshot()).toEqual([observedFile(descriptor,"fixture"),observedFile(pin,"fixture")]);

  const dir = await mkdtemp(resolve(tmpdir(),"muster-mcp-raw-"));
  try {
    const invalid = resolve(dir,"bad.json");
    await writeFile(invalid,Buffer.from([0xff]));
    const malformed = createReportInputCapture();
    await expect(malformed.run(() => loadMcpCaseInputs({...kase,envDescriptorPath:invalid}))).rejects.toThrow();
    expect(malformed.snapshot()).toEqual([observedFile(invalid,"fixture")]);
  } finally { await rm(dir,{recursive:true,force:true}); }
});

it("scopes concurrent skprofile reads independently and ignores existence-only doctrine checks", async () => {
  const roots = await Promise.all([0,1].map(() => mkdtemp(resolve(tmpdir(),"muster-profile-read-"))));
  const fixture = resolve("examples/skprofile");
  const quietManifest = await loadSkProfileManifest(resolve(fixture,"manifest.yaml")) as SkProfileManifest;
  const captures = roots.map(() => createReportInputCapture());
  try {
    await Promise.all(roots.map(async (root, i) => {
      await cp(fixture,root,{recursive:true});
      const manifestPath = resolve(root,"manifest.json");
      const manifest = resolveSkProfileManifestPaths(quietManifest,root);
      await writeFile(manifestPath,JSON.stringify(manifest) + (i ? "\r\n" : "\n"));
      const capture = captures[i]!;
      const result = await capture.run(async () => {
        const input = await loadSkProfileManifest(manifestPath) as SkProfileManifest;
        return createSpecKittyProfileAdapter().run(resolveSkProfileManifestPaths(input,dirname(manifestPath)));
      });
      expect(result.ok).toBe(true);
      const actual = capture.snapshot();
      expect(actual[0]).toEqual(observedFile(manifestPath,"manifest"));
      expect(actual[1]).toEqual(observedFile(root+"/agent-profile.schema.yaml","fixture"));
      expect(actual.filter(item => item.role === "manifest")).toHaveLength(1);
      expect(actual.filter(item => item.role === "checked-file").map(item => item.path).sort()).toEqual([
        resolve(root,"profiles/architect.agent.yaml"),resolve(root,"profiles/architect.agent.yaml"),
        resolve(root,"profiles/planner.agent.yaml"),resolve(root,"profiles/planner.agent.yaml"),
      ]);
      expect(actual.some(item => item.path.includes("/doctrine/"))).toBe(false);
    }));
    expect(captures[0]!.snapshot()[0]!.sha256).not.toBe(captures[1]!.snapshot()[0]!.sha256);
  } finally { await Promise.all(roots.map(root => rm(root,{recursive:true,force:true}))); }
});

it("records optional skprofile activation and projection bytes actually checked", async () => {
  const root = resolve("fixtures/skprofile");
  const path = resolve(root,"broken-projection-manifest.yaml");
  const capture = createReportInputCapture();
  const result = await capture.run(async () => {
    const raw = await loadSkProfileManifest(path) as SkProfileManifest;
    const manifest = resolveSkProfileManifestPaths({...raw,activationConfigPath:"activation-config.yaml"},root);
    return createSpecKittyProfileAdapter().run(manifest);
  });
  expect(result.findings.map(finding => finding.kind)).toEqual(expect.arrayContaining([
    "projection-hash-drift","projection-output-missing",
  ]));
  const sources = capture.snapshot();
  expect(sources).toEqual(expect.arrayContaining([
    observedFile(resolve(root,"activation-config.yaml"),"fixture"),
    observedFile(resolve(root,"projection-manifest.json"),"manifest"),
    observedFile(resolve(root,"broken/projection/outputs/hash-drift.md"),"checked-file"),
  ]));
  expect(sources.some(source => source.path.endsWith("output-missing-does-not-exist.md"))).toBe(false);
});
