/**
 * unreadable-cli.test.ts — #236 IC-03 (WP04 T022, plan PD-8): an unreadable
 * doctrine subtree reaches the operator as one field-named `muster:` line,
 * exit 2, at the in-process CLI level.
 *
 * `chmod` cannot deny reads on Windows or as root, so the error is injected
 * through this file's own `vi.mock("node:fs")`. The mock only throws; the run
 * reads `examples/skprofile` in place and writes nothing.
 */

import { basename, dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "../../src/cli/index.js";
import { assertNoPathLeak, assertNoRawErrorText } from "./leak-helper.js";

const inject = vi.hoisted(() => ({ armed: false, hits: 0 }));

vi.mock("node:fs", async (importOriginal) => {
  const fs = await importOriginal<typeof import("node:fs")>();
  return {
    ...fs,
    readdirSync: ((path: string, options: { withFileTypes: true }) => {
      if (inject.armed && basename(String(path)) === "directives") {
        inject.hits += 1;
        throw Object.assign(new Error("EACCES: permission denied"), { code: "EACCES" });
      }
      return fs.readdirSync(path, options);
    }) as typeof fs.readdirSync, // cast: readdirSync is overloaded (typecheck:tests)
  };
});

afterEach(() => {
  inject.armed = false;
  inject.hits = 0;
});

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const manifestPath = resolvePath(repoRoot, "examples/skprofile/manifest.yaml");

async function run(argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = "";
  let stderr = "";
  const code = await runCli(argv, {
    out: (text) => {
      stdout += text;
    },
    err: (text) => {
      stderr += text;
    },
  });
  return { code, stdout, stderr };
}

describe("injected EACCES on a doctrine subtree (CLI level)", () => {
  it.each([[[] as string[]], [["--json"]]])("prints the doctrineRoot cannot-be-read line, exit 2 (extra args %j)", async (extra) => {
    inject.armed = true;
    const { code, stdout, stderr } = await run(["skprofile", "run", manifestPath, ...extra]);
    expect(inject.hits).toBeGreaterThan(0);
    expect(code).toBe(2);
    expect(stdout).toBe("");
    expect(stderr).toBe(
      'muster: spec-kitty-profile manifest: field "doctrineRoot" path "./doctrine" is unavailable: cannot be read\n'
    );
    assertNoPathLeak(stdout + stderr, dirname(manifestPath));
    assertNoRawErrorText(stdout + stderr);
  });

  it("disarmed control run passes through and exits 0", async () => {
    const { code, stderr } = await run(["skprofile", "run", manifestPath]);
    expect(inject.hits).toBe(0);
    expect(code).toBe(0);
    expect(stderr).toBe("");
  });
});
