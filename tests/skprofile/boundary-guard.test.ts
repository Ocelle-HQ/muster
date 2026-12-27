/**
 * boundary-guard.test.ts — #236 IC-03 (WP05 T025, T026), NFR-002 extended.
 *
 * The CLI folds adapter input errors into its own line (PD-3). That only
 * stays cycle-free while the import edges point one way:
 *
 * 1. No file under `src/adapters/spec-kitty-profile/` imports `src/cli/`.
 * 2. `input-errors.ts` imports nothing at all.
 * 3. `src/cli/report/static.ts` imports the adapter index type-only, so the
 *    edge is erased at build time.
 *
 * Module specifiers come from the TypeScript compiler, never from raw lines,
 * so comments and string contents are not hits. Every check runs its
 * synthetic plants through the same extractor (guard the guard), and asserts
 * a non-empty input so an empty glob or filter cannot pass.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const adapterDir = resolvePath(repoRoot, "src/adapters/spec-kitty-profile");
const inputErrorsFile = join(adapterDir, "input-errors.ts");
const staticFile = resolvePath(repoRoot, "src/cli/report/static.ts");

const CLI_SPECIFIER = /(^|\/)cli(\/|\.|$)/u;
const ADAPTER_INDEX = "adapters/spec-kitty-profile/index.js";

/** Static imports (multi-line too), `export … from`, side-effect imports and literal `import("…")`. */
function moduleSpecifiers(source: string): string[] {
  return ts.preProcessFile(source, true, true).importedFiles.map((file) => file.fileName);
}

function cliSpecifiers(source: string): string[] {
  return moduleSpecifiers(source).filter((specifier) => CLI_SPECIFIER.test(specifier));
}

function parse(name: string, source: string): ts.SourceFile {
  return ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
}

/** Every `.ts` file under `dir`, recursively, as repo-relative `/` paths mapped to their source. */
function tsFilesUnder(dir: string): Map<string, string> {
  const files = new Map<string, string>();
  for (const entry of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    if (!entry.endsWith(".ts")) continue;
    const full = join(dir, entry);
    files.set(full.slice(repoRoot.length).replace(/\\/gu, "/").replace(/^\/+/u, ""), readFileSync(full, "utf8"));
  }
  return files;
}

/** Specifiers of value-level adapter-index imports (anything but `import type { … } from "…/index.js"`). */
function valueAdapterImports(source: string): { readonly declarations: number; readonly value: string[] } {
  let declarations = 0;
  const value: string[] = [];
  for (const statement of parse("static.ts", source).statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const specifier = statement.moduleSpecifier.text;
    if (!specifier.endsWith(ADAPTER_INDEX)) continue;
    declarations += 1;
    // `phaseModifier === TypeKeyword` is TS 6's spelling of `importClause.isTypeOnly === true`.
    // `import { type A, b }` has no clause-level modifier, so it counts as a value import.
    const typeOnly = statement.importClause?.phaseModifier === ts.SyntaxKind.TypeKeyword;
    if (!typeOnly) value.push(statement.getText());
  }
  return { declarations, value };
}

// ─── T025: no adapter file imports src/cli ──────────────────────────────────

describe("NFR-002: src/adapters/spec-kitty-profile never imports src/cli", () => {
  const files = tsFilesUnder(adapterDir);

  it("scans a non-empty file list that includes manifest.ts and input-errors.ts", () => {
    expect(files.size).toBeGreaterThan(2);
    expect([...files.keys()]).toEqual(
      expect.arrayContaining([
        "src/adapters/spec-kitty-profile/manifest.ts",
        "src/adapters/spec-kitty-profile/input-errors.ts",
      ])
    );
  });

  it("extracts manifest.ts's real specifiers, including ./input-errors.js", () => {
    const source = files.get("src/adapters/spec-kitty-profile/manifest.ts")!;
    expect(moduleSpecifiers(source)).toContain("./input-errors.js");
    // manifest.ts names src/cli/index.ts in a comment; a comment is not a specifier.
    expect(source).toMatch(/src\/cli\//u);
  });

  it("finds no module specifier that references cli", () => {
    const hits = [...files].flatMap(([file, source]) => cliSpecifiers(source).map((spec) => `${file}: ${spec}`));
    expect(hits).toEqual([]);
  });

  describe("guard the guard", () => {
    it.each([
      ["a named import", 'import { x } from "../../cli/report/static.js";\n', "../../cli/report/static.js"],
      ["a multi-line import", 'import {\n  a,\n  b,\n} from "../../cli/x.js";\n', "../../cli/x.js"],
      ["a re-export", 'export { y } from "../../cli/y.js";\n', "../../cli/y.js"],
      ["a dynamic import", 'export async function f() {\n  return import("../../cli/x.js");\n}\n', "../../cli/x.js"],
      ["a side-effect import (R5-n4)", 'import "../../cli/side.js";\n', "../../cli/side.js"],
      ["a bare cli module", 'import { z } from "../cli.js";\n', "../cli.js"],
    ])("flags %s", (_label, source, specifier) => {
      expect(cliSpecifiers(source)).toEqual([specifier]);
    });

    it.each([
      ["a line comment", "// see src/cli/index.ts for the rendering\nexport const a = 1;\n"],
      ["a block comment", '/* import { x } from "../../cli/x.js"; */\nexport const a = 1;\n'],
      ["a string literal", 'export const url = "https://example.test/cli/x";\n'],
      ["a client module", 'import { c } from "../client/index.js";\n'],
    ])("does not flag %s", (_label, source) => {
      expect(cliSpecifiers(source)).toEqual([]);
    });
  });
});

// ─── T026: input-errors.ts imports nothing; static.ts imports the adapter type-only ──

describe("PD-3 import edges", () => {
  it("input-errors.ts has an empty import list", () => {
    const source = readFileSync(inputErrorsFile, "utf8");
    expect(source.length).toBeGreaterThan(0);
    expect(moduleSpecifiers(source)).toEqual([]);
    const edges = parse("input-errors.ts", source).statements.filter(
      (statement) =>
        ts.isImportDeclaration(statement) ||
        ts.isImportEqualsDeclaration(statement) ||
        (ts.isExportDeclaration(statement) && statement.moduleSpecifier !== undefined)
    );
    expect(edges.map((statement) => statement.getText())).toEqual([]);
  });

  it("the no-import check sees an import when one is planted", () => {
    const planted = 'import type { X } from "./manifest.js";\nexport const a = 1;\n';
    expect(moduleSpecifiers(planted)).toEqual(["./manifest.js"]);
    const reExport = 'export { a } from "./manifest.js";\n';
    expect(moduleSpecifiers(reExport)).toEqual(["./manifest.js"]);
  });

  it("static.ts imports the spec-kitty-profile adapter index type-only", () => {
    const { declarations, value } = valueAdapterImports(readFileSync(staticFile, "utf8"));
    expect(declarations).toBeGreaterThan(0);
    expect(value).toEqual([]);
  });

  describe("guard the guard", () => {
    const spec = `"../../${ADAPTER_INDEX}"`;

    it.each([
      ["a multi-line value import", `import {\n  x,\n} from ${spec};\n`],
      ["a mixed inline-type import", `import { type A, b } from ${spec};\n`],
      ["a default import", `import adapter from ${spec};\n`],
      ["a namespace import", `import * as adapter from ${spec};\n`],
      ["a side-effect import", `import ${spec};\n`],
    ])("flags %s", (_label, source) => {
      const result = valueAdapterImports(source);
      expect(result.declarations).toBe(1);
      expect(result.value).toHaveLength(1);
    });

    it("passes the multi-line import type form of static.ts", () => {
      const source = `import type {\n  SkProfileFinding,\n  SkProfileCaseResult,\n} from ${spec};\n`;
      expect(valueAdapterImports(source)).toEqual({ declarations: 1, value: [] });
    });
  });
});
