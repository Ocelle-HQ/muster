import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { isContainedInput, openCheckedFile } from "../../src/core/verified-file.js";
import { identifyReportInput } from "../../src/cli/report/writer.js";
import { runCli } from "../../src/cli/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

vi.mock("../../src/core/verified-file.js", async original => {
  const api = await original<typeof import("../../src/core/verified-file.js")>();
  return { ...api, isContainedInput: vi.fn(api.isContainedInput), openCheckedFile: vi.fn(api.openCheckedFile) };
});
vi.mock("../../src/cli/report/writer.js", async original => {
  const api = await original<typeof import("../../src/cli/report/writer.js")>();
  return { ...api, identifyReportInput: vi.fn(api.identifyReportInput) };
});

const fixture = "cts/fixtures/minimal/valid";
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

async function invoke(...argv: string[]) {
  let stdout = "";
  let stderr = "";
  const code = await runCli(argv, {
    out: text => { stdout += text; },
    err: text => { stderr += text; },
  });
  return { code, stdout, stderr };
}

it("checks a cwd-relative persona and preserves canonical resolve bytes under the default root", async () => {
  vi.stubEnv("MUSTER_SOUL_ROOT", undefined);
  const input = join(fixture, "Soul.md");
  const check = await invoke("check", input, "--json");
  expect(check.code, check.stderr).toBe(0);
  expect(JSON.parse(check.stdout)).toMatchObject({ ok: true });
  const result = await invoke("resolve", input, "--output-format", "canonical-json");
  expect(result).toEqual({ code: 0, stdout: await readFile(join(fixture, "expected.json"), "utf8"), stderr: "" });
});

it.each(["check", "resolve"])("requires an absolute configured root for %s", async command => {
  vi.stubEnv("MUSTER_SOUL_ROOT", fixture);
  const result = await invoke(command, join(fixture, "Soul.md"));
  expect(result.code).toBe(2);
  expect(result.stdout).toBe("");
  expect(result.stderr).toMatch(/root/i);
});

it("checks permitted bytes under an explicit host root and records their exact digest", async () => {
  const root = await mkdtemp(join(tmpdir(), ".muster-soul-root-"));
  vi.stubEnv("MUSTER_SOUL_ROOT", resolve(root));
  try {
    const input = join(root, "Soul.md");
    const bytes = Buffer.concat([await readFile(join(fixture, "Soul.md")), Buffer.from("\n")]);
    await writeFile(input, bytes);
    const output = join(root, "reports");
    const check = await invoke("check", input, "--json", "--report", output);
    expect(check.code, check.stderr).toBe(0);
    const files = await readdir(output);
    expect(files).toHaveLength(1);
    const report: ReportV1 = JSON.parse(await readFile(join(output, files[0]!), "utf8"));
    expect(validateReport(report).valid).toBe(true);
    const digest = createHash("sha256").update(bytes).digest("hex");
    // External inputs (outside the repo root) carry the digest-keyed external identity
    // (<layer>:external:<encoded-basename>:<sha256-of-input-bytes>); no location property.
    expect(report.suites[0]?.binding?.artifacts).toContainEqual({
      role: "checked-file", id: `rfc1:external:Soul.md:${digest}`, sha256: digest,
    });

    const resolved = await invoke("resolve", input, "--explain", "voice.verbosity");
    expect(resolved.code, resolved.stderr).toBe(0);
    expect(resolved.stdout).toContain("effective 50");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it.each(["check", "resolve"])("honors a denied physical-policy decision before %s opens content", async command => {
  const root = resolve(fixture);
  const input = join(root, "Soul.md");
  const reports = await mkdtemp(join(tmpdir(), ".muster-soul-report-"));
  vi.stubEnv("MUSTER_SOUL_ROOT", root);
  vi.mocked(isContainedInput).mockReturnValueOnce(false);
  try {
    const result = await invoke(command, input, ...(command === "check" ? ["--report", reports] : []));
    expect(result.code, result.stderr).toBe(2);
    expect(isContainedInput).toHaveBeenCalledWith(root, input);
    expect(openCheckedFile).not.toHaveBeenCalled();
    if (command === "check") {
      // An explicit unavailable digest prevents the writer's optional source read.
      expect(vi.mocked(identifyReportInput).mock.calls.some(args => args[2] === input && args[5] === "missing")).toBe(true);
    }
  } finally { await rm(reports, { recursive: true, force: true }); }
});

it("resolves an authorized nested reference and reports the bytes consumed from both files", async () => {
  const dir = "cts/fixtures/composition/local_wins";
  const input = join(dir, "Soul.md");
  vi.stubEnv("MUSTER_SOUL_ROOT", resolve(dir));
  const result = await invoke("resolve", input);
  expect(result).toEqual({ code: 0, stdout: await readFile(join(dir, "expected.json"), "utf8"), stderr: "" });
  const reports = await mkdtemp(join(tmpdir(), ".muster-soul-report-"));
  try {
    const checked = await invoke("check", input, "--report", reports);
    expect(checked.code, checked.stderr).toBe(0);
    const files = await readdir(reports);
    expect(files).toHaveLength(1);
    const report: ReportV1 = JSON.parse(await readFile(join(reports, files[0]!), "utf8"));
    for (const [file, role] of [["Soul.md", "checked-file"], ["base.md", "fixture"]] as const) {
      const expected = createHash("sha256").update(await readFile(join(dir, file))).digest("hex");
      expect(report.suites[0]?.binding?.artifacts).toContainEqual({ id: dir + "/" + file, role, sha256: expected });
    }
  } finally { await rm(reports, { recursive: true, force: true }); }
});
