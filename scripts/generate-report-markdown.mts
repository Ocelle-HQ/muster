import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { validateReport, type ReportV1 } from "../src/core/report/index.js";
import { renderMarkdown } from "../src/core/report/markdown.js";

// Nested control JSONs are execution recipes, not released input envelopes.
const fixtureDirectory = resolve("fixtures/report");
const outputDirectory = resolve(process.argv[2] ?? fixtureDirectory);
const names = (await readdir(fixtureDirectory, { withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name.endsWith(".json"))
  .map(entry => entry.name)
  .sort();
await mkdir(outputDirectory, { recursive: true });
for (const name of names) {
  const report: unknown = JSON.parse(await readFile(join(fixtureDirectory, name), "utf8"));
  const checked = validateReport(report);
  if (!checked.valid) throw new Error(`${name}: ${JSON.stringify(checked.issues)}`);
  await writeFile(join(outputDirectory, name.slice(0, -5) + ".md"), renderMarkdown(report as ReportV1), "utf8");
}
