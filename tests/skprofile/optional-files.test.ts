/**
 * optional-files.test.ts — #241 (WP02 T007): unreadable activation config,
 * projection manifest and projected output, injected through this file's own
 * `vi.mock` (`chmod` cannot deny reads on Windows or as root), and the
 * no-absolute-path rule for output findings.
 */

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SkProfilePathUnavailableError } from "../../src/adapters/spec-kitty-profile/input-errors.js";
import type { AgentProfile } from "../../src/adapters/spec-kitty-profile/profile.js";
import { checkProjectionDrift, loadProjectionManifest } from "../../src/adapters/spec-kitty-profile/projection.js";
import { checkReferences } from "../../src/adapters/spec-kitty-profile/references.js";
import { assertNoPathLeak, assertNoRawErrorText } from "./leak-helper.js";

const inject = vi.hoisted(() => ({ target: "", hits: 0 }));

function denied(): Error {
  return Object.assign(new Error("EACCES: permission denied"), { code: "EACCES" });
}

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  return {
    ...actual,
    readFileSync: ((...args: Parameters<typeof actual.readFileSync>) => {
      if (inject.target !== "" && basename(String(args[0])) === inject.target) {
        inject.hits += 1;
        throw denied();
      }
      return actual.readFileSync(...args);
    }) as typeof actual.readFileSync,
  };
});

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...actual,
    readFile: (async (...args: Parameters<typeof actual.readFile>) => {
      if (inject.target !== "" && basename(String(args[0])) === inject.target) {
        inject.hits += 1;
        throw denied();
      }
      return actual.readFile(...args);
    }) as typeof actual.readFile,
  };
});

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "muster-skprofile-optional-test-"));
});

afterEach(async () => {
  inject.target = "";
  inject.hits = 0;
  await rm(dir, { recursive: true, force: true });
});

function profile(profileId: string): AgentProfile {
  return {
    profileId,
    filePath: join(dir, `${profileId}.agent.yaml`),
    fileNameStem: profileId,
    roles: [],
    handoffTo: [],
    handoffFrom: [],
    worksWith: [],
    directiveRefs: [],
    tacticRefs: [],
    toolguideRefs: [],
    styleguideRefs: [],
    contextSources: { directives: [], tactics: [], toolguides: [], styleguides: [] },
  };
}

/** Write one source file per profile and a manifest under `<dir>/.kittify`, then load it. */
async function load(outputs: Record<string, string>) {
  await mkdir(join(dir, ".kittify"), { recursive: true });
  const manifestPath = join(dir, ".kittify", "projection.json");
  const entries = Object.entries(outputs).map(([id, output_path]) => ({
    profile_urn: `agent_profile:${id}`,
    output_path,
  }));
  await writeFile(manifestPath, JSON.stringify({ entries }), "utf-8");
  for (const id of Object.keys(outputs)) await writeFile(profile(id).filePath, `profile-id: ${id}\n`, "utf-8");
  return (await loadProjectionManifest(manifestPath)).entries;
}

const prefix = "matched projection-manifest entry's output_path";

async function failureOf(run: Promise<unknown>): Promise<unknown> {
  return run.then(
    () => undefined,
    (caught: unknown) => caught
  );
}

describe("injected EACCES", () => {
  it.each([
    ["activationConfigPath", "activation.yaml", (path: string) => checkReferences([], dir, path)],
    ["projectionManifestPath", "projection.json", (path: string) => loadProjectionManifest(path)],
  ] as const)("%s read is a typed unreadable error", async (field, name, run) => {
    const path = join(dir, name);
    await writeFile(path, "{}", "utf-8");
    inject.target = name;
    const error = await failureOf(run(path));
    expect(inject.hits).toBeGreaterThan(0);
    expect(error).toBeInstanceOf(SkProfilePathUnavailableError);
    expect(error).toMatchObject({ field, reason: "unreadable" });
    const { message } = error as Error;
    expect(message).toBe(`spec-kitty-profile manifest: field "${field}" path is unavailable: cannot be read`);
    assertNoPathLeak(message, dir);
    assertNoRawErrorText(message);
  });

  it("F8: an unreadable output file is a finding", async () => {
    await writeFile(join(dir, "denied.md"), "x", "utf-8");
    const entries = await load({ p: "./denied.md" });
    inject.target = "denied.md";
    const findings = checkProjectionDrift([profile("p")], entries);
    expect(inject.hits).toBeGreaterThan(0);
    expect(findings.map((f) => f.message)).toEqual([`${prefix} "./denied.md" cannot be read`]);
  });
});

describe("absolute written output_path is never shown (F5, F7, F8)", () => {
  it.each([
    ["F5", "nope.md", "does not exist on disk"],
    ["F7", "out", "is a directory, not a file"],
    ["F8", "denied.md", "cannot be read"],
  ])("%s", async (_id, name, tail) => {
    await mkdir(join(dir, "out"), { recursive: true });
    await writeFile(join(dir, "denied.md"), "x", "utf-8");
    const entries = await load({ p: join(dir, name) });
    if (name === "denied.md") inject.target = name;
    const messages = checkProjectionDrift([profile("p")], entries).map((f) => f.message);
    expect(messages).toEqual([`${prefix} "[absolute path]" ${tail}`]);
    assertNoPathLeak(messages.join("\n"), dir);
    assertNoRawErrorText(messages.join("\n"));
  });
});

describe("checking continues past a bad entry", () => {
  it("reports each bad output and still checks the next profile", async () => {
    await writeFile(join(dir, "good.md"), "x", "utf-8");
    const entries = await load({ a: "", b: ".", c: "./good.md" });
    const findings = checkProjectionDrift([profile("a"), profile("b"), profile("c")], entries);
    expect(findings.map((f) => [f.profileId, f.kind, f.message])).toEqual([
      ["a", "projection-output-missing", `${prefix} is empty, absent or not a string`],
      ["b", "projection-output-missing", `${prefix} "." is a directory, not a file`],
      ["c", "projection-hash-drift", expect.stringContaining("source_hash and file_hash")],
    ]);
  });
});
