import { link, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Command } from "commander";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { runCli } from "../../src/cli/index.js";
import { createReportFinalizer, readReportOptions, registerReportOptions } from "../../src/cli/report/options.js";
import { identifyReportInput, writeReport, type ReportIdentity } from "../../src/cli/report/writer.js";
import { assembleReport } from "../../src/core/report/index.js";
import { canonicalJson } from "../../src/core/canonical-json.js";

const { renameFault, publishFault } = vi.hoisted(() => ({
  renameFault: vi.fn(),
  publishFault: vi.fn(),
}));

vi.mock("node:fs/promises", async (original) => {
  const fs = await original<typeof import("node:fs/promises")>();
  return {
    ...fs,
    async rename(from: string, to: string) {
      await renameFault(from, to);
      return fs.rename(from, to);
    },
    async link(from: string, to: string) {
      await publishFault(from, to);
      return fs.link(from, to);
    },
  };
});

let root: string;
let input: string;
let directory: string;
let identity: ReportIdentity;

function artifact(target = identity, summary = "original") {
  return assembleReport({
    command: target.command,
    inputId: target.inputId,
    exitCode: 1,
    ok: false,
    summary,
    toolVersion: "1.0.0",
    rules: [],
    suites: [{ id: "example", cases: [
      { id: "z", status: "failed", counts: { total: 1, failed: 1, passed: 0, skipped: 0, errored: 0 },
        evidence: { layer: "rfc1" } },
      { id: "a", status: "passed", counts: { total: 1, failed: 0, passed: 1, skipped: 0, errored: 0 },
        evidence: { layer: "rfc1" } },
    ] }],
  });
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "muster-writer-"));
  input = join(root, "Soul.md");
  directory = join(root, "reports");
  await writeFile(input, "input to preserve");
  identity = await identifyReportInput("rfc1", "check", input, root);
});

afterEach(async () => {
  renameFault.mockReset();
  publishFault.mockReset();
  if (root) await rm(root, { recursive: true, force: true });
});

describe("report options", () => {
  function program() {
    return registerReportOptions(new Command()
      .exitOverride()
      .configureOutput({ writeErr: () => {} }));
  }

  it("is opt-in and permits JSON with independent inclusion flags", () => {
    const unused = program().parse([], { from: "user" });
    expect(readReportOptions(unused)).toBeUndefined();
    const opted = program().parse(["--report", directory, "--report-format", "json", "--report-include-timing"], { from: "user" });
    expect(readReportOptions(opted)).toEqual({ directory, includeTiming: true, includeTranscripts: false });
  });

  it.each(["", "md", "junit", "sarif", "json,sarif", "json,"])("rejects unsupported format list %j", (format) => {
    const command = program();
    expect(() => command.parse(["--report", directory, "--report-format", format], { from: "user" })).toThrow();
  });

  it("rejects a blank report directory", () => {
    expect(() => program().parse(["--report", ""], { from: "user" })).toThrow();
  });

  it("resolve still rejects report flags", async () => {
    const err = vi.fn();
    expect(await runCli(["resolve", input, "--report", directory], { err })).toBe(2);
    expect(err).toHaveBeenCalledWith("error: unknown option '--report'\n");
  });
});

describe("report persistence", () => {
  it("builds portable distinct identities and explicitly deduplicates equal external inputs", async () => {
    const one = join(root, "one");
    const two = join(root, "two");
    await Promise.all([mkdir(one), mkdir(two)]);
    const a = join(one, "sample.md");
    const b = join(two, "sample.md");
    await Promise.all([writeFile(a, "same"), writeFile(b, "same")]);
    const withinA = await identifyReportInput("rfc1", "check", a, root);
    const withinB = await identifyReportInput("rfc1", "check", b, root);
    expect(withinA.filename).not.toBe(withinB.filename);
    expect(withinA.inputId).toBe("rfc1:project:one/sample.md");
    const externalA = await identifyReportInput("rfc1", "check", a, directory);
    const externalB = await identifyReportInput("rfc1", "check", b, directory);
    expect(externalA.inputId).toBe(externalB.inputId);
    expect(externalA.inputId).toMatch(/^rfc1:external:sample\.md:[0-9a-f]{64}$/);
    expect(externalA.inputId).not.toBe(withinA.inputId);
    expect(externalA.inputId).not.toContain(root);
  });

  it("writes canonical bytes, retains case order and replaces the same report on rerun", async () => {
    const report = artifact();
    const destination = join(directory, identity.filename);
    await writeReport({ directory, identity, report });
    expect(await readFile(destination, "utf8")).toBe(canonicalJson(report));
    expect(JSON.parse(await readFile(destination, "utf8")).suites[0].cases.map((item: { id: string }) => item.id)).toEqual(["z", "a"]);
    const updated = artifact(identity, "updated");
    await writeReport({ directory, identity, report: updated });
    expect(await readFile(destination, "utf8")).toBe(canonicalJson(updated));
    expect(await readdir(directory)).toEqual([identity.filename]);
  });

  it.each(["invalid JSON", "invalid counts", "other identity"])("preserves a destination with %s", async (failure) => {
    await mkdir(directory);
    const existing = artifact();
    const bytes = failure === "invalid JSON" ? "unrelated bytes" : canonicalJson(failure === "invalid counts"
      ? { ...existing, counts: { ...existing.counts, total: 19 } }
      : { ...existing, inputId: "other.md" });
    const destination = join(directory, identity.filename);
    await writeFile(destination, bytes);
    await expect(writeReport({ directory, identity, report: artifact() })).rejects.toThrow();
    expect(await readFile(destination, "utf8")).toBe(bytes);
    expect(await readdir(directory)).toEqual([identity.filename]);
  });

  it("preserves a valid other-layer check artifact even when it has no cases", async () => {
    await mkdir(directory);
    const otherLayer = await identifyReportInput("heartbeat", "check", input, root);
    const old = canonicalJson(assembleReport({ ...artifact(otherLayer), suites: [] }));
    const destination = join(directory, identity.filename);
    await writeFile(destination, old);
    await expect(writeReport({ directory, identity, report: artifact() })).rejects.toThrow();
    expect(await readFile(destination, "utf8")).toBe(old);
  });

  it.each(["hard link", "symbolic link"])("preserves source bytes when the target is a %s", async (kind) => {
    await mkdir(directory);
    const destination = join(directory, identity.filename);
    if (kind === "hard link") await link(input, destination);
    else await symlink(input, destination, "file");
    await expect(writeReport({ directory, identity, report: artifact() })).rejects.toThrow();
    expect(await readFile(input, "utf8")).toBe("input to preserve");
    expect(await readFile(destination, "utf8")).toBe("input to preserve");
  });

  it("rejects a symlinked output directory", async () => {
    const actual = join(root, "actual");
    await mkdir(actual);
    await symlink(actual, directory, "junction");
    await expect(writeReport({ directory, identity, report: artifact() })).rejects.toThrow();
    expect(await readdir(actual)).toEqual([]);
  });

  it("cleans its temp after a publish fault and keeps an unrelated temp and previous artifact", async () => {
    const destination = join(directory, identity.filename);
    const unrelated = join(directory, `.${identity.filename}.unrelated.tmp`);
    const original = artifact();
    await writeReport({ directory, identity, report: original });
    await writeFile(unrelated, "leave me");
    renameFault.mockImplementationOnce(async (from: string) => {
      expect(await readFile(from, "utf8")).toBe(canonicalJson(artifact(identity, "new")));
      throw new Error("injected publish failure");
    });
    await expect(writeReport({ directory, identity, report: artifact(identity, "new") })).rejects.toThrow("injected publish failure");
    expect(await readFile(destination, "utf8")).toBe(canonicalJson(original));
    expect(await readFile(input, "utf8")).toBe("input to preserve");
    expect(await readFile(unrelated, "utf8")).toBe("leave me");
    expect((await readdir(directory)).sort()).toEqual([identity.filename, unrelated.split(/[\\/]/).at(-1)].sort());
  });

  it("preserves a noncooperating creator racing the absent path", async () => {
    const destination = join(directory, identity.filename);
    publishFault.mockImplementationOnce(async (_from: string, to: string) => {
      await writeFile(to, "racing creator", { flag: "wx" });
    });
    await expect(writeReport({ directory, identity, report: artifact() })).rejects.toThrow();
    expect(await readFile(destination, "utf8")).toBe("racing creator");
    expect(await readdir(directory)).toEqual([identity.filename]);
  });

  it("serializes two reports racing an absent path", async () => {
    const reports = [artifact(identity, "first"), artifact(identity, "second")];
    await Promise.all(reports.map((report) => writeReport({ directory, identity, report })));
    expect(reports.map(canonicalJson)).toContain(await readFile(join(directory, identity.filename), "utf8"));
    expect(await readdir(directory)).toEqual([identity.filename]);
  });

  it.each([1, 2] as const)("silently writes on success and preserves exit %i on write failure", async (status) => {
    const errLine = vi.fn();
    const finalizer = createReportFinalizer(errLine);
    finalizer.defer((exitCode) => ({ directory, identity, report: { ...artifact(), exitCode } }));
    expect(await finalizer.finish(1)).toBe(1);
    expect(errLine).not.toHaveBeenCalled();
    const failed = createReportFinalizer(errLine);
    failed.defer((exitCode) => ({ directory: join(input, "reports"), identity,
      report: { ...artifact(), exitCode } }));
    expect(await failed.finish(status)).toBe(status);
    expect(errLine).toHaveBeenCalledOnce();
    expect(errLine).toHaveBeenCalledWith(expect.stringContaining("could not write report"));
    expect(await readFile(input, "utf8")).toBe("input to preserve");
  });
});
