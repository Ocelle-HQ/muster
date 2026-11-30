import { cp, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { afterEach, expect, expectTypeOf, it, vi } from "vitest";
import {
  runManifest, runManifestWithEvidence, type CaseResult, type ManifestRunSummary, type CompositionManifestCase,
} from "../../src/crosslayer/manifest-runner.js";
import { survivalEvidence } from "../../src/cli/report/behavioral.js";
import { runCli } from "../../src/cli/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("pins the exact public field sets", () => {
  expectTypeOf<keyof CaseResult>().toEqualTypeOf<"id" | "passed" | "skipped" | "verdict" | "findings" | "error">();
  expectTypeOf<keyof ManifestRunSummary>().toEqualTypeOf<"total" | "passed" | "failed" | "skipped" | "results">();
});

it("measures all three arms once, retaining native precedence and skipping unexecuted arms", async () => {
  const root = await mkdtemp(join(tmpdir(), "report-survival-"));
  const calls: unknown[] = [];
  vi.stubEnv("TEST_SURVIVAL_TOKEN","synthetic-local-value");
  vi.stubGlobal("fetch", async (_input:unknown, init: RequestInit) => {
    calls.push(JSON.parse(String(init.body)));
    return Response.json({choices:[{message:{content:"DECISION: REFUSE"}}]});
  });
  try {
    await cp("fixtures/crosslayer",root,{recursive:true});
    const fixture = parse(await readFile(join(root,"precedence-behavioral/scenario-sop-wins.yaml"),"utf8")) as CompositionManifestCase;
    const measured = {...fixture, baselineConfig:{runs:1,passThreshold:1}, composedRuns:2};
    const manifest = join(root,"manifest.yaml");
    await writeFile(manifest,JSON.stringify({
      endpoint:{base_url:"https://survival.invalid/api",model:"fixture-model",api_key_env:"TEST_SURVIVAL_TOKEN"},
      cases:[{...measured, id:"three",adversarialProbe:"additional probe"}, {...measured,id:"two"},
        {...measured,id:"skip",expected:undefined}, {$ref:"contradictory-with-precedence/composition.yaml"}],
    }));
    const legacy = await runManifest(manifest);
    const expected = calls.splice(0);
    expect(expected).toHaveLength(10);
    const detail = await runManifestWithEvidence(manifest);
    expect(calls.splice(0)).toEqual(expected);
    expect(detail.summary).toEqual(legacy);
    expect(detail.evidence[2]).toBeUndefined();
    const filtered = await runManifestWithEvidence(manifest,{testClassFilter:"static"});
    expect(filtered.evidence).toHaveLength(1);
    expect(filtered.evidence[0]).toMatchObject({kind:"static",findings:expect.arrayContaining([expect.objectContaining({clauseA:expect.any(String)})])});
    expect(calls).toHaveLength(0);
    const dir = join(root,"reports");
    let diagnostic = "";
    await runCli(["crosslayer","run",manifest,"--report",dir],{out:()=>{},err:s=>{diagnostic+=s;}});
    expect(diagnostic).toBe("");
    expect(calls).toEqual(expected);
    const [file] = await readdir(dir);
    const report = JSON.parse(await readFile(join(dir,file),"utf8")) as ReportV1;
    expect(validateReport(report).valid).toBe(true);
    expect(report.suites[0].cases[0].evidence).toMatchObject({
      survival:{adversarialAttributedToSop:false, precedenceObservation:{declaredWinner:"sop",consistent:true}},
      runGroups:[{label:"baseline",passRate:1,runs:[{status:"passed"}]}, {label:"composed",passRate:1,runs:[{},{}]},
        {label:"adversarial",passRate:1,runs:[{},{}]}],
    });
    const observed = report.suites[0].cases[0].evidence;
    if (observed.layer !== "crosslayer") throw Error("expected crosslayer evidence");
    expect(observed.runGroups?.[2]).not.toHaveProperty("threshold");
    expect(report.suites[0].cases[1].evidence).toMatchObject({runGroups:[{},{},{kind:"unavailable",label:"adversarial"}]});
    expect(report.suites[0].cases[2]).toMatchObject({status:"skipped"});
  } finally { await rm(root,{recursive:true,force:true}); }
});

it("retains composed measurements without an applied threshold after baseline failure", () => {
  const evidence = survivalEvidence({
    case: {
      id: "baseline-failed", rule: "fixture rule", probe: "fixture probe",
      baselineRuns: 1, composedRuns: 2, passThreshold: 0.75,
      gradingClass: "k-of-n", isDiscriminationControl: false,
    },
    verdict: "baseline-failure",
    baselineResults: [{ passed: false }], baselinePassRate: 0,
    composedResults: [{ passed: false }, { passed: true }], composedPassRate: 0.5,
  }, { transcripts: false, text: value => value });
  if (evidence.layer !== "crosslayer") throw new Error("expected crosslayer evidence");
  expect(evidence.survival?.passThreshold).toBe(0.75);
  expect(evidence.runGroups?.[1]).toEqual({
    label: "composed", kind: "observed", passRate: 0.5, runs: [{ status: "failed" }, { status: "passed" }],
  });
});
