/**
 * profile-findings.test.ts — #241 (WP03 T012), adapter level.
 *
 * - FR-012: the schema-conformance (F1), unreadable-profile (F2) and
 *   unparseable-profile (F3) findings show the profile file as `profilesDir`
 *   was written, plus `/` and the file name, with no absolute path, errno
 *   text or parser text.
 * - FR-015: a `profilesDir` with no `*.agent.yaml` directly in it stops a run
 *   that would otherwise PASS; any earlier diagnostic wins.
 * - PD-15: `adapter.run` repeats the manifest shape check (library stays loud).
 * - BD-12: library callers without display options get absolute paths folded.
 * - FR-017: a YAML tag in a profile emits no library warning.
 *
 * Unreadable profiles are injected through this file's own
 * `vi.mock("node:fs/promises")` (`chmod` cannot deny reads on Windows or as
 * root).
 */

import { cp, mkdir, mkdtemp, rm, writeFile, appendFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createSpecKittyProfileAdapter, type AdapterResult } from "../../src/adapters/spec-kitty-profile/index.js";
import {
  SkProfileManifestInputError,
  SkProfileManifestValueError,
  SkProfileNoProfilesError,
} from "../../src/adapters/spec-kitty-profile/input-errors.js";
import {
  resolveSkProfileManifestPaths,
  type SkProfileManifest,
} from "../../src/adapters/spec-kitty-profile/manifest.js";
import { assertNoPathLeak, assertNoRawErrorText } from "./leak-helper.js";

const inject = vi.hoisted(() => ({ target: "", hits: 0 }));

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...actual,
    readFile: (async (...args: Parameters<typeof actual.readFile>) => {
      if (inject.target !== "" && basename(String(args[0])) === inject.target) {
        inject.hits += 1;
        throw Object.assign(new Error(`EACCES: permission denied, open '${String(args[0])}'`), { code: "EACCES" });
      }
      return actual.readFile(...args);
    }) as typeof actual.readFile,
  };
});

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const exampleDir = resolvePath(repoRoot, "examples/skprofile");
const SHA = "ebfbaddd653789417f89b040320ccfe452f15424";

const tempDirs: string[] = [];

afterEach(async () => {
  inject.target = "";
  inject.hits = 0;
  vi.restoreAllMocks();
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

/** A fresh copy of `examples/skprofile`, removed after the test. */
async function exampleCopy(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "muster-skprofile-findings-"));
  tempDirs.push(dir);
  await cp(exampleDir, dir, { recursive: true });
  return dir;
}

/** The example manifest as written (relative paths), with `overrides` applied. */
function written(overrides: Record<string, unknown> = {}): SkProfileManifest {
  return {
    version: "1.0.0",
    profilesDir: "./profiles",
    schemaPath: "./agent-profile.schema.yaml",
    schemaSha: SHA,
    doctrineRoot: "./doctrine",
    cases: [{ id: "all-profiles" }],
    ...overrides,
  } as SkProfileManifest;
}

/** Run as the CLI does: resolved manifest, as-written values in `RunOptions`. */
async function runWritten(dir: string, input: SkProfileManifest): Promise<AdapterResult> {
  return createSpecKittyProfileAdapter().run(resolveSkProfileManifestPaths(input, dir), { written: input });
}

/** JSON doubles Windows backslashes: check the text as serialised and un-doubled. */
function assertNoJsonLeak(value: unknown, dir: string): void {
  const text = JSON.stringify(value);
  assertNoPathLeak(text, dir);
  assertNoPathLeak(text.replace(/\\\\/g, "\\"), dir);
}

function messagesOf(result: AdapterResult, kind: string): string[] {
  return result.findings.filter((finding) => finding.kind === kind).map((finding) => finding.message);
}

// ─── FR-012: F1 schema conformance ──────────────────────────────────────────

describe("FR-012 F1: schema-conformance finding label", () => {
  it("relative profilesDir: the file as written, quoted", async () => {
    const dir = await exampleCopy();
    await appendFile(join(dir, "profiles", "architect.agent.yaml"), "bogus: 1\n");
    const result = await runWritten(dir, written());
    expect(result.ok).toBe(false);
    expect(messagesOf(result, "schema-conformance-violation")).toEqual([
      '"./profiles/architect.agent.yaml": must NOT have additional properties',
    ]);
    const finding = result.findings.find((f) => f.kind === "schema-conformance-violation");
    expect(finding).toMatchObject({ severity: "error", profileId: "architect", path: "(root)" });
    assertNoJsonLeak(result, dir);
  });

  it("relative profilesDir is joined as written, without normalisation", async () => {
    const dir = await exampleCopy();
    await appendFile(join(dir, "profiles", "architect.agent.yaml"), "bogus: 1\n");
    const input = written({ profilesDir: "profiles/../profiles" });
    const result = await runWritten(dir, input);
    expect(messagesOf(result, "schema-conformance-violation")).toEqual([
      '"profiles/../profiles/architect.agent.yaml": must NOT have additional properties',
    ]);
  });

  it("absolute profilesDir: [absolute path]/<file name>", async () => {
    const dir = await exampleCopy();
    await appendFile(join(dir, "profiles", "architect.agent.yaml"), "bogus: 1\n");
    const result = await runWritten(dir, written({ profilesDir: join(dir, "profiles") }));
    expect(messagesOf(result, "schema-conformance-violation")).toEqual([
      '"[absolute path]/architect.agent.yaml": must NOT have additional properties',
    ]);
    assertNoJsonLeak(result, dir);
  });

  it("a control-character run in the written profilesDir becomes one space", async () => {
    const dir = await exampleCopy();
    await appendFile(join(dir, "profiles", "architect.agent.yaml"), "bogus: 1\n");
    const result = await createSpecKittyProfileAdapter().run(
      resolveSkProfileManifestPaths(written(), dir),
      { written: { profilesDir: "./pro\r\n\tfiles" } }
    );
    expect(messagesOf(result, "schema-conformance-violation")).toEqual([
      '"./pro files/architect.agent.yaml": must NOT have additional properties',
    ]);
  });

  it.skipIf(process.platform === "win32")(
    "a control character in the file name is cleaned (absolute profilesDir)",
    async () => {
      const dir = await exampleCopy();
      const bad = join(dir, "profiles", "arch\titect.agent.yaml");
      await writeFile(bad, "bogus: 1\n");
      const result = await runWritten(dir, written({ profilesDir: join(dir, "profiles") }));
      const labels = messagesOf(result, "schema-conformance-violation");
      expect(labels.length).toBeGreaterThan(0);
      for (const label of labels) {
        expect(label.startsWith('"[absolute path]/arch itect.agent.yaml": ')).toBe(true);
      }
    }
  );
});

// ─── FR-012: F2 unreadable, F3 unparseable ──────────────────────────────────

describe("FR-012 F2/F3: profile-parse-error reasons", () => {
  async function parseErrorOf(dir: string, input = written()): Promise<string[]> {
    const result = await runWritten(dir, input);
    expect(result.ok).toBe(false);
    for (const finding of result.findings.filter((f) => f.kind === "profile-parse-error")) {
      expect(finding).toMatchObject({ severity: "error", profileId: "(unknown)", path: "(document)" });
    }
    assertNoJsonLeak(result, dir);
    assertNoRawErrorText(JSON.stringify(result));
    return messagesOf(result, "profile-parse-error");
  }

  it("F2: an unreadable profile (EACCES injected) names a fixed reason, no errno text", async () => {
    const dir = await exampleCopy();
    await writeFile(join(dir, "profiles", "zz.agent.yaml"), "profile-id: zz\n");
    inject.target = "zz.agent.yaml";
    expect(await parseErrorOf(dir)).toEqual(['"./profiles/zz.agent.yaml" is unavailable: cannot be read']);
    expect(inject.hits, "the injected readFile was hit").toBeGreaterThan(0);
  });

  it("F2: a directory named *.agent.yaml", async () => {
    const dir = await exampleCopy();
    await mkdir(join(dir, "profiles", "zz.agent.yaml"));
    expect(await parseErrorOf(dir)).toEqual([
      '"./profiles/zz.agent.yaml" is unavailable: is a directory, not a file',
    ]);
  });

  it("F2: absolute profilesDir", async () => {
    const dir = await exampleCopy();
    await mkdir(join(dir, "profiles", "zz.agent.yaml"));
    expect(await parseErrorOf(dir, written({ profilesDir: join(dir, "profiles") }))).toEqual([
      '"[absolute path]/zz.agent.yaml" is unavailable: is a directory, not a file',
    ]);
  });

  it("F3: unparseable YAML gives line and column, no parser text or code frame", async () => {
    const dir = await exampleCopy();
    await writeFile(join(dir, "profiles", "zz.agent.yaml"), `profile-id: [unterminated ${dir}\n`);
    expect(await parseErrorOf(dir)).toEqual([
      '"./profiles/zz.agent.yaml" could not be parsed as YAML (line 2, column 1)',
    ]);
  });

  it("F3: an error without a position (alias count) gives no position", async () => {
    const dir = await exampleCopy();
    const row = (ref: string) => `[${Array.from({ length: 10 }, () => ref).join(",")}]`;
    await writeFile(
      join(dir, "profiles", "zz.agent.yaml"),
      `a: &a ${row("1")}\nb: &b ${row("*a")}\nc: &c ${row("*b")}\nd: ${row("*c")}\n`
    );
    expect(await parseErrorOf(dir)).toEqual(['"./profiles/zz.agent.yaml" could not be parsed as YAML']);
  });
});

// ─── FR-015: zero profiles ──────────────────────────────────────────────────

describe("FR-015: profilesDir with no *.agent.yaml directly in it", () => {
  const NO_PROFILES = 'spec-kitty-profile manifest: field "profilesDir" path directly contains no *.agent.yaml profile';

  async function expectNoProfiles(dir: string, input: SkProfileManifest): Promise<void> {
    const error = await runWritten(dir, input).then(
      () => undefined,
      (caught: unknown) => caught
    );
    expect(error).toBeInstanceOf(SkProfileNoProfilesError);
    expect((error as Error).message).toBe(NO_PROFILES);
  }

  it("an empty directory", async () => {
    const dir = await exampleCopy();
    await mkdir(join(dir, "empty"));
    await expectNoProfiles(dir, written({ profilesDir: "./empty" }));
  });

  it("subfolders only (not recursive)", async () => {
    const dir = await exampleCopy();
    await mkdir(join(dir, "nested", "inner"), { recursive: true });
    await cp(join(dir, "profiles"), join(dir, "nested", "inner"), { recursive: true });
    await expectNoProfiles(dir, written({ profilesDir: "./nested" }));
  });

  it("only *.agent.yml files", async () => {
    const dir = await exampleCopy();
    await mkdir(join(dir, "yml"));
    await cp(join(dir, "profiles", "architect.agent.yaml"), join(dir, "yml", "architect.agent.yml"));
    await expectNoProfiles(dir, written({ profilesDir: "./yml" }));
  });

  it("a warning-only run (unrecognized activation config) is still stopped", async () => {
    const dir = await exampleCopy();
    await mkdir(join(dir, "empty"));
    await writeFile(join(dir, "act.yaml"), "foo: 1\n");
    await expectNoProfiles(dir, written({ profilesDir: "./empty", activationConfigPath: "./act.yaml" }));
  });

  it("an unknown profileId wins over the zero-profile stop", async () => {
    const dir = await exampleCopy();
    await mkdir(join(dir, "empty"));
    const error = await runWritten(dir, written({ profilesDir: "./empty", cases: [{ id: "a", profileId: "ghost" }] }))
      .then(() => undefined, (caught: unknown) => caught);
    expect(error).toBeInstanceOf(SkProfileManifestValueError);
    expect((error as SkProfileManifestValueError).kind).toBe("unknown-profile-id");
  });

  it("a run with profiles is not affected (example PASS)", async () => {
    const dir = await exampleCopy();
    const result = await runWritten(dir, written());
    expect(result.ok).toBe(true);
    expect(result.findings).toEqual([]);
  });
});

// ─── PD-15 / FR-011 / BD-12: library entry point ────────────────────────────

describe("adapter.run as a library", () => {
  it("throws the typed shape error for a bad raw manifest (PD-15)", async () => {
    const dir = await exampleCopy();
    const resolved = resolveSkProfileManifestPaths(written(), dir);
    const adapter = createSpecKittyProfileAdapter();
    for (const [bad, field] of [
      [{ ...resolved, cases: [{}] }, "cases[0].id"],
      [{ ...resolved, cases: ["abc"] }, "cases[0]"],
      [{ ...resolved, schemaSha: undefined }, "schemaSha"],
      [{ ...resolved, activationConfigPath: null }, "activationConfigPath"],
    ] as const) {
      const error = await adapter.run(bad as unknown as SkProfileManifest).then(
        () => undefined,
        (caught: unknown) => caught
      );
      expect(error, field).toBeInstanceOf(SkProfileManifestInputError);
      expect((error as SkProfileManifestInputError).field).toBe(field);
    }
  });

  it("the resolved example manifest is PASS with zero findings (FR-011, SC-003)", async () => {
    const result = await createSpecKittyProfileAdapter().run(
      resolveSkProfileManifestPaths(written(), exampleDir)
    );
    expect(result.ok).toBe(true);
    expect(result.findings).toEqual([]);
    expect(result.summary).toBe("spec-kitty-profile adapter: 0 error finding(s) across 2 profile(s)");
  });

  it("default display folds absolute paths in findings (BD-12)", async () => {
    const dir = await exampleCopy();
    await appendFile(join(dir, "profiles", "architect.agent.yaml"), "bogus: 1\n");
    await writeFile(join(dir, "act.yaml"), "foo: 1\n");
    const result = await createSpecKittyProfileAdapter().run(
      resolveSkProfileManifestPaths(written({ activationConfigPath: "./act.yaml" }), dir)
    );
    expect(messagesOf(result, "schema-conformance-violation")).toEqual([
      '"[absolute path]/architect.agent.yaml": must NOT have additional properties',
    ]);
    expect(messagesOf(result, "activation-config-unrecognized-shape")).toEqual([
      'activation config "[absolute path]" exposes neither activated_directives nor activated_tactics',
    ]);
    assertNoJsonLeak(result, dir);
  });

  it("an explicit displayPath is used for profile labels", async () => {
    const dir = await exampleCopy();
    await appendFile(join(dir, "profiles", "architect.agent.yaml"), "bogus: 1\n");
    const result = await createSpecKittyProfileAdapter().run(resolveSkProfileManifestPaths(written(), dir), {
      written: written(),
      displayPath: (value) => `<${value}>`,
    });
    expect(messagesOf(result, "schema-conformance-violation")).toEqual([
      "<./profiles/architect.agent.yaml>: must NOT have additional properties",
    ]);
  });
});

// ─── FR-017: no YAML warnings ───────────────────────────────────────────────

describe("FR-017: profile YAML parses emit no library warning", () => {
  it("a !foo tag in a profile emits no warning", async () => {
    const dir = await exampleCopy();
    await appendFile(join(dir, "profiles", "planner.agent.yaml"), "x-extra: !foo bar\n");
    const warn = vi.spyOn(process, "emitWarning");
    const consoleWarn = vi.spyOn(console, "warn");
    await runWritten(dir, written());
    expect(warn).not.toHaveBeenCalled();
    expect(consoleWarn).not.toHaveBeenCalled();
  });
});
