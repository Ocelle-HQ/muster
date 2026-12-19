/**
 * input-diagnostics-cli.test.ts — #236 IC-03 (WP04 T019, T021, T023).
 *
 * 1. `displayManifestPath` unit block (pure, every platform): the PD-14
 *    prefix check, relative echo, control characters and the accepted
 *    PD-13 / R5 residuals.
 * 2. The in-process `muster skprofile run` matrix (SC-001, SC-002, SC-003,
 *    SC-005, NFR-001): every bad manifest value ends in one controlled
 *    `muster: <message>` stderr line, empty stdout and exit 2, byte-equal
 *    with and without `--json` and across two runs, with no private path and
 *    no raw error text.
 *
 * Each manifest is written into a fresh `mkdtemp` copy of `examples/skprofile`
 * with `stringify` from `yaml` (the SC-005 case with `JSON.stringify`), and
 * the parsed value is checked before the run so a mis-escape fails loudly.
 */

import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { appendFile, cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { parse as parseYaml, stringify } from "yaml";

import { runCli } from "../../src/cli/index.js";
import { displayManifestPath } from "../../src/cli/skprofile-diagnostics.js";
import { assertNoPathLeak, assertNoRawErrorText, leakNeedles } from "./leak-helper.js";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const exampleDir = resolvePath(repoRoot, "examples/skprofile");
const ABS = '"[absolute path]"';

// ─── 1. displayManifestPath ─────────────────────────────────────────────────

describe("displayManifestPath", () => {
  it.each([
    ["/nope"],
    ["C:/x"],
    ["C:\\x"],
    ["\\\\srv\\share\\x"],
    // PD-14 quote plants: a naive fold (no prefix check) leaks these.
    ["/srv/o'brien/x"],
    ['/tmp/a"b/c'],
    ["C:\\data\\O'Brien\\x"],
    ['C:\\data\\a"b'],
    ["\\\\srv\\share\\a'b"],
    ['\\\\srv\\sh\\a"b'],
  ])("absolute %j is exactly the folded token", (value) => {
    expect(displayManifestPath(value)).toBe(ABS);
  });

  it.each([
    ["./nope", '"./nope"'],
    ["./it's", `"./it's"`],
    ['./a"b', '"./a"b"'],
    [" ./doctrine", '" ./doctrine"'],
  ])("relative %j is echoed as written", (value, shown) => {
    expect(displayManifestPath(value)).toBe(shown);
  });

  it("replaces each control-character run with one space, on one line", () => {
    expect(displayManifestPath("a\nb\tc")).toBe('"a b c"');
    expect(displayManifestPath("a\r\n\u0007b\u0085c\u007f")).toBe('"a b c "');
    expect(displayManifestPath("a\u0000b")).toBe('"a b"');
  });

  // Accepted residuals (PD-13, R5-n1/n2/n3): operator-typed, relative-looking
  // values are echoed as written, except where portableDiagnosticText folds an
  // absolute tail. None of these is a resolved path.
  it.each([
    ["//host/x", '"//host/x"', "accepted: forward-slash UNC is not folded (PD-13)"],
    ["\\rooted\\x", '"\\rooted\\x"', "accepted: drive-relative root is echoed (PD-13)"],
    ["C:foo", '"C:foo"', "accepted: drive-relative C:foo is echoed (R5-n2)"],
    ["C:", '"C:"', "accepted: bare drive is echoed (R5-n2)"],
    [" /srv", '" /srv"', "accepted: leading-space single segment is echoed (PD-13)"],
    ["./x /srv/o'b/y", `"./x [absolute path]'b/y"`, "accepted: embedded tail folded up to the quote (PD-13)"],
    ["x /srv/app/y", '"x [absolute path]"', "accepted: embedded multi-segment tail folded (R5-n3)"],
    [" /srv/o'brien/x", `" [absolute path]'brien/x"`, "accepted: leading space plus quote is partly folded (R5-n1)"],
  ])("residual %j renders as %j (%s)", (value, shown) => {
    expect(displayManifestPath(value)).toBe(shown);
  });
});

// ─── shared CLI harness ─────────────────────────────────────────────────────

interface RunResult {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}

async function run(argv: string[]): Promise<RunResult> {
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

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

/** A fresh `mkdtemp` copy of `examples/skprofile`, removed after the test. */
async function exampleCopy(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "muster-skprofile-diag-"));
  tempDirs.push(dir);
  await cp(exampleDir, dir, { recursive: true });
  return dir;
}

const OMIT = Symbol("omit");
type Overrides = Record<string, unknown>;

async function exampleFields(): Promise<Record<string, unknown>> {
  return parseYaml(await readFile(join(exampleDir, "manifest.yaml"), "utf8")) as Record<string, unknown>;
}

function applyOverrides(base: Record<string, unknown>, overrides: Overrides): Record<string, unknown> {
  const doc = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === OMIT) delete doc[key];
    else doc[key] = value;
  }
  return doc;
}

/** Write the example manifest with `overrides` (block-style YAML) into `dir`; assert the parse round-trip. */
async function writeYamlManifest(dir: string, overrides: Overrides): Promise<string> {
  const text = stringify(applyOverrides(await exampleFields(), overrides));
  const parsed = parseYaml(text) as Record<string, unknown>;
  for (const [key, value] of Object.entries(overrides)) {
    if (value === OMIT) expect(parsed).not.toHaveProperty(key);
    else expect(parsed[key]).toStrictEqual(value);
  }
  const manifestPath = join(dir, "manifest.yaml");
  await writeFile(manifestPath, text, "utf8");
  return manifestPath;
}

/**
 * Run `manifestPath` twice without `--json` and once with it, assert the #228
 * stream contract on all three (exit 2, empty stdout, one `muster: ` line,
 * no private path, no raw error text, byte-identical stderr), and return the
 * message after `muster: `.
 */
async function expectInputError(manifestPath: string, dir: string): Promise<string> {
  const argv = ["skprofile", "run", manifestPath];
  const runs = [await run(argv), await run(argv), await run([...argv, "--json"])];
  for (const result of runs) {
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    assertNoPathLeak(result.stdout + result.stderr, dir);
    assertNoRawErrorText(result.stdout + result.stderr);
  }
  const [first, second, json] = runs as [RunResult, RunResult, RunResult];
  expect(second.stderr, "NFR-001: two runs are byte-identical").toBe(first.stderr);
  expect(json.stderr, "SC-003: --json stderr is byte-equal").toBe(first.stderr);
  expect(first.stderr.startsWith("muster: ")).toBe(true);
  expect(first.stderr.indexOf("\n"), "exactly one line").toBe(first.stderr.length - 1);
  return first.stderr.slice("muster: ".length, -1);
}

function invalidLine(field: string, found: string): string {
  return `spec-kitty-profile manifest: field "${field}" must be a non-empty path string (found: ${found})`;
}

function unavailableLine(field: string, shown: string, reason: string): string {
  return `spec-kitty-profile manifest: field "${field}" path ${shown} is unavailable: ${reason}`;
}

// ─── leak helper guard-the-guard ────────────────────────────────────────────

describe("leak helper (guard the guard)", () => {
  it("flags the mkdtemp manifest directory, its realpath and its /-spelling", async () => {
    const dir = await exampleCopy();
    expect(leakNeedles([dir])).toContain(dir);
    expect(() => assertNoPathLeak(`muster: failed at "${dir}"`, dir)).toThrow(/leaks a private path/u);
    expect(() => assertNoPathLeak(`muster: failed at ${realpathSync.native(dir)}`, dir)).toThrow(
      /leaks a private path/u
    );
    expect(() => assertNoPathLeak(`muster: failed at ${dir.replace(/\\/gu, "/")}`, dir)).toThrow(
      /leaks a private path/u
    );
    if (process.platform === "win32") {
      expect(() => assertNoPathLeak(`muster: ${dir.toUpperCase()}`, dir)).toThrow(/leaks a private path/u);
    }
    expect(() => assertNoPathLeak(unavailableLine("doctrineRoot", '"./nope"', "does not exist"), dir)).not.toThrow();
    expect(() => assertNoPathLeak(unavailableLine("doctrineRoot", ABS, "does not exist"), dir)).not.toThrow();
  });

  it("flags raw error text (FR-003)", () => {
    expect(() => assertNoRawErrorText("muster: unexpected error: boom")).toThrow(/raw error text/u);
    expect(() => assertNoRawErrorText('TypeError [ERR_INVALID_ARG_TYPE]: The "path" argument')).toThrow();
    expect(() => assertNoRawErrorText("ENOENT: no such file or directory")).toThrow();
    expect(() => assertNoRawErrorText(invalidLine("doctrineRoot", "missing"))).not.toThrow();
  });
});

// ─── 2. the in-process matrix ───────────────────────────────────────────────

const FIELDS = ["profilesDir", "schemaPath", "doctrineRoot"] as const;

const INVALID_VALUES: ReadonlyArray<readonly [string, unknown, string]> = [
  ["omitted", OMIT, "missing"],
  ["null", null, "null"],
  ["a number", 42, "number"],
  ["a boolean", true, "boolean"],
  ["a list", ["./doctrine"], "list"],
  ["a mapping", { path: "./doctrine" }, "mapping"],
  ["an empty string", "", "blank string"],
  ["a whitespace-only string", " \t ", "blank string"],
];

describe("skprofile run: invalid required path fields (SC-001, SC-002 'must be a non-empty path string')", () => {
  describe.each(FIELDS)("%s", (field) => {
    it.each(INVALID_VALUES)("%s ⇒ field-named input error, exit 2", async (_label, value, found) => {
      const dir = await exampleCopy();
      const manifestPath = await writeYamlManifest(dir, { [field]: value });
      expect(await expectInputError(manifestPath, dir)).toBe(invalidLine(field, found));
    });
  });
});

describe("skprofile run: non-mapping manifest root (FR-010)", () => {
  it.each([
    ["an empty file", "", null, "empty or null document"],
    ["a null document", stringify(null), null, "empty or null document"],
    ["a number scalar", stringify(42), 42, "number"],
    ["a boolean scalar", stringify(true), true, "boolean"],
    ["a string scalar", stringify("profilesDir ./profiles"), "profilesDir ./profiles", "string"],
    ["a list", stringify([{ profilesDir: "./profiles" }]), [{ profilesDir: "./profiles" }], "list"],
  ])("%s ⇒ root input error, exit 2", async (_label, text, parsed, found) => {
    const dir = await exampleCopy();
    expect(parseYaml(text) ?? null).toStrictEqual(parsed);
    const manifestPath = join(dir, "manifest.yaml");
    await writeFile(manifestPath, text, "utf8");
    expect(await expectInputError(manifestPath, dir)).toBe(
      `spec-kitty-profile manifest: the manifest root must be a mapping (found: ${found})`
    );
  });
});

describe("skprofile run: JSON manifest (SC-005)", () => {
  it("an omitted doctrineRoot gives the same line as the YAML manifest", async () => {
    const dir = await exampleCopy();
    const doc = applyOverrides(await exampleFields(), { doctrineRoot: OMIT });
    const jsonPath = join(dir, "manifest.json");
    await writeFile(jsonPath, JSON.stringify(doc, null, 2), "utf8");
    const yamlPath = await writeYamlManifest(dir, { doctrineRoot: OMIT });

    const fromJson = await expectInputError(jsonPath, dir);
    expect(fromJson).toBe(invalidLine("doctrineRoot", "missing"));
    expect(await expectInputError(yamlPath, dir)).toBe(fromJson);
  });
});

describe("skprofile run: unavailable required paths (SC-001, SC-002 'is unavailable')", () => {
  it.each([
    ["profilesDir", "./nope", '"./nope"', "does not exist"],
    ["schemaPath", "./nope.yaml", '"./nope.yaml"', "does not exist"],
    ["doctrineRoot", "./nope", '"./nope"', "does not exist"],
    ["doctrineRoot", " ./doctrine", '" ./doctrine"', "does not exist"],
    ["doctrineRoot", "C:\\nope", ABS, "does not exist"],
    ["doctrineRoot", "/srv/o'brien/nope", ABS, "does not exist"],
    ["profilesDir", "./manifest.yaml", '"./manifest.yaml"', "is not a directory"],
    ["schemaPath", "./profiles", '"./profiles"', "is a directory, not a file"],
    ["doctrineRoot", "./manifest.yaml", '"./manifest.yaml"', "is not a directory"],
    ["doctrineRoot", "a\u0000b", '"a b"', "cannot be read"],
  ])("%s %j ⇒ %s … %s", async (field, value, shown, reason) => {
    const dir = await exampleCopy();
    const manifestPath = await writeYamlManifest(dir, { [field]: value });
    expect(await expectInputError(manifestPath, dir)).toBe(unavailableLine(field, shown, reason));
  });

  it.each(FIELDS)("%s as an absolute temp path ⇒ \"[absolute path]\"", async (field) => {
    const dir = await exampleCopy();
    const manifestPath = await writeYamlManifest(dir, { [field]: join(dir, "nope") });
    expect(await expectInputError(manifestPath, dir)).toBe(unavailableLine(field, ABS, "does not exist"));
  });

  // A real UNC path on Windows would attempt an SMB lookup (NFR-003); Linux CI is the evidence.
  it.skipIf(process.platform === "win32")('doctrineRoot "\\\\srv\\share\\nope" ⇒ "[absolute path]"', async () => {
    const dir = await exampleCopy();
    const manifestPath = await writeYamlManifest(dir, { doctrineRoot: "\\\\srv\\share\\nope" });
    expect(await expectInputError(manifestPath, dir)).toBe(unavailableLine("doctrineRoot", ABS, "does not exist"));
  });

  it("a newline and a tab in the value stay on one stderr line", async () => {
    const dir = await exampleCopy();
    const manifestPath = await writeYamlManifest(dir, { doctrineRoot: "a\nb\tc" });
    const message = await expectInputError(manifestPath, dir);
    expect(message).toMatch(/^spec-kitty-profile manifest: field "doctrineRoot" path "a b c" is unavailable: /u);
  });

  it("a schema digest mismatch names the schemaPath value as written", async () => {
    const dir = await exampleCopy();
    const schemaFile = join(dir, "agent-profile.schema.yaml");
    await appendFile(schemaFile, "# tampered\n", "utf8");
    const digest = createHash("sha256").update(await readFile(schemaFile)).digest("hex");
    const manifestPath = await writeYamlManifest(dir, {});
    const { schemaSha } = await exampleFields();
    expect(await expectInputError(manifestPath, dir)).toBe(
      `spec-kitty-profile adapter run failed: schema digest mismatch at "./agent-profile.schema.yaml": ` +
        `SHA-256 ${digest} is not trusted for ${String(schemaSha)}`
    );
  });
});

describe("skprofile run: optional-field residual", () => {
  // Residual (BD-5/C-001); a deferred follow-up flips this. Only the prefix and
  // the exit code are pinned, never the TypeError text.
  it("activationConfigPath: 42 still ends in the generic unexpected-error line, exit 2", async () => {
    const dir = await exampleCopy();
    const manifestPath = await writeYamlManifest(dir, { activationConfigPath: 42 });
    const result = await run(["skprofile", "run", manifestPath]);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr.startsWith("muster: unexpected error:")).toBe(true);
  });
});
