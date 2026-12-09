import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { reportFixtureInputs } from "../../scripts/generate-report-fixtures.mjs";
import { runCli } from "../../src/cli/index.js";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { renderJUnit, validateReport, type ReportV1 } from "../../src/core/report/index.js";

const fixtureDir = "fixtures/report";
const defaultReply = "A deterministic sample response.";
let root: string;

beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), "muster-junit-cli-")));
  for (const key of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY",
    "MUSTER_A2A_ENDPOINT", "MUSTER_A2A_TOKEN", "MUSTER_MODEL"]) vi.stubEnv(key, undefined);
  vi.stubGlobal("fetch", async () => { throw new Error("offline JUnit fixture"); });
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2025-01-02T03:04:05.000Z"));
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await rm(root, {recursive: true, force: true});
});

async function capture(args: readonly string[], reply = defaultReply) {
  let stdout = "";
  let stderr = "";
  let calls = 0;
  const status = await runCli([...args], {
    out: text => { stdout += text; },
    err: text => { stderr += text; },
    clientFactory: () => ({ async chat() { calls++; return reply; } }),
    skillsTriggerClientFactory: () => ({ async chatWithTools() { return null; } }),
  });
  return {status, stdout, stderr, calls};
}

async function onlyFile(dir: string) {
  const names = await readdir(dir);
  expect(names).toHaveLength(1);
  return names[0]!;
}

function markdownAtVersion(golden: string, goldenVersion: string, releaseVersion: string): string {
  const versionLine = (version: string) =>
    "- Tool version: " + version.replace(/[.+-]/gu, (character) => `&#${character.charCodeAt(0)};`);
  const previous = `\n${versionLine(goldenVersion)}\n`;
  const footer = /\n\nReport artifact: ([a-f0-9]{64}) ([a-f0-9]{64})\n$/u.exec(golden);
  if (!footer) throw new Error("Missing Markdown golden artifact footer.");
  const body = golden.slice(0, footer.index);
  expect(body.split(previous)).toHaveLength(2);
  const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
  expect(sha256(body)).toBe(footer[2]);
  const releaseBody = body.replace(previous, `\n${versionLine(releaseVersion)}\n`);
  return `${releaseBody}\n\nReport artifact: ${footer[1]} ${sha256(releaseBody)}\n`;
}

it.each(reportFixtureInputs)("writes one JUnit side file for %s and preserves native streams and status", async (name, args) => {
  const baseline = await capture(args);
  const single = join(root, "junit");
  expect(await capture([...args, "--report", single, "--report-format", "junit"])).toEqual(baseline);
  const xmlName = await onlyFile(single);
  expect(xmlName).toMatch(/-[a-f0-9]{64}\.junit\.xml$/u);
  const xml = await readFile(join(single, xmlName));
  expect(xml).toEqual(await readFile(join(fixtureDir, name + ".junit.xml")));

  const multiple = join(root, "all-formats");
  expect(await capture([...args, "--report", multiple, "--report-format", "md,junit,json"])).toEqual(baseline);
  const stem = xmlName.slice(0, -".junit.xml".length);
  expect((await readdir(multiple)).sort()).toEqual([`${stem}.json`, xmlName, `${stem}.md`]);
  expect(await readFile(join(multiple, xmlName))).toEqual(xml);
  const { version } = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };
  const actualJson = await readFile(join(multiple, stem + ".json"));
  expect((JSON.parse(actualJson.toString("utf8")) as ReportV1).toolVersion).toBe(version);
  const goldenJson = await readFile(join(fixtureDir, name + ".json"));
  const golden = JSON.parse(goldenJson.toString("utf8")) as ReportV1;
  expect(Buffer.from(canonicalJson(golden))).toEqual(goldenJson);
  const priorVersion = golden.toolVersion;
  for (const suite of golden.suites) {
    expect(suite.binding?.toolVersion).toBe(priorVersion);
    if (suite.binding) suite.binding.toolVersion = version;
  }
  golden.toolVersion = version;
  const expectedJson = priorVersion === version ? goldenJson : Buffer.from(canonicalJson(golden));
  expect(actualJson).toEqual(expectedJson);
  const goldenMarkdown = await readFile(join(fixtureDir, name + ".md"));
  const expectedMarkdown = priorVersion === version ? goldenMarkdown
    : Buffer.from(markdownAtVersion(goldenMarkdown.toString("utf8"), priorVersion, version));
  expect(await readFile(join(multiple, stem + ".md"))).toEqual(expectedMarkdown);
});

it("writes native fatal zero-case XML while preserving stdout, stderr and exit 2", async () => {
  vi.stubEnv("MUSTER_SOUL_ROOT", root);
  const args = ["check", join(root, "unavailable.md")];
  const baseline = await capture(args);
  expect(baseline.status).toBe(2);
  const directory = join(root, "fatal");
  expect(await capture([...args, "--report", directory, "--report-format", "junit"])).toEqual(baseline);
  const xml = await readFile(join(directory, await onlyFile(directory)), "utf8");
  expect(xml).toContain('<testsuites name="check" tests="0" failures="0" errors="0" skipped="0">');
  expect(xml).not.toContain("<testcase");
});

it("preserves completed native exit and existing XML when publication is refused", async () => {
  const args = ["check", "cts/fixtures/minimal/valid/Soul.md"];
  const baseline = await capture(args);
  const directory = join(root, "kept");
  const options = [...args, "--report", directory, "--report-format", "junit"];
  expect(await capture(options)).toEqual(baseline);
  const path = join(directory, await onlyFile(directory));
  await writeFile(path, "<unrelated/>");
  const refused = await capture(options);
  expect(refused).toMatchObject({status:baseline.status, stdout:baseline.stdout, calls:baseline.calls});
  expect(refused.stderr).toContain("not an intact JUnit report");
  expect(await readFile(path, "utf8")).toBe("<unrelated/>");
});

it.each(["", "junit,junit", "JUNIT", "junit, md"])("rejects invalid layer format %j before writing", async format => {
  const directory = join(root, "invalid");
  const result = await capture(["check", "cts/fixtures/minimal/valid/Soul.md",
    "--report", directory, "--report-format", format]);
  expect(result.status).toBe(2);
  expect(result.stderr).toContain("without duplicates");
  expect(await readdir(root)).toEqual([]);
});

it("projects only opted-in sanitized transcripts and uses actual suite timing", async () => {
  const recipe = JSON.parse(await readFile(join(fixtureDir, "control/privacy-transcript.json"), "utf8")) as {
    manifest: string; endpoint: string; model: string; credential: string;
    transcript: {role: string; content: string}[]; permittedText: string;
  };
  vi.stubEnv("MUSTER_ENDPOINT", recipe.endpoint);
  vi.stubEnv("MUSTER_API_KEY", recipe.credential);
  vi.stubEnv("MUSTER_MODEL", recipe.model);
  const reply = recipe.transcript.find(turn => turn.role === "assistant")!.content;
  const protectedValues = [recipe.endpoint, new URL(recipe.endpoint).hostname, recipe.model, recipe.credential];
  for (const value of protectedValues) expect(reply).toContain(value);
  for (const timing of [false, true]) for (const transcripts of [false, true]) {
    const directory = join(root, String(timing) + String(transcripts));
    const result = await capture(["sop", "run", recipe.manifest, "--report", directory, "--report-format", "junit,json",
      ...(timing ? ["--report-include-timing"] : []), ...(transcripts ? ["--report-include-transcripts"] : []),
    ], reply);
    expect(result.calls).toBe(2);
    const filenames = await readdir(directory);
    const json = filenames.find(name => name.endsWith(".json"))!;
    const xml = await readFile(join(directory, json.replace(/\.json$/u, ".junit.xml")), "utf8");
    const report = JSON.parse(await readFile(join(directory, json), "utf8")) as ReportV1;
    expect(validateReport(report).valid).toBe(true);
    expect(xml).toBe(renderJUnit(report));
    expect(xml.includes(recipe.permittedText)).toBe(transcripts);
    expect(report.nondeterministic !== undefined).toBe(timing);
    const suiteTimestamp = report.nondeterministic?.observations.find(item => item.subject === "suite")?.timestamp;
    if (timing) {
      expect(suiteTimestamp).toBeDefined();
      expect(xml).toContain(`timestamp="${suiteTimestamp}"`);
    } else {
      expect(xml).not.toContain("timestamp=");
    }
    expect(xml).not.toContain(" time=");
    for (const value of protectedValues) expect(xml).not.toContain(value);
  }

});

it("matches regenerated XML bytes and excludes recipes and invalid report controls", async () => {
  const jsonPaths = [
    ...reportFixtureInputs.map(([name]) => name + ".json"),
    "merged/stack.json", "merged/control/k-of-n.json", "merged/control/errored-case.json",
  ];
  const expectedXmlPaths = jsonPaths.map(name => name.replace(/\.json$/u, ".junit.xml"));
  const files = await readdir(fixtureDir, {recursive: true});
  expect(files.filter(name => name.endsWith(".junit.xml")).sort()).toEqual(expectedXmlPaths.sort());
  for (const name of jsonPaths) {
    const report = JSON.parse(await readFile(join(fixtureDir, name), "utf8")) as ReportV1;
    expect(validateReport(report).valid, name).toBe(true);
    const expected = await readFile(join(fixtureDir, name.replace(/\.json$/u, ".junit.xml")));
    expect(Buffer.from(renderJUnit(report)), name).toEqual(expected);
    expect(Buffer.from(renderJUnit(report)), name).toEqual(expected);
  }
  for (const name of ["control/privacy-transcript.json", "control/sop-time.json",
    "merged/control/dangling-rule.json", "merged/control/bad-counts.json"]) {
    const input: unknown = JSON.parse(await readFile(join(fixtureDir, name), "utf8"));
    expect(validateReport(input).valid, name).toBe(false);
    expect(files).not.toContain(name.replace(/\.json$/u, ".junit.xml"));
  }
});
