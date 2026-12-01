import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parse as parseYaml } from "yaml";
import AjvModule from "ajv";
import Ajv2020Module from "ajv/dist/2020.js";

import { checkSchemaConformance, prepareProfileSchema, schemaNormativeSource } from "../../src/adapters/spec-kitty-profile/schema.js";
import { err, warn } from "../../src/adapters/spec-kitty-profile/findings.js";

const tmpDirs: string[] = [];

async function makeTmpDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "skprofile-schema-test-"));
  tmpDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tmpDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

/**
 * A minimal draft-2020-12 JSON Schema with a `$defs`/`$ref` pair — the
 * concrete regression case that distinguishes Ajv2020 from plain
 * (draft-07) Ajv (research.md R4).
 */
function draft202012SchemaWithDefs(): Record<string, unknown> {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    additionalProperties: false,
    required: ["profile-id", "name"],
    properties: {
      "profile-id": { type: "string", pattern: "^[a-z][a-z0-9-]*$" },
      name: { $ref: "#/$defs/nonEmptyString" },
    },
    $defs: {
      nonEmptyString: { type: "string", minLength: 1 },
    },
  };
}

const launch = "ebfbaddd653789417f89b040320ccfe452f15424";
const historic = "c425bc188995b5b9a04bece05b511ba81896ce7f";
const fixture = new URL("../../fixtures/skprofile/agent-profile.schema.yaml", import.meta.url);
const example = new URL("../../examples/skprofile/agent-profile.schema.yaml", import.meta.url);
const cleanProfile = new URL("../../fixtures/skprofile/clean/architect.agent.yaml", import.meta.url);

describe("schemaNormativeSource", () => {
  it("builds a GitHub blob URL from the compile-time upstream path + the manifest-supplied schemaSha", () => {
    const normative = schemaNormativeSource("abc1234def5678");
    expect(normative).toBe(
      "https://github.com/Priivacy-ai/spec-kitty/blob/abc1234def5678/src/doctrine/schemas/agent-profile.schema.yaml"
    );
    // Never a literal `@<SHA>` path segment.
    expect(normative).not.toContain("@abc1234def5678");
  });
});

describe("checkSchemaConformance", () => {
  it("accepts the four reviewed pairs and cites the selected full commit after relocation", async () => {
    const path = join(await makeTmpDir(), "relocated.yaml");
    const annotated = await readFile(fixture);
    // The independently verified upstream bytes follow the fixture's local header.
    const offset = annotated.indexOf(Buffer.from("$schema:"));
    expect(offset).toBeGreaterThan(0);
    const canonical = annotated.subarray(offset);
    const profile = parseYaml(await readFile(cleanProfile, "utf8"));
    const { name: _name, ...invalid } = profile;
    for (const [pin, bytes] of [
      [launch, canonical], [historic, canonical], [launch, annotated], [launch, await readFile(example)],
    ] as const) {
      await writeFile(path, bytes);
      const check = prepareProfileSchema(path, pin);
      expect(check(profile, "architect.agent.yaml", "architect")).toEqual([]);
      expect(check(invalid, "architect.agent.yaml", "architect")).toEqual([{
        kind: "schema-conformance-violation", profileId: "architect", severity: "error", path: "(root)",
        message: "architect.agent.yaml: must have required property 'name'",
        source: { normative: `https://github.com/Priivacy-ai/spec-kitty/blob/${pin}/src/doctrine/schemas/agent-profile.schema.yaml` },
      }]);
    }
  });

  it.each([fixture, example])("rejects a launch-only header under the historical pin: %s", async url => {
    const path = join(await makeTmpDir(), "schema.yaml");
    await writeFile(path, await readFile(url));
    expect(() => prepareProfileSchema(path, historic)).toThrow(/schema digest mismatch/);
  });

  it.each(["unknown", "ebfbaddd", "constructor", "__proto__"])("rejects unregistered pin %s", async pin => {
    const path = join(await makeTmpDir(), "schema.yaml");
    await writeFile(path, await readFile(fixture));
    expect(() => prepareProfileSchema(path, pin)).toThrow(/unknown schemaSha/);
  });

  it("checks fresh bytes on every preparation, reusing only the current verified snapshot", async () => {
    const path = join(await makeTmpDir(), "same.yaml");
    const bytes = await readFile(fixture);
    await writeFile(path, bytes);
    const check = prepareProfileSchema(path, launch);
    const profile = parseYaml(await readFile(cleanProfile, "utf8"));
    await writeFile(path, "[invalid YAML");
    expect(check(profile, "a.yaml", "architect")).toEqual([]);
    expect(check({ ...profile, collaboration: { "handoff-to": 5 } }, "b.yaml", "planner")[0])
      .toMatchObject({ kind: "schema-conformance-violation", path: "/collaboration/handoff-to" });
    expect(() => prepareProfileSchema(path, launch)).toThrow(/schema digest mismatch/);
    await writeFile(path, bytes);
    expect(checkSchemaConformance(profile, path, "c.yaml", "architect", launch)).toEqual([]);
    expect(() => prepareProfileSchema(path, "unknown")).toThrow(/unknown schemaSha/);
  });

  it("R4 regression guard: plain (draft-07) Ajv cannot even compile this schema, unlike Ajv2020", () => {
    const schema = draft202012SchemaWithDefs();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const PlainAjv = (AjvModule as any).default ?? AjvModule;
    const plainAjv = new PlainAjv({ allErrors: true, strict: false });

    // Plain Ajv 8.x has no registered meta-schema for draft/2020-12, so
    // compiling a schema that declares that $schema header throws — this is
    // exactly the "would fail loudly under plain Ajv" case T004/T005 require
    // a regression test for. If `checkSchemaConformance`'s `ajv/dist/2020`
    // import were ever swapped back to plain `Ajv`, this same throw would
    // surface for every profile in the suite (proven directly against the
    // same import path `schema.ts` itself uses, not a re-implementation).
    expect(() => plainAjv.compile(schema)).toThrow(/no schema with key or ref/);

    // Ajv2020 — the exact entry point `schema.ts` imports — compiles the
    // identical schema, $defs/$ref included, without throwing, and resolves
    // the $ref correctly (a missing/invalid `name` fails validation).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const Ajv2020 = (Ajv2020Module as any).default ?? Ajv2020Module;
    const ajv2020 = new Ajv2020({ allErrors: true, strict: false });
    let validate: (data: unknown) => boolean;
    expect(() => {
      validate = ajv2020.compile(schema);
    }).not.toThrow();
    expect(validate!({ "profile-id": "architect-alphonso", name: "Architect Alphonso" })).toBe(true);
    expect(validate!({ "profile-id": "architect-alphonso", name: "" })).toBe(false);
  });
});

describe("findings.ts err()/warn() constructors (T001)", () => {
  it("err() constructs an error-severity finding", () => {
    const finding = err(
      "schema-conformance-violation",
      "architect-alphonso",
      "profile-id",
      "boom",
      "https://example.invalid/normative"
    );
    expect(finding).toEqual({
      kind: "schema-conformance-violation",
      profileId: "architect-alphonso",
      path: "profile-id",
      message: "boom",
      severity: "error",
      source: { normative: "https://example.invalid/normative" },
    });
  });

  it("warn() constructs a warning-severity finding", () => {
    const finding = warn(
      "handoff-asymmetric",
      "architect-alphonso",
      "collaboration.handoff-to[0]",
      "no reciprocal hand-back",
      "docs/rubric/spec-kitty-profile-taxonomy.md#handoff-symmetry"
    );
    expect(finding.severity).toBe("warning");
    expect(finding.kind).toBe("handoff-asymmetric");
    expect(finding.source.normative).toBe(
      "docs/rubric/spec-kitty-profile-taxonomy.md#handoff-symmetry"
    );
  });
});
