import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { runCli } from "../../src/cli/index.js";

import {
  Projection,
  projectA2aStaticCase,
  projectCts,
  projectCrossLayerStaticCase,
  projectHeartbeatCheck,
  projectHeartbeatStaticCase,
  projectMemory,
  projectRfcCheck,
  projectSkProfile,
  projectSkillsStaticCase,
  projectSopLintFindings,
  projectTools,
  type StaticProjection,
} from "../../src/cli/report/static.js";
import type { ConformanceReport } from "../../src/core/report.js";
import { assembleReport, validateReport } from "../../src/core/report/index.js";

const sha256 = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");
const source = { uri: "fixtures/Soul.md", uriBaseId: "projectRoot" };
const baseline: ConformanceReport = {
  spec: "1.0.0-rc1", soul_id: "org.example.sample", mode: "strict",
  profile: "default", state: null, ok: true, errors: [], warnings: [],
};

function validated(projection: StaticProjection) {
  const report = assembleReport({
    ...projection, toolVersion: "0.0.0", command: "check", inputId: "fixtures/sample",
  });
  expect(validateReport(report)).toEqual({ valid: true, issues: [] });
  return report;
}

describe("report projection from completed static and aggregate decisions", () => {
  it("groups RFC findings by section and retains one unsectioned case", () => {
    const original: ConformanceReport = {
      ...baseline,
      ok: false,
      errors: [{ section: "§8.1", path: "one", message: "One" }],
      warnings: [
        { section: "§8.1", path: "two", message: "Two" },
        { path: "one", message: "No section one" },
        { path: "two", message: "No section two" },
      ],
    };
    const report = validated(projectRfcCheck(original, source));
    expect(report.exitCode).toBe(1);
    expect(report.counts).toMatchObject({ total: 2, passed: 1, failed: 1 });
    const cases = report.suites[0].cases;
    expect(cases.map(({ id, status }) => [id, status])).toEqual([
      ["(unsectioned)", "passed"], ["§8.1", "failed"],
    ]);
    expect(cases[1].evidence.findings).toMatchObject([
      { level: "error", nativeSeverity: "error", location: { ...source, logicalPath: "one" } },
      { level: "warning", nativeSeverity: "warning", location: { ...source, logicalPath: "two" } },
    ]);
    expect(cases[1].evidence.findings?.[0].location).not.toHaveProperty("region");

    const translated = validated(projectRfcCheck({
      ...original, errors: [{ section: "§8.1", path: "one", message: "Other prose" }],
    }, source));
    expect(translated.suites[0].cases[1].evidence.findings?.[0].fingerprint)
      .toEqual(cases[1].evidence.findings?.[0].fingerprint);
    expect(cases[1].evidence.findings?.[0].fingerprint)
      .not.toEqual(cases[1].evidence.findings?.[1].fingerprint);
  });

  it("retains heartbeat coordinates separately from logical properties", () => {
    const report = validated(projectHeartbeatCheck({
      path: "fixture/HEARTBEAT.md", ok: true, isEmpty: false, itemCount: 1,
      findings: [{
        rule: "heartbeat/example", message: "An observation",
        severity: "advisory", citation: "https://docs.openclaw.ai/gateway/heartbeat",
        location: { line: 5 },
      }],
    }, { uri: "fixture/HEARTBEAT.md" }));
    expect(report.suites[0].cases[0].status).toBe("passed");
    const finding = report.suites[0].cases[0].evidence.findings?.[0];
    expect(finding).toMatchObject({
      level: "warning", nativeSeverity: "advisory",
      location: { uri: "fixture/HEARTBEAT.md", region: { startLine: 5 } },
    });
    expect(finding?.location?.region).not.toHaveProperty("startColumn");
    expect(report.rules[0].helpUri).toBe("https://docs.openclaw.ai/gateway/heartbeat");
  });

  it("keeps CTS expectation mismatch status and omits absent severity", () => {
    const report = validated(projectCts([
      { id: "accepted", passed: true, report: baseline, mismatches: [] },
      { id: "mismatch", passed: false, report: baseline, mismatches: ["Expected different bytes"] },
    ]));
    const evidence = report.suites[0].cases[1].evidence;
    expect(report.counts).toMatchObject({ total: 2, passed: 1, failed: 1 });
    expect(evidence.findings?.[0]).toMatchObject({
      level: "error", message: "Expected different bytes",
    });
    expect(evidence.findings?.[0]).not.toHaveProperty("nativeSeverity");
  });

  it("creates one memory case while keeping the original finding identities", () => {
    const report = validated(projectMemory({
      ok: false, summary: "Memory failed", lintReports: [],
      findings: [{
        kind: "contradiction", factAId: "a", factBId: "b", factASource: "MEMORY.md",
        factBSource: "USER.md", factAText: "First", factBText: "Second", rubricCitation: "memory rubric §3",
      }],
    }));
    expect(report.counts).toMatchObject({ total: 1, passed: 0, failed: 1 });
    expect(report.suites[0].cases[0].evidence.findings?.[0]).toMatchObject({
      level: "error", message: "Conflicting facts: a and b",
    });
  });

  it("uses native case decisions for tools and preserves nested trial errors", () => {
    const endpoint = "https://private-tool-host.invalid/v1";
    const credential = "sample-private-token";
    const report = validated(projectTools([{
      id: "negative-control", passed: true,
      lintReport: {
        toolsFilePath: "fixtures/TOOLS.md", ok: false,
        findings: [{ kind: "empty-description", toolName: "calendar", citedRubric: "tools rubric" }],
      },
      selectionVerdicts: [{
        id: "control", passed: false, passCount: 0, axis: "control",
        runs: [{
          run: 1, passed: false, selectedTool: null, durationMs: 17,
          error: "tool-selection request failed: HTTP 503",
        }],
      }],
    }], () => ({ uri: "fixtures/TOOLS.md" })));
    const evidence = report.suites[0].cases[0].evidence;
    expect(report.counts).toMatchObject({ total: 1, passed: 1, errored: 0 });
    expect(evidence.findings?.[0]).toMatchObject({ level: "error", location: { uri: "fixtures/TOOLS.md" } });
    expect(evidence.findings?.[0]).not.toHaveProperty("nativeSeverity");
    expect(evidence).toMatchObject({
      trials: [{ status: "errored", error: "tool-selection request failed: HTTP 503" }],
    });
    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain(endpoint);
    expect(serialized).not.toContain("private-tool-host.invalid");
    expect(serialized).not.toContain(credential);
    expect(report).not.toHaveProperty("nondeterministic");
  });

  it("retains authoritative profile findings and case-local organization", () => {
    const finding = {
      kind: "schema-conformance-violation", profileId: "tester",
      path: "scope", message: "Expected an object", severity: "warning", source: { normative: "profile rubric" },
    } as const;
    const report = validated(projectSkProfile({
      ok: true, summary: "1 warning", rubricDocPath: "docs/rubric/spec-kitty-profile-taxonomy.md",
      exitCode: 0, findings: [finding],
      cases: [{ caseId: "tester-case", profileId: "tester", findings: [finding] }],
    }));
    expect(report.counts).toMatchObject({ total: 1, passed: 1 });
    const suiteFinding = report.suites[0].findings![0];
    const caseFinding = report.suites[0].cases[0].evidence.findings![0];
    expect(caseFinding).toEqual({...suiteFinding, fingerprint:caseFinding.fingerprint});
    expect(caseFinding.fingerprint).not.toBe(suiteFinding.fingerprint);
    expect(report.rules).toHaveLength(1);
  });

  it("distinguishes skipped and errored mixed-command static cases", () => {
    const heartbeat = new Projection("heartbeat");
    const a2a = new Projection("a2a");
    const skipped = projectHeartbeatStaticCase({
      id: "skipped", description: "", gradingClass: "static-lint", passed: false, skipped: true,
    }, heartbeat);
    const errored = projectA2aStaticCase({
      id: "unreadable", description: "", gradingClass: "static-lint", passed: false,
      skipped: false, errored: true, detail: { error: "could not read source" },
    }, a2a);
    expect(validated(heartbeat.complete([skipped], 0, "Heartbeat")).counts.skipped).toBe(1);
    expect(validated(a2a.complete([errored], 1, "A2A")).counts.errored).toBe(1);
  });

  it("projects native mixed-command findings without counting them as more cases", () => {
    const skills = new Projection("skills");
    const skillCase = projectSkillsStaticCase({
      id: "expected-layout-warning", passed: true,
      violations: [{ path: "license", message: "Ambiguous license", severity: "warning", section: "Frontmatter" }],
    }, skills);
    expect(validated(skills.complete([skillCase], 0, "Skills")).counts.passed).toBe(1);
    expect(skillCase.evidence.findings?.[0]).toMatchObject({
      level: "warning", nativeSeverity: "warning", location: { logicalPath: "license" },
    });

    const sop = new Projection("sop");
    const sopFindings = projectSopLintFindings([{
      kind: "RULE_DRIFT", location: "policy.wording", message: "Wording changed",
      severity: "warning", source: "SOP rubric",
    }], sop, { uri: "AGENTS.md" });
    const sopSuite = validated(sop.complete([], 0, "SOP", undefined, sopFindings));
    expect(sopSuite.counts.total).toBe(0);
    expect(sopSuite.suites[0].findings?.[0].location).toEqual({ uri: "AGENTS.md", logicalPath: "policy.wording" });

    const crosslayer = new Projection("crosslayer");
    const result = projectCrossLayerStaticCase({ id: "precedence", passed: true }, [{
      type: "resolved-by-precedence", layers: ["persona", "sop"], clauseA: "Use formal language",
      clauseB: "Use plain language", winner: "sop", citedSource: "stack-declared-precedence", severity: "warning",
    }], crosslayer);
    expect(validated(crosslayer.complete([result], 0, "Crosslayer")).counts.passed).toBe(1);
    expect(result.evidence.findings?.[0].contradiction).toMatchObject({
      layers: ["persona", "sop"], clauseA: "Use formal language", clauseB: "Use plain language", winner: "sop",
    });
  });

  it("retains tools drift and opt-in duration on the observed selection trial", () => {
    const report = validated(projectTools([{
      id: "observed-tools", passed: false,
      driftReport: {
        clean: false, toolsFilePath: "TOOLS.md", envDescriptorPath: "registry.json",
        envDescriptorFormat: "openai-tool-registry",
        findings: [{ kind: "schema-mismatch", toolName: "calendar", fields: ["date"], citedRubric: "tools rubric" }],
      },
      selectionVerdicts: [{
        id: "selection", passed: true, passCount: 1, axis: "correct-selection",
        runs: [{ run: 1, passed: true, selectedTool: "calendar", durationMs: 17 }],
      }],
    }], () => ({ uri: "TOOLS.md" }), true));
    expect(report.counts.failed).toBe(1);
    expect(report.suites[0].cases[0].evidence).toMatchObject({
      findings: [{ ruleId: "tools/schema-mismatch", level: "error" }],
      trials: [{
        status: "passed", measurements: expect.arrayContaining([{ name: "selectedTool", value: "calendar", subject: "selection" }]),
      }],
    });
    expect(report.nondeterministic?.observations).toEqual([
      { subject: "observed-tools/selection/1", durationMs: 17 },
    ]);
  });

});

describe("CLI static report side file", () => {
  it.each([
    { layer: "rfc1", args: ["check", "cts/fixtures/minimal/missing_mandatory/Soul.md"] },
    { layer: "rfc1", args: ["check", "cts/fixtures/profiles/unknown_key/Soul.md", "--mode", "permissive"] },
    { layer: "heartbeat", args: ["check", "examples/heartbeat/checklists/daily-tasks.md", "--adapter", "heartbeat"] },
    { layer: "a2a", args: ["check", "examples/a2a/cards/example-agent.json", "--adapter", "a2a"] },
    { layer: "cts", args: ["cts", "run", "cts/manifest.yaml", "--filter", "minimal*"] },
    { layer: "memory", args: ["memory", "run", "examples/memory/manifest.json"] },
    { layer: "memory-utilization", args: ["memory-utilization", "run", "examples/memory-utilization/manifest.json"] },
    { layer: "tools", args: ["tools", "run", "examples/tools/manifest.json"] },
    { layer: "skprofile", args: ["skprofile", "run", "fixtures/skprofile/broken-manifest.yaml"] },
  ])("keeps $layer legacy output when writing a validated report", async ({ layer, args }) => {
    const dir = await mkdtemp(join(tmpdir(), "muster-static-report-"));
    vi.stubEnv("MUSTER_ENDPOINT", undefined);
    vi.stubEnv("MUSTER_BASE_URL", layer === "tools" ? "https://example.invalid/v1" : undefined);
    async function run(extra: string[]) {
      let stdout = "";
      let stderr = "";
      const status = await runCli([...args, ...extra], {
        out: (bytes) => { stdout += bytes; },
        err: (bytes) => { stderr += bytes; },
        clientFactory: () => ({ async chat() { return "A deterministic sample response."; } }),
      });
      return { stdout, stderr, status };
    }
    try {
      for (const mode of ["human", "json"]) {
        const display = mode === "json" ? ["--json"] : [];
        const destination = join(dir, mode);
        const legacy = await run(display);
        await expect(readdir(destination)).rejects.toMatchObject({ code: "ENOENT" });
        const withReport = await run([...display, "--report", destination]);
        expect(withReport).toEqual(legacy);
        if (layer === "tools") {
          expect(withReport.stderr.match(/MUSTER_BASE_URL is deprecated/gu)).toHaveLength(1);
        }
        const files = await readdir(destination);
        expect(files).toHaveLength(1);
        const raw = await readFile(join(destination, files[0]), "utf8");
        const report = JSON.parse(raw);
        expect(validateReport(report)).toEqual({ valid: true, issues: [] });
        expect(report.exitCode).toBe(legacy.status);
        expect(report.suites[0].id).toBe(layer);
      }
    } finally {
      vi.unstubAllEnvs();
      await rm(dir, { force: true, recursive: true });
    }
  });
  it("strips provider error text from legacy Tools JSON and out of the side report", async () => {
    const dir = await mkdtemp(join(tmpdir(), "muster-tools-report-"));
    const manifest = join(dir, "tools.json");
    const destination = join(dir, "reports");
    const host = "provider-error-sentinel.invalid";
    const credential = "provider-private-sentinel";
    const text = `Response from https://${host}/v1 contained ${credential}`;
    const clock = vi.spyOn(Date, "now").mockReturnValue(1234);
    vi.stubEnv("MUSTER_ENDPOINT", `https://${host}/v1`);
    vi.stubEnv("MUSTER_API_KEY", credential);
    vi.stubGlobal("fetch", async () => new Response(text, { status: 503 }));
    try {
      await writeFile(manifest, JSON.stringify({
        cases: [{
          id: "selection",
          toolsFilePath: join(process.cwd(), "examples/tools/TOOLS.md"),
          selectionScenarioPaths: [join(process.cwd(), "tests/tools/fixtures/selection-scenarios/abstain.json")],
        }],
      }));
      async function invoke(extra: string[]) {
        let stdout = "";
        let stderr = "";
        const status = await runCli(["tools", "run", manifest, "--json", ...extra], {
          out: (bytes) => { stdout += bytes; },
          err: (bytes) => { stderr += bytes; },
        });
        return { status, stdout, stderr };
      }
      const legacy = await invoke([]);
      expect(legacy.status).toBe(1);
      expect(legacy.stdout).not.toContain(host);
      expect(legacy.stdout).not.toContain(credential);
      expect(await invoke(["--report", destination])).toEqual(legacy);
      const [filename] = await readdir(destination);
      const report = await readFile(join(destination, filename), "utf8");
      expect(report).not.toContain(host);
      expect(report).not.toContain(credential);
      expect(JSON.parse(report).suites[0].cases[0].evidence.trials)
        .toHaveLength(3);
      expect(JSON.parse(report).suites[0].cases[0].evidence.trials[0])
        .toMatchObject({ status: "errored", error: "tool-selection request failed: HTTP 503" });
    } finally {
      clock.mockRestore();
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
      await rm(dir, { force: true, recursive: true });
    }
  });

});

describe("portable static CLI reports", () => {
  it("removes absolute reference diagnostics and remains stable across external roots", async () => {
    const dir = await mkdtemp(join(tmpdir(), "muster-portable-reference-"));
    const raw = await readFile("cts/fixtures/minimal/valid/Soul.md", "utf8");
    const input = raw.replace("  extends: []", '  extends: ["missing.md"]');
    try {
      const reportBytes = [];
      for (const name of ["first", "second"]) {
        const root = join(dir, name);
        await mkdir(root);
        vi.stubEnv("MUSTER_SOUL_ROOT", root);
        const soulPath = join(root, "Soul.md");
        const destination = join(root, "report");
        await writeFile(soulPath, input);
        let native = "";
        expect(await runCli(["check", soulPath, "--json", "--report", destination], {
          out: (text) => { native += text; },
        })).toBe(1);
        expect(native).toContain(root);
        const [filename] = await readdir(destination);
        const report = await readFile(join(destination, filename), "utf8");
        expect(report).not.toContain(root);
        expect(JSON.parse(report).suites[0].cases[0]).toMatchObject({
          id: "(unsectioned)", status: "failed",
          evidence: { findings: [{ location: { logicalPath: "composition" } }] },
        });
        reportBytes.push({ filename, report });
      }
      expect(reportBytes[0]).toEqual(reportBytes[1]);
    } finally {
      vi.unstubAllEnvs();
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("keeps a failing CTS expectation distinct from a conforming source document", async () => {
    const dir = await mkdtemp(join(tmpdir(), "muster-cts-report-"));
    const manifest = join(dir, "cts.json");
    const destination = join(dir, "report");
    try {
      await writeFile(manifest, JSON.stringify([{
        id: "mismatch",
        root: join(process.cwd(), "cts/fixtures/minimal/valid/Soul.md"),
        mode: "strict",
        expect_ok: false,
      }]));
      const args = ["cts", "run", manifest, "--json"];
      async function invoke(flags: string[]) {
        let stdout = "";
        let stderr = "";
        const exitCode = await runCli([...args, ...flags], {
          out: (bytes) => { stdout += bytes; },
          err: (bytes) => { stderr += bytes; },
        });
        return { stdout, stderr, exitCode };
      }
      const native = await invoke([]);
      expect(native.exitCode).toBe(1);
      expect(await invoke(["--report", destination])).toEqual(native);
      const [filename] = await readdir(destination);
      const report = JSON.parse(await readFile(join(destination, filename), "utf8"));
      expect(validateReport(report)).toEqual({ valid: true, issues: [] });
      expect(report.suites[0].cases).toMatchObject([{
        id: "mismatch", status: "failed",
        evidence: { findings: [{ ruleId: "cts/expectation-mismatch", level: "error" }] },
      }]);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("writes distinct reports for external same-basename inputs with distinct bytes", async () => {
    const dir = await mkdtemp(join(tmpdir(), ".muster-report-identity-"));
    vi.stubEnv("MUSTER_SOUL_ROOT", dir);
    const destination = join(dir, "report");
    const raw = await readFile("cts/fixtures/minimal/valid/Soul.md", "utf8");
    // OD-004: outside the trusted root the report identity is digest-keyed on
    // the input bytes (writer.ts:95), so equal-name/equal-byte inputs collapse
    // into a single report; distinct bytes keep the two inputs distinct.
    const contents = [raw, raw + "\n"];
    try {
      for (const [index, name] of ["a", "b"].entries()) {
        const root = join(dir, name);
        await mkdir(root);
        const soulPath = join(root, "Soul.md");
        await writeFile(soulPath, contents[index]);
        expect(await runCli(["check", soulPath, "--report", destination], {
          out: () => {}, err: () => {},
        })).toBe(0);
      }
      const names = await readdir(destination);
      expect(names).toHaveLength(2);
      const reports = await Promise.all(names.map(async (name) =>
        JSON.parse(await readFile(join(destination, name), "utf8"))
      ));
      const inputIds = reports.map(({ inputId }) => inputId).sort();
      expect(new Set(inputIds).size).toBe(2);
      // NFR-004: the external identity carries the digest of the written bytes;
      // verified against the real report output, not assumed.
      expect(inputIds).toEqual(contents.map(content =>
        "rfc1:external:Soul.md:" + sha256(content)).sort());
    } finally {
      vi.unstubAllEnvs();
      await rm(dir, { force: true, recursive: true });
    }
  });

  it("writes distinct reports for identical same-basename project inputs", async () => {
    // Only the report output is staged; the inputs stay tracked fixtures inside
    // the project root, so no stub is needed. The two fixtures are byte-identical
    // with the same basename at distinct project paths: in-root identities key on
    // the full project-relative path (writer.ts:63-66), so the two inputs stay
    // distinct (PR #218 finding 3).
    const tracked = ["examples/soul/Soul.md", "examples/behave/Soul.md"];
    const destination = await mkdtemp(join(tmpdir(), ".muster-report-project-"));
    try {
      const [first, second] = tracked;
      expect(await sha256(await readFile(first))).toBe(await sha256(await readFile(second)));
      for (const soulPath of tracked) {
        expect(await runCli(["check", soulPath, "--report", destination], {
          out: () => {}, err: () => {},
        })).toBe(0);
      }
      const names = await readdir(destination);
      expect(names).toHaveLength(2);
      const reports = await Promise.all(names.map(async (name) =>
        JSON.parse(await readFile(join(destination, name), "utf8"))
      ));
      expect(new Set(reports.map(({ inputId }) => inputId)).size).toBe(2);
    } finally {
      await rm(destination, { force: true, recursive: true });
    }
  });
});
