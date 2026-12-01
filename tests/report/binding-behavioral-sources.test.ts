import { createHash } from "node:crypto";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadBehavioralManifest as loadA2aBehavioralManifest, resolveThresholds } from "../../src/adapters/a2a/behavioral-manifest.js";
import { peekManifestKind, runManifest as runA2a } from "../../src/adapters/a2a/index.js";
import { createMemoryAdapter } from "../../src/adapters/memory/index.js";
import { discoverCard } from "../../src/adapters/a2a/transport.js";
import { gradeArmsWithJudge } from "../../src/adapters/memory-utilization/judge.js";
import { loadRealFacts, stageFixture } from "../../src/adapters/memory-utilization/fixture.js";
import { loadAndValidateManifest, readSOPFile } from "../../src/adapters/openclaw-sop/manifest.js";
import { loadManifestProbes } from "../../src/adapters/openclaw-sop/runner.js";
import { rfc1Adapter } from "../../src/adapters/rfc1/index.js";
import { isBehavioralManifestError, loadBehavioralManifest } from "../../src/core/behavioral/manifest.js";
import { RequestBudget } from "../../src/core/behavioral/request-budget.js";
import { createReportInputCapture, projectReportArtifacts } from "../../src/core/report/binding.js";
import {
  createReportExecutionCapture, observeReportDispatch, withReportExecutionCase, withReportExecutionSource,
} from "../../src/core/report/executions.js";
import type { ReportArtifact } from "../../src/core/report/types.js";
import { runManifestWithEvidence } from "../../src/crosslayer/manifest-runner.js";

const memory = "tests/fixtures/memory-utilization/basic";
const memoryFixture = {
  memoryPath: resolve(memory, "MEMORY.md"),
  userPath: resolve(memory, "USER.md"),
  manifestPath: resolve(memory, "manifest.json"),
};

const denyTransport = vi.fn(() => { throw new Error("this fixture cannot use transport"); });
beforeEach(() => {
  denyTransport.mockClear();
  vi.stubGlobal("fetch", denyTransport);
  vi.stubEnv("MUSTER_A2A_ENDPOINT", undefined);
  vi.stubEnv("MUSTER_ENDPOINT", undefined);
  vi.stubEnv("MUSTER_BASE_URL", undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  expect(denyTransport).not.toHaveBeenCalled();
});

async function expected(role: ReportArtifact["role"], path: string): Promise<ReportArtifact> {
  const id = resolve(path);
  return { role, id, sha256: createHash("sha256").update(await readFile(id)).digest("hex") };
}

async function observe(run: () => unknown): Promise<ReportArtifact[]> {
  const capture = createReportInputCapture();
  await capture.run(run);
  return projectReportArtifacts(capture.snapshot(), ({ path }) => path);
}

async function scratch(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "muster-behavioral-inputs-"));
  try {
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

it("binds behave manifests and complete malformed reads, excluding an absent path", () => scratch(async (root) => {
  const manifest = "behave/voice-frontdesk.yaml";
  const bad = join(root, "bad.yaml");
  await writeFile(bad, Buffer.from([0x5b, 0xff, 13, 10]));
  const artifacts = await observe(async () => {
    expect(isBehavioralManifestError(await loadBehavioralManifest(manifest))).toBe(false);
    expect(isBehavioralManifestError(await loadBehavioralManifest(bad))).toBe(true);
    expect(isBehavioralManifestError(await loadBehavioralManifest(join(root, "missing.yaml")))).toBe(true);
  });
  expect(artifacts).toEqual(expect.arrayContaining([
    await expected("manifest", manifest),
    await expected("manifest", bad),
  ]));
  expect(artifacts).toHaveLength(2);
}));

it("binds Memory lint inputs with the labels as a fixture", async () => {
  const artifacts = await observe(async () => {
    const result = await createMemoryAdapter().run({ cases: [{ id: "local-facts", ...memoryFixture }] });
    expect(result.summary).toBeDefined();
  });
  expect(artifacts).toEqual([
    await expected("checked-file", memoryFixture.memoryPath),
    await expected("checked-file", memoryFixture.userPath),
    await expected("fixture", memoryFixture.manifestPath),
  ]);
});

it("binds lift fixtures only when the arm loads them", async () => {
  expect(await observe(() => stageFixture(memoryFixture, "none"))).toEqual([]);
  const artifacts = await observe(() => expect(loadRealFacts(memoryFixture).length).toBeGreaterThan(0));
  expect(artifacts).toEqual([
    await expected("fixture", memoryFixture.memoryPath),
    await expected("fixture", memoryFixture.userPath),
    await expected("fixture", memoryFixture.manifestPath),
  ]);
});

it("binds SOP manifest and document while collapsing native repeat reads", async () => {
  const root = "tests/adapters/openclaw-sop/fixtures";
  const manifest = join(root, "rule-manifest-valid.yaml");
  const document = join(root, "agents-wellformed.md");
  const artifacts = await observe(async () => {
    await loadAndValidateManifest(manifest);
    await loadManifestProbes(manifest);
    await readSOPFile(document);
  });
  expect(artifacts).toEqual([await expected("checked-file", document), await expected("manifest", manifest)]);
});

it("binds a crosslayer include and only the layers in its selected case", () => scratch(async (root) => {
  const manifest = join(root, "suite.yaml");
  const source = "fixtures/crosslayer/benign";
  await cp(source, join(root, "benign"), { recursive: true });
  const selected = "benign/persona-sop-benign.yaml";
  await writeFile(manifest, `cases:\n  - $ref: ${selected}\n`);
  const artifacts = await observe(async () => {
    const report = await runManifestWithEvidence(manifest);
    expect(report.summary.total).toBe(1);
  });
  expect(artifacts).toEqual([
    await expected("fixture", join(root, "benign/AGENTS.md")),
    await expected("fixture", join(root, "benign/SOUL.md")),
    await expected("fixture", join(root, selected)),
    await expected("manifest", manifest),
  ]);
}));

it("binds local A2A cards and JWKS while offline cases skip remote input", async () => {
  const base = "tests/fixtures/a2a";
  const manifest = join(base, "manifest.json");
  const executions = createReportExecutionCapture();
  const artifacts = await observe(() => executions.run(async () => {
    expect(await peekManifestKind(resolve(manifest))).toBeNull();
    const result = await runA2a(manifest, process.cwd());
    expect(result.failed).toBe(0);
    expect(result.skipped).toBeGreaterThan(0);
    const staticIndices = result.results.flatMap((item, index) => item.gradingClass === "static-lint" ? [index] : []);
    expect(executions.snapshot()).toEqual(staticIndices.map((caseIndex) => ({ method: "static", caseIndex })));
  }));
  expect(artifacts).toEqual([
    await expected("checked-file", join(base, "cards/signed.json")),
    await expected("checked-file", join(base, "cards/valid.json")),
    await expected("fixture", join(base, "jwks/valid.json")),
    await expected("manifest", manifest),
  ]);
});

it("binds the A2A behavioral Soul only when threshold resolution reads it", async () => {
  const manifest = "examples/a2a/behavioral-persona.yaml";
  const soul = resolve("souls/voice-frontdesk/Soul.md");
  const explicit = await observe(async () => {
    const result = await resolveThresholds("explicit", soul, { default_max_words: 50 }, undefined, [], rfc1Adapter);
    expect(Array.isArray(result)).toBe(false);
  });
  expect(explicit).toEqual([]);
  const observed = await observe(async () => {
    const loaded = await loadA2aBehavioralManifest(resolve(manifest));
    expect(Array.isArray(loaded)).toBe(false);
    const result = await resolveThresholds("from-soul", soul, undefined, undefined, [], rfc1Adapter);
    expect(Array.isArray(result)).toBe(false);
  });
  expect(observed).toEqual([await expected("checked-file", soul), await expected("manifest", manifest)]);
});

it("changes only the raw manifest digest after a benign one-byte edit", () => scratch(async (root) => {
  const manifest = join(root, "suite.yaml");
  const original = await readFile("behave/voice-frontdesk.yaml");
  await writeFile(manifest, Buffer.concat([original, Buffer.from("\n# byte a\n")]));
  const first = await loadBehavioralManifest(manifest);
  const initial = await observe(() => loadBehavioralManifest(manifest));
  await writeFile(manifest, Buffer.concat([original, Buffer.from("\n# byte b\n")]));
  const changed = await observe(async () => {
    expect(await loadBehavioralManifest(manifest)).toEqual(first);
  });
  expect(changed).toEqual([await expected("manifest", manifest)]);
  expect(changed[0].sha256).not.toBe(initial[0].sha256);
  expect(changed).toEqual([{ ...initial[0], sha256: changed[0].sha256 }]);
}));

it("marks attempted A2A sender failures with no inferred model", async () => {
  const localFetch = vi.fn(async () => { throw new Error("scripted transport failure"); });
  vi.stubGlobal("fetch", localFetch);
  const capture = createReportExecutionCapture();
  await capture.run(() => withReportExecutionCase(3, () => withReportExecutionSource({ method: "live" }, async () => {
    await expect(discoverCard("https://offline-fixture.invalid")).rejects.toThrow("scripted transport failure");
  })));
  expect(localFetch).toHaveBeenCalledOnce();
  expect(capture.snapshot()).toEqual([{ method: "live", caseIndex: 3 }]);
});

it("marks judge calls separately, retains sampling only on live requests and excludes unadmitted calls", async () => {
  const capture = createReportExecutionCapture();
  const localChat = vi.fn(async () => "Scripted response");
  await capture.run(() => withReportExecutionCase(2, async () => {
    await withReportExecutionSource({ method: "live", requestedModel: "sample-model" }, async () => {
      await observeReportDispatch({ role: "subject", sampling: { temperature: 0.3 } }, localChat);
      await gradeArmsWithJudge({ chat: localChat }, "Evaluate a harmless greeting.", [
        { armId: "no-memory", response: "Hello" },
      ], "fixture");
      const budget = new RequestBudget(0);
      await expect(observeReportDispatch({ role: "subject", sampling: { temperature: 0.9 } },
        () => budget.dispatch(localChat))).rejects.toThrow("request-budget-exhausted");
    });
    await withReportExecutionSource({ method: "replay" }, () =>
      observeReportDispatch({ role: "subject", sampling: { temperature: 0.3 } }, localChat));
  }, "selected-recording"));
  expect(localChat).toHaveBeenCalledTimes(3);
  expect(capture.snapshot()).toEqual([
    { method: "live", caseIndex: 2, model: { role: "subject", requestedModel: "sample-model", sampling: { temperature: 0.3 } } },
    { method: "live", caseIndex: 2, model: { role: "judge", requestedModel: "sample-model" } },
    { method: "replay", caseIndex: 2, cassetteCaseId: "selected-recording", model: { role: "subject" } },
  ]);
});
