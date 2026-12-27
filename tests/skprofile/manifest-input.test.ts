/**
 * manifest-input.test.ts — #236 IC-01: the pure manifest input pre-check, the
 * error vocabulary and message templates, and the errno classifier.
 *
 * Every expected line is spelled out here (not built from the templates under
 * test), so a change to a contract string fails a test.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parse as parseYaml } from "yaml";

import {
  SK_PROFILE_PATH_FIELDS,
  SkProfileManifestInputError,
  SkProfilePathUnavailableError,
  SkProfileSchemaDigestError,
  classifyFsError,
  digestMismatchMessage,
  invalidFieldMessage,
  invalidRootMessage,
  unavailableMessage,
  type SkProfileFoundType,
  type SkProfileFsSite,
  type SkProfilePathField,
  type SkProfileUnavailableReason,
} from "../../src/adapters/spec-kitty-profile/input-errors.js";
import {
  checkSkProfileManifestInput,
  resolveSkProfileManifestPaths,
  type SkProfileManifest,
} from "../../src/adapters/spec-kitty-profile/manifest.js";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

const FIELDS: readonly SkProfilePathField[] = ["profilesDir", "schemaPath", "doctrineRoot"];

function goodManifest(): Record<string, unknown> {
  return {
    version: "1",
    profilesDir: "./profiles",
    schemaPath: "./schema.yaml",
    schemaSha: "abc",
    doctrineRoot: "./doctrine",
    cases: [{ id: "c1" }],
  };
}

function caught(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return undefined;
}

const VALUE_CASES: ReadonlyArray<{ word: SkProfileFoundType; make: (m: Record<string, unknown>, f: string) => void }> = [
  { word: "missing", make: (m, f) => void delete m[f] },
  { word: "null", make: (m, f) => void (m[f] = null) },
  { word: "number", make: (m, f) => void (m[f] = 7) },
  { word: "boolean", make: (m, f) => void (m[f] = false) },
  { word: "list", make: (m, f) => void (m[f] = ["a"]) },
  { word: "mapping", make: (m, f) => void (m[f] = { a: 1 }) },
  { word: "blank string", make: (m, f) => void (m[f] = "  \t ") },
];

describe("checkSkProfileManifestInput: field cases", () => {
  for (const field of FIELDS) {
    for (const { word, make } of VALUE_CASES) {
      it(`${field}: ${word}`, () => {
        const manifest = goodManifest();
        make(manifest, field);
        const error = caught(() => checkSkProfileManifestInput(manifest));
        expect(error).toBeInstanceOf(SkProfileManifestInputError);
        expect((error as SkProfileManifestInputError).field).toBe(field);
        expect((error as Error).message).toBe(
          `spec-kitty-profile manifest: field "${field}" must be a non-empty path string (found: ${word})`
        );
      });
    }
  }

  it("maps a bigint to number", () => {
    const manifest = goodManifest();
    manifest.doctrineRoot = 5n;
    expect((caught(() => checkSkProfileManifestInput(manifest)) as Error).message).toBe(
      'spec-kitty-profile manifest: field "doctrineRoot" must be a non-empty path string (found: number)'
    );
  });

  it("maps a non-plain object to mapping", () => {
    const manifest = goodManifest();
    manifest.doctrineRoot = new Date(0);
    expect((caught(() => checkSkProfileManifestInput(manifest)) as Error).message).toBe(
      'spec-kitty-profile manifest: field "doctrineRoot" must be a non-empty path string (found: mapping)'
    );
  });
});

describe("checkSkProfileManifestInput: root cases", () => {
  const roots: ReadonlyArray<[string, unknown, string]> = [
    ["null", null, "empty or null document"],
    ["undefined", undefined, "empty or null document"],
    ["number", 3, "number"],
    ["boolean", true, "boolean"],
    ["string", "text", "string"],
    ["list", [goodManifest()], "list"],
  ];
  for (const [label, value, word] of roots) {
    it(`root ${label}`, () => {
      const error = caught(() => checkSkProfileManifestInput(value));
      expect(error).toBeInstanceOf(SkProfileManifestInputError);
      expect((error as SkProfileManifestInputError).field).toBe("(root)");
      expect((error as Error).message).toBe(
        `spec-kitty-profile manifest: the manifest root must be a mapping (found: ${word})`
      );
    });
  }
});

describe("checkSkProfileManifestInput: ordering", () => {
  it("names profilesDir when profilesDir is null and doctrineRoot is missing", () => {
    const manifest = goodManifest();
    manifest.profilesDir = null;
    delete manifest.doctrineRoot;
    const error = caught(() => checkSkProfileManifestInput(manifest)) as SkProfileManifestInputError;
    expect(error.field).toBe("profilesDir");
    expect(error.message).toBe(
      'spec-kitty-profile manifest: field "profilesDir" must be a non-empty path string (found: null)'
    );
  });

  it("reports the root before any bad field", () => {
    const error = caught(() => checkSkProfileManifestInput([{ profilesDir: null }])) as SkProfileManifestInputError;
    expect(error.field).toBe("(root)");
    expect(error.message).toBe(
      "spec-kitty-profile manifest: the manifest root must be a mapping (found: list)"
    );
  });

  it("names profilesDir first when all three fields are bad", () => {
    const error = caught(() =>
      checkSkProfileManifestInput({ profilesDir: 1, schemaPath: null, doctrineRoot: [] })
    ) as SkProfileManifestInputError;
    expect(error.field).toBe("profilesDir");
  });

  it("names schemaPath before doctrineRoot", () => {
    const manifest = goodManifest();
    manifest.schemaPath = "";
    manifest.doctrineRoot = null;
    expect((caught(() => checkSkProfileManifestInput(manifest)) as SkProfileManifestInputError).field).toBe(
      "schemaPath"
    );
  });
});

describe("checkSkProfileManifestInput: pass cases", () => {
  it("returns a value with leading space untrimmed", () => {
    const manifest = goodManifest();
    manifest.doctrineRoot = " ./doctrine";
    const out = checkSkProfileManifestInput(manifest);
    expect(out).toBe(manifest);
    expect(out.doctrineRoot).toBe(" ./doctrine");
  });

  it("accepts an absolute string", () => {
    const manifest = goodManifest();
    manifest.doctrineRoot = process.platform === "win32" ? "C:\\doctrine" : "/doctrine";
    expect(checkSkProfileManifestInput(manifest)).toBe(manifest);
  });

  it("accepts the shipped example manifest and returns the same object", () => {
    const parsed: unknown = parseYaml(
      readFileSync(join(repoRoot, "examples", "skprofile", "manifest.yaml"), "utf8")
    );
    expect(checkSkProfileManifestInput(parsed)).toBe(parsed);
  });

  it("rejects a manifest holding only the three paths at schemaSha", () => {
    const manifest = { profilesDir: "p", schemaPath: "s", doctrineRoot: "d" };
    const error = caught(() => checkSkProfileManifestInput(manifest)) as SkProfileManifestInputError;
    expect(error).toBeInstanceOf(SkProfileManifestInputError);
    expect(error.field).toBe("schemaSha");
    expect(error.message).toBe(
      'spec-kitty-profile manifest: field "schemaSha" must be a non-blank string (found: missing)'
    );
  });
});

describe("checkSkProfileManifestInput: no value echo", () => {
  it("does not echo a number", () => {
    const manifest = goodManifest();
    manifest.doctrineRoot = 4242424;
    expect((caught(() => checkSkProfileManifestInput(manifest)) as Error).message).not.toContain("4242424");
  });

  it("does not echo a mapping's contents", () => {
    const manifest = goodManifest();
    manifest.doctrineRoot = { secret: "zzz-sentinel" };
    const message = (caught(() => checkSkProfileManifestInput(manifest)) as Error).message;
    expect(message).not.toContain("zzz-sentinel");
    expect(message).not.toContain("secret");
  });
});

describe("field order equals the resolver order", () => {
  it("SK_PROFILE_PATH_FIELDS is the order resolveSkProfileManifestPaths reads the fields", () => {
    const raw: Record<string, unknown> = {};
    raw.doctrineRoot = "./d";
    raw.schemaPath = "./s";
    raw.profilesDir = "./p";
    raw.version = 1;
    const seen: string[] = [];
    const proxy = new Proxy(raw, {
      get(target, key, receiver) {
        seen.push(String(key));
        return Reflect.get(target, key, receiver);
      },
    });
    resolveSkProfileManifestPaths(proxy as unknown as SkProfileManifest, join("base", "dir"));
    const relevant = seen.filter((k) => (FIELDS as readonly string[]).includes(k));
    expect(relevant.slice(-3)).toEqual([...SK_PROFILE_PATH_FIELDS]);
    expect([...SK_PROFILE_PATH_FIELDS]).toEqual(["profilesDir", "schemaPath", "doctrineRoot"]);
  });
});

describe("message templates", () => {
  it("invalidRootMessage", () => {
    expect(invalidRootMessage("empty or null document")).toBe(
      "spec-kitty-profile manifest: the manifest root must be a mapping (found: empty or null document)"
    );
  });

  it("invalidFieldMessage", () => {
    expect(invalidFieldMessage("doctrineRoot", "missing")).toBe(
      'spec-kitty-profile manifest: field "doctrineRoot" must be a non-empty path string (found: missing)'
    );
  });

  const reasonText: Record<SkProfileUnavailableReason, string> = {
    absent: "does not exist",
    "not-a-directory": "is not a directory",
    "is-a-directory": "is a directory, not a file",
    unreadable: "cannot be read",
  };
  for (const field of FIELDS) {
    for (const reason of Object.keys(reasonText) as SkProfileUnavailableReason[]) {
      it(`unavailableMessage ${field} ${reason}`, () => {
        expect(unavailableMessage(field, reason)).toBe(
          `spec-kitty-profile manifest: field "${field}" path is unavailable: ${reasonText[reason]}`
        );
        expect(unavailableMessage(field, reason, '"./nope"')).toBe(
          `spec-kitty-profile manifest: field "${field}" path "./nope" is unavailable: ${reasonText[reason]}`
        );
      });
    }
  }

  const digest = "a".repeat(64);
  const sha = "ebfbaddd653789417f89b040320ccfe452f15424";
  it("digestMismatchMessage without shown has no prefix", () => {
    expect(digestMismatchMessage(digest, sha)).toBe(
      `schema digest mismatch: SHA-256 ${digest} is not trusted for ${sha}`
    );
  });

  it("digestMismatchMessage with shown has the run-failed prefix", () => {
    expect(digestMismatchMessage(digest, sha, '"./agent-profile.schema.yaml"')).toBe(
      `spec-kitty-profile adapter run failed: schema digest mismatch at "./agent-profile.schema.yaml": SHA-256 ${digest} is not trusted for ${sha}`
    );
  });
});

describe("error classes", () => {
  it("SkProfileManifestInputError carries field and message", () => {
    const error = new SkProfileManifestInputError("(root)", "m");
    expect(error).toBeInstanceOf(Error);
    expect(error.field).toBe("(root)");
    expect(error.message).toBe("m");
  });

  it("SkProfilePathUnavailableError renders the pathless default message and keeps the cause", () => {
    const native = Object.assign(new Error("ENOENT: no such file, open '/secret/place'"), { code: "ENOENT" });
    const error = new SkProfilePathUnavailableError("doctrineRoot", "absent", { cause: native });
    expect(error.field).toBe("doctrineRoot");
    expect(error.reason).toBe("absent");
    expect(error.cause).toBe(native);
    expect(error.message).toBe(
      'spec-kitty-profile manifest: field "doctrineRoot" path is unavailable: does not exist'
    );
    expect(error.message).not.toContain("secret");
  });

  it("SkProfilePathUnavailableError works without options", () => {
    const error = new SkProfilePathUnavailableError("profilesDir", "not-a-directory");
    expect(error.cause).toBeUndefined();
    expect(error.message).toBe(
      'spec-kitty-profile manifest: field "profilesDir" path is unavailable: is not a directory'
    );
  });

  it("SkProfileSchemaDigestError fixes the field and renders the pathless message", () => {
    const native = new Error("x");
    const error = new SkProfileSchemaDigestError("d".repeat(64), "sha1", { cause: native });
    expect(error.field).toBe("schemaPath");
    expect(error.digest).toBe("d".repeat(64));
    expect(error.schemaSha).toBe("sha1");
    expect(error.cause).toBe(native);
    expect(error.message).toBe(`schema digest mismatch: SHA-256 ${"d".repeat(64)} is not trusted for sha1`);
  });
});

describe("classifyFsError", () => {
  const withCode = (code: string): Error => Object.assign(new Error(code), { code });
  const table: ReadonlyArray<[string, unknown, Record<SkProfileFsSite, SkProfileUnavailableReason>]> = [
    ["ENOENT", withCode("ENOENT"), { file: "absent", "dir-list": "absent", "root-stat": "absent" }],
    ["ENOTDIR", withCode("ENOTDIR"), { file: "absent", "dir-list": "not-a-directory", "root-stat": "absent" }],
    ["EISDIR", withCode("EISDIR"), { file: "is-a-directory", "dir-list": "unreadable", "root-stat": "unreadable" }],
    ["EACCES", withCode("EACCES"), { file: "unreadable", "dir-list": "unreadable", "root-stat": "unreadable" }],
    ["EPERM", withCode("EPERM"), { file: "unreadable", "dir-list": "unreadable", "root-stat": "unreadable" }],
    [
      "ERR_INVALID_ARG_VALUE",
      withCode("ERR_INVALID_ARG_VALUE"),
      { file: "unreadable", "dir-list": "unreadable", "root-stat": "unreadable" },
    ],
    ["no code", new Error("plain"), { file: "unreadable", "dir-list": "unreadable", "root-stat": "unreadable" }],
    ["non-Error string", "ENOENT", { file: "unreadable", "dir-list": "unreadable", "root-stat": "unreadable" }],
    ["null", null, { file: "unreadable", "dir-list": "unreadable", "root-stat": "unreadable" }],
    ["undefined", undefined, { file: "unreadable", "dir-list": "unreadable", "root-stat": "unreadable" }],
  ];
  for (const [label, error, expected] of table) {
    for (const site of ["file", "dir-list", "root-stat"] as const) {
      it(`${label} at ${site} is ${expected[site]}`, () => {
        expect(classifyFsError(error, site)).toBe(expected[site]);
      });
    }
  }

  it("reads .code from a plain object too", () => {
    expect(classifyFsError({ code: "ENOENT" }, "file")).toBe("absent");
  });
});

// ─── #241: the full shape check ─────────────────────────────────────────────

const P = "spec-kitty-profile manifest:";

function inputError(manifest: unknown): SkProfileManifestInputError {
  const error = caught(() => checkSkProfileManifestInput(manifest));
  expect(error).toBeInstanceOf(SkProfileManifestInputError);
  return error as SkProfileManifestInputError;
}

function expectLine(patch: Record<string, unknown>, field: string, line: string): void {
  const error = inputError({ ...goodManifest(), ...patch });
  expect(error.field).toBe(field);
  expect(error.message).toBe(`${P} ${line}`);
}

const WRONG_STRINGS: ReadonlyArray<[unknown, string]> = [
  [null, "null"],
  [7, "number"],
  [5n, "number"],
  [false, "boolean"],
  [["a"], "list"],
  [{ a: 1 }, "mapping"],
  ["", "blank string"],
  [" \t ", "blank string"],
];

describe("checkSkProfileManifestInput: schemaSha (L3)", () => {
  it.each([[undefined, "missing"], ...WRONG_STRINGS] as ReadonlyArray<[unknown, string]>)("%s", (value, word) => {
    expectLine({ schemaSha: value }, "schemaSha", `field "schemaSha" must be a non-blank string (found: ${word})`);
  });
});

describe("checkSkProfileManifestInput: cases (L4)", () => {
  it.each([
    [undefined, "missing"],
    [null, "null"],
    [3, "number"],
    [true, "boolean"],
    ["abc", "string"],
    ["", "string"],
    [{ id: "c1" }, "mapping"],
    [[], "empty list"],
  ] as ReadonlyArray<[unknown, string]>)("%s", (value, word) => {
    expectLine({ cases: value }, "cases", `field "cases" must be a non-empty list (found: ${word})`);
  });
});

describe("checkSkProfileManifestInput: case entries (L5)", () => {
  it.each([
    [null, "null"],
    [1, "number"],
    [true, "boolean"],
    ["abc", "string"],
    [["a"], "list"],
  ] as ReadonlyArray<[unknown, string]>)("L5a entry %s", (value, word) => {
    expectLine({ cases: [value] }, "cases[0]", `field "cases[0]" must be a mapping (found: ${word})`);
  });

  it.each([[undefined, "missing"], ...WRONG_STRINGS] as ReadonlyArray<[unknown, string]>)("L5b id %s", (value, word) => {
    expectLine(
      { cases: [{ id: "ok" }, { id: value }] },
      "cases[1].id",
      `field "cases[1].id" must be a non-blank string (found: ${word})`
    );
  });

  it("L5b an empty mapping entry lacks id", () => {
    expectLine({ cases: [{}] }, "cases[0].id", 'field "cases[0].id" must be a non-blank string (found: missing)');
  });

  it.each(WRONG_STRINGS)("L5c profileId %s", (value, word) => {
    expectLine(
      { cases: [{ id: "a", profileId: value }] },
      "cases[0].profileId",
      `field "cases[0].profileId" must be a non-blank string (found: ${word})`
    );
  });
});

describe("checkSkProfileManifestInput: optional path fields (L6)", () => {
  for (const field of ["activationConfigPath", "projectionManifestPath"] as const) {
    it.each(WRONG_STRINGS)(`${field} %s`, (value, word) => {
      expectLine({ [field]: value }, field, `field "${field}" must be a non-empty path string (found: ${word})`);
    });
  }
});

describe("checkSkProfileManifestInput: FR-009 order", () => {
  const both = { activationConfigPath: 1, projectionManifestPath: 2 };
  it.each([
    ["schemaSha before cases", { schemaSha: 1, cases: [] }, "schemaSha"],
    ["cases[0] before activationConfigPath", { cases: ["x"], ...both }, "cases[0]"],
    ["cases[0] before cases[1]", { cases: ["x", "y"] }, "cases[0]"],
    ["id before profileId", { cases: [{ id: 1, profileId: 2 }] }, "cases[0].id"],
    ["earlier profileId before later id", { cases: [{ id: "a", profileId: 2 }, { id: 3 }] }, "cases[0].profileId"],
    ["activationConfigPath before projectionManifestPath", both, "activationConfigPath"],
    ["a required path still wins", { doctrineRoot: null, schemaSha: 1, cases: [], ...both }, "doctrineRoot"],
  ] as ReadonlyArray<[string, Record<string, unknown>, string]>)("%s", (_label, patch, field) => {
    expect(inputError({ ...goodManifest(), ...patch }).field).toBe(field);
  });
});

describe("checkSkProfileManifestInput: #241 no value echo", () => {
  it.each([
    ["schemaSha", { schemaSha: { secret: "zzz-sentinel" } }],
    ["cases", { cases: "zzz-sentinel" }],
    ["cases entry", { cases: ["zzz-sentinel"] }],
    ["case id", { cases: [{ id: ["zzz-sentinel"] }] }],
    ["case profileId", { cases: [{ id: "a", profileId: { "zzz-sentinel": 1 } }] }],
    ["activationConfigPath", { activationConfigPath: ["zzz-sentinel"] }],
  ] as ReadonlyArray<[string, Record<string, unknown>]>)("%s", (_label, patch) => {
    expect(inputError({ ...goodManifest(), ...patch }).message).not.toContain("zzz-sentinel");
  });
});

describe("checkSkProfileManifestInput: #241 accepted manifests", () => {
  it("accepts extra keys, an omitted or undefined optional field and any version", () => {
    const manifest = {
      ...goodManifest(),
      version: 7,
      extra: null,
      activationConfigPath: undefined,
      cases: [{ id: "a", note: 1, profileId: undefined }, { id: "b", profileId: "p" }],
    };
    expect(checkSkProfileManifestInput(manifest)).toBe(manifest);
  });

  it("accepts the shipped example manifest raw and after resolveSkProfileManifestPaths", () => {
    const exampleDir = join(repoRoot, "examples", "skprofile");
    const parsed: unknown = parseYaml(readFileSync(join(exampleDir, "manifest.yaml"), "utf8"));
    const resolved = resolveSkProfileManifestPaths(checkSkProfileManifestInput(parsed), exampleDir);
    expect(checkSkProfileManifestInput(resolved)).toBe(resolved);
  });

  it("accepts a resolved manifest that omits both optional fields (PD-2)", () => {
    const resolved = resolveSkProfileManifestPaths(checkSkProfileManifestInput(goodManifest()), join("base", "dir"));
    expect(Object.hasOwn(resolved, "activationConfigPath")).toBe(true);
    expect(checkSkProfileManifestInput(resolved)).toBe(resolved);
  });
});
