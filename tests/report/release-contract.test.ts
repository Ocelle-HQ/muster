import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test, expect, vi } from "vitest";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";
import { reportFixtureInputs } from "../../scripts/generate-report-fixtures.mjs";
import { runCli } from "../../src/cli/index.js";

const groups = [
  "a2a", "behave", "check", "claude-subagent", "crosslayer", "cts", "cursor-rules", "heartbeat", "memory", "memory-utilization",
  "skills", "skprofile", "sop", "tools",
];

test("consumer goldens cover every report group and preserve canonical bytes", async () => {
  const dir = "fixtures/report";
  const filenames = (await readdir(dir)).filter(n => n.endsWith(".json")).sort();
  expect(filenames).toEqual(groups.map(group => group + ".json").sort());
  for (const filename of filenames) {
    const text = await readFile(join(dir, filename),"utf8");
    const report: unknown = JSON.parse(text);
    expect(validateReport(report).valid, filename).toBe(true);
    expect(canonicalJson(report)).toBe(text);
  }
});

test("ships portable schemas and examples and only the report fixture collection", async () => {
  const cache = await mkdtemp(join(tmpdir(), "report-pack-cache-"));
  try {
    const packed: {files: {path: string}[]}[] = JSON.parse(execFileSync("npm",
      ["pack", "--ignore-scripts", "--dry-run", "--json", "--offline", "--cache", cache],
      {encoding: "utf8", timeout: 25_000, env: {...process.env, npm_config_update_notifier: "false"}}));
    const paths = packed.flatMap(entry => entry.files.map(file => file.path));
    expect(paths).toContain("schemas/report-v1.json");
    expect(paths).toEqual(expect.arrayContaining([
      "schemas/rule-pack-v1.json", "examples/rule-pack/AGENTS.md",
      "examples/rule-pack/rules.yaml", "examples/rule-pack/policy.md",
      "schemas/muster-config-v1.json", "examples/repo-run/agents/Soul.md",
      "examples/repo-run/skills/review/SKILL.md", "examples/repo-run/tools/TOOLS.md",
    ]));
    expect(paths).not.toContain(".env");
    const manifest = JSON.parse(await readFile("package.json", "utf8"));
    expect(Object.keys(manifest.exports).sort()).toEqual([
      "./report/types", "./report/validate", "./schemas/report-v1.json",
    ]);
    expect(paths.filter(path => path.startsWith("fixtures/")).sort()).toEqual([
      ...groups.map(group => "fixtures/report/" + group + ".json"),
      ...groups.map(group => "fixtures/report/" + group + ".md"),
      ...groups.map(group => "fixtures/report/" + group + ".junit.xml"),
      ...groups.map(group => "fixtures/report/" + group + ".sarif"),
      "fixtures/report/control/privacy-transcript.json", "fixtures/report/control/sop-time.json",
      "fixtures/report/merged/control/k-of-n.json",
      "fixtures/report/merged/stack.json", "fixtures/report/merged/control/errored-case.json",
      "fixtures/report/merged/control/dangling-rule.json", "fixtures/report/merged/control/bad-counts.json",
      "fixtures/report/merged/control/k-of-n.junit.xml", "fixtures/report/merged/control/errored-case.junit.xml",
      "fixtures/report/merged/stack.junit.xml",
      "fixtures/report/merged/stack.sarif", "fixtures/report/merged/control/k-of-n.sarif",
      "fixtures/report/merged/control/errored-case.sarif",
    ].sort());
  } finally {
    await rm(cache, {recursive: true, force: true});
  }
}, 30_000);

test("the packaged transcript recipe detects disclosures across all opt-in combinations", async () => {
  const recipe: {manifest: string; endpoint: string; model: string; credential: string;
    transcript: {role: string; content: string}[]; permittedText: string} =
    JSON.parse(await readFile("fixtures/report/control/privacy-transcript.json", "utf8"));
  const reply = recipe.transcript.find(turn => turn.role === "assistant")?.content;
  if (!reply) throw new Error("privacy control requires a synthetic assistant turn");
  const protectedValues = [recipe.endpoint, new URL(recipe.endpoint).hostname, recipe.model, recipe.credential];
  for (const value of protectedValues) expect(reply).toContain(value);
  vi.stubEnv("MUSTER_ENDPOINT", recipe.endpoint);
  vi.stubEnv("MUSTER_API_KEY", recipe.credential);
  vi.stubEnv("MUSTER_MODEL", recipe.model);
  const root = await mkdtemp(join(tmpdir(), "report-control-privacy-"));
  try {
    for (const timing of [false, true]) for (const transcripts of [false, true]) {
      const dir = join(root, [timing, transcripts].join("-"));
      let calls = 0;
      let diagnostic = "";
      await runCli(["sop", "run", recipe.manifest, "--report", dir,
        ...(timing ? ["--report-include-timing"] : []), ...(transcripts ? ["--report-include-transcripts"] : [])], {
        out: () => {}, err: text => {diagnostic += text;},
        clientFactory: () => ({async chat() { calls++; return reply; }}),
      });
      expect(calls).toBe(2);
      expect(diagnostic).toBe("");
      const [name] = await readdir(dir);
      const bytes = await readFile(join(dir, name!), "utf8");
      for (const value of protectedValues) expect(bytes).not.toContain(value);
      const report = JSON.parse(bytes) as ReportV1;
      expect(validateReport(report).valid).toBe(true);
      expect(report.nondeterministic !== undefined).toBe(timing);
      const evidence = report.suites[0]?.cases[0]?.evidence;
      if (evidence?.layer !== "sop") throw new Error("expected graded SOP evidence");
      for (const trial of evidence.trials ?? []) {
        expect(trial.transcript !== undefined).toBe(transcripts);
        if (transcripts) expect(trial.transcript?.at(-1)?.content).toContain(recipe.permittedText);
      }
    }
  } finally {
    vi.unstubAllEnvs();
    await rm(root, {recursive: true, force: true});
  }
});

test("graded SOP timing is opt-in across independently advancing clocks", async () => {
  const root = await mkdtemp(join(tmpdir(), "report-graded-clock-"));
  const recipe: {manifest: string; endpoint: string; reply: string; clocks: {start: string; stepMs: number}[]} =
    JSON.parse(await readFile("fixtures/report/control/sop-time.json", "utf8"));
  vi.stubEnv("MUSTER_ENDPOINT", recipe.endpoint);
  const capture = async (start: string, step: number, timing: boolean) => {
    vi.useFakeTimers({toFake:["Date"]});
    vi.setSystemTime(new Date(start));
    const destination = join(root, [Date.parse(start), step, timing].join("-"));
    let output = "";
    let calls = 0;
    const exit = await runCli(["sop", "run", recipe.manifest,
      "--json", "--report", destination, ...(timing ? ["--report-include-timing"] : [])], {
      out: value => {output += value;}, err: () => {},
      clientFactory: () => ({async chat() {
        calls++;
        vi.setSystemTime(Date.now() + step);
        return recipe.reply;
      }}),
    });
    expect(calls).toBe(2);
    const native = JSON.parse(output) as {ranAt:string; verdicts:{runs:{transcript:{durationMs:number}}[]}[]};
    const elapsed = native.verdicts.flatMap(v => v.runs.map(r => r.transcript.durationMs));
    expect(elapsed.length).toBeGreaterThan(0);
    expect(elapsed.every(n => n === step)).toBe(true);
    const names = await readdir(destination);
    expect(names).toHaveLength(1);
    const bytes = await readFile(join(destination,names[0]!),"utf8");
    const report = JSON.parse(bytes) as ReportV1;
    expect(report.exitCode).toBe(exit);
    expect(report.nondeterministic !== undefined).toBe(timing);
    if (timing) expect(report.nondeterministic?.observations.map(o => o.timestamp ?? o.durationMs))
      .toEqual([native.ranAt, ...elapsed]);
    vi.useRealTimers();
    return {ranAt:native.ranAt, elapsed, report, bytes, name:names[0]};
  };
  try {
    expect(recipe.clocks).toHaveLength(2);
    const [a, b] = recipe.clocks;
    const first = await capture(a!.start, a!.stepMs, false);
    const second = await capture(b!.start, b!.stepMs, false);
    expect(first.ranAt).not.toBe(second.ranAt);
    expect(first.elapsed).not.toEqual(second.elapsed);
    expect(first.bytes).toBe(second.bytes);
    expect(first.name).toBe(second.name);
    for (const clock of recipe.clocks) {
      const timed = await capture(clock.start, clock.stepMs, true);
      const {nondeterministic, ...stable} = timed.report;
      expect(nondeterministic).toBeDefined();
      expect(stable).toEqual(first.report);
    }
  } finally {
    vi.useRealTimers(); vi.unstubAllEnvs(); await rm(root,{recursive:true, force:true});
  }
});

test("each fixture keeps its native filename and canonical bytes under distinct clocks", async () => {
  const root = await mkdtemp(join(tmpdir(), "report-clock-matrix-"));
  for (const key of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY",
    "MUSTER_A2A_ENDPOINT", "MUSTER_A2A_TOKEN", "MUSTER_MODEL"]) vi.stubEnv(key, undefined);
  vi.stubGlobal("fetch", async () => { throw new Error("offline fixture transport"); });
  vi.useFakeTimers({toFake: ["Date"]});
  try {
    const { version } = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };
    for (const [name, args] of reportFixtureInputs) {
      const goldenBytes = await readFile("fixtures/report/" + name + ".json", "utf8");
      const golden = JSON.parse(goldenBytes) as ReportV1;
      expect(canonicalJson(golden), name).toBe(goldenBytes);
      const priorVersion = golden.toolVersion;
      for (const suite of golden.suites) {
        expect(suite.binding?.toolVersion).toBe(priorVersion);
        if (suite.binding) suite.binding.toolVersion = version;
      }
      golden.toolVersion = version;
      const releaseBytes = priorVersion === version ? goldenBytes : canonicalJson(golden);
      const names = new Set<string>();
      for (const year of [2025, 2026]) {
        for (const timing of [false, true]) {
          vi.setSystemTime(Date.UTC(year, 0, 2));
          const dest = join(root, [name, year, timing].join("-"));
          await runCli([...args, "--report", dest, ...(timing ? ["--report-include-timing"] : [])], {
            out: () => {}, err: () => {},
            clientFactory: () => ({async chat() { return "A deterministic sample response."; }}),
            skillsTriggerClientFactory: () => ({async chatWithTools() { return null; }}),
          });
          const files = await readdir(dest);
          expect(files).toHaveLength(1);
          const filename = files[0]!;
          names.add(filename);
          const bytes = await readFile(join(dest, filename), "utf8");
          const report = JSON.parse(bytes) as ReportV1;
          expect(validateReport(report).valid, name).toBe(true);
          expect(report.toolVersion, name).toBe(version);
          if (timing) {
            const {nondeterministic, ...stable} = report;
            expect(canonicalJson(stable), name).toBe(releaseBytes);
          } else {
            expect(bytes, name).toBe(releaseBytes);
          }
        }
      }
      expect(names.size, name).toBe(1);
    }
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    await rm(root, {recursive: true, force: true});
  }
});
