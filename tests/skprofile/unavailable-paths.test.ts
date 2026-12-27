/**
 * unavailable-paths.test.ts — #236 IC-02 (WP02 T007/T013): the adapter's
 * availability sites raise typed, path-free errors on the REAL filesystem.
 *
 * Every plant builds its manifest in an `mkdtemp` directory (written with
 * `stringify` from `yaml`), runs it through the same load → pre-check →
 * resolve → `adapter.run` sequence the CLI uses, and asserts the typed
 * `field`/`reason` plus a message that leaks no path. This file has no
 * `vi.mock`: the injected-`EACCES` cases live in `unreadable-adapter.test.ts`.
 */

import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { stringify } from "yaml";

import { createSpecKittyProfileAdapter } from "../../src/adapters/spec-kitty-profile/index.js";
import {
  SkProfileManifestInputError,
  SkProfilePathUnavailableError,
  SkProfileSchemaDigestError,
  type SkProfilePathField,
  type SkProfileUnavailableReason,
} from "../../src/adapters/spec-kitty-profile/input-errors.js";
import {
  checkSkProfileManifestInput,
  loadSkProfileManifest,
  resolveSkProfileManifestPaths,
} from "../../src/adapters/spec-kitty-profile/manifest.js";
import { checkContextSources } from "../../src/adapters/spec-kitty-profile/context-sources.js";
import { resolveDoctrineFile } from "../../src/adapters/spec-kitty-profile/references.js";
import type { AgentProfile } from "../../src/adapters/spec-kitty-profile/profile.js";
import { assertNoPathLeak, assertNoRawErrorText } from "./leak-helper.js";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const example = resolvePath(repoRoot, "examples/skprofile");
const LAUNCH_SHA = "ebfbaddd653789417f89b040320ccfe452f15424";

const tmpDirs: string[] = [];

async function makeTmpDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "skprofile-unavailable-test-"));
  tmpDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tmpDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

/** Errno tokens the shared RAW_ERROR_TOKENS list does not carry. */
const EXTRA_RAW_TOKENS = /\b(?:EPERM|ERR_[A-Z_]+)\b/u;

/** No private path (shared helper) and no raw error or errno token in `message`. */
function assertNoLeakOrRaw(message: string, root: string): void {
  assertNoPathLeak(message, root);
  assertNoRawErrorText(message);
  expect(message).not.toMatch(EXTRA_RAW_TOKENS);
}

type ManifestFields = Record<string, unknown>;

/** A manifest whose every field is valid, pointing into `examples/skprofile` read in place. */
function validFields(): ManifestFields {
  return {
    version: "1.0.0",
    profilesDir: join(example, "profiles"),
    schemaPath: join(example, "agent-profile.schema.yaml"),
    schemaSha: LAUNCH_SHA,
    doctrineRoot: join(example, "doctrine"),
    cases: [{ id: "all-profiles" }],
  };
}

/** Write the manifest into `root`, then load, pre-check, resolve and run it like the CLI does. */
async function runManifest(root: string, overrides: ManifestFields): Promise<unknown> {
  const manifestPath = join(root, "manifest.yaml");
  await writeFile(manifestPath, stringify({ ...validFields(), ...overrides }));
  const input = checkSkProfileManifestInput(await loadSkProfileManifest(manifestPath));
  const manifest = resolveSkProfileManifestPaths(input, dirname(manifestPath));
  return createSpecKittyProfileAdapter().run(manifest);
}

async function runFailure(root: string, overrides: ManifestFields): Promise<unknown> {
  try {
    await runManifest(root, overrides);
  } catch (error) {
    return error;
  }
  throw new Error("expected adapter.run to throw");
}

async function expectUnavailable(
  root: string,
  overrides: ManifestFields,
  field: SkProfilePathField,
  reason: SkProfileUnavailableReason
): Promise<SkProfilePathUnavailableError> {
  const error = await runFailure(root, overrides);
  expect(error).toBeInstanceOf(SkProfilePathUnavailableError);
  const typed = error as SkProfilePathUnavailableError;
  expect({ field: typed.field, reason: typed.reason }).toEqual({ field, reason });
  assertNoLeakOrRaw(typed.message, root);
  return typed;
}

describe("assertNoLeakOrRaw (guard the guard)", () => {
  it("flags a message that contains the temp root, in either slash spelling", async () => {
    const root = await makeTmpDir();
    expect(() => assertNoPathLeak(`failed at ${root}`, root)).toThrow();
    expect(() => assertNoPathLeak(`failed at ${root.replace(/\\/gu, "/")}`, root)).toThrow();
    expect(() => assertNoLeakOrRaw(`failed at ${root}`, root)).toThrow();
  });

  it("flags raw errno text, including the tokens the shared list lacks", async () => {
    const root = await makeTmpDir();
    expect(() => assertNoRawErrorText("ENOENT: no such file")).toThrow();
    expect(() => assertNoLeakOrRaw("ENOENT: no such file", root)).toThrow();
    expect(() => assertNoLeakOrRaw("EPERM: operation not permitted", root)).toThrow();
    expect(() => assertNoLeakOrRaw("ERR_INVALID_ARG_VALUE", root)).toThrow();
  });

  it("passes a controlled diagnostic", async () => {
    const root = await makeTmpDir();
    expect(() => assertNoLeakOrRaw('field "doctrineRoot" path is unavailable', root)).not.toThrow();
  });
});

describe("unavailable required paths on the real filesystem (FR-004, FR-005 adapter side)", () => {
  it("schemaPath absent", async () => {
    const root = await makeTmpDir();
    await expectUnavailable(root, { schemaPath: "./missing-schema.yaml" }, "schemaPath", "absent");
  });

  it("schemaPath is a directory where a file is expected", async () => {
    const root = await makeTmpDir();
    await mkdir(join(root, "a-dir"));
    await expectUnavailable(root, { schemaPath: "./a-dir" }, "schemaPath", "is-a-directory");
  });

  it("schemaPath under a file (ENOTDIR) is absent for a file read", async () => {
    const root = await makeTmpDir();
    await writeFile(join(root, "plain.txt"), "x\n");
    await expectUnavailable(root, { schemaPath: "./plain.txt/schema.yaml" }, "schemaPath", "absent");
  });

  it("profilesDir absent", async () => {
    const root = await makeTmpDir();
    await expectUnavailable(root, { profilesDir: "./missing-profiles" }, "profilesDir", "absent");
  });

  it("profilesDir is a file where a directory is expected", async () => {
    const root = await makeTmpDir();
    await writeFile(join(root, "profiles.txt"), "x\n");
    await expectUnavailable(root, { profilesDir: "./profiles.txt" }, "profilesDir", "not-a-directory");
  });

  it("doctrineRoot absent", async () => {
    const root = await makeTmpDir();
    await expectUnavailable(root, { doctrineRoot: "./missing-doctrine" }, "doctrineRoot", "absent");
  });

  it("doctrineRoot is a file where a directory is expected", async () => {
    const root = await makeTmpDir();
    await writeFile(join(root, "doctrine.txt"), "x\n");
    await expectUnavailable(root, { doctrineRoot: "./doctrine.txt" }, "doctrineRoot", "not-a-directory");
  });

  it("doctrineRoot under a file (ENOTDIR at stat) is absent", async () => {
    const root = await makeTmpDir();
    await writeFile(join(root, "plain.txt"), "x\n");
    await expectUnavailable(root, { doctrineRoot: "./plain.txt/doctrine" }, "doctrineRoot", "absent");
  });

  it("an absolute value is not echoed either", async () => {
    const root = await makeTmpDir();
    await expectUnavailable(root, { doctrineRoot: join(root, "nope") }, "doctrineRoot", "absent");
  });

  it("a doctrine subtree that is a file is unreadable for doctrineRoot (not an empty listing)", async () => {
    const root = await makeTmpDir();
    const doctrine = join(root, "doctrine");
    await cp(join(example, "doctrine"), doctrine, { recursive: true });
    await rm(join(doctrine, "directives"), { recursive: true });
    await writeFile(join(doctrine, "directives"), "not a directory\n");
    const error = await expectUnavailable(root, { doctrineRoot: "./doctrine" }, "doctrineRoot", "unreadable");
    expect((error.cause as NodeJS.ErrnoException).code).toBe("ENOTDIR");
  });
});

describe("schema digest mismatch (FR-004 digest)", () => {
  it("a tampered schema copy raises SkProfileSchemaDigestError with no path in its message", async () => {
    const root = await makeTmpDir();
    const tampered = join(root, "agent-profile.schema.yaml");
    await writeFile(tampered, `${await readFile(join(example, "agent-profile.schema.yaml"), "utf8")}\n# tampered\n`);
    const error = await runFailure(root, { schemaPath: "./agent-profile.schema.yaml" });
    expect(error).toBeInstanceOf(SkProfileSchemaDigestError);
    const typed = error as SkProfileSchemaDigestError;
    expect(typed.field).toBe("schemaPath");
    expect(typed.schemaSha).toBe(LAUNCH_SHA);
    expect(typed.digest).toMatch(/^[0-9a-f]{64}$/u);
    expect(typed.message).toContain("schema digest mismatch");
    expect(typed.message).toContain(typed.digest);
    assertNoLeakOrRaw(typed.message, root);
  });
});

describe("unchanged adapter behaviour around the new errors (T013)", () => {
  it("precedence: an absent doctrineRoot with cases: [] still reports the cases error (FR-013)", async () => {
    const root = await makeTmpDir();
    const error = await runFailure(root, { doctrineRoot: "./missing-doctrine", cases: [] });
    expect(error).not.toBeInstanceOf(SkProfilePathUnavailableError);
    expect(error).toBeInstanceOf(SkProfileManifestInputError);
    expect((error as Error).message).toBe(
      'spec-kitty-profile manifest: field "cases" must be a non-empty list (found: empty list)'
    );
  });

  it("a missing <doctrineRoot>/tactics subtree is still an empty listing, not an error", async () => {
    const root = await makeTmpDir();
    const doctrine = join(root, "doctrine");
    await cp(join(example, "doctrine"), doctrine, { recursive: true });
    await rm(join(doctrine, "tactics"), { recursive: true });
    expect(resolveDoctrineFile(doctrine, "tactic", "development-bdd")).toBe(false);
    await expect(runManifest(root, { doctrineRoot: "./doctrine" })).resolves.toMatchObject({
      summary: expect.stringContaining("spec-kitty-profile adapter:"),
    });
  });

  it("context-sources shares the walker: a subtree that is a file is unreadable there too", async () => {
    const root = await makeTmpDir();
    const doctrine = join(root, "doctrine");
    await mkdir(doctrine);
    await writeFile(join(doctrine, "tactics"), "not a directory\n");
    const profile: AgentProfile = {
      filePath: "x.agent.yaml",
      fileNameStem: "x",
      profileId: "x",
      roles: [],
      handoffTo: [],
      handoffFrom: [],
      worksWith: [],
      directiveRefs: [],
      tacticRefs: [],
      toolguideRefs: [],
      styleguideRefs: [],
      contextSources: { directives: [], tactics: ["development-bdd"], toolguides: [], styleguides: [] },
    };
    let caught: unknown;
    try {
      checkContextSources([profile], doctrine);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(SkProfilePathUnavailableError);
    expect(caught).toMatchObject({ field: "doctrineRoot", reason: "unreadable" });
    assertNoLeakOrRaw((caught as Error).message, root);
  });

  it.each(["profilesDir", "schemaPath", "doctrineRoot"] as const)(
    "a NUL byte in %s is unreadable (non-errno ERR_INVALID_ARG_VALUE)",
    async (field) => {
      const root = await makeTmpDir();
      await expectUnavailable(root, { [field]: "a\u0000b" }, field, "unreadable");
    }
  );

  it("clean: examples/skprofile gives the same result as before the change (C-002, FR-009)", async () => {
    const manifestPath = join(example, "manifest.yaml");
    const input = checkSkProfileManifestInput(await loadSkProfileManifest(manifestPath));
    const result = await createSpecKittyProfileAdapter().run(
      resolveSkProfileManifestPaths(input, dirname(manifestPath))
    );
    const severities: Record<string, number> = { error: 0, warning: 0 };
    for (const finding of result.findings) severities[finding.severity] += 1;
    // Literal taken from adapter.run on the unmodified lane before T008.
    expect({
      ok: result.ok,
      summary: result.summary,
      severities,
      kinds: result.findings.map((finding) => finding.kind).sort(),
      caseIds: result.cases.map((kase) => kase.caseId),
      caseFindingCounts: result.cases.map((kase) => kase.findings.length),
    }).toEqual({
      ok: true,
      summary: "spec-kitty-profile adapter: 0 error finding(s) across 2 profile(s)",
      severities: { error: 0, warning: 0 },
      kinds: [],
      caseIds: ["all-profiles"],
      caseFindingCounts: [0],
    });
  });
});
