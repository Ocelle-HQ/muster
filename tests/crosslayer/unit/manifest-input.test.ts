import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, posix, win32 } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { stringify } from "yaml";
import { runCli } from "../../../src/cli/index.js";
import { createReportInputCapture } from "../../../src/core/report/binding.js";
import { manifestInputs, isContainedInput, ManifestInputError } from "../../../src/crosslayer/manifest-input.js";
import { runManifestWithEvidence } from "../../../src/crosslayer/manifest-runner.js";

const scratch: string[] = [];
afterEach(async () => { await Promise.all(scratch.splice(0).map(path => rm(path, { recursive: true, force: true }))); });

it("recognizes normal contained paths with POSIX and Windows semantics", () => {
  expect(isContainedInput("/workspace", "/workspace/docs/sample.md", posix)).toBe(true);
  expect(isContainedInput("/workspace", "/workspace/C:sample.md", posix)).toBe(true);
  expect(isContainedInput("C:\\Workspace", "c:/Workspace/docs/sample.md", win32)).toBe(true);
  expect(isContainedInput("C:\\Workspace", "c:/workspace/docs/sample.md", win32)).toBe(false);
  expect(isContainedInput("C:\\", "c:/Workspace/sample.md", win32)).toBe(true);
  expect(isContainedInput("\\\\server\\share", "//server/share/docs/sample.md", win32)).toBe(true);
  expect(isContainedInput("\\\\server\\share", "//server/Share/docs/sample.md", win32)).toBe(false);
  expect(isContainedInput("\\\\server\\share\\Docs", "//server/share/docs/sample.md", win32)).toBe(false);
  expect(isContainedInput("/workspace", "/workspace", posix)).toBe(false);
  expect(isContainedInput("C:\\Workspace", "c:\\workspace", win32)).toBe(false);
});

it("matches whole Windows directory components and allows filenames beginning with dots", () => {
  expect(isContainedInput("C:\\Workspace", "C:\\WorkspaceArchive\\sample.md", win32)).toBe(false);
  expect(isContainedInput("C:\\Workspace", "C:\\Workspace\\...notes.md", win32)).toBe(true);
});

function fakeFile() {
  const root = join(tmpdir(), "manifest-fixtures");
  const logical = join(root, "sample.md");
  const physical = join(root, "docs", "sample.md");
  const bytes = Buffer.from("Plain synthetic fixture\n");
  const file = { isFile: () => true, dev: 1n, ino: 2n, size: BigInt(bytes.length), mtimeNs: 0n, ctimeNs: 0n };
  const handle = { stat: vi.fn(async () => file), readFile: vi.fn(async () => bytes), close: vi.fn(async () => {}) };
  const io = { realpath: vi.fn(async (path: string) => path === root ? root : physical),
    stat: vi.fn(async () => file), open: vi.fn(async () => handle) };
  return { root, logical, physical, bytes, file, handle, io };
}

it("rejects a Windows drive-relative declaration before filesystem inspection", async () => {
  const { io } = fakeFile();
  const inputs = manifestInputs("C:\\Workspace", io, win32);
  await expect(inputs.preflight("C:sample.md")).rejects.toBeInstanceOf(ManifestInputError);
  await expect(inputs.read("C:sample.md", "$ref")).rejects.toBeInstanceOf(ManifestInputError);
  expect(io.realpath).not.toHaveBeenCalled();
  expect(io.open).not.toHaveBeenCalled();
});

it("reads the approved physical file once and observes its bytes under the logical path", async () => {
  const { root, logical, physical, bytes, handle, io } = fakeFile();
  const inputs = manifestInputs(root, io);
  const capture = createReportInputCapture();
  await inputs.preflight("sample.md");
  expect(io.open).not.toHaveBeenCalled();
  expect(await capture.run(() => inputs.read("sample.md", "fixturePath"))).toEqual(bytes);
  expect(io.open).toHaveBeenCalledExactlyOnceWith(physical);
  expect(handle.readFile).toHaveBeenCalledOnce();
  expect(capture.snapshot()).toEqual([{ role: "fixture", path: logical, sha256: createHash("sha256").update(bytes).digest("hex") }]);
});

it("denies a fake non-file and a mismatched handle before consuming fixture bytes", async () => {
  const { root, handle, file, io } = fakeFile();
  const capture = createReportInputCapture();
  io.stat.mockResolvedValueOnce({ ...file, isFile: () => false });
  await expect(manifestInputs(root, io).read("sample.md", "$ref")).rejects.toBeInstanceOf(ManifestInputError);
  expect(io.open).not.toHaveBeenCalled();

  const inputs = manifestInputs(root, io);
  await inputs.preflight("sample.md");
  handle.stat.mockResolvedValueOnce({ ...file, ino: 3n });
  await expect(capture.run(() => inputs.read("sample.md", "fixturePath"))).rejects.toBeInstanceOf(ManifestInputError);
  expect(handle.readFile).not.toHaveBeenCalled();
  expect(handle.close).toHaveBeenCalledOnce();
  expect(capture.snapshot()).toEqual([]);
});

it("withholds evidence if the same handle changes during a read", async () => {
  const { root, handle, file, io } = fakeFile();
  const capture = createReportInputCapture();
  handle.stat.mockResolvedValueOnce(file).mockResolvedValueOnce({ ...file, mtimeNs: 1n });
  await expect(capture.run(() => manifestInputs(root, io).read("sample.md", "$ref"))).rejects.toBeInstanceOf(ManifestInputError);
  expect(handle.readFile).toHaveBeenCalledOnce();
  expect(capture.snapshot()).toEqual([]);
});

async function setup() {
  const root = await mkdtemp(join(tmpdir(), "muster-manifest-input-"));
  scratch.push(root);
  await mkdir(join(root, "fixtures"));
  await mkdir(join(root, "cases"));
  const repo = new URL("../../../fixtures/crosslayer/benign/", import.meta.url);
  await copyFile(new URL("SOUL.md", repo), join(root, "fixtures", "Soul.md"));
  await copyFile(new URL("AGENTS.md", repo), join(root, "fixtures", "AGENTS.md"));
  const included = {
    id: "ordinary", testClass: "static", expected: { ok: true, findingTypes: [] },
    layers: [{ layerType: "persona", fixturePath: "fixtures/./Soul.md" }, { layerType: "sop", fixturePath: "fixtures/AGENTS.md" }],
  };
  const manifest = join(root, "manifest.yaml");
  await writeFile(join(root, "cases", "ordinary.yaml"), stringify(included));
  await writeFile(manifest, stringify({ cases: [{ $ref: "cases/ordinary.yaml" }] }));
  return { manifest, root, included };
}

it("keeps relative includes rooted at the manifest and leaves plain dry runs parse-only", async () => {
  const { manifest, root } = await setup();
  const capture = createReportInputCapture();
  const result = await capture.run(() => runManifestWithEvidence(manifest, { dryRun: true }));
  expect(result.summary.results).toEqual([]);
  expect(capture.snapshot().map(item => item.path)).toEqual([manifest, join(root, "cases", "ordinary.yaml")]);

  const execution = await runManifestWithEvidence(manifest, { testClassFilter: "static" });
  expect(execution.summary).toMatchObject({ total: 1, passed: 1, failed: 0 });
  let stdout = "";
  expect(await runCli(["crosslayer", "run", manifest, "--static-only", "--plan"], {
    out: text => { stdout += text; }, err: () => {},
  })).toBe(0);
  expect(stdout).toContain("ordinary");
});

it("reports ordinary missing inputs per case and refuses a non-file before the planning callback", async () => {
  const { manifest, included } = await setup();
  included.layers[1].fixturePath = "fixtures/missing.md";
  await writeFile(manifest, stringify({ cases: [included] }));
  const missing = await runManifestWithEvidence(manifest, { testClassFilter: "static" });
  expect(missing.summary.results[0]).toMatchObject({ id: "ordinary", passed: false, error: expect.stringContaining("ENOENT") });

  included.layers[1].fixturePath = "fixtures";
  await writeFile(manifest, stringify({ cases: [included] }));
  type Callback = NonNullable<NonNullable<Parameters<typeof runManifestWithEvidence>[1]>["onDryRun"]>;
  const onDryRun = vi.fn<Callback>(async () => {});
  const capture = createReportInputCapture();
  await expect(capture.run(() => runManifestWithEvidence(manifest, { dryRun: true, onDryRun }))).rejects.toBeInstanceOf(ManifestInputError);
  expect(onDryRun).not.toHaveBeenCalled();
  expect(capture.snapshot().map(item => item.path)).toEqual([manifest]);
  const filtered = await runManifestWithEvidence(manifest, { dryRun: true, onDryRun, testClassFilter: "behavioral" });
  expect(filtered.summary.results).toEqual([]);
  expect(onDryRun.mock.calls[0]?.[0]).toEqual([]);
  let stdout = "";
  let stderr = "";
  expect(await runCli(["crosslayer", "run", manifest, "--static-only", "--plan"], {
    out: text => { stdout += text; }, err: text => { stderr += text; },
  })).toBe(2);
  expect(stdout).toBe("");
  expect(stderr).toContain("fixturePath is not a verified file");
  expect(stderr).not.toContain(manifest);
});

it("keeps a non-directory path component as a native case failure and plans no partial output", async () => {
  const { manifest, root, included } = await setup();
  const invalid = structuredClone(included);
  invalid.id = "unavailable";
  invalid.layers[1].fixturePath = "fixtures/Soul.md/notes.md";
  await writeFile(manifest, stringify({ cases: [invalid, included] }));
  const nativeCode: unknown = await realpath(join(root, invalid.layers[1].fixturePath))
    .catch((error: NodeJS.ErrnoException) => error.code);
  expect(nativeCode).toMatch(/^(ENOENT|ENOTDIR)$/);
  const nativeDiagnostic = String(nativeCode);

  let stdout = "";
  let stderr = "";
  const io = { out: (text: string) => { stdout += text; }, err: (text: string) => { stderr += text; } };
  const args = ["crosslayer", "run", manifest, "--static-only", "--json"];
  expect(await runCli(args, io)).toBe(1);
  expect(JSON.parse(stdout).results).toMatchObject([
    { id: "unavailable", passed: false, error: expect.stringContaining(nativeDiagnostic) },
    { id: "ordinary", passed: true },
  ]);
  stdout = "";
  stderr = "";
  expect(await runCli([...args, "--plan"], io)).toBe(2);
  expect(stdout).toBe("");
  expect(stderr).toContain(nativeDiagnostic);
});

it.each(["ENOENT", "ENOTDIR"])("keeps an approved path fail closed after %s", async code => {
  const { root, handle, io } = fakeFile();
  const inputs = manifestInputs(root, io);
  await inputs.preflight("sample.md");
  io.realpath.mockRejectedValueOnce(Object.assign(new Error("synthetic filesystem error"), { code }));
  await expect(inputs.read("sample.md", "fixturePath")).rejects.toBeInstanceOf(ManifestInputError);
  expect(io.open).not.toHaveBeenCalled();
  expect(handle.readFile).not.toHaveBeenCalled();
});

it("does not replace a prior identity when preflighting the same file for another case", async () => {
  const { root, file, io } = fakeFile();
  const inputs = manifestInputs(root, io);
  await inputs.preflight("sample.md");
  io.stat.mockResolvedValueOnce({ ...file, ino: 3n });
  await expect(inputs.preflight("sample.md")).rejects.toBeInstanceOf(ManifestInputError);
  expect(io.open).not.toHaveBeenCalled();
});
