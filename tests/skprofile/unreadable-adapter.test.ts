/**
 * unreadable-adapter.test.ts — #236 IC-02 (WP02 T011, plan PD-8): an
 * unreadable doctrine subtree is a typed `doctrineRoot` `unreadable` error at
 * the adapter level, not a raw `EACCES` rethrow.
 *
 * `chmod` cannot deny reads on Windows or as root, so the error is injected
 * through this file's own `vi.mock("node:fs")`. The mock only throws; the
 * run reads `examples/skprofile` in place and writes nothing.
 */

import { basename, dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createSpecKittyProfileAdapter } from "../../src/adapters/spec-kitty-profile/index.js";
import { SkProfilePathUnavailableError } from "../../src/adapters/spec-kitty-profile/input-errors.js";
import {
  checkSkProfileManifestInput,
  loadSkProfileManifest,
  resolveSkProfileManifestPaths,
} from "../../src/adapters/spec-kitty-profile/manifest.js";
import { assertNoPathLeak, assertNoRawErrorText } from "./leak-helper.js";

const inject = vi.hoisted(() => ({ armed: false, hits: 0 }));

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  return {
    ...actual,
    readdirSync: ((path: string, options: { withFileTypes: true }) => {
      if (inject.armed && basename(String(path)) === "directives") {
        inject.hits += 1;
        throw Object.assign(new Error("EACCES: permission denied"), { code: "EACCES" });
      }
      return actual.readdirSync(path, options);
    }) as typeof actual.readdirSync,
  };
});

afterEach(() => {
  inject.armed = false;
  inject.hits = 0;
});

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const manifestPath = resolvePath(repoRoot, "examples/skprofile/manifest.yaml");

async function runExample(): Promise<Awaited<ReturnType<ReturnType<typeof createSpecKittyProfileAdapter>["run"]>>> {
  const input = checkSkProfileManifestInput(await loadSkProfileManifest(manifestPath));
  return createSpecKittyProfileAdapter().run(resolveSkProfileManifestPaths(input, dirname(manifestPath)));
}

describe("injected EACCES on a doctrine subtree (adapter level)", () => {
  it("raises doctrineRoot unreadable, keeps the native error as cause, and leaks no path", async () => {
    inject.armed = true;
    let caught: unknown;
    try {
      await runExample();
    } catch (error) {
      caught = error;
    }
    expect(inject.hits).toBeGreaterThan(0);
    expect(caught).toBeInstanceOf(SkProfilePathUnavailableError);
    expect(caught).toMatchObject({ field: "doctrineRoot", reason: "unreadable" });
    const typed = caught as SkProfilePathUnavailableError;
    expect((typed.cause as NodeJS.ErrnoException).code).toBe("EACCES");
    expect(typed.message).not.toContain("directives");
    assertNoPathLeak(typed.message, dirname(manifestPath));
    assertNoRawErrorText(typed.message);
    expect(typed.message).not.toMatch(/\b(?:EPERM|ERR_[A-Z_]+)\b/u);
  });

  it("control: disarmed, the mock passes through and the example runs clean", async () => {
    const result = await runExample();
    expect(inject.hits).toBe(0);
    expect(result.ok).toBe(true);
    expect(result.findings).toEqual([]);
  });
});
