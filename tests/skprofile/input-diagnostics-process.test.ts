/**
 * input-diagnostics-process.test.ts — #236 IC-03 (WP05 T024), SC-003.
 *
 * The in-process matrix (input-diagnostics-cli.test.ts) cannot see stream
 * and exit behaviour at the process boundary. This file spawns the real CLI
 * (`node --import tsx src/cli/index.ts`) as a child process with its working
 * directory in a fresh temporary directory outside the repo and a minimal
 * environment, and checks the #228 stream contract there: exit 2, empty
 * stdout, exactly one `muster: …` stderr line that is byte-equal with and
 * without `--json`, no raw error text and no private path.
 *
 * The built `dist/cli/index.js` run from outside the repo (quickstart §1) is
 * recorded in the WP log, not here: CI has no build step before the tests.
 */

import { spawnSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parse as parseYaml, stringify } from "yaml";

import { assertNoPathLeak, assertNoRawErrorText } from "./leak-helper.js";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const exampleDir = resolvePath(repoRoot, "examples/skprofile");
const cli = resolvePath(repoRoot, "src/cli/index.ts");

interface ProcessResult {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

function run(cwd: string, args: readonly string[]): ProcessResult {
  const result = spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), cli, ...args], {
    cwd,
    env: { PATH: process.env.PATH },
    encoding: "utf8",
    timeout: 15_000,
  });
  // A spawn failure or timeout leaves `status: null`; surface the real cause.
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function isOutside(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel.startsWith("..") || isAbsolute(rel);
}

/**
 * Copy `examples/skprofile` into a fresh temporary directory, apply the
 * `doctrineRoot` change, and spawn `skprofile run` on it from a second fresh
 * temporary directory, once without and once with `--json`. Both temporary
 * directories are removed in `finally` (R5-n7). Returns the stderr line.
 */
async function expectProcessInputError(doctrineRoot: string | undefined): Promise<string> {
  const sandbox = await mkdtemp(join(tmpdir(), "muster-skprofile-proc-"));
  const cwd = await mkdtemp(join(tmpdir(), "muster-skprofile-cwd-"));
  try {
    expect(isOutside(repoRoot, cwd), "the child cwd is outside the repo").toBe(true);
    expect(isOutside(repoRoot, sandbox), "the manifest copy is outside the repo").toBe(true);
    await cp(exampleDir, sandbox, { recursive: true });

    const doc = parseYaml(await readFile(join(sandbox, "manifest.yaml"), "utf8")) as Record<string, unknown>;
    expect(doc.doctrineRoot, "the example declares doctrineRoot").toBe("./doctrine");
    if (doctrineRoot === undefined) delete doc.doctrineRoot;
    else doc.doctrineRoot = doctrineRoot;
    const text = stringify(doc);
    expect((parseYaml(text) as Record<string, unknown>).doctrineRoot).toBe(doctrineRoot);
    const manifestPath = join(sandbox, "manifest.yaml");
    await writeFile(manifestPath, text, "utf8");

    const plain = run(cwd, ["skprofile", "run", manifestPath]);
    const json = run(cwd, ["skprofile", "run", manifestPath, "--json"]);
    for (const result of [plain, json]) {
      expect(result.status, result.stderr).toBe(2);
      expect(result.stdout, result.stderr).toBe("");
      expect(result.stderr.startsWith("muster: "), result.stderr).toBe(true);
      expect(result.stderr.indexOf("\n"), `exactly one line: ${result.stderr}`).toBe(result.stderr.length - 1);
      assertNoRawErrorText(result.stdout + result.stderr);
      assertNoPathLeak(result.stdout + result.stderr, [sandbox, cwd]);
    }
    expect(json.stderr, "SC-003: --json does not change the stderr line").toBe(plain.stderr);
    return plain.stderr;
  } finally {
    await rm(sandbox, { recursive: true, force: true });
    await rm(cwd, { recursive: true, force: true });
  }
}

it("SC-003 INVALID: an omitted doctrineRoot exits 2 with one field-named line, with and without --json", async () => {
  expect(await expectProcessInputError(undefined)).toBe(
    'muster: spec-kitty-profile manifest: field "doctrineRoot" must be a non-empty path string (found: missing)\n'
  );
}, 60_000);

it("SC-003 UNAVAILABLE: doctrineRoot ./nope exits 2 with one field-named line, with and without --json", async () => {
  expect(await expectProcessInputError("./nope")).toBe(
    'muster: spec-kitty-profile manifest: field "doctrineRoot" path "./nope" is unavailable: does not exist\n'
  );
}, 60_000);
