import { mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { assertLegacyParity, captureLegacy, readLegacyMatrix, type LegacyCapture } from "./legacy-harness.js";

interface Corpus {
  productRevision: string;
  checkoutRootToken: string;
  cases: Record<string, { stdout: string; stderr: string; exit: number }>;
}

it("preserves original process bytes and exit status with and without a report", async () => {
  const repo = fileURLToPath(new URL("../..", import.meta.url));
  const corpus = JSON.parse(await readFile(new URL("./fixtures/legacy-expected.json", import.meta.url), "utf8")) as Corpus;
  const matrix = await readLegacyMatrix();
  expect(corpus.productRevision).toBe(matrix.revision);
  const execution = await realpath(await mkdtemp(join(tmpdir(), "muster-legacy-release-")));
  try {
    const expected = new Map<string, LegacyCapture>();
    const concrete = (text: string) => Buffer.from(text.split(corpus.checkoutRootToken).join(join(execution,"base")));
    for (const row of matrix.rows) {
      for (const mode of ["human", "json"]) {
        const id = row.id + "." + mode;
        const entry = corpus.cases[id];
        if (!entry) throw new Error("missing baseline for " + id);
        expected.set(id, { stdout: concrete(entry.stdout), stderr: concrete(entry.stderr), status: entry.exit });
      }
    }
    expect(expected.size).toBe(76);
    expect(Object.keys(corpus.cases).length).toBe(expected.size);
    assertLegacyParity(expected, await captureLegacy(repo, execution));
    assertLegacyParity(expected, await captureLegacy(repo, execution, {report: () => true}));
  } finally {
    await rm(execution, {recursive: true, force: true});
  }
}, 300_000);
