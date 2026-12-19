import { createHash } from "node:crypto";
import { link, mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";

const hooks = vi.hoisted(() => ({
  beforePublish: vi.fn<(source: string, destination: string) => Promise<void>>(),
  beforeUnlink: vi.fn<(path: string) => void>(),
}));
vi.mock("node:fs/promises", async importOriginal => {
  const real = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...real,
    link: async (source: string, destination: string) => {
      await hooks.beforePublish(source, destination);
      return real.link(source, destination);
    },
    unlink: async (path: string) => {
      hooks.beforeUnlink(path);
      return real.unlink(path);
    },
  };
});

const fixtures = new URL("../../fixtures/report/", import.meta.url);
const statement = new URL("./fixtures/attestation-statement-v1.json", import.meta.url);
const subject = "@scope/resource:2@sha256:" + "A".repeat(64);
let root: string;
let input: string;
let output: string;
let report: Buffer;

async function cli(...args: string[]) {
  let stdout = "";
  let stderr = "";
  const status = await runCli(args, { out: chunk => { stdout += chunk; }, err: chunk => { stderr += chunk; } });
  return { status, stdout, stderr };
}

const attest = (...args: string[]) => cli("attest", "--report", input, "--subject", subject, ...args);

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "muster-attest-"));
  input = join(root, "report.json");
  output = join(root, "statement.json");
  report = await readFile(new URL("check.json", fixtures));
  await writeFile(input, report);
});
afterEach(async () => {
  vi.resetAllMocks();
  await rm(root, { recursive: true, force: true });
});

it("prints unsigned help and emits canonical golden bytes to stdout or file equally", async () => {
  const help = await cli("attest", "--help");
  expect(help.status).toBe(0);
  expect(help.stdout).toMatch(/unsigned/i);
  const stdout = await attest();
  expect(stdout).toEqual({ status: 0, stdout: await readFile(statement, "utf8"), stderr: "" });
  expect(await attest("--output", output)).toEqual({ status: 0, stdout: "", stderr: "" });
  expect(await readFile(output, "utf8")).toBe(stdout.stdout);
  expect(await readFile(input)).toEqual(report);
  expect(await readdir(root)).toEqual(["report.json", "statement.json"]);
});

it("accepts valid fatal reports and hashes the single original UTF-8 buffer", async () => {
  const fatal = JSON.parse((await readFile(new URL("merged/control/errored-case.json", fixtures))).toString());
  fatal.exitCode = 2;
  const raw = Buffer.from(JSON.stringify(fatal, null, 2) + "\n \n");
  await writeFile(input, raw);
  const second = "équipe/export@sha256:" + "b".repeat(64);
  const one = await attest("--subject", second);
  const two = await cli("attest", "--subject", second, "--subject", subject, "--subject", second, "--report", input);
  expect(one).toEqual(two);
  expect(one).toMatchObject({ status: 0, stderr: "" });
  const result = JSON.parse(one.stdout);
  expect(result.predicate.report.sha256).toBe(createHash("sha256").update(raw).digest("hex"));
  expect(result.predicate.counts).toEqual(fatal.counts);
  expect(result.subject.map((item: { name: string }) => item.name)).toEqual(["@scope/resource:2", "équipe/export"]);
});

it("rejects malformed or invalid source reports before touching a destination", async () => {
  const invalid = [
    Buffer.from([0xff]), Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), report]),
    Buffer.from("{"), Buffer.from('{"schemaVersion":"1"}'),
    await readFile(new URL("merged/control/bad-counts.json", fixtures)),
    await readFile(new URL("merged/control/dangling-rule.json", fixtures)),
  ];
  for (const raw of invalid) {
    await writeFile(input, raw);
    expect(await attest("--output", output)).toMatchObject({ status: 2, stdout: "", stderr: expect.stringMatching(/report/i) });
    expect(await readdir(root)).toEqual(["report.json"]);
  }
  await rm(input);
  expect(await attest("--output", output)).toMatchObject({ status: 2, stdout: "" });
  expect(await readdir(root)).toEqual([]);
});

it("rejects missing and malformed arguments without writing an output", async () => {
  const cases = [
    ["--subject", subject],
    ["--report", input],
    ["--report", input, "--subject", "PRIVATE-MARKER"],
    ["--report", input, "--subject", subject, "--subject", "PRIVATE-MARKER"],
  ];
  for (const args of cases) {
    const result = await cli("attest", ...args, "--output", output);
    expect(result).toMatchObject({ status: 2, stdout: "", stderr: expect.stringMatching(/--report|--subject/) });
    expect(result.stderr).not.toContain("PRIVATE-MARKER");
  }
  expect(await attest("--output", "")).toMatchObject({ status: 2, stdout: "" });
  expect(await readdir(root)).toEqual(["report.json"]);
});

it("preserves input aliases, other files, and unrelated targets across a publish race", async () => {
  const alias = join(root, "alias.json");
  const dangling = join(root, "dangling.json");
  const directory = join(root, "directory");
  await link(input, alias);
  await symlink("never-created", dangling);
  await mkdir(directory);
  for (const destination of [input, alias, dangling, directory, join(root, "missing", "out")]) {
    expect(await attest("--output", destination)).toMatchObject({ status: 2, stdout: "" });
  }
  expect(await readFile(input)).toEqual(report);
  expect(await readFile(alias)).toEqual(report);

  hooks.beforePublish.mockImplementationOnce(async (_source, destination) => {
    await writeFile(destination, "concurrent writer bytes", { flag: "wx" });
  });
  const raced = await attest("--output", output);
  expect(raced).toMatchObject({ status: 2, stdout: "", stderr: expect.stringMatching(/already exists/) });
  expect(await readFile(output, "utf8")).toBe("concurrent writer bytes");
  expect(await readdir(root)).toEqual(["alias.json", "dangling.json", "directory", "report.json", "statement.json"]);
});

it("keeps the original publication diagnostic if cleanup also fails", async () => {
  await writeFile(output, "previous destination");
  hooks.beforeUnlink.mockImplementationOnce(() => {
    throw Object.assign(new Error("synthetic cleanup error"), { code: "EACCES" });
  });
  const result = await attest("--output", output);
  expect(result).toEqual({ status: 2, stdout: "", stderr: "muster: attest: output already exists\n" });
  expect(hooks.beforeUnlink).toHaveBeenCalledOnce();
  expect(await readFile(output, "utf8")).toBe("previous destination");
});

it("warns about a cleanup failure while retaining successful output", async () => {
  hooks.beforeUnlink.mockImplementationOnce(() => {
    throw Object.assign(new Error("synthetic cleanup error"), { code: "EACCES" });
  });
  expect(await attest("--output", output)).toEqual({
    status: 0, stdout: "", stderr: "muster: attest: statement published; temporary output cleanup failed\n",
  });
  expect(await readFile(output, "utf8")).toBe(await readFile(statement, "utf8"));
});

it("keeps ordinary sibling CLI commands available", async () => {
  expect(await cli("report", "merge", "--help")).toMatchObject({ status: 0, stdout: expect.stringMatching(/merge/) });
  expect(await cli("check", "--help")).toMatchObject({ status: 0, stdout: expect.stringMatching(/check/) });
});
