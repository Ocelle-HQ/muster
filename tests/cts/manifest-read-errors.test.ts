/**
 * WP01 (IC-01, FR-001/SC-001): a CTS manifest read/parse failure prints ONE
 * line in the `<adapter> manifest read/parse error:` convention (exit 2,
 * empty stdout) instead of an Appendix F.1 validation violation; genuine
 * validation violations keep the F.1 wrapper.
 *
 * In-process via the exported `runCli` (same harness as tests/unit/cli.test.ts);
 * offline by construction (NFR-003).
 */

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { runCli } from "../../src/cli/index.js";

async function run(
  argv: string[]
): Promise<{ code: number; stdout: string; stderr: string }> {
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

it("cts run <missing manifest>: read/parse error line, exit 2, empty stdout", async () => {
  const dir = await mkdtemp(join(tmpdir(), "muster-cts-read-"));
  try {
    const missing = join(dir, "no-manifest.yaml");
    const { code, stdout, stderr } = await run(["cts", "run", missing]);
    expect(code).toBe(2);
    expect(stdout).toBe("");
    expect(stderr).toContain(
      `cts manifest read/parse error: cannot read cts manifest "${missing}":`
    );
    expect(stderr).not.toContain("Appendix F.1");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("cts run <malformed yaml>: parse failure line, exit 2, empty stdout", async () => {
  const dir = await mkdtemp(join(tmpdir(), "muster-cts-parse-"));
  try {
    const path = join(dir, "broken.yaml");
    await writeFile(path, "not: [valid\n", "utf8");
    const { code, stdout, stderr } = await run(["cts", "run", path]);
    expect(code).toBe(2);
    expect(stdout).toBe("");
    expect(stderr).toContain(
      "cts manifest read/parse error: manifest is not valid YAML:"
    );
    expect(stderr).not.toContain("Appendix F.1");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("cts run <valid yaml, invalid F.1 fields>: genuine violation keeps the F.1 wrapper", async () => {
  const dir = await mkdtemp(join(tmpdir(), "muster-cts-f1-"));
  try {
    const path = join(dir, "invalid-fields.yaml");
    // Valid YAML list, but the case lacks the required id/mode/expect_ok fields.
    await writeFile(path, "- root: some/dir\n", "utf8");
    const { code, stdout, stderr } = await run(["cts", "run", path]);
    expect(code).toBe(2);
    expect(stdout).toBe("");
    expect(stderr).toContain("CTS manifest failed Appendix F.1 validation:");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});