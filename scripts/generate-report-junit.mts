// From the repository root: pnpm exec tsx scripts/generate-report-junit.mts [output-directory]
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { renderJUnit, validateReport, type ReportV1 } from "../src/core/report/index.js";

const fixtures = resolve("fixtures/report");
const output = resolve(process.argv[2] ?? fixtures);
const recipes = new Set(["control/privacy-transcript.json", "control/sop-time.json"]);
const invalid = new Set(["merged/control/bad-counts.json", "merged/control/dangling-rule.json"]);
const entries = await readdir(fixtures, { recursive: true, withFileTypes: true });
for (const entry of entries) {
  if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
  const source = join(entry.parentPath, entry.name);
  const name = relative(fixtures, source).split(sep).join("/");
  if (recipes.has(name)) continue;
  const report: unknown = JSON.parse(await readFile(source, "utf8"));
  const checked = validateReport(report);
  if (invalid.has(name) && !checked.valid) continue;
  if (invalid.has(name) || !checked.valid) {
    throw new Error(`Unexpected report fixture validity for ${name}: ${JSON.stringify(checked.issues)}`);
  }
  const destination = join(output, name.slice(0, -5) + ".junit.xml");
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, renderJUnit(report as ReportV1), "utf8");
}
