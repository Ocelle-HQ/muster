/**
 * WP02 (FR-006, US3) — report binding pin: a cassette replay that writes a
 * report carries `cassette`-role input observations whose sha256 equal the
 * on-disk cassette files, making post-hoc drift detectable from the report
 * data (the user-facing re-check surface is #144's, C-004).
 *
 * The machinery under test already exists (`readReportInputSync` at the
 * store and CLI cassette seams records role `cassette`; `bindOriginalSuite`
 * projects the observations into the report); this test pins the
 * end-to-end chain on a real replay, per IC-05.
 */
import { createHash } from "node:crypto";
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";
import type { ChatClient } from "../../src/core/behavioral/types.js";

const sha256 = (bytes: Buffer | string): string => createHash("sha256").update(bytes).digest("hex");

let root: string;
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "muster-integrity-binding-"));
});
afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

it("binds every cassette file read during a replay into the report as a cassette-role observation", async () => {
  const cassette = join(root, "recording");
  await cp("fixtures/cassettes/skills/recording", cassette, { recursive: true });
  const reportDir = join(root, "report");
  const never: ChatClient = { async chat() { throw new Error("replay must never call a live client"); } };
  let stdout = "";
  const code = await runCli(
    ["skills", "run", "fixtures/cassettes/skills/manifest.yaml", "--cassette", cassette, "--replay", "--json", "--report", reportDir],
    { out: text => { stdout += text; }, err: () => {}, clientFactory: () => never }
  );
  expect(code).toBe(0);
  const names = await readdir(reportDir);
  expect(names).toHaveLength(1);
  const report = JSON.parse((await readFile(join(reportDir, names[0]!))).toString("utf8")) as ReportV1;
  expect(validateReport(report)).toEqual({ valid: true, issues: [] });

  const bound = (report.suites[0]!.binding?.artifacts ?? []).filter(artifact => artifact.role === "cassette");
  const onDisk = (await readdir(cassette)).sort();
  // Non-vacuity: the replayed directory holds the suite index + both case files.
  expect(onDisk).toEqual(["_suite-index.json", "forecast-routing.json", "weather-routing.json"]);
  const diskHashes = await Promise.all(onDisk.map(async name => sha256(await readFile(join(cassette, name)))));
  expect(bound.map(artifact => artifact.sha256).sort()).toEqual(diskHashes.sort());

  // US3 scenario 2: after altering a cassette file, the recorded observation
  // no longer equals the on-disk hash — drift is detectable from report data.
  const changed = join(cassette, "weather-routing.json");
  await writeFile(changed, Buffer.concat([await readFile(changed), Buffer.from("\n")]));
  expect(bound.map(artifact => artifact.sha256)).not.toContain(sha256(await readFile(changed)));
});