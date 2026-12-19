// Run against a standalone project with the packed tarball already installed.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const consumer = process.argv[2];
if (!consumer) throw new Error("Usage: node scripts/package-smoke.mjs <installed-consumer>");
const cwd = resolve(consumer);
const installed = join(cwd, "node_modules/@ocelle/muster");
const pkg = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));
assert.deepEqual(Object.keys(pkg.exports).sort(), ["./report/types", "./report/validate", "./schemas/report-v1.json"]);
assert.equal(pkg.engines.node, ">=22.12.0");
const fixtures = join(installed, "fixtures/report");
const sourceSchema = fileURLToPath(new URL("../schemas/report-v1.json", import.meta.url));

execFileSync(process.execPath, ["--input-type=module", "-", fixtures, sourceSchema], { cwd, stdio: ["pipe", "inherit", "inherit"], input: `
  import assert from "node:assert/strict";
  import { readFileSync } from "node:fs";
  import { join } from "node:path";
  import * as types from "@ocelle/muster/report/types";
  import * as api from "@ocelle/muster/report/validate";
  const schema = readFileSync(new URL(import.meta.resolve("@ocelle/muster/schemas/report-v1.json")));
  assert.deepEqual(schema, readFileSync(process.argv[3]));
  assert.deepEqual(api.loadReportSchema(), JSON.parse(schema));
  assert.deepEqual(Object.keys(types), []);
  assert.deepEqual(Object.keys(api).sort(), ["loadReportSchema", "renderMarkdown", "validateReport"]);
  const report = JSON.parse(readFileSync(join(process.argv[2], "check.json"), "utf8"));
  assert.equal(api.validateReport(report).valid, true);
  assert.equal(api.validateReport({}).valid, false);
  assert.equal(api.renderMarkdown(report), readFileSync(join(process.argv[2], "check.md"), "utf8"));
  for (const path of ["@ocelle/muster", "@ocelle/muster/dist/core/report/index.js", "@ocelle/muster/src/core/report/types.ts"]) {
    await assert.rejects(import(path), {code: "ERR_PACKAGE_PATH_NOT_EXPORTED"});
  }
` });

const probe = mkdtempSync(join(cwd, "report-types-"));
try {
  const entry = join(probe, "consumer.mts");
  writeFileSync(entry, `import type { ReportV1, ReportSuite, ReportValidation } from "@ocelle/muster/report/types";
import { validateReport, loadReportSchema, renderMarkdown } from "@ocelle/muster/report/validate";
declare const report: ReportV1;
const suite: ReportSuite | undefined = report.suites[0];
const result: ReportValidation = validateReport(report);
const markdown: string = renderMarkdown(report);
loadReportSchema();
`);
  const tsc = fileURLToPath(new URL("../node_modules/typescript/bin/tsc", import.meta.url));
  execFileSync(process.execPath, [tsc, "--strict", "--noEmit", "--module", "NodeNext", "--target", "ES2022", entry], { cwd, stdio: "inherit" });
} finally {
  rmSync(probe, { recursive: true, force: true });
}

const bin = join(installed, pkg.bin.muster);
assert.equal(execFileSync(process.execPath, [bin, "--version"], { cwd, encoding: "utf8" }).trim(), pkg.version);
assert.match(execFileSync(process.execPath, [bin, "check", "--help"], { cwd, encoding: "utf8" }), /--report/);
console.log("Installed package exports, NodeNext types, schema, Markdown and CLI passed.");
