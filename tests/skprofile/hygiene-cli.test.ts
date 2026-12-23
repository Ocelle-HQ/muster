/**
 * hygiene-cli.test.ts — #241 (WP03 T012), CLI level.
 *
 * Every spec baseline row with a defect, driven in-process through `runCli`
 * from a temporary working directory whose name holds a space and an
 * apostrophe (SC-001). Each input error is run plain, with `--json` and with
 * `--report`: exit 2, empty stdout, exactly the contract line
 * (contracts/diagnostics.md §3) on stderr, and with `--report` the usual
 * exit-2 "Execution stopped before grading" report and no PASS report.
 * Every finding row checks the exact finding text (§4). Every run asserts
 * no private path separately on stdout, stderr and the report file, also
 * with JSON's doubled backslashes undone.
 *
 * One subprocess case checks the same contract at the process boundary.
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFile, cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parse as parseYaml, stringify } from "yaml";

import * as schemaChecks from "../../src/adapters/spec-kitty-profile/schema.js";
import { runCli } from "../../src/cli/index.js";
import { assertNoPathLeak, assertNoRawErrorText } from "./leak-helper.js";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const exampleDir = resolvePath(repoRoot, "examples/skprofile");
const SHA = "ebfbaddd653789417f89b040320ccfe452f15424";
const P = "spec-kitty-profile manifest:";
const RUN_FAILED = "spec-kitty-profile adapter run failed";
const STOPPED = "Execution stopped before grading";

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

const startingCwd = process.cwd();
const tempDirs: string[] = [];
/** The working directory of every run: its name holds a space and an apostrophe. */
let cwd: string;
let reportCount = 0;

beforeEach(async () => {
  cwd = await mkdtemp(join(tmpdir(), "it's a dir-"));
  tempDirs.push(cwd);
  await cp(exampleDir, join(cwd, "profile"), { recursive: true });
  process.chdir(cwd);
});

afterEach(async () => {
  process.chdir(startingCwd);
  vi.restoreAllMocks();
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

/** SC-001: no private directory in `text`, also with JSON's doubled backslashes undone. */
function assertClean(text: string, dirs: readonly string[]): void {
  assertNoPathLeak(text, dirs);
  assertNoPathLeak(text.replace(/\\\\/g, "\\"), dirs);
}

/** The copy's manifest as parsed, for editing. */
async function manifestDoc(): Promise<Record<string, unknown>> {
  return parseYaml(await readFile(join(cwd, "profile", "manifest.yaml"), "utf8")) as Record<string, unknown>;
}

/** Apply `edit` to the copy's manifest and write it back; the parsed result is checked. */
async function editManifest(edit: (doc: Record<string, unknown>) => void | Promise<void>): Promise<void> {
  const doc = await manifestDoc();
  await edit(doc);
  const text = stringify(doc);
  expect(parseYaml(text), "the manifest round-trips").toEqual(doc);
  await writeFile(join(cwd, "profile", "manifest.yaml"), text, "utf8");
}

/** Every `*.json` report under `dir`, parsed. */
async function readReports(dir: string): Promise<Array<{ text: string; json: Record<string, unknown> }>> {
  const names = await readdir(dir, { recursive: true }).catch((error: unknown) => {
    if ((error as { code?: unknown }).code === "ENOENT") return [] as string[];
    throw error;
  });
  const reports = [];
  for (const name of names.filter((n) => n.endsWith(".json") && !n.startsWith("."))) {
    const text = await readFile(join(dir, name), "utf8");
    reports.push({ text, json: JSON.parse(text) as Record<string, unknown> });
  }
  return reports;
}

/** Every `message` string anywhere in `value`. */
function messagesIn(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(messagesIn);
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, inner]) =>
    key === "message" && typeof inner === "string" ? [inner] : messagesIn(inner)
  );
}

/** Run `arg` plain, `--json` and `--report`; return all three and the report. */
async function runThree(arg: string, extraDirs: readonly string[] = []) {
  const dirs = [cwd, ...extraDirs];
  const plain = await run(["skprofile", "run", arg]);
  const json = await run(["skprofile", "run", arg, "--json"]);
  const reportDir = `rep-${++reportCount}`;
  const reported = await run(["skprofile", "run", arg, "--report", reportDir]);
  const reports = await readReports(join(cwd, reportDir));
  for (const result of [plain, json, reported]) {
    assertClean(result.stdout, dirs);
    assertClean(result.stderr, dirs);
  }
  for (const report of reports) assertClean(report.text, dirs);
  return { plain, json, reported, reports };
}

const MANIFEST = "profile/manifest.yaml";

/** FR-010: exactly `muster: <line>`, exit 2, empty stdout, same with --json; --report writes the stopped report. */
async function expectInputError(line: string, arg = MANIFEST, extraDirs: readonly string[] = []): Promise<void> {
  const { plain, json, reported, reports } = await runThree(arg, extraDirs);
  for (const result of [plain, json, reported]) {
    expect(result.stderr).toBe(`muster: ${line}\n`);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
  }
  expect(reports).toHaveLength(1);
  expect(reports[0]?.json).toMatchObject({ ok: false, exitCode: 2, summary: STOPPED });
}

interface FindingView {
  kind: string;
  severity: string;
  message: string;
}

/** A graded run: exit code, empty stderr, findings from --json; human stdout and the report carry the same text. */
async function expectFindings(exit: number, arg = MANIFEST): Promise<{ findings: FindingView[]; reportMessages: string[] }> {
  const { plain, json, reported, reports } = await runThree(arg);
  for (const result of [plain, json, reported]) {
    expect(result.stderr).toBe("");
    expect(result.code).toBe(exit);
  }
  const findings = (JSON.parse(json.stdout) as { findings: FindingView[] }).findings;
  for (const finding of findings) expect(plain.stdout).toContain(finding.message);
  expect(reports).toHaveLength(1);
  expect(reports[0]?.json).toMatchObject({ exitCode: exit });
  return { findings, reportMessages: messagesIn(reports[0]?.json) };
}

// ─── L1-L6: shape (WP01 checks, rendered end to end) ────────────────────────

describe("cases, case entries and schemaSha (FR-001..FR-003, SC-002)", () => {
  it.each<[string, (doc: Record<string, unknown>) => void, string]>([
    ["cases omitted", (doc) => void delete doc.cases, `${P} field "cases" must be a non-empty list (found: missing)`],
    ["cases null", (doc) => void (doc.cases = null), `${P} field "cases" must be a non-empty list (found: null)`],
    ["cases a string", (doc) => void (doc.cases = "abc"), `${P} field "cases" must be a non-empty list (found: string)`],
    ["cases a number", (doc) => void (doc.cases = 5), `${P} field "cases" must be a non-empty list (found: number)`],
    ["cases a mapping", (doc) => void (doc.cases = { id: "a" }), `${P} field "cases" must be a non-empty list (found: mapping)`],
    ["cases empty", (doc) => void (doc.cases = []), `${P} field "cases" must be a non-empty list (found: empty list)`],
    ["cases [null]", (doc) => void (doc.cases = [null]), `${P} field "cases[0]" must be a mapping (found: null)`],
    ["cases [abc] (was PASS)", (doc) => void (doc.cases = ["abc"]), `${P} field "cases[0]" must be a mapping (found: string)`],
    ["cases [{}] (was PASS)", (doc) => void (doc.cases = [{}]), `${P} field "cases[0].id" must be a non-blank string (found: missing)`],
    [
      "numeric ids (was PASS)",
      (doc) => void (doc.cases = [{ id: 1 }, { id: 2 }]),
      `${P} field "cases[0].id" must be a non-blank string (found: number)`,
    ],
    [
      "blank id (was PASS)",
      (doc) => void (doc.cases = [{ id: "ok" }, { id: "  " }]),
      `${P} field "cases[1].id" must be a non-blank string (found: blank string)`,
    ],
    [
      "null profileId",
      (doc) => void (doc.cases = [{ id: "a", profileId: null }]),
      `${P} field "cases[0].profileId" must be a non-blank string (found: null)`,
    ],
    [
      "cases omitted wins over a missing doctrineRoot target",
      (doc) => {
        delete doc.cases;
        doc.doctrineRoot = "./nope";
      },
      `${P} field "cases" must be a non-empty list (found: missing)`,
    ],
    ["schemaSha omitted", (doc) => void delete doc.schemaSha, `${P} field "schemaSha" must be a non-blank string (found: missing)`],
    ["schemaSha null", (doc) => void (doc.schemaSha = null), `${P} field "schemaSha" must be a non-blank string (found: null)`],
    ["schemaSha a number", (doc) => void (doc.schemaSha = 5), `${P} field "schemaSha" must be a non-blank string (found: number)`],
    ["schemaSha empty", (doc) => void (doc.schemaSha = ""), `${P} field "schemaSha" must be a non-blank string (found: blank string)`],
  ])("%s", async (_name, edit, line) => {
    await editManifest(edit);
    await expectInputError(line);
  });
});

describe("optional path fields (FR-004..FR-006)", () => {
  const fields = ["activationConfigPath", "projectionManifestPath"] as const;

  it.each(fields)("%s: null, blank, number and list are rejected (L6)", async (field) => {
    for (const [value, found] of [
      [null, "null"],
      ["", "blank string"],
      ["  ", "blank string"],
      [42, "number"],
      [["./a"], "list"],
    ] as const) {
      await editManifest((doc) => void (doc[field] = value));
      await expectInputError(`${P} field "${field}" must be a non-empty path string (found: ${found})`);
    }
  });

  it.each(fields)("%s: missing file, directory and NUL are unavailable (L7)", async (field) => {
    for (const [value, shown, reason] of [
      ["./nope.yaml", '"./nope.yaml"', "does not exist"],
      ["./doctrine", '"./doctrine"', "is a directory, not a file"],
      [".", '"."', "is a directory, not a file"],
      ["./a\u0000b", '"./a b"', "cannot be read"],
    ] as const) {
      await editManifest((doc) => void (doc[field] = value));
      await expectInputError(`${P} field "${field}" path ${shown} is unavailable: ${reason}`);
    }
  });

  it("activationConfigPath: absolute missing file shows [absolute path]", async () => {
    await editManifest((doc) => void (doc.activationConfigPath = join(cwd, "nope.yaml")));
    await expectInputError(`${P} field "activationConfigPath" path "[absolute path]" is unavailable: does not exist`);
  });

  it("activationConfigPath: unparseable YAML (L8), no code frame", async () => {
    await writeFile(join(cwd, "profile", "act.yaml"), `x: [a ${cwd}\n`);
    await editManifest((doc) => void (doc.activationConfigPath = "./act.yaml"));
    await expectInputError(`${P} field "activationConfigPath" path "./act.yaml" could not be parsed as YAML (line 2, column 1)`);
  });

  it("projectionManifestPath: not JSON (L8), no parser text", async () => {
    await writeFile(join(cwd, "profile", "proj.json"), `{ "nope ${cwd.replace(/\\/g, "/")}" `);
    await editManifest((doc) => void (doc.projectionManifestPath = "./proj.json"));
    await expectInputError(`${P} field "projectionManifestPath" path "./proj.json" could not be parsed as JSON`);
  });
});

// ─── L9, L12-L15: values and the zero-profile stop ──────────────────────────

describe("kept wordings echo values safely (FR-016)", () => {
  it.each<[string, (doc: Record<string, unknown>) => void, string]>([
    ["unknown schemaSha", (doc) => void (doc.schemaSha = "abc"), `${RUN_FAILED}: unknown schemaSha: abc; use a supported upstream commit`],
    [
      "unknown schemaSha, absolute and newline",
      (doc) => void (doc.schemaSha = "/srv/x\nmore"),
      `${RUN_FAILED}: unknown schemaSha: [absolute path]; use a supported upstream commit`,
    ],
    [
      "unknown schemaSha, newline",
      (doc) => void (doc.schemaSha = "ab\r\n\tcd"),
      `${RUN_FAILED}: unknown schemaSha: ab cd; use a supported upstream commit`,
    ],
    [
      "duplicate case.id",
      (doc) => void (doc.cases = [{ id: "a" }, { id: "a" }]),
      `${RUN_FAILED}: ${P} duplicate case.id "a"`,
    ],
    [
      "duplicate case.id, absolute",
      (doc) => void (doc.cases = [{ id: "C:\\x" }, { id: "C:\\x" }]),
      `${RUN_FAILED}: ${P} duplicate case.id "[absolute path]"`,
    ],
    [
      "duplicate case.id, newline",
      (doc) => void (doc.cases = [{ id: "a\nb" }, { id: "a\nb" }]),
      `${RUN_FAILED}: ${P} duplicate case.id "a b"`,
    ],
    [
      "unknown profileId",
      (doc) => void (doc.cases = [{ id: "a", profileId: "ghost" }]),
      `${RUN_FAILED}: ${P} case "a" references unknown profileId "ghost"`,
    ],
    [
      "unknown profileId, absolute",
      (doc) => void (doc.cases = [{ id: "/srv/x", profileId: "\\\\srv\\share\\x" }]),
      `${RUN_FAILED}: ${P} case "[absolute path]" references unknown profileId "[absolute path]"`,
    ],
    [
      "unknown profileId, newline",
      (doc) => void (doc.cases = [{ id: "a\nb", profileId: "gh\r\nost" }]),
      `${RUN_FAILED}: ${P} case "a b" references unknown profileId "gh ost"`,
    ],
  ])("%s", async (_name, edit, line) => {
    await editManifest(edit);
    await expectInputError(line);
  });

  it("schema digest mismatch shows schemaPath as written (L9)", async () => {
    const schema = join(cwd, "profile", "agent-profile.schema.yaml");
    await appendFile(schema, "\n# changed\n");
    const digest = createHash("sha256").update(await readFile(schema)).digest("hex");
    await expectInputError(
      `${RUN_FAILED}: schema digest mismatch at "./agent-profile.schema.yaml": SHA-256 ${digest} is not trusted for ${SHA}`
    );
  });
});

describe("FR-015: zero profiles (was PASS)", () => {
  it.each<[string, (root: string) => Promise<void>]>([
    ["an empty directory", async (root) => void (await mkdir(root))],
    ["subfolders only", async (root) => void (await mkdir(join(root, "sub"), { recursive: true }))],
    [
      "only *.agent.yml",
      async (root) => {
        await mkdir(root);
        await cp(join(cwd, "profile", "profiles", "architect.agent.yaml"), join(root, "architect.agent.yml"));
      },
    ],
  ])("%s", async (_name, make) => {
    await make(join(cwd, "profile", "empty"));
    await editManifest((doc) => void (doc.profilesDir = "./empty"));
    await expectInputError(`${P} field "profilesDir" path "./empty" directly contains no *.agent.yaml profile`);
  });

  it("an unknown profileId keeps its own line", async () => {
    await mkdir(join(cwd, "profile", "empty"));
    await editManifest((doc) => {
      doc.profilesDir = "./empty";
      doc.cases = [{ id: "a", profileId: "ghost" }];
    });
    await expectInputError(`${RUN_FAILED}: ${P} case "a" references unknown profileId "ghost"`);
  });
});

// ─── L10/L11: the manifest file itself (FR-007, BD-6) ───────────────────────

describe("manifest file unavailable or unparseable (L10/L11)", () => {
  const PREFIX = "cannot read spec-kitty-profile manifest:";

  it("absent: relative argument as typed, absolute folded", async () => {
    await expectInputError(`${PREFIX} path "nope.yaml" is unavailable: does not exist`, "nope.yaml");
    await expectInputError(`${PREFIX} path "[absolute path]" is unavailable: does not exist`, join(cwd, "nope.yaml"));
  });

  it("a directory: relative argument as typed, absolute folded", async () => {
    await expectInputError(`${PREFIX} path "profile" is unavailable: is a directory, not a file`, "profile");
    await expectInputError(
      `${PREFIX} path "[absolute path]" is unavailable: is a directory, not a file`,
      join(cwd, "profile")
    );
  });

  it("unparseable: line and column only, no parser text", async () => {
    await writeFile(join(cwd, "profile", "bad.yaml"), `x: [a ${cwd}\n`);
    await expectInputError(
      `${PREFIX} path "profile/bad.yaml" could not be parsed as YAML (line 2, column 1)`,
      "profile/bad.yaml"
    );
    await expectInputError(
      `${PREFIX} path "[absolute path]" could not be parsed as YAML (line 2, column 1)`,
      join(cwd, "profile", "bad.yaml")
    );
  });

  it("PD-6: a directory manifest outside the working directory, with --report, gives one line and the stopped report", async () => {
    const outside = await mkdtemp(join(tmpdir(), "muster-skprofile-outside-"));
    tempDirs.push(outside);
    await expectInputError(
      `${PREFIX} path "[absolute path]" is unavailable: is a directory, not a file`,
      outside,
      [outside]
    );
  });

  // Windows only: a root-relative path (`\Users\...`) outside the working
  // directory records no read observation, so only a stopped report may say "missing".
  it.runIf(process.platform === "win32")("a graded --report run of a root-relative manifest hashes its content", async () => {
    const outside = await mkdtemp(join(tmpdir(), "muster-skprofile-outside-"));
    tempDirs.push(outside);
    await cp(exampleDir, outside, { recursive: true });
    const full = join(outside, "manifest.yaml");
    const ids: unknown[] = [];
    for (const [arg, dir] of [[full, "full"], [full.slice(2), "rootless"]] as const) {
      expect((await run(["skprofile", "run", arg, "--report", dir])).code).toBe(0);
      const [report] = await readReports(join(cwd, dir));
      ids.push(report?.json.inputId);
    }
    expect(ids[0]).not.toMatch(/:missing$/);
    expect(ids[1]).toBe(ids[0]);
  });
});

// ─── L16: anything else (FR-013) ────────────────────────────────────────────

describe("FR-013: an unexpected adapter error is one pathless line", () => {
  it.each<[string, () => unknown, string]>([
    ["errno code", () => Object.assign(new Error(`EISDIR: illegal operation, read '${cwd}'`), { code: "EISDIR" }), `${RUN_FAILED} (EISDIR)`],
    ["error class", () => new TypeError(`Cannot read properties of undefined at ${cwd}`), `${RUN_FAILED} (TypeError)`],
    ["plain Error", () => new Error(`boom ${cwd}`), RUN_FAILED],
    ["non-error value", () => `boom ${cwd}`, RUN_FAILED],
    [
      "code and name that do not match the token pattern",
      () => Object.assign(new Error(`boom ${cwd}`), { code: "ERR_X", name: `Bad ${cwd}` }),
      RUN_FAILED,
    ],
  ])("%s", async (_name, make, line) => {
    vi.spyOn(schemaChecks, "prepareProfileSchema").mockImplementation(() => {
      throw make();
    });
    const { plain, json, reported, reports } = await runThree(MANIFEST);
    for (const result of [plain, json, reported]) {
      expect(result.stderr).toBe(`muster: ${line}\n`);
      expect(result.code).toBe(2);
      expect(result.stdout).toBe("");
    }
    expect(reports[0]?.json).toMatchObject({ exitCode: 2, summary: STOPPED });
  });
});

// ─── Findings (FR-008, FR-012, FR-014) ──────────────────────────────────────

describe("finding text as written (FR-008, FR-012)", () => {
  it("F1: schema violation names the profile file as written; report text equals stdout", async () => {
    await appendFile(join(cwd, "profile", "profiles", "architect.agent.yaml"), "bogus: 1\n");
    const { findings, reportMessages } = await expectFindings(1);
    const message = '"./profiles/architect.agent.yaml": must NOT have additional properties';
    expect(findings).toEqual([expect.objectContaining({ kind: "schema-conformance-violation", severity: "error", message })]);
    expect(reportMessages).toContain(message);
  });

  it("F1: absolute profilesDir shows [absolute path]/<file name>", async () => {
    await appendFile(join(cwd, "profile", "profiles", "architect.agent.yaml"), "bogus: 1\n");
    await editManifest((doc) => void (doc.profilesDir = join(cwd, "profile", "profiles")));
    const { findings } = await expectFindings(1);
    expect(findings.map((f) => f.message)).toEqual([
      '"[absolute path]/architect.agent.yaml": must NOT have additional properties',
    ]);
  });

  it("F2: a directory named *.agent.yaml", async () => {
    await mkdir(join(cwd, "profile", "profiles", "zz.agent.yaml"));
    const { findings } = await expectFindings(1);
    expect(findings.filter((f) => f.kind === "profile-parse-error").map((f) => f.message)).toEqual([
      '"./profiles/zz.agent.yaml" is unavailable: is a directory, not a file',
    ]);
  });

  it("F3: an unparseable profile", async () => {
    await writeFile(join(cwd, "profile", "profiles", "zz.agent.yaml"), `profile-id: [x ${cwd}\n`);
    const { findings } = await expectFindings(1);
    const parse = findings.filter((f) => f.kind === "profile-parse-error");
    expect(parse.map((f) => f.message)).toEqual(['"./profiles/zz.agent.yaml" could not be parsed as YAML (line 2, column 1)']);
    for (const finding of parse) assertNoRawErrorText(finding.message);
  });

  it.each([
    ["./act.yaml", '"./act.yaml"'],
    ["ABS", '"[absolute path]"'],
  ])("F4: unrecognized activation config %s (exit 0)", async (value, shown) => {
    await writeFile(join(cwd, "profile", "act.yaml"), "foo: 1\n");
    await editManifest(
      (doc) => void (doc.activationConfigPath = value === "ABS" ? join(cwd, "profile", "act.yaml") : value)
    );
    const { findings } = await expectFindings(0);
    expect(findings.filter((f) => f.kind === "activation-config-unrecognized-shape").map((f) => f.message)).toEqual([
      `activation config ${shown} exposes neither activated_directives nor activated_tactics`,
    ]);
  });
});

describe("projection outputs (FR-008, FR-014)", () => {
  /**
   * A projection manifest with one entry per example profile; `architect` gets
   * `outputPath`. Relative output paths resolve against the projection
   * manifest's parent directory's parent (rubric §7.2), here the cwd.
   */
  async function withProjection(outputPath: string | undefined): Promise<void> {
    await writeFile(join(cwd, "profile", "out.md"), "projected\n");
    const entry = (id: string, output: string | undefined) => ({
      profile_urn: `agent_profile:${id}`,
      source_layer: "fixture",
      tool_key: "claude",
      ...(output === undefined ? {} : { output_path: output }),
      format: "claude-agent",
      file_hash: "0".repeat(64),
      source_path: `profiles/${id}.agent.yaml`,
      source_hash: "0".repeat(64),
      projection_version: 1,
    });
    await writeFile(
      join(cwd, "profile", "proj.json"),
      JSON.stringify({ entries: [entry("architect", outputPath), entry("planner", "./profile/out.md")], schema_version: 1 })
    );
    await editManifest((doc) => void (doc.projectionManifestPath = "./proj.json"));
  }

  const missing = (findings: FindingView[]) =>
    findings.filter((f) => f.kind === "projection-output-missing").map((f) => f.message);
  const ENTRY = "matched projection-manifest entry's output_path";

  it("F5: a missing output shows output_path as written; report text equals stdout", async () => {
    await withProjection("./outputs/missing.md");
    const { findings, reportMessages } = await expectFindings(1);
    const message = `${ENTRY} "./outputs/missing.md" does not exist on disk`;
    expect(missing(findings)).toEqual([message]);
    expect(reportMessages).toContain(message);
  });

  it("F5: an absolute output_path is [absolute path]", async () => {
    await withProjection(join(cwd, "outputs", "missing.md"));
    const { findings, reportMessages } = await expectFindings(1);
    const message = `${ENTRY} "[absolute path]" does not exist on disk`;
    expect(missing(findings)).toEqual([message]);
    expect(reportMessages).toContain(message);
  });

  it("F5: an absolute tail inside a relative output_path is folded in the CLI finding", async () => {
    await withProjection("./x /srv/o/y");
    const { findings } = await expectFindings(1);
    expect(missing(findings)).toEqual([`${ENTRY} "./x [absolute path]" does not exist on disk`]);
  });

  it.each<[string, string | undefined, string]>([
    ["empty", "", `${ENTRY} is empty, absent or not a string`],
    ["absent", undefined, `${ENTRY} is empty, absent or not a string`],
    ["'.'", ".", `${ENTRY} "." is a directory, not a file`],
    ["a directory", "./profile/profiles", `${ENTRY} "./profile/profiles" is a directory, not a file`],
  ])("F6/F7: %s output_path is an error finding, exit 1 (was exit 2)", async (_name, output, message) => {
    await withProjection(output);
    const { findings } = await expectFindings(1);
    expect(missing(findings)).toEqual([message]);
  });
});

// ─── FR-017 and SC-003 ──────────────────────────────────────────────────────

describe("unchanged runs", () => {
  it("the untouched example is PASS, zero findings, exit 0 (SC-003)", async () => {
    const { findings } = await expectFindings(0);
    expect(findings).toEqual([]);
  });

  it("FR-017: a YAML tag in the manifest and a profile prints no warning", async () => {
    await appendFile(join(cwd, "profile", "manifest.yaml"), "extra: !foo bar\n");
    await appendFile(join(cwd, "profile", "profiles", "planner.agent.yaml"), "x-extra: !foo bar\n");
    const warn = vi.spyOn(process, "emitWarning");
    const result = await run(["skprofile", "run", MANIFEST]);
    expect(result.stderr).toBe("");
    expect(warn).not.toHaveBeenCalled();
  });
});

// ─── Process boundary ───────────────────────────────────────────────────────

describe("subprocess", () => {
  it("cases: [{}] exits 2 with one line, nothing on stdout, from a cwd outside the repo", async () => {
    await editManifest((doc) => void (doc.cases = [{}]));
    const cli = resolvePath(repoRoot, "src/cli/index.ts");
    for (const extra of [[], ["--json"]]) {
      const result = spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), cli, "skprofile", "run", MANIFEST, ...extra], {
        cwd,
        env: { PATH: process.env.PATH },
        encoding: "utf8",
        timeout: 30_000,
      });
      if (result.error) throw result.error;
      expect(result.status, result.stderr).toBe(2);
      expect(result.stdout).toBe("");
      expect(result.stderr).toBe(`muster: ${P} field "cases[0].id" must be a non-blank string (found: missing)\n`);
      assertClean(result.stderr, [cwd]);
    }
  });
});
