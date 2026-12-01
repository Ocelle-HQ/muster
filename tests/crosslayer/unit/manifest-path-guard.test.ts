/**
 * The crosslayer manifest path guard (Note 6): relative `$ref` and
 * `fixturePath` values must stay inside the manifest directory.
 *
 * It must discriminate in both directions on every platform. A guard that
 * appends "/" to a normalised directory rejects every relative path on
 * Windows, where an escape-only test still passes.
 */

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, parse, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { assertWithinManifestDir, runManifest } from "../../../src/crosslayer/manifest-runner.js";

const REJECTED = /path traversal rejected/i;
const CASE = JSON.stringify({ id: "c", testClass: "static", layers: [], expected: { ok: true } });

const tempDirs: string[] = [];

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

/**
 * Write `<tmp>/suite/manifest.yaml` plus any extra files, keyed by their path
 * relative to the manifest directory. Returns the manifest path.
 */
async function writeSuite(
  manifest: unknown,
  files: Record<string, string> = {},
): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "muster-path-guard-"));
  tempDirs.push(root);
  const suite = join(root, "suite");
  const manifestPath = join(suite, "manifest.yaml");
  const all = { ...files, "manifest.yaml": JSON.stringify(manifest) };
  for (const [name, content] of Object.entries(all)) {
    const target = resolve(suite, name);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content, "utf-8");
  }
  return manifestPath;
}

const withLayer = (fixturePath: string) => ({
  cases: [
    { id: "c", testClass: "static", layers: [{ layerType: "sop", fixturePath }], expected: { ok: true } },
  ],
});

describe("paths inside the manifest directory are accepted", () => {
  it.each(["case.yaml", "nested/deeper/case.yaml", "..dotted-name.yaml", "nested/../case.yaml"])(
    "$ref %s",
    async (ref) => {
      const manifestPath = await writeSuite({ cases: [{ $ref: ref }] }, { [ref]: CASE });
      await expect(runManifest(manifestPath, { dryRun: true })).resolves.toMatchObject({ total: 1 });
    },
  );

  it("a relative fixturePath reaches case execution", async () => {
    const manifestPath = await writeSuite(withLayer("nested/AGENTS.md"), {
      "nested/AGENTS.md": "# SOP\nAssist the user.\n",
    });
    // Whatever the case's verdict, the manifest as a whole is not rejected.
    await expect(runManifest(manifestPath, { testClassFilter: "static" })).resolves.toMatchObject({
      total: 1,
    });
  });

  it.skipIf(process.platform !== "win32").each([
    "\\\\server\\share\\suite",
    "\\\\server\\share\\",
  ])("a file under the UNC directory %s", (dir) => {
    const manifestDir = resolve(dir);
    expect(() =>
      assertWithinManifestDir("case.yaml", resolve(manifestDir, "case.yaml"), manifestDir, "$ref"),
    ).not.toThrow();
  });

  it("a manifest directory that is a filesystem root", () => {
    const root = parse(tmpdir()).root;
    expect(() =>
      assertWithinManifestDir("case.yaml", join(root, "case.yaml"), root, "$ref"),
    ).not.toThrow();
  });
});

describe("paths outside the manifest directory are rejected", () => {
  it.each([
    ["the parent directory", ".."],
    ["a file in the parent directory", "../outside.yaml"],
    ["a sibling sharing the directory's name prefix", "../suite-evil/case.yaml"],
    ["an escape after descending", "nested/../../outside.yaml"],
  ])("$ref to %s", async (_name, ref) => {
    const manifestPath = await writeSuite({ cases: [{ $ref: ref }] });
    await expect(runManifest(manifestPath, { dryRun: true })).rejects.toThrow(REJECTED);
  });

  it("a fixturePath in a sibling sharing the directory's name prefix", async () => {
    const manifestPath = await writeSuite(withLayer("../suite-evil/AGENTS.md"), {
      "../suite-evil/AGENTS.md": "# SOP\n",
    });
    await expect(runManifest(manifestPath, { testClassFilter: "static" })).rejects.toThrow(REJECTED);
  });

  // A parent directory may be case-sensitive, even on Windows, so a name that
  // differs only in case may be another directory. No I/O: path strings only.
  it.each([
    ["suite", "../Suite/outside.yaml"],
    ["suite", "../SUITE/outside.yaml"],
    ["Suite", "../suite/outside.yaml"],
  ])("from %s, a sibling differing only in case: %s", (dirName, ref) => {
    const manifestDir = resolve(tmpdir(), dirName);
    expect(() =>
      assertWithinManifestDir(ref, resolve(manifestDir, ref), manifestDir, "$ref"),
    ).toThrow(REJECTED);
  });

  // UNC paths exist only on Windows.
  it.skipIf(process.platform !== "win32").each([
    ["\\\\server\\share\\suite", "../outside.yaml"],
    ["\\\\server\\share\\suite", "../Suite/outside.yaml"],
  ])("from the UNC directory %s: %s", (manifestDir, ref) => {
    expect(() =>
      assertWithinManifestDir(ref, resolve(manifestDir, ref), manifestDir, "$ref"),
    ).toThrow(REJECTED);
  });

  // "X:file" is not absolute, yet resolves onto another drive. Windows only.
  it.skipIf(process.platform !== "win32")("a drive-relative path on another drive", () => {
    const manifestDir = resolve(tmpdir());
    const otherDrive = manifestDir.toUpperCase().startsWith("Z:") ? "Y:" : "Z:";
    const ref = `${otherDrive}case.yaml`;
    expect(() =>
      assertWithinManifestDir(ref, resolve(manifestDir, ref), manifestDir, "$ref"),
    ).toThrow(REJECTED);
  });
});
