import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { captureLegacy } from "./legacy-harness.js";

const [checkout, executionRoot, outputRoot, dependencyRoot] = process.argv.slice(2);
if (checkout === undefined || executionRoot === undefined || outputRoot === undefined) {
  throw new Error("usage: capture-legacy <checkout> <execution-root> <output-dir> [dependency-node-modules]");
}

const observations = await captureLegacy(checkout, executionRoot, { dependencyRoot });
await mkdir(outputRoot);
for (const [name, observation] of observations) {
  await Promise.all([
    writeFile(join(outputRoot, `${name}.stdout`), observation.stdout, { flag: "wx" }),
    writeFile(join(outputRoot, `${name}.stderr`), observation.stderr, { flag: "wx" }),
    writeFile(join(outputRoot, `${name}.exit`), `${observation.status}\n`, { flag: "wx" }),
  ]);
}
console.log(`Captured ${observations.size} CLI invocations.`);
