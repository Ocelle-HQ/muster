import { link, mkdir, mkdtemp, readFile, readdir, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Command } from "commander";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { runCli } from "../../src/cli/index.js";
import { createReportFinalizer, readReportOptions, registerReportOptions } from "../../src/cli/report/options.js";
import { identifyReportInput, writeReport, type ReportIdentity } from "../../src/cli/report/writer.js";
import { assembleReport, renderJUnit } from "../../src/core/report/index.js";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { renderMarkdown } from "../../src/core/report/markdown.js";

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
    expect(readReportOptions(opted)).toEqual({ directory, formats: ["json"], includeTiming: true, includeTranscripts: false });
  });

  it.each(["", "JUNIT", "junit,junit", "SARIF", "json,SARIF", "json,", "md,md", "json,json", "md, json"])("rejects unsupported format list %j", (format) => {
    const command = program();
    expect(() => command.parse(["--report", directory, "--report-format", format], { from: "user" })).toThrow();
  });

  it.each(["json,md", "md,json"])("normalizes both format orders: %s", (format) => {
    const opted = program().parse(["--report", directory, "--report-format", format], { from: "user" });
    expect(readReportOptions(opted)?.formats).toEqual(["json", "md"]);
  });

  it.each([
    ["sarif", ["sarif"]], ["sarif,json", ["json", "sarif"]],
    ["junit", ["junit"]],
    ["json,junit", ["json", "junit"]], ["junit,json", ["json", "junit"]],
    ["md,junit", ["md", "junit"]], ["junit,md", ["md", "junit"]],
    ...["json,md,junit", "json,junit,md", "md,json,junit", "md,junit,json", "junit,json,md", "junit,md,json"]
      .map(format => [format, ["json", "md", "junit"]] as const),
  ] as const)("normalizes JUnit selections: %s", (format, selected) => {
    const opted = program().parse(["--report", directory, "--report-format", format], { from: "user" });
    expect(readReportOptions(opted)?.formats).toEqual(selected);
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

function filename(format: "json" | "md"): string {
  return format === "json" ? identity.filename : identity.filename.slice(0, -5) + ".md";
}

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

  it.each([
    ["json", "hard link"], ["json", "symbolic link"], ["md", "hard link"], ["md", "symbolic link"],
  ] as const)("preserves source bytes when %s target is a %s", async (format, kind) => {
    await mkdir(directory);
    const destination = join(directory, filename(format));
    if (kind === "hard link") await link(input, destination);
    else await symlink(input, destination, "file");
    await expect(writeReport({ directory, formats: [format], identity, report: artifact() })).rejects.toThrow();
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

function corruptUtf8(bytes: Buffer): Buffer {
  const replacement = Buffer.from("\uFFFD");
  const index = bytes.indexOf(replacement);
  expect(index).toBeGreaterThan(0);
  const invalid = Buffer.concat([bytes.subarray(0, index), Buffer.from([0xff]), bytes.subarray(index + replacement.length)]);
  expect(invalid.toString("utf8")).toBe(bytes.toString("utf8"));
  return invalid;
}

describe("Markdown destination integrity", () => {
  it("writes Markdown alone and safely replaces an intact same-identity Markdown report", async () => {
    const report = artifact();
    const target = join(directory, filename("md"));
    await writeReport({ directory, formats: ["md"], identity, report });
    expect(await readFile(target, "utf8")).toBe(renderMarkdown(report));
    const updated = artifact(identity, "updated Markdown");
    await writeReport({ directory, formats: ["md"], identity, report: updated });
    expect(await readFile(target, "utf8")).toBe(renderMarkdown(updated));
    expect(await readdir(directory)).toEqual([filename("md")]);
  });

  it.each(["unrelated", "edited", "different-identity", "malformed"] as const)(
    "preserves existing %s Markdown without claiming its JSON sibling",
    async (kind) => {
      await mkdir(directory);
      const original = artifact(identity, "prior \uFFFD report");
      let prior: Buffer = Buffer.from(renderMarkdown(original));
      if (kind === "unrelated") prior = Buffer.from("# Other document\n");
      if (kind === "edited") prior = Buffer.from(prior.toString("utf8").replace("prior", "edited"));
      if (kind === "different-identity") prior = Buffer.from(renderMarkdown({ ...original, inputId: "other" }));
      if (kind === "malformed") prior = corruptUtf8(prior);
      const destination = join(directory, filename("md"));
      await writeFile(destination, prior);
      await expect(writeReport({ directory, formats: ["md", "json"], identity, report: artifact() }))
        .rejects.toThrow("not an intact Markdown report");
      expect(await readFile(destination)).toEqual(prior);
      expect(await readdir(directory)).toEqual([filename("md")]);
    }
  );

  it("preserves malformed UTF-8 at the JSON destination without publishing Markdown", async () => {
    await mkdir(directory);
    const destination = join(directory, filename("json"));
    const malformed = corruptUtf8(Buffer.from(canonicalJson(artifact(identity, "prior \uFFFD report"))));
    await writeFile(destination, malformed);
    await expect(writeReport({ directory, identity, report: artifact(), formats: ["json", "md"] }))
      .rejects.toThrow("is not valid JSON");
    expect(await readFile(destination)).toEqual(malformed);
    expect(await readdir(directory)).toEqual([filename("json")]);
  });

  it.each(["json", "md"] as const)("preflights a %s collision before changing either existing sibling", async (format) => {
    const original = artifact();
    await writeReport({ directory, formats: ["json", "md"], identity, report: original });
    const destinations = [join(directory, filename("json")), join(directory, filename("md"))];
    await writeFile(join(directory, filename(format)), "unrelated bytes");
    const saved = await Promise.all(destinations.map(path => readFile(path)));
    await expect(writeReport({ directory, formats: ["json", "md"], identity, report: artifact(identity, "new") })).rejects.toThrow();
    expect(await Promise.all(destinations.map(path => readFile(path)))).toEqual(saved);
    expect((await readdir(directory)).sort()).toEqual([filename("json"), filename("md")]);
  });

  it.each([false, true])("preserves exact state after second publication fails (prior siblings %j)", async (prior) => {
    const original = artifact();
    const updated = artifact(identity, "replacement");
    if (prior) await writeReport({ directory, formats: ["json", "md"], identity, report: original });
    else await mkdir(directory);
    const json = join(directory, filename("json"));
    const md = join(directory, filename("md"));
    const unrelated = join(directory, "unrelated.tmp");
    const before = prior ? [await readFile(json), await readFile(md)] : [undefined, undefined];
    await writeFile(unrelated, "leave me");
    const injectedPublish = prior ? renameFault : publishFault;
    injectedPublish.mockImplementation(async (temporary: string, destination: string) => {
      if (destination === json) {
        expect(await readFile(temporary)).toEqual(Buffer.from(canonicalJson(updated)));
        const stagedMd = (await readdir(directory)).find(name => name.startsWith("." + filename("md") + ".") && name.endsWith(".tmp"));
        expect(stagedMd).toBeDefined();
        expect(await readFile(join(directory, stagedMd!))).toEqual(Buffer.from(renderMarkdown(updated)));
        if (prior) expect(await readFile(json)).toEqual(before[0]);
        else await expect(readFile(json)).rejects.toMatchObject({ code: "ENOENT" });
      }
      if (destination === md) {
        expect(await readFile(json)).toEqual(Buffer.from(canonicalJson(updated)));
        if (prior) expect(await readFile(md)).toEqual(before[1]);
        else await expect(readFile(md)).rejects.toMatchObject({ code: "ENOENT" });
        throw new Error("second publication fault");
      }
    });
    const errLine = vi.fn();
    const finalizer = createReportFinalizer(errLine);
    finalizer.defer(() => ({ directory, formats: ["md", "json"], identity, report: updated }));
    expect(await finalizer.finish(1)).toBe(1);
    expect(errLine).toHaveBeenCalledExactlyOnceWith("muster: could not write report: second publication fault");
    expect(await readFile(json)).toEqual(Buffer.from(canonicalJson(updated)));
    if (prior) expect(await readFile(md)).toEqual(before[1]);
    else await expect(readFile(md)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await readFile(unrelated, "utf8")).toBe("leave me");
    expect(await readFile(input, "utf8")).toBe("input to preserve");
    expect((await readdir(directory)).sort()).toEqual(
      [filename("json"), ...(prior ? [filename("md")] : []), "unrelated.tmp"].sort()
    );
  });

  it("rejects a replaced second staged file and preserves its replacement", async () => {
    const report = artifact();
    const json = join(directory, filename("json"));
    const md = join(directory, filename("md"));
    const replacement = Buffer.from("unrelated staged-path replacement");
    let replaced = "";
    publishFault.mockImplementationOnce(async (_temporary: string, destination: string) => {
      expect(destination).toBe(json);
      const name = (await readdir(directory)).find(entry => entry.startsWith("." + filename("md") + ".") && entry.endsWith(".tmp"));
      expect(name).toBeDefined();
      replaced = join(directory, name!);
      await unlink(replaced);
      await writeFile(replaced, replacement, { flag: "wx" });
    });
    await expect(writeReport({ directory, formats: ["json", "md"], identity, report }))
      .rejects.toThrow("staged report changed before publication");
    expect(await readFile(json, "utf8")).toBe(canonicalJson(report));
    await expect(readFile(md)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await readFile(replaced)).toEqual(replacement);
    expect(await readFile(input, "utf8")).toBe("input to preserve");
    expect((await readdir(directory)).sort()).toEqual([filename("json"), replaced.split(/[\\/]/).at(-1)].sort());
  });

  it("does not remove unrelated lock or temp replacements during failure cleanup", async () => {
    const md = join(directory, filename("md"));
    const lock = join(directory, "." + filename("md") + ".lock");
    let temporary = "";
    publishFault.mockImplementationOnce(async (path: string) => {
      temporary = path;
      await unlink(path);
      await writeFile(path, "unrelated temp", { flag: "wx" });
      await unlink(lock);
      await writeFile(lock, "unrelated lock", { flag: "wx" });
      throw new Error("synthetic publication fault");
    });
    await expect(writeReport({ directory, formats: ["md"], identity, report: artifact() }))
      .rejects.toThrow("synthetic publication fault");
    await expect(readFile(md)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await readFile(temporary, "utf8")).toBe("unrelated temp");
    expect(await readFile(lock, "utf8")).toBe("unrelated lock");
    expect(await readFile(input, "utf8")).toBe("input to preserve");
  });

  it("does not clobber a racing Markdown creator", async () => {
    const destination = join(directory, filename("md"));
    publishFault.mockImplementationOnce(async (_from: string, to: string) => {
      expect(to).toBe(destination);
      await writeFile(to, "racing Markdown creator", { flag: "wx" });
    });
    await expect(writeReport({ directory, formats: ["md"], identity, report: artifact() })).rejects.toThrow();
    expect(await readFile(destination, "utf8")).toBe("racing Markdown creator");
    expect(await readdir(directory)).toEqual([filename("md")]);
  });
});


it("publishes JUnit as a deterministic protected sibling", async () => {
  const formats = ["json", "md", "junit"] as const;
  const old = artifact();
  await writeReport({directory, identity, report: old, formats});
  const xml = join(directory, identity.filename.replace(/\.json$/, ".junit.xml"));
  expect(await readFile(xml, "utf8")).toBe(renderJUnit(old));
  const next = artifact(identity, "changed");
  next.suites[0]!.id = "changed suite";
  await writeReport({directory, identity, report: next, formats: ["junit"]});
  expect(await readFile(xml, "utf8")).toBe(renderJUnit(next));

  await writeFile(xml, "<unrelated/>");
  await expect(writeReport({directory, identity, report: next, formats})).rejects.toThrow(/intact JUnit/);
  expect(await readFile(xml, "utf8")).toBe("<unrelated/>");
  expect(await readFile(join(directory, identity.filename), "utf8")).toBe(canonicalJson(old));
});


it.each(["tampered", "malformed UTF-8", "symlink", "hardlink"])("keeps a %s JUnit destination and its siblings during preflight", async kind => {
  const formats = ["json", "md", "junit"] as const;
  const original = artifact();
  await writeReport({directory, identity, report: original, formats});
  const stem = join(directory, identity.filename.slice(0, -5));
  const xml = stem + ".junit.xml";
  const body = await readFile(xml);
  if (kind === "tampered") await writeFile(xml, Buffer.concat([body, Buffer.from("modified")]));
  if (kind === "malformed UTF-8") await writeFile(xml, Buffer.concat([body, Buffer.from([0xff])]));
  if (kind === "symlink" || kind === "hardlink") {
    await unlink(xml);
    if (kind === "symlink") await symlink(input, xml);
    else await link(input, xml);
  }
  const before = await readFile(xml);
  await expect(writeReport({directory, identity, report: artifact(identity, "replacement"), formats})).rejects.toThrow();
  expect(await readFile(xml)).toEqual(before);
  expect(await readFile(stem + ".json", "utf8")).toBe(canonicalJson(original));
  expect(await readFile(stem + ".md", "utf8")).toBe(renderMarkdown(original));
  expect(await readFile(input, "utf8")).toBe("input to preserve");
});

it.each([false, true])("retains published JSON and Markdown when JUnit publication fails (prior=%s)", async prior => {
  const formats = ["json", "md", "junit"] as const;
  const original = artifact();
  if (prior) await writeReport({directory, identity, report: original, formats});
  const injectedPublish = prior ? renameFault : publishFault;
  injectedPublish.mockImplementation(async (_from: string, to: string) => {
    if (to.endsWith(".junit.xml")) throw new Error("synthetic JUnit publication failure");
  });
  const replacement = artifact(identity, "replacement");
  replacement.suites[0]!.id = "replacement";
  await expect(writeReport({directory, identity, report: replacement, formats})).rejects.toThrow("synthetic JUnit");
  const stem = join(directory, identity.filename.slice(0, -5));
  expect(await readFile(stem + ".json", "utf8")).toBe(canonicalJson(replacement));
  expect(await readFile(stem + ".md", "utf8")).toBe(renderMarkdown(replacement));
  if (prior) expect(await readFile(stem + ".junit.xml", "utf8")).toBe(renderJUnit(original));
  else await expect(readFile(stem + ".junit.xml")).rejects.toMatchObject({code:"ENOENT"});
  expect((await readdir(directory)).some(name => name.startsWith("."))).toBe(false);
});
