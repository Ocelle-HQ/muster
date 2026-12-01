import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, parse } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { lookupReportAuthority } from "../../src/core/report/authority.js";
import {
  createReportInputCapture, observeReportInput, projectReportArtifacts,
  readReportInput, readReportInputSync, replayCassetteDigest,
} from "../../src/core/report/binding.js";

const digest = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");

async function scratch<T>(run: (path: string) => Promise<T>): Promise<T> {
  const root = await mkdtemp(join(tmpdir(), "muster-bound-bytes-"));
  try {
    return await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

describe("report input observation", () => {
  it("binds complete original bytes through sync, async and malformed reads", () => scratch(async (root) => {
    const file = join(root, "fixture.yaml");
    const bytes = Buffer.from([0xef, 0xbb, 0xbf, 0x7b, 0xff, 13, 10]);
    await writeFile(file, bytes);
    const capture = createReportInputCapture();
    await capture.run(async () => {
      expect(readReportInputSync(file, "fixture")).toEqual(bytes);
      expect(await readReportInput(file, "fixture")).toEqual(bytes);
      expect(() => new TextDecoder("utf-8", { fatal: true }).decode(bytes)).toThrow();
      expect(() => readReportInputSync(join(root, "missing"), "fixture")).toThrow();
      await expect(readReportInput(join(root, "missing"), "fixture")).rejects.toMatchObject({ code: "ENOENT" });
      await writeFile(file, "replacement");
    });
    expect(projectReportArtifacts(capture.snapshot(), () => "fixture.yaml")).toEqual([
      { role: "fixture", id: "fixture.yaml", sha256: digest(bytes) },
    ]);
  }));

  it("keeps relative read bytes and identity anchored to the starting cwd", () => scratch(async (root) => {
    const initial = join(await realpath(root), "initial");
    const subsequent = join(await realpath(root), "subsequent");
    await mkdir(initial);
    await mkdir(subsequent);
    const filename = "sample.md";
    await writeFile(join(initial, filename), "initial");
    await writeFile(join(subsequent, filename), "subsequent");
    const capture = createReportInputCapture();
    const cwd = process.cwd();
    try {
      process.chdir(initial);
      const pending = capture.run(() => readReportInput(filename, "checked-file"));
      process.chdir(subsequent);
      expect(await pending).toEqual(Buffer.from("initial"));
    } finally {
      process.chdir(cwd);
    }
    expect(capture.snapshot()).toEqual([
      { role: "checked-file", path: join(initial, filename), sha256: digest("initial") },
    ]);
  }));

  it("keeps native symlink traversal and file URL semantics", () => scratch(async (root) => {
    const actualRoot = await realpath(root);
    const original = join(actualRoot, "origin.md");
    const observations = [{ role: "fixture", path: original, sha256: digest("original") }];
    await writeFile(original, "original");
    const capture = createReportInputCapture();
    await capture.run(async () => {
      expect(await readReportInput(pathToFileURL(original), "fixture")).toEqual(Buffer.from("original"));
      if (process.platform !== "win32") {
        await mkdir(join(actualRoot, "other", "inner"), { recursive: true });
        await writeFile(join(actualRoot, "other", "origin.md"), "via symlink");
        await symlink(join(actualRoot, "other", "inner"), join(actualRoot, "link"));
        const relative = "link/../origin.md";
        const anchored = actualRoot + "/" + relative;
        const traversal = { role: "fixture", path: anchored, sha256: digest("via symlink") };
        const cwd = process.cwd();
        try {
          process.chdir(actualRoot);
          expect(await readReportInput(relative, "fixture")).toEqual(Buffer.from("via symlink"));
          expect(readReportInputSync(relative, "fixture")).toEqual(Buffer.from("via symlink"));
          observeReportInput(anchored, "fixture", await readFile(anchored));
          observations.push(traversal, traversal, traversal);
        } finally {
          process.chdir(cwd);
        }
      }
    });
    expect(capture.snapshot()).toEqual(observations);
  }));

  it.skipIf(process.platform !== "win32")("preserves native drive-relative reads without guessing an identity", () => scratch(async (root) => {
    const actualRoot = await realpath(root);
    const drive = parse(actualRoot).root.slice(0, 2);
    const filename = "sample.md";
    const bytes = Buffer.from("drive relative");
    await writeFile(join(actualRoot, filename), bytes);
    const capture = createReportInputCapture();
    const cwd = process.cwd();
    try {
      process.chdir(actualRoot);
      await capture.run(async () => {
        expect(await readReportInput(drive + filename, "fixture")).toEqual(bytes);
        expect(readReportInputSync(drive + filename, "fixture")).toEqual(bytes);
      });
    } finally {
      process.chdir(cwd);
    }
    expect(capture.snapshot()).toEqual([]);
  }));

  it("isolates overlapping invocations and snapshots repeated reads", () => scratch(async (root) => {
    const file = join(root, "same.md");
    const first = createReportInputCapture();
    const second = createReportInputCapture();
    let release!: () => void;
    const ready = new Promise<void>((resolve) => { release = resolve; });
    const firstTask = first.run(async () => {
      observeReportInput(file, "checked-file", Buffer.from("initial"));
      await ready;
      observeReportInput(file, "checked-file", Buffer.from("later"));
    });
    await second.run(async () => {
      await Promise.resolve();
      observeReportInput(file, "manifest", Buffer.from("other"));
      release();
    });
    await firstTask;
    observeReportInput(file, "fixture", Buffer.from("unscoped"));
    expect(projectReportArtifacts(first.snapshot(), () => "same.md")).toEqual(
      ["initial", "later"].map(digest).sort().map((sha256) => ({ role: "checked-file", id: "same.md", sha256 })),
    );
    expect(projectReportArtifacts(second.snapshot(), () => "same.md")).toEqual([
      { role: "manifest", id: "same.md", sha256: digest("other") },
    ]);
    expect(projectReportArtifacts(first.snapshot(), () => undefined)).toEqual([]);
  }));

  it("preserves observed reads before a failed invocation", async () => {
    const capture = createReportInputCapture();
    await expect(capture.run(async () => {
      observeReportInput("private.json", "manifest", Buffer.from("{"));
      throw new SyntaxError("invalid input");
    })).rejects.toThrow("invalid input");
    expect(projectReportArtifacts(capture.snapshot(), () => "opaque")).toEqual([
      { role: "manifest", id: "opaque", sha256: digest("{") },
    ]);
  });

  it("binds only selected replay file identities and bytes in canonical order", () => {
    const index = ["_suite-index.json", digest("index")] as const;
    const exchange = ["selected.json", digest("exchange")] as const;
    const expected = digest(JSON.stringify([index, exchange]));
    expect(replayCassetteDigest([exchange, index, exchange])).toBe(expected);
    expect(replayCassetteDigest([index, [exchange[0], digest("mutated")]])).not.toBe(expected);
    expect(replayCassetteDigest([])).toBeUndefined();
  });
});

describe("report authority", () => {
  it("binds exact checked-in rubric and schema bytes", () => {
    const rubricPath = "docs/rubric/tools-mcp-pinning.md";
    const rubricHash = digest(readFileSync(new URL(`../../${rubricPath}`, import.meta.url)));
    expect(lookupReportAuthority(`${rubricPath}#pin-format`)).toEqual({ rubricSha256: rubricHash });
    const schemaHash = digest(readFileSync(new URL("../../src/adapters/rfc1/schema.json", import.meta.url)));
    expect(lookupReportAuthority("src/adapters/rfc1/schema.json")).toEqual({
      schemaSha256: schemaHash, specVersion: "1.0.0-rc1",
    });
    expect(lookupReportAuthority("https://modelcontextprotocol.io/specification/2025-06-18/server/tools#tool")).toEqual({
      specVersion: "2025-06-18",
    });
    const contradict = "docs/rubric/crosslayer-contradiction-gate.md";
    expect(lookupReportAuthority("muster cross-layer rubric (2026)")).toEqual({
      rubricSha256: digest(readFileSync(new URL(`../../${contradict}`, import.meta.url))),
    });
    expect(lookupReportAuthority(`https://example.invalid/${rubricPath}`)).toBeUndefined();
    expect(lookupReportAuthority("docs/rubric/not-a-source.md")).toBeUndefined();
  });
});
