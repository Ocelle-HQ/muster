import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { runCli, type RunCliOptions } from "../../src/cli/index.js";
import type { NativeRepoContext } from "../../src/cli/repo-dispatch.js";
import { RequestBudget } from "../../src/core/behavioral/request-budget.js";

const fixture = "cts/fixtures/minimal/valid";
afterEach(() => { vi.unstubAllEnvs(); });

async function invoke(argv: string[], options: RunCliOptions = {}) {
  let stdout = "";
  let stderr = "";
  const code = await runCli(argv, {
    ...options,
    out: text => { stdout += text; },
    err: text => { stderr += text; },
  });
  return { code, stdout, stderr };
}

/** NativeRepoContext carries NINE fields (repo-dispatch.ts); only `root` steers the FILE_ERROR remedy. */
function repoContext(root: string): NativeRepoContext {
  return {
    root,
    layer: "rfc1",
    collect: async () => {},
    baseUrl: undefined,
    model: "test-model",
    operatorModel: undefined,
    apiKeyEnv: "OPENAI_API_KEY",
    budget: new RequestBudget(),
    asOf: "2026-12-20",
  };
}

const BASE_ERROR = "Soul input is not a verified file inside the trusted Soul root";

it.each(["check", "resolve"])("names MUSTER_SOUL_ROOT in the FILE_ERROR remedy for %s outside the trusted root", async command => {
  const root = await mkdtemp(join(tmpdir(), ".muster-soul-remedy-"));
  // Non-repo invocation: MUSTER_SOUL_ROOT is the only root source consulted.
  vi.stubEnv("MUSTER_SOUL_ROOT", resolve(root));
  try {
    const result = await invoke([command, join(fixture, "Soul.md")]);
    expect(result.code, result.stderr).toBe(2);
    expect(result.stderr).toContain(`${BASE_ERROR} (the working directory by default; set MUSTER_SOUL_ROOT to choose another).`);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it.each(["check", "resolve"])("names the repository root in the FILE_ERROR remedy for %s, never MUSTER_SOUL_ROOT", async command => {
  const root = await mkdtemp(join(tmpdir(), ".muster-soul-repo-"));
  const envRoot = await mkdtemp(join(tmpdir(), ".muster-soul-env-"));
  // Repo mode: the captured repo root wins; the stubbed variable must never surface.
  vi.stubEnv("MUSTER_SOUL_ROOT", resolve(envRoot));
  try {
    const result = await invoke([command, join(fixture, "Soul.md")], { repo: repoContext(resolve(root)) });
    expect(result.code, result.stderr).toBe(2);
    expect(result.stderr).toContain(`${BASE_ERROR} (the repository root).`);
    expect(result.stderr).not.toContain("MUSTER_SOUL_ROOT");
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(envRoot, { recursive: true, force: true });
  }
});