import { mkdir, mkdtemp, readFile, readdir, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, basename } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";
import { hasMarkdownIdentity, renderMarkdown } from "../../src/core/report/markdown.js";
import { reportFixtureInputs } from "../../scripts/generate-report-fixtures.mjs";

const fixtureDirectory = "fixtures/report";
const reply = "A deterministic sample response.";
const unset = [
  "MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY",
  "MUSTER_A2A_ENDPOINT", "MUSTER_A2A_TOKEN", "MUSTER_MODEL",
] as const;
let root: string;

beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), "muster-md-test-")));
  for (const key of unset) vi.stubEnv(key, undefined);
  vi.stubGlobal("fetch", async () => { throw new Error("offline Markdown fixture"); });
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

async function capture(args: readonly string[], response = reply, stepMs?: number) {
  let stdout = "";
  let stderr = "";
  let calls = 0;
  const status = await runCli([...args], {
    out: text => { stdout += text; },
    err: text => { stderr += text; },
    clientFactory: () => ({
      async chat() {
        calls++;
        if (stepMs !== undefined) vi.setSystemTime(Date.now() + stepMs);
        return response;
      },
    }),
    skillsTriggerClientFactory: () => ({ async chatWithTools() { return null; } }),
  });
  return { stdout, stderr, status, calls };
}

function plain(markdown: string): string {
  return markdown.replace(/&#(\d+);/gu, (_markup, code: string) => String.fromCharCode(Number(code)));
}

describe("packaged Markdown fixtures", () => {
  it("renders all fourteen shipped envelopes to exact Markdown bytes twice", async () => {
    const names = (await readdir(fixtureDirectory)).filter(name => name.endsWith(".md")).sort();
    expect(names).toEqual(reportFixtureInputs.map(([name]) => name + ".md").sort());
    for (const name of names) {
      const report = JSON.parse(
        await readFile(join(fixtureDirectory, basename(name, ".md") + ".json"), "utf8")
      ) as ReportV1;
      expect(validateReport(report).valid, name).toBe(true);
      const expected = await readFile(join(fixtureDirectory, name));
      expect(Buffer.from(renderMarkdown(report)), name).toEqual(expected);
      expect(Buffer.from(renderMarkdown(report)), name).toEqual(expected);
      expect(hasMarkdownIdentity(expected, report), name).toBe(true);
    }
  });
});

describe("Markdown CLI format selection", () => {
  it.each(reportFixtureInputs)("publishes selected siblings for %s with native exit and streams", async (name, args) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2025-01-02T03:04:05.000Z"));
    const baseline = await capture(args);
    const choices = [undefined, "json", "md", "json,md", "md,json"] as const;
    let expectedJson: Buffer | undefined;
    let expectedMarkdown: Buffer | undefined;
    let expectedBasename: string | undefined;
    for (const [index, format] of choices.entries()) {
      const directory = join(root, String(index));
      const actual = await capture([
        ...args, "--report", directory, ...(format === undefined ? [] : ["--report-format", format]),
      ]);
      expect(actual, name).toEqual(baseline);
      const names = (await readdir(directory)).sort();
      const selected = format === "md" ? [".md"] : format?.includes(",") ? [".json", ".md"] : [".json"];
      expect(names.map(file => extname(file)), name).toEqual(selected);
      for (const file of names) {
        const extension = extname(file);
        expectedBasename ??= basename(file, extension);
        expect(basename(file, extension), name).toBe(expectedBasename);
        const bytes = await readFile(join(directory, file));
        if (extension === ".json") {
          expectedJson ??= bytes;
          expect(bytes, name).toEqual(expectedJson);
          expect(expectedJson.at(-1), name).not.toBe(10);
        } else {
          expectedMarkdown ??= bytes;
          expect(bytes, name).toEqual(expectedMarkdown);
        }
      }
    }
    const report = JSON.parse(expectedJson!.toString("utf8")) as ReportV1;
    expect(validateReport(report).valid, name).toBe(true);
    expect(report.exitCode, name).toBe(baseline.status);
    expect(expectedMarkdown, name).toEqual(Buffer.from(renderMarkdown(report)));
  });

  it("retains fatal exit and emits both siblings for an execution abort", async () => {
    vi.stubEnv("MUSTER_SOUL_ROOT", root);
    const args = ["check", join(root, "missing.md")];
    const baseline = await capture(args);
    expect(baseline.status).toBe(2);
    const directory = join(root, "reports");
    const actual = await capture([...args, "--report", directory, "--report-format", "md,json"]);
    expect(actual).toEqual(baseline);
    const names = (await readdir(directory)).sort();
    expect(names.map(file => extname(file))).toEqual([".json", ".md"]);
    const report = JSON.parse(await readFile(join(directory, names[0]), "utf8")) as ReportV1;
    expect(report.exitCode).toBe(2);
    expect(await readFile(join(directory, names[1]), "utf8")).toBe(renderMarkdown(report));
  });

  it.each(["", "json,md,md", "md,md", "md,", "json,SARIF"])("rejects invalid format %j before writing", async (format) => {
    const directory = join(root, "reports");
    const result = await capture([
      "check", "cts/fixtures/minimal/valid/Soul.md", "--report", directory, "--report-format", format,
    ]);
    expect(result.status).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("use json, md, or both without duplicates");
    expect(await readdir(root)).toEqual([]);
  });

  it("uses all four transcript and timing combinations in separate writable directories", async () => {
    const privacy = JSON.parse(await readFile(join(fixtureDirectory, "control", "privacy-transcript.json"), "utf8")) as {
      manifest: string; endpoint: string; model: string; credential: string;
      transcript: { role: string; content: string }[]; permittedText: string;
    };
    const clock = JSON.parse(await readFile(join(fixtureDirectory, "control", "sop-time.json"), "utf8")) as {
      clocks: { start: string; stepMs: number }[];
    };
    const message = privacy.transcript.find(turn => turn.role === "assistant")?.content;
    if (!message) throw new Error("expected a controlled assistant reply");
    vi.stubEnv("MUSTER_ENDPOINT", privacy.endpoint);
    vi.stubEnv("MUSTER_MODEL", privacy.model);
    vi.stubEnv("MUSTER_API_KEY", privacy.credential);
    const { start, stepMs } = clock.clocks[0];
    vi.useFakeTimers({ toFake: ["Date"] });
    for (const timing of [false, true]) {
      for (const transcripts of [false, true]) {
        vi.setSystemTime(new Date(start));
        const directory = join(root, `${timing}-${transcripts}`);
        await mkdir(directory);
        const result = await capture([
          "sop", "run", privacy.manifest, "--report", directory, "--report-format", "md",
          ...(timing ? ["--report-include-timing"] : []),
          ...(transcripts ? ["--report-include-transcripts"] : []),
        ], message, stepMs);
        expect(result.calls).toBe(2);
        expect(result.stderr).toBe("");
        const names = await readdir(directory);
        expect(names).toEqual([expect.stringMatching(/\.md$/u)]);
        const markdown = plain(await readFile(join(directory, names[0]), "utf8"));
        expect(markdown.includes("<summary>Transcript</summary>")).toBe(transcripts);
        expect(markdown.includes("## Timing")).toBe(timing);
        if (transcripts) expect(markdown).toContain(privacy.permittedText);
        if (timing) expect(markdown).toContain(`- Duration (ms): ${stepMs}`);
        for (const secret of [privacy.endpoint, new URL(privacy.endpoint).hostname, privacy.credential, privacy.model]) {
          expect(markdown.toLowerCase()).not.toContain(secret.toLowerCase());
        }
      }
    }
  });
});
