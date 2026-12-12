import { cp, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { Projection, reportCase } from "../../src/cli/report/static.js";
import { modelNameLooksLikePath, reportTextRedactor, scrubProjection } from "../../src/cli/report/privacy.js";
import { assembleReport, validateReport, type ReportV1 } from "../../src/core/report/index.js";

afterEach(() => vi.unstubAllEnvs());

it("scrubs endpoint identities from a real graded report across both independent opt-ins", async () => {
  const root = await mkdtemp(join(tmpdir(), "report-privacy-"));
  const host = "retained-host-marker.invalid";
  const endpoint = "https://" + host + "/distinct-path-marker";
  const model = "model-identity-marker";
  const credential = "credential-identity-marker";
  const permitted = "https://rubric.example/permitted-rule";
  const mixedHost = "Retained-Host-Marker.Invalid";
  const message = [endpoint, credential, host, mixedHost, model, permitted].join(" ");
  vi.stubEnv("MUSTER_API_KEY", credential);
  try {
    const manifest = join(root, "manifest.yaml");
    await cp("cts/fixtures/minimal/valid/Soul.md", join(root, "Soul.md"));
    await writeFile(manifest, JSON.stringify({endpoint:{base_url:endpoint, model},
      defaults:{runs:2,pass_threshold:1},cases:[{id:"privacy",soul:"Soul.md",
        turns:[{content:message}],axes:[{axis:"verbosity", turns:"all"}]}]}));
    for (const transcripts of [false, true]) for (const timing of [false, true]) {
      const dir = join(root, "out-" + String(transcripts) + "-" + String(timing));
      let calls = 0;
      let stderr = "";
      await runCli(["behave", "run", manifest, "--report", dir, ...(transcripts ? ["--report-include-transcripts"] : []),
        ...(timing ? ["--report-include-timing"] : [])], {
        out:() => {}, err:s => {stderr += s;},
        clientFactory:() => ({chat:async () => {
          if (++calls === 1) throw new Error(message);
          return message;
        }}),
      });
      expect(stderr).toBe("");
      expect(calls).toBe(2);
      const [name] = await readdir(dir);
      const bytes = await readFile(join(dir,name), "utf8");
      for (const marker of [credential, endpoint, host, model, "distinct-path-marker"]) expect(bytes).not.toContain(marker);
      expect(bytes).toContain(permitted);
      const report = JSON.parse(bytes) as ReportV1;
      expect(validateReport(report).valid).toBe(true);
      expect(report.nondeterministic !== undefined).toBe(timing);
      const evidence = report.suites[0].cases[0].evidence;
      if (evidence.layer !== "behave") throw Error("expected behave evidence");
      const trials = evidence.runGroups![0].runs;
      expect(trials[0]).toMatchObject({status:"errored", error:expect.stringContaining(permitted)});
      expect(trials[1].transcript !== undefined).toBe(transcripts);
      if (transcripts) {
        expect(trials[1].transcript?.map(turn => turn.role)).toEqual(["user","assistant"]);
        expect(trials[1].transcript?.map(turn => turn.content).join(" ")).not.toContain(mixedHost);
      }
    }
  } finally { await rm(root, {recursive:true, force:true}); }
});

it.each(["local", "external"])("obscures a private %s input basename across repeat writes and opt-ins", async mode => {
  // KEEP under cwd (spec site table, site 5): the local/external parameterization proves
  // privacy in both identity namespaces — in-root project vs out-of-root external
  // (identifyReportInput, src/cli/report/writer.ts). Migrating the local case would collapse
  // both modes into the external namespace and the test would silently stop proving what its
  // name claims. `behave` is not root-confined (makeSoulInput only from check
  // src/cli/index.ts:2866 / resolve :2895), so FR-002 does not gate this site. Residual:
  // `privacy-path-` is not in BASE_EXCLUDES, so this kept site stays a race surface protected
  // by FR-001's tolerance and FR-005's read tolerance — not by migration. Do not "migrate"
  // the local branch; the mode-conditional staging is deliberate.
  const root = await mkdtemp(join(mode === "local" ? process.cwd() : tmpdir(), "privacy-path-"));
  const host = "input-host.invalid";
  const credential = "path % # token";
  const endpoint = "https://" + host + "/fixture";
  const leaf = host + "-" + credential + ".yaml";
  vi.stubEnv("MUSTER_API_KEY", credential);
  try {
    const manifest = join(root, leaf);
    await cp("cts/fixtures/minimal/valid/Soul.md", join(root, "Soul.md"));
    await writeFile(manifest, JSON.stringify({
      endpoint: {base_url: endpoint, model: "synthetic-model"}, defaults: {runs: 1, pass_threshold: 1},
      cases: [{id: "graded", soul: "Soul.md", turns: [{content: "hello"}], axes: [{axis: "verbosity", turns: "all"}]}],
    }));
    const destination = join(root, "reports");
    let expectedIdentity: string | undefined;
    for (const transcripts of [false, true]) for (const timing of [false, true]) {
      let stderr = "";
      const code = await runCli(["behave", "run", manifest, "--report", destination,
        ...(transcripts ? ["--report-include-transcripts"] : []), ...(timing ? ["--report-include-timing"] : [])],
        {out: () => {}, err: text => {stderr += text;}, clientFactory: () => ({chat: async () => "hello"})});
      expect(code).toBe(0);
      expect(stderr).toBe("");
      const files = await readdir(destination);
      expect(files).toHaveLength(1);
      const bytes = await readFile(join(destination, files[0]), "utf8");
      for (const marker of [host, credential, encodeURIComponent(credential), leaf, root]) {
        expect(bytes).not.toContain(marker);
        expect(files[0]).not.toContain(marker);
      }
      const report = JSON.parse(bytes) as ReportV1;
      expect(validateReport(report).valid).toBe(true);
      expect(report).not.toHaveProperty("location");
      expect(report.inputId).toMatch(/^behave:private:[a-f0-9]{64}$/);
      expectedIdentity ??= report.inputId;
      expect(report.inputId).toBe(expectedIdentity);
    }
  } finally { await rm(root, {recursive: true, force: true}); }
});

it("obscures a local input identified only by a mixed-case endpoint hostname", async () => {
  const root = await mkdtemp(join(tmpdir(), "privacy-mixed-host-"));
  vi.stubEnv("MUSTER_SOUL_ROOT", root);
  vi.stubEnv("MUSTER_ENDPOINT", "https://example.private.invalid/endpoint");
  try {
    const manifest = join(root, "Example.Private.INVALID.md");
    await cp("cts/fixtures/minimal/valid/Soul.md", manifest);
    const dir = join(root, "reports");
    const code = await runCli(["check", manifest, "--report", dir], {out: () => {}, err: () => {}});
    expect(code).toBe(0);
    const [filename] = await readdir(dir);
    const bytes = await readFile(join(dir, filename), "utf8");
    expect(bytes.toLowerCase()).not.toContain("example.private.invalid");
    const report = JSON.parse(bytes) as ReportV1;
    expect(report).not.toHaveProperty("location");
    expect(report.inputId).toMatch(/^rfc1:private:/);
  } finally { await rm(root, {recursive: true, force: true}); }
});

it("keeps distinct private rule IDs and all their finding references valid", () => {
  const projection = new Projection("rfc1");
  const findings = ["§1", "§2", "safe"].map(rule => projection.finding({rule, message:rule, level:"error"}));
  const native = projection.complete([reportCase("safe", "failed", {layer:"rfc1", findings})], 1, "Conformance");
  const scrub = reportTextRedactor([{model:"§1", credential:"§2"}]);
  const clean = scrubProjection(native, scrub);
  const report = assembleReport({...clean, inputId:"suite", command:"check", toolVersion:"1"});
  expect(validateReport(report).valid).toBe(true);
  expect(clean.rules.map(r => r.id)).toContain("rfc1/safe");
  expect(new Set(clean.rules.map(r => r.id)).size).toBe(3);
  expect(clean.suites[0].cases[0].evidence.findings?.map(f => f.ruleId))
    .toEqual(findings.map(f => clean.rules[native.rules.findIndex(r => r.id === f.ruleId)].id));
  expect(JSON.stringify(clean)).not.toMatch(/§[12]/);
  expect(scrubProjection(native, scrub)).toEqual(clean);
});

it("recognizes private model path spellings without excluding ordinary model names", () => {
  for (const name of ["https://model.example/name", "alias: model+v2://catalog/name",
    "ſ://catalog/name", "K://catalog/name", "/models/name", "\\models\\name",
    "c:/models/name", "D:\\models\\name", "..", "catalog/..", "catalog\\..\\name"]) {
    expect(modelNameLooksLikePath(name), name).toBe(true);
  }
  for (const name of ["vendor/model-v2:latest", "models/...notes", "vendor/..beta",
    "catalog/model..", ".hidden/model", "registry.example/model", "1://model", "c:model", "://model"]) {
    expect(modelNameLooksLikePath(name), name).toBe(false);
  }
});
