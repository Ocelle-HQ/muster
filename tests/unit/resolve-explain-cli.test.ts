import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";

const dir = await mkdtemp(join(tmpdir(), "muster-explain-"));
beforeAll(() => { vi.stubEnv("MUSTER_SOUL_ROOT", dir); });
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true, force: true });
});
const minimal = await readFile("cts/fixtures/minimal/valid/Soul.md", "utf8");
async function file(name: string, contents = minimal) {
  const path = join(dir, name);
  await writeFile(path, contents);
  return path;
}
async function run(...argv: string[]) {
  let stdout = "",
    stderr = "";
  const code = await runCli(argv, {
    out: (s) => {
      stdout += s;
    },
    err: (s) => {
      stderr += s;
    },
  });
  return { code, stdout, stderr };
}
it("explains a local assignment through the real command", async () => {
  const soul = await file("minimal.md");
  const result = await run("resolve", soul, "--explain", "voice.verbosity");
  expect(result).toEqual({
    code: 0,
    stderr: "",
    stdout: [
      'field voice.verbosity   profile "default"   state none',
      "local  " + JSON.stringify(soul) + "  voice.verbosity  50  winner",
      "effective 50",
      "",
    ].join("\n"),
  });
});

const missing = join(dir, "missing.md");
const extendsFiles = (body: string, ...refs: string[]) =>
  body.replace("extends: []", "extends: " + JSON.stringify(refs));
const extension = (yaml: string) => minimal.replace("extensions: {}", "extensions: " + yaml);
const explain = (soul: string, path: string, ...options: string[]) =>
  run("resolve", soul, "--explain", path, ...options);

it.each([
  "",
  ".voice",
  "voice..warmth",
  "voice.",
  "voice[1]",
  "0",
  "a.0",
  "*",
  "a\\.b",
  "a b",
  " a",
  "a\n",
])("rejects invalid path %j before loading", async (path) => {
  const result = await explain(missing, path);
  expect(result).toMatchObject({ code: 2, stdout: "" });
  expect(result.stderr).toContain("invalid field path");
  expect(result.stderr).not.toContain("cannot read");
});

it.each(["voice.warmth", "name"])("rejects duplicate explain (%s)", async (second) => {
  const result = await explain(missing, "name", "--explain", second);
  expect(result).toMatchObject({ code: 2, stdout: "" });
  expect(result.stderr).toContain("only once");
});
it.each(["canonical-json", "yaml", "json"])(
  "rejects explicit %s in either order",
  async (format) => {
    for (const args of [
      ["--explain", "name", "--output-format", format],
      ["--output-format", format, "--explain", "name"],
    ]) {
      const result = await run("resolve", missing, ...args);
      expect(result).toMatchObject({ code: 2, stdout: "" });
      expect(result.stderr).toContain("--explain conflicts with --output-format or --json");
      expect(result.stderr).not.toContain("cannot read");
    }
  },
);
it("rejects global JSON on either side of resolve", async () => {
  for (const args of [
    ["--json", "resolve", missing],
    ["resolve", missing, "--json"],
  ]) {
    const result = await run(...args, "--explain", "name");
    expect(result).toMatchObject({ code: 2, stdout: "" });
    expect(result.stderr).toContain("--explain conflicts with --output-format or --json");
  }
  const wrongCommand = await run("check", missing, "--explain", "name");
  expect(wrongCommand.stderr).toContain("unknown option");
});

it("keeps execution, parse, reference, and strict selection failures on stderr", async () => {
  const cases: [string, string[], number, RegExp][] = [
    [missing, [], 2, /cannot read/],
    [await file("malformed.md", "---\nname: [\n---\n"), [], 1, /Flow sequence/],
    [await file("cycle.md", extendsFiles(minimal, "./cycle.md")), [], 1, /cycl/i],
    [await file("broken.md", extendsFiles(minimal, "./missing.md")), [], 1, /missing.md/],
    [await file("strict.md"), ["--profile", "ghost"], 1, /ghost/],
  ];
  const stateSoul = await file(
    "strict-state.md",
    await readFile("cts/fixtures/state/base_explicit/Soul.md", "utf8"),
  );
  cases.push([stateSoul, ["--state", "ghost"], 1, /ghost/]);
  for (const [soul, options, code, message] of cases) {
    const result = await explain(soul, "name", ...options);
    expect(result).toMatchObject({ code, stdout: "" });
    expect(result.stderr).toMatch(message);
    expect(result.stderr).not.toContain("winner");
  }
});

it("honors the production reference restriction", async () => {
  await mkdir(join(dir, "nested"));
  await file("shared.md");
  const soul = await file("nested/root.md", extendsFiles(minimal, "../shared.md"));
  const denied = await explain(soul, "name", "--restrict-refs");
  expect(denied).toMatchObject({ code: 1, stdout: "" });
  expect(denied.stderr).toContain("escapes the restricted base directory");
  expect(await explain(soul, "name", "--restrict-refs", dir)).toMatchObject({
    code: 0,
    stderr: "",
  });
});

it("gates a materialized configuration on the complete check report", async () => {
  // The default overlay repairs the field, but permissive resolution retains
  // the original document's schema error in its report.
  const soul = await file(
    "invalid.md",
    minimal
      .replace("warmth: 30", "warmth: 130")
      .replace("profile_overrides: {}", "profile_overrides: {default: {voice: {warmth: 30}}}"),
  );
  const options = ["--mode", "permissive"];
  const plain = await run("resolve", soul, ...options);
  expect(plain).toMatchObject({ code: 1, stdout: "" });
  expect(plain.stderr).toContain("voice.warmth");
  for (const path of ["name", "state.base"]) {
    const result = await explain(soul, path, ...options);
    expect(result.stdout).toBe("");
    expect(result).toEqual(plain);
  }
});

it.each(["--profile", "--state"])("shows applied fallback for %s", async (option) => {
  const soul = await file(
    "fallback.md",
    await readFile("cts/fixtures/state/base_explicit/Soul.md", "utf8"),
  );
  const result = await explain(soul, "voice.warmth", "--mode", "permissive", option, "ghost");
  expect(result).toMatchObject({ code: 0, stderr: "" });
  expect(result.stdout).toContain('profile "default"   state "warm"');
  expect(result.stdout).toContain("state.states.warm.voice.warmth  90  winner");
});

it("escapes file names, selected names, source keys and values", async () => {
  const name = "night.shift\nforged";
  const state = {
    base: name,
    states: { [name]: { extensions: { example: "hello\nforged\u2028end" } } },
  };
  const soul = await file(
    "my\nsoul.md",
    minimal.replace("extensions: {}", "state: " + JSON.stringify(state) + "\nextensions: {}"),
  );
  const result = await explain(soul, "extensions.example");
  expect(result).toMatchObject({ code: 0, stderr: "" });
  expect(result.stdout.split("\n")).toEqual([
    'field extensions.example   profile "default"   state ' + JSON.stringify(name),
    "state  " +
      JSON.stringify(soul) +
      "  state.states[" +
      JSON.stringify(name) +
      '].extensions.example  "hello\\nforged\\u2028end"  winner',
    'effective "hello\\nforged\\u2028end"',
    "",
  ]);
});

it("distinguishes reserved roots, mappings, lists and never-present own fields", async () => {
  const soul = await file("lookup.md", extension("{example: [null, 2], other: null}"));
  for (const path of [
    "state",
    "state.base",
    "profiles",
    "profiles.foo",
    "profile_overrides",
    "profile_overrides.default",
  ]) {
    expect(await explain(soul, path)).toEqual({
      code: 1,
      stdout: "",
      stderr: "unsupported reserved field: " + path + "\n",
    });
  }
  for (const [path, reason] of [
    ["voice", "mapping"],
    ["extensions.example.key", "list traversal"],
    ["voice.toString", "missing"],
    ["extensions.other.unknown", "missing"],
  ]) {
    const result = await explain(soul, path!);
    expect(result).toMatchObject({ code: 1, stdout: "" });
    expect(result.stderr).toContain(path);
    expect(result.stderr).toContain(reason);
  }
  for (const [path, value] of [
    ["example", "[null,2]"],
    ["other", "null"],
  ]) {
    const result = await explain(soul, "extensions." + path);
    expect(result).toMatchObject({ code: 0, stderr: "" });
    expect(result.stdout).toContain(value + "  winner\neffective " + value + "\n");
  }
});

it("shows the authored ancestor that erased the leaf and preserves history on restoration", async () => {
  const path = "extensions.example.value";
  const base = await file("before.md", extension("{example: {value: 55}}"));
  const block = await file("block.md", extension("{example: [2]}"));
  const refs = ["./before.md", "./block.md"];
  const root = await file("loss.md", extendsFiles(minimal, ...refs));
  const history = [
    "extends[0]  " + JSON.stringify(base) + "  extensions.example.value  55",
    "extends[1]  " + JSON.stringify(block) + "  extensions.example  [2]  removal",
  ].join("\n");
  const lost = await explain(root, path);
  expect(lost).toMatchObject({ code: 1, stdout: "" });
  expect(lost.stderr).toContain(history + "\nabsent; no winning leaf\n");
  const restored = await file(
    "restored.md",
    extendsFiles(extension("{example: {value: 20}}"), ...refs),
  );
  const result = await explain(restored, path);
  expect(result).toMatchObject({ code: 0, stderr: "" });
  expect(result.stdout).toContain(
    history + "\nlocal  " + JSON.stringify(restored) + "  " + path + "  20  winner\neffective 20\n",
  );
});

it.each([".inf", "-.inf", "[{nested: [.nan]}]"])(
  "rejects %s with its authored location",
  async (yaml) => {
    const soul = await file("nonfinite.md", extension("{example: " + yaml + "}"));
    expect(await explain(soul, "extensions.example")).toEqual({
      code: 1,
      stdout: "",
      stderr: "unsupported nonfinite value at " + JSON.stringify(soul) + "  extensions.example\n",
    });
  },
);

it("rejects superseded nonfinite values and nonfinite removal values", async () => {
  const before = await file("earlier.md", extension("{example: {value: .inf}}"));
  const superseded = await file(
    "supersede.md",
    extendsFiles(extension("{example: {value: null}}"), "./earlier.md"),
  );
  expect(await explain(superseded, "extensions.example.value")).toEqual({
    code: 1,
    stdout: "",
    stderr:
      "unsupported nonfinite value at " + JSON.stringify(before) + "  extensions.example.value\n",
  });
  await file("finite.md", extension("{example: {value: 1}}"));
  const blocker = await file(
    "ancestor.md",
    extendsFiles(extension("{example: [-.inf]}"), "./finite.md"),
  );
  expect(await explain(blocker, "extensions.example.value")).toEqual({
    code: 1,
    stdout: "",
    stderr: "unsupported nonfinite value at " + JSON.stringify(blocker) + "  extensions.example\n",
  });
});
