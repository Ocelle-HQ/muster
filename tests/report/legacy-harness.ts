import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, readFile, readdir, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const harnessDirectory = dirname(fileURLToPath(import.meta.url));

export interface LegacyRow {
  id: string;
  driver: string;
  args: string[];
  excluded?: boolean;
}

export interface LegacyCapture {
  stdout: Buffer;
  stderr: Buffer;
  status: number;
  artifacts?: ReadonlyMap<string, Buffer>;
}

export interface CaptureOptions {
  dependencyRoot?: string;
  /** Select only complete emitters while the report workspace is in progress. */
  report?: (row: LegacyRow) => boolean;
  format?: string | ((mode: "human" | "json") => string);
}

interface Matrix {
  revision: string;
  clock: string;
  rows: LegacyRow[];
}

export async function readLegacyMatrix(): Promise<Matrix> {
  return JSON.parse(await readFile(join(harnessDirectory, "legacy-matrix.json"), "utf8")) as Matrix;
}

function cleanEnvironment(clock: string): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^MUSTER_|^OPENAI_API_KEY$|^(?:HTTPS?|ALL|NO)_PROXY$|^NODE_OPTIONS$/i.test(key)) {
      delete env[key];
    }
  }
  return {
    ...env,
    LC_ALL: "C.UTF-8",
    TZ: "UTC",
    MUSTER_REPORT_TEST_CLOCK: clock,
    NODE_OPTIONS: "--disable-wasm-trap-handler",
  };
}

function captureCommand(
  sourceRoot: string,
  row: LegacyRow,
  mode: "human" | "json",
  env: NodeJS.ProcessEnv,
  reportDirectory?: string,
  format?: string
): LegacyCapture {
  const invocation = [
    "--disable-warning=ExperimentalWarning",
    "--require", join(harnessDirectory, "freeze-clock.cjs"),
    "--import", "tsx",
    ...(row.driver === "cli"
      ? ["src/cli/index.ts"]
      : [join(harnessDirectory, "injected-client.mts"), row.driver]),
    ...row.args.map((word) => word.replaceAll("OUTPUT", mode)),
  ];
  if (mode === "json") invocation.push("--json");
  if (reportDirectory !== undefined) {
    invocation.push("--report", reportDirectory);
    if (format !== undefined) invocation.push("--report-format", format);
  }
  const child = spawnSync(process.execPath, invocation, {
    cwd: sourceRoot, env, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 16 * 1024 * 1024,
  });
  if (child.error) throw child.error;
  if (child.status === null) throw new Error(`${row.id}.${mode} terminated with ${child.signal}`);
  return { stdout: child.stdout, stderr: child.stderr, status: child.status };
}

async function prepareManifests(sourceRoot: string): Promise<void> {
  const controls = join(sourceRoot, "fixtures", "cassettes", "discrimination-control");
  const source = await readFile(join(controls, "manifest.yaml"), "utf8");
  const stale = source.replaceAll("Hello there", "Changed prompt");
  const invalid = source.replaceAll("minimal/valid/Soul.md", "minimal/missing_mandatory/Soul.md");
  assert.notEqual(stale, source, "stale-cassette control needs a changed prompt");
  assert.notEqual(invalid, source, "static-abort control needs a nonconforming Soul.md");
  await writeFile(join(controls, "stale-manifest.yaml"), stale, { flag: "wx" });
  await writeFile(join(controls, "invalid-manifest.yaml"), invalid, { flag: "wx" });
}

/**
 * Run every row as its own child process. The caller supplies a disposable
 * existing execution root. Reuse that same root for successive baseline and
 * candidate captures so both the cwd and recorded cassette paths are exact.
 */
export async function captureLegacy(
  checkout: string,
  executionRoot: string,
  options: CaptureOptions = {}
): Promise<Map<string, LegacyCapture>> {
  const root = await realpath(executionRoot);
  const sourceRoot = join(root, "base");
  const dependencies = await realpath(options.dependencyRoot ?? join(checkout, "node_modules"));
  const ownedPaths: string[] = [];
  const fixtureIgnore = new Set([".git", ".worktrees", "node_modules", "dist", "coverage"]);
  try {
    for (const name of ["base", "record-human", "record-json", "reports"]) {
      const path = join(root, name);
      await mkdir(path);
      ownedPaths.push(path);
    }
    await cp(resolve(checkout), sourceRoot, {
      recursive: true,
      filter: (name) => !fixtureIgnore.has(basename(name)),
    });
    await symlink(dependencies, join(sourceRoot, "node_modules"), "junction");
    await prepareManifests(sourceRoot);
    const matrix = await readLegacyMatrix();
    const env = cleanEnvironment(matrix.clock);
    const observations = new Map<string, LegacyCapture>();
    for (const row of matrix.rows) {
      for (const mode of ["human", "json"] as const) {
        const id = `${row.id}.${mode}`;
        const directory = !row.excluded && options.report?.(row) ? join("..", "reports", id) : undefined;
        const format = typeof options.format === "function" ? options.format(mode) : options.format;
        const captured = captureCommand(sourceRoot, row, mode, env, directory, format);
        if (directory !== undefined) {
          const artifactRoot = resolve(sourceRoot, directory);
          const names = (await readdir(artifactRoot)).sort();
          captured.artifacts = new Map(await Promise.all(names.map(async name =>
            [name, await readFile(join(artifactRoot, name))] as const
          )));
        }
        observations.set(id, captured);
      }
    }
    return observations;
  } finally {
    for (const path of ownedPaths.reverse()) {
      await rm(path, { recursive: true, force: true });
    }
  }
}

export function assertLegacyParity(
  baseline: ReadonlyMap<string, LegacyCapture>,
  candidate: ReadonlyMap<string, LegacyCapture>
): void {
  assert.deepEqual([...candidate.keys()], [...baseline.keys()], "legacy case inventory");
  for (const [name, expected] of baseline) {
    const actual = candidate.get(name);
    assert.ok(actual, `missing ${name}`);
    assert.equal(actual.status, expected.status, `${name} exit status`);
    assert.deepEqual(actual.stdout, expected.stdout, `${name} stdout bytes`);
    assert.deepEqual(actual.stderr, expected.stderr, `${name} stderr bytes`);
  }
}
