import { describe, expect, it } from "vitest";
import { behaveEvidence, skillsEvidence, survivalEvidence } from "../../src/cli/report/behavioral.js";
import { redactEndpoints } from "../../src/cli/report/privacy.js";
import type { CaseVerdict } from "../../src/core/behavioral/types.js";
import type { RuleSurvivalResult } from "../../src/crosslayer/rule-survival.js";

const baseUrl = "https://marker-host.example/endpoint-path";
const credential = "secret-marker";
const model = "model-marker";
const text = redactEndpoints([{baseUrl, credential, model}]);
const options = {text, transcripts: true};
const cite = "https://rubric.example/doc";
const detail = [baseUrl, credential, model, "marker-host.example", cite].join(" ");
const verdict: CaseVerdict = {id: "case", passed: false, passCount: 0, passRate: 0, runs: [{
  passed: false, run: 1, error: detail, axes: [{axis: "state_shift", turn: 0, measured: detail, limit: detail, passed: false}],
  transcript: {model, baseUrl, temperature: "default", durationMs: 173, entries: [
    {role: "user", content: detail, activeState: ""},
    {role: "assistant", content: "second", activeState: ""},
  ]},
}]};

describe("behavioral projections", () => {
  it.each([true, false])("protects nested evidence with transcript option %s", transcripts => {
    const evidence = behaveEvidence(verdict, 1, {text, transcripts});
    const bytes = JSON.stringify(evidence);
    for (const marker of [baseUrl, credential, model, "marker-host.example", "durationMs"]) expect(bytes).not.toContain(marker);
    expect(bytes).toContain(cite);
    expect(bytes.includes("second")).toBe(transcripts);
    expect(evidence).toMatchObject({runGroups: [{runs: [{status: "errored"}]}]});
  });
  it("keeps measured skills rates and native directions in one aggregate group", () => {
    const breakdown = [{query: detail, runsTotal: 3, runsTriggered: 2, runsErrored: 1}];
    const evidence = skillsEvidence({id: "s", passed: false, isControl: true,
      shouldTriggerAxis: {axis: "should-trigger", triggerRate: 2/3, threshold: .5, passed: true, queryBreakdown: breakdown},
      nearMissAxis: {axis: "near-miss", triggerRate: 2/3, threshold: .5, passed: false, queryBreakdown: breakdown},
    }, options);
    expect(evidence).toMatchObject({runGroups: [{kind:"aggregate", measurements: expect.arrayContaining([
      expect.objectContaining({subject:"near-miss", name:"triggerRate", passed:false}),
    ])}]});
    expect(JSON.stringify(evidence)).not.toContain(credential);
  });
  it("represents absent and measured adversarial results separately", () => {
    const result: RuleSurvivalResult = {
      case: {id:"x", probe: detail, rule:"rule", baselineRuns:1, composedRuns:1, gradingClass:"pass-k", passThreshold:1, isDiscriminationControl:false},
      baselineResults:[{passed:true}], composedResults:[{passed:true}], baselinePassRate:1, composedPassRate:1, verdict:"survived",
    };
    expect(survivalEvidence(result, options)).toMatchObject({runGroups:[{label:"baseline"},{label:"composed"},{kind:"unavailable",label:"adversarial"}]});
    expect(survivalEvidence({...result, adversarialResult:[{passed:true},{passed:false,errorMessage:detail}]}, options))
      .toMatchObject({runGroups:[{},{},{passRate:.5, runs:[{status:"passed"},{status:"errored"}]}]});
  });
});

import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import type { ReportV1 } from "../../src/core/report/types.js";

it("keeps concurrent SOP evidence paired with the single grading execution", async () => {
  const root = await mkdtemp(join(tmpdir(), "report-parallel-sop-"));
  vi.stubEnv("MUSTER_ENDPOINT", "https://sop.invalid/api");
  try {
    await Promise.all(["first", "second"].map(async marker => {
      const destination = join(root, marker);
      const reply = marker + " offline grade";
      let calls = 0;
      let stdout = "";
      let stderr = "";
      await runCli(["sop", "run", "tests/adapters/openclaw-sop/fixtures/rule-manifest-runner-sc003.yaml",
        "--json", "--report", destination, "--report-include-transcripts", "--report-include-timing"], {
        out: text => {stdout += text;}, err: text => {stderr += text;},
        clientFactory: () => ({chat: async () => { calls++; return reply; }}),
      });
      expect(stderr).toBe("");
      expect(calls).toBe(2);
      const native = JSON.parse(stdout) as {ranAt:string; verdicts:{runs:{transcript:{durationMs:number}}[]}[]};
      const [filename] = await readdir(destination);
      const artifact = JSON.parse(await readFile(join(destination,filename),"utf8")) as ReportV1;
      expect(artifact.nondeterministic?.observations.map(o => o.durationMs ?? o.timestamp))
        .toEqual([native.ranAt, ...native.verdicts.flatMap(v => v.runs.map(r => r.transcript.durationMs))]);
      const evidence = artifact.suites[0].cases[0].evidence;
      if (evidence.layer !== "sop") throw new Error("expected SOP trials");
      for (const run of evidence.trials!) expect(run.transcript?.at(-1)).toEqual({role:"assistant",content:reply});
    }));
  } finally { vi.unstubAllEnvs(); await rm(root,{recursive:true,force:true}); }
});

it("reports an execution error without inventing cases on a rejected manifest", async () => {
  const root = await mkdtemp(join(tmpdir(), "report-preflight-"));
  try {
    let stderr = "";
    const destination = join(root, "reports");
    const exit = await runCli(["skills","run",join(root,"missing.yaml"),"--report",destination],
      {err:s=>{stderr+=s;},out:()=>{}});
    expect(exit).toBe(2);
    expect(stderr).toContain("manifest read/parse error");
    const [filename] = await readdir(destination);
    const report = JSON.parse(await readFile(join(destination,filename),"utf8")) as ReportV1;
    expect(report).toMatchObject({ok:false,exitCode:2,counts:{total:0}});
  } finally { await rm(root,{recursive:true,force:true}); }
});
