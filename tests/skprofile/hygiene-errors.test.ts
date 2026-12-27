/**
 * hygiene-errors.test.ts — #241 T002: the error vocabulary, display helpers and
 * message templates of `input-errors.ts`.
 *
 * Every expected line is spelled out here (contracts/diagnostics.md L1-L16 and
 * §2), never built from the templates under test.
 */

import { describe, expect, it } from "vitest";
import { parse as parseYaml } from "yaml";

import {
  SK_PROFILE_PATH_FIELDS,
  SkProfileFileParseError,
  SkProfileManifestFileError,
  SkProfileManifestInputError,
  SkProfileManifestValueError,
  SkProfileNoProfilesError,
  SkProfilePathUnavailableError,
  SkProfileSchemaDigestError,
  cleanControlRuns,
  defaultDisplayPath,
  digestMismatchMessage,
  echoManifestValue,
  failureToken,
  fileParseMessage,
  invalidFieldMessage,
  invalidRootMessage,
  invalidValueMessage,
  isAbsoluteManifestValue,
  manifestFileMessage,
  manifestValueMessage,
  noProfilesMessage,
  parseProblem,
  positionText,
  profileFileLabel,
  profileReadProblem,
  runFailedMessage,
  unavailableMessage,
  yamlErrorPosition,
  type SkProfileCasesFoundType,
  type SkProfileEntryFoundType,
  type SkProfileFoundType,
  type SkProfileRootType,
  type SkProfileUnavailableReason,
} from "../../src/adapters/spec-kitty-profile/input-errors.js";

const P = "spec-kitty-profile manifest:";

const REASONS: ReadonlyArray<[SkProfileUnavailableReason, string]> = [
  ["absent", "does not exist"],
  ["not-a-directory", "is not a directory"],
  ["is-a-directory", "is a directory, not a file"],
  ["unreadable", "cannot be read"],
];

describe("isAbsoluteManifestValue", () => {
  it.each(["/srv/x", "C:\\x", "c:/x", "\\\\srv\\share\\x"])("%j is absolute", (value) => {
    expect(isAbsoluteManifestValue(value)).toBe(true);
  });
  it.each(["//x", "./x", "x", "a\nb", "", "C:", "\\x", " /srv/x"])("%j is not absolute", (value) => {
    expect(isAbsoluteManifestValue(value)).toBe(false);
  });
});

describe("cleanControlRuns", () => {
  it("turns each C0/C1 run into one space", () => {
    expect(cleanControlRuns("a\nb")).toBe("a b");
    expect(cleanControlRuns("a\r\n\u0007b\u0085c\u007f")).toBe("a b c ");
    expect(cleanControlRuns("./x")).toBe("./x");
  });
});

describe("display of path values", () => {
  it.each([
    ["C:\\x", '"[absolute path]"', "[absolute path]"],
    ["\\\\srv\\share\\x", '"[absolute path]"', "[absolute path]"],
    ["/srv/x", '"[absolute path]"', "[absolute path]"],
    ["//x", '"//x"', "//x"],
    ["a\nb", '"a b"', "a b"],
    ["./x", '"./x"', "./x"],
  ])("%j: default %j, echo %j", (value, shown, echo) => {
    expect(defaultDisplayPath(value)).toBe(shown);
    expect(echoManifestValue(value)).toBe(echo);
  });

  it("profileFileLabel folds an absolute dir and cleans the name", () => {
    const never = (): string => {
      throw new Error("display must not be called");
    };
    expect(profileFileLabel("/srv/x", "a\nb.agent.yaml", never)).toBe('"[absolute path]/a b.agent.yaml"');
    expect(profileFileLabel("C:\\x", "z.agent.yaml", never)).toBe('"[absolute path]/z.agent.yaml"');
  });

  it("profileFileLabel joins a relative dir as written and passes it to display", () => {
    expect(profileFileLabel("./profiles/", "a.agent.yaml", (v) => `<${v}>`)).toBe("<./profiles//a.agent.yaml>");
    expect(profileFileLabel("./profiles", "a.agent.yaml", defaultDisplayPath)).toBe('"./profiles/a.agent.yaml"');
  });
});

describe("YAML position", () => {
  it("reads linePos[0] of a real yaml parse error", () => {
    let caught: unknown;
    try {
      parseYaml("a: 1\nb: [\n", { logLevel: "error" });
    } catch (error) {
      caught = error;
    }
    const position = yamlErrorPosition(caught);
    expect(position).toBeDefined();
    expect(position).toEqual({
      line: (caught as { linePos: Array<{ line: number }> }).linePos[0]!.line,
      column: (caught as { linePos: Array<{ col: number }> }).linePos[0]!.col,
    });
  });

  it("is duck-typed and ignores anything without a numeric linePos[0]", () => {
    expect(yamlErrorPosition({ linePos: [{ line: 2, col: 1 }, { line: 9, col: 9 }] })).toEqual({ line: 2, column: 1 });
    for (const value of [undefined, null, "x", 3, {}, { linePos: [] }, { linePos: [{ line: "2", col: 1 }] }, new ReferenceError("x")]) {
      expect(yamlErrorPosition(value)).toBeUndefined();
    }
  });

  it("positionText", () => {
    expect(positionText({ line: 2, column: 1 })).toBe(" (line 2, column 1)");
    expect(positionText(undefined)).toBe("");
    expect(positionText()).toBe("");
  });
});

describe("L1-L2 root and required path templates", () => {
  it.each(["empty or null document", "number", "boolean", "string", "list"] satisfies SkProfileRootType[])(
    "L1 %s",
    (word) => {
      expect(invalidRootMessage(word)).toBe(`${P} the manifest root must be a mapping (found: ${word})`);
    }
  );

  const found: readonly SkProfileFoundType[] = [
    "missing",
    "null",
    "number",
    "boolean",
    "list",
    "mapping",
    "blank string",
  ];
  for (const field of ["profilesDir", "schemaPath", "doctrineRoot", "activationConfigPath", "projectionManifestPath"] as const) {
    it.each(found)(`L2/L6 ${field} %s`, (word) => {
      expect(invalidFieldMessage(field, word)).toBe(
        `${P} field "${field}" must be a non-empty path string (found: ${word})`
      );
    });
  }

  it("keeps the three required fields as the required-field list", () => {
    expect([...SK_PROFILE_PATH_FIELDS]).toEqual(["profilesDir", "schemaPath", "doctrineRoot"]);
  });
});

describe("L3-L5 value templates", () => {
  const found: readonly SkProfileFoundType[] = [
    "missing",
    "null",
    "number",
    "boolean",
    "list",
    "mapping",
    "blank string",
  ];
  it.each(found)("L3 schemaSha %s", (word) => {
    expect(invalidValueMessage("schemaSha", word)).toBe(
      `${P} field "schemaSha" must be a non-blank string (found: ${word})`
    );
  });
  it.each([
    "missing",
    "null",
    "number",
    "boolean",
    "string",
    "mapping",
    "empty list",
  ] satisfies SkProfileCasesFoundType[])("L4 cases %s", (word) => {
    expect(invalidValueMessage("cases", word)).toBe(`${P} field "cases" must be a non-empty list (found: ${word})`);
  });
  it.each(["null", "number", "boolean", "string", "list"] satisfies SkProfileEntryFoundType[])("L5a entry %s", (word) => {
    expect(invalidValueMessage("cases[0]", word)).toBe(`${P} field "cases[0]" must be a mapping (found: ${word})`);
  });
  it.each(found)("L5b/L5c id and profileId %s", (word) => {
    expect(invalidValueMessage("cases[1].id", word)).toBe(
      `${P} field "cases[1].id" must be a non-blank string (found: ${word})`
    );
    expect(invalidValueMessage("cases[12].profileId", word)).toBe(
      `${P} field "cases[12].profileId" must be a non-blank string (found: ${word})`
    );
  });
});

describe("L7 unavailable and L9 digest", () => {
  for (const field of ["profilesDir", "activationConfigPath", "projectionManifestPath"] as const) {
    it.each(REASONS)(`L7 ${field} %s`, (reason, text) => {
      expect(unavailableMessage(field, reason)).toBe(`${P} field "${field}" path is unavailable: ${text}`);
      expect(unavailableMessage(field, reason, '"./nope.json"')).toBe(
        `${P} field "${field}" path "./nope.json" is unavailable: ${text}`
      );
    });
  }
  it("L9 is unchanged", () => {
    const digest = "a".repeat(64);
    expect(digestMismatchMessage(digest, "abc")).toBe(`schema digest mismatch: SHA-256 ${digest} is not trusted for abc`);
    expect(digestMismatchMessage(digest, "abc", '"./s"')).toBe(
      `spec-kitty-profile adapter run failed: schema digest mismatch at "./s": SHA-256 ${digest} is not trusted for abc`
    );
  });
});

describe("L8 file parse", () => {
  it("shows the path and, for YAML, the position", () => {
    expect(fileParseMessage("activationConfigPath", "YAML", { line: 2, column: 1 }, '"./act.yaml"')).toBe(
      `${P} field "activationConfigPath" path "./act.yaml" could not be parsed as YAML (line 2, column 1)`
    );
    expect(fileParseMessage("activationConfigPath", "YAML", undefined, '"./act.yaml"')).toBe(
      `${P} field "activationConfigPath" path "./act.yaml" could not be parsed as YAML`
    );
    expect(fileParseMessage("activationConfigPath", "YAML")).toBe(
      `${P} field "activationConfigPath" path could not be parsed as YAML`
    );
  });
  it("never adds a position for JSON", () => {
    expect(fileParseMessage("projectionManifestPath", "JSON", { line: 2, column: 1 }, '"./p.json"')).toBe(
      `${P} field "projectionManifestPath" path "./p.json" could not be parsed as JSON`
    );
    expect(fileParseMessage("projectionManifestPath", "JSON")).toBe(
      `${P} field "projectionManifestPath" path could not be parsed as JSON`
    );
  });
});

describe("L10-L11 manifest file", () => {
  it.each(REASONS)("L10 %s", (reason, text) => {
    expect(manifestFileMessage({ kind: "unavailable", reason }, '"nope.yaml"')).toBe(
      `cannot read spec-kitty-profile manifest: path "nope.yaml" is unavailable: ${text}`
    );
    expect(manifestFileMessage({ kind: "unavailable", reason })).toBe(`${P} the manifest path is unavailable: ${text}`);
  });
  it("L11", () => {
    expect(manifestFileMessage({ kind: "parse", position: { line: 2, column: 1 } }, '"[absolute path]"')).toBe(
      'cannot read spec-kitty-profile manifest: path "[absolute path]" could not be parsed as YAML (line 2, column 1)'
    );
    expect(manifestFileMessage({ kind: "parse" }, '"m.yaml"')).toBe(
      'cannot read spec-kitty-profile manifest: path "m.yaml" could not be parsed as YAML'
    );
    expect(manifestFileMessage({ kind: "parse", position: { line: 3, column: 4 } })).toBe(
      `${P} the manifest could not be parsed as YAML (line 3, column 4)`
    );
    expect(manifestFileMessage({ kind: "parse" })).toBe(`${P} the manifest could not be parsed as YAML`);
  });
});

describe("L12 no profiles", () => {
  it("with and without the shown path", () => {
    expect(noProfilesMessage('"./empty"')).toBe(
      `${P} field "profilesDir" path "./empty" directly contains no *.agent.yaml profile`
    );
    expect(noProfilesMessage()).toBe(`${P} field "profilesDir" path directly contains no *.agent.yaml profile`);
  });
});

describe("L13-L15 kept wordings", () => {
  const RUN = "spec-kitty-profile adapter run failed: ";
  it("defaults are today's exact text with raw values", () => {
    expect(manifestValueMessage("unknown-schema-sha", ["/srv/x\n"])).toBe(
      "unknown schemaSha: /srv/x\n; use a supported upstream commit"
    );
    expect(manifestValueMessage("duplicate-case-id", ["a"])).toBe(`${P} duplicate case.id "a"`);
    expect(manifestValueMessage("unknown-profile-id", ["a", "ghost"])).toBe(
      `${P} case "a" references unknown profileId "ghost"`
    );
  });
  it("with an echo, adds the run-failed prefix and echoes each value", () => {
    expect(manifestValueMessage("unknown-schema-sha", ["/srv/x"], echoManifestValue)).toBe(
      `${RUN}unknown schemaSha: [absolute path]; use a supported upstream commit`
    );
    expect(manifestValueMessage("duplicate-case-id", ["a\nb"], echoManifestValue)).toBe(
      `${RUN}${P} duplicate case.id "a b"`
    );
    expect(manifestValueMessage("unknown-profile-id", ["C:\\x", "ghost"], echoManifestValue)).toBe(
      `${RUN}${P} case "[absolute path]" references unknown profileId "ghost"`
    );
  });
});

describe("F2/F3 problem texts", () => {
  it.each(REASONS)("profileReadProblem %s", (reason, text) => {
    expect(profileReadProblem(reason)).toBe(`is unavailable: ${text}`);
  });
  it("parseProblem", () => {
    expect(parseProblem({ line: 2, column: 1 })).toBe("could not be parsed as YAML (line 2, column 1)");
    expect(parseProblem()).toBe("could not be parsed as YAML");
  });
});

describe("L16 fallback", () => {
  it("runFailedMessage", () => {
    expect(runFailedMessage()).toBe("spec-kitty-profile adapter run failed");
    expect(runFailedMessage(undefined)).toBe("spec-kitty-profile adapter run failed");
    expect(runFailedMessage("EISDIR")).toBe("spec-kitty-profile adapter run failed (EISDIR)");
  });
  it.each([
    ["errno code", Object.assign(new Error("m /srv/x"), { code: "EISDIR" }), "EISDIR"],
    ["errno code wins over name", Object.assign(new TypeError("m"), { code: "ENOENT" }), "ENOENT"],
    ["class name", new TypeError("m /srv/x"), "TypeError"],
    ["node ERR_ code with Error name", Object.assign(new Error("m"), { code: "ERR_INVALID_ARG_VALUE" }), undefined],
    ["node ERR_ code falls back to the class name", Object.assign(new TypeError("m"), { code: "ERR_INVALID_ARG_VALUE" }), "TypeError"],
    ["plain Error", new Error("TypeError"), undefined],
    ["name with other characters", Object.assign(new Error("m"), { name: "/srv/x Error" }), undefined],
    ["name not ending in Error", Object.assign(new Error("m"), { name: "Failure" }), undefined],
    ["non-string code", { code: 7 }, undefined],
    ["string thrown", "EISDIR", undefined],
    ["null", null, undefined],
    ["undefined", undefined, undefined],
  ] as ReadonlyArray<[string, unknown, string | undefined]>)("failureToken: %s", (_label, error, token) => {
    expect(failureToken(error)).toBe(token);
  });
});

describe("error classes: library defaults carry no path and keep the cause", () => {
  const cause = new Error("native /srv/x");

  it("SkProfileManifestInputError accepts the widened field", () => {
    const error = new SkProfileManifestInputError("cases[0].id", "m");
    expect(error.field).toBe("cases[0].id");
    expect(error.name).toBe("SkProfileManifestInputError");
  });

  it("SkProfilePathUnavailableError on an optional field", () => {
    const error = new SkProfilePathUnavailableError("projectionManifestPath", "absent", { cause });
    expect(error.message).toBe(`${P} field "projectionManifestPath" path is unavailable: does not exist`);
    expect(error.cause).toBe(cause);
  });

  it("SkProfileSchemaDigestError is unchanged", () => {
    expect(new SkProfileSchemaDigestError("d", "s").message).toBe("schema digest mismatch: SHA-256 d is not trusted for s");
  });

  it("SkProfileFileParseError", () => {
    const error = new SkProfileFileParseError("activationConfigPath", "YAML", { line: 2, column: 1 }, { cause });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("SkProfileFileParseError");
    expect(error.field).toBe("activationConfigPath");
    expect(error.format).toBe("YAML");
    expect(error.position).toEqual({ line: 2, column: 1 });
    expect(error.cause).toBe(cause);
    expect(error.message).toBe(
      `${P} field "activationConfigPath" path could not be parsed as YAML (line 2, column 1)`
    );
    expect(new SkProfileFileParseError("projectionManifestPath", "JSON").message).toBe(
      `${P} field "projectionManifestPath" path could not be parsed as JSON`
    );
  });

  it("SkProfileManifestFileError", () => {
    const error = new SkProfileManifestFileError({ kind: "unavailable", reason: "absent" }, { cause });
    expect(error.name).toBe("SkProfileManifestFileError");
    expect(error.problem).toEqual({ kind: "unavailable", reason: "absent" });
    expect(error.cause).toBe(cause);
    expect(error.message).toBe(`${P} the manifest path is unavailable: does not exist`);
    expect(new SkProfileManifestFileError({ kind: "parse", position: { line: 1, column: 2 } }).message).toBe(
      `${P} the manifest could not be parsed as YAML (line 1, column 2)`
    );
  });

  it("SkProfileManifestValueError keeps today's text", () => {
    const error = new SkProfileManifestValueError("unknown-profile-id", ["a", "ghost"], { cause });
    expect(error.name).toBe("SkProfileManifestValueError");
    expect(error.kind).toBe("unknown-profile-id");
    expect(error.values).toEqual(["a", "ghost"]);
    expect(error.cause).toBe(cause);
    expect(error.message).toBe(`${P} case "a" references unknown profileId "ghost"`);
  });

  it("SkProfileNoProfilesError", () => {
    const error = new SkProfileNoProfilesError({ cause });
    expect(error.name).toBe("SkProfileNoProfilesError");
    expect(error.field).toBe("profilesDir");
    expect(error.cause).toBe(cause);
    expect(error.message).toBe(`${P} field "profilesDir" path directly contains no *.agent.yaml profile`);
  });
});
