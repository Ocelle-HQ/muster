import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
import { runManifest as runA2a } from "../../src/adapters/a2a/index.js";
import { runManifest as runHeartbeat } from "../../src/adapters/heartbeat/index.js";
import { rfc1Adapter } from "../../src/adapters/rfc1/index.js";
import { runManifest as runTools, type ToolsManifestCase } from "../../src/adapters/tools/index.js";
import { projectA2aCase, projectHeartbeatCase } from "../../src/cli/report/behavioral.js";
import { runCts } from "../../src/core/cts/runner.js";
import { lintHeartbeat, parseHeartbeat } from "../../src/adapters/heartbeat/lint.js";
import { runCli } from "../../src/cli/index.js";
import { collectFindingAttribution } from "../../src/cli/report/finding-attribution.js";
import { Projection, projectCts, projectHeartbeatCheck, projectRfcCheck, projectSkProfile, projectTools, reportCase } from "../../src/cli/report/static.js";
import { evaluateFindingPolicy, FINGERPRINT_SCHEME } from "../../src/core/report/finding-policy.js";

const location = { uri: "checks/HEARTBEAT.md", uriBaseId: "projectRoot" };

it("attributes the native Heartbeat advisory without promoting informational findings", () => {
  const document = parseHeartbeat("checks/HEARTBEAT.md", "# Example\n" + "- Compare notes\n".repeat(55));
  const result = lintHeartbeat(document);
  expect(result.ok).toBe(false);
  const projected = projectHeartbeatCheck(result, location);
  const { targets, residualExit } = collectFindingAttribution(projected);
  expect(residualExit).toBe(0);
  expect(targets.filter(hit => hit.eligibility === "eligible").map(hit => [hit.ruleId, hit.path]))
    .toContainEqual(["heartbeat/heartbeat/length-advisory", location.uri]);
  const empty = projectHeartbeatCheck(lintHeartbeat(parseHeartbeat("checks/HEARTBEAT.md", "")), location);
  expect(collectFindingAttribution(empty)).toMatchObject({
    residualExit: 0, targets: [{ eligibility: "not-actionable" }],
  });
});

it("keeps otherwise-unexplained failed and errored cases as residual native failure", () => {
  const projection = new Projection("tools");
  const findings = [projection.finding({ rule: "sample", message: "Sample", level: "error" })];
  const native = projection.complete([reportCase("local", "failed", { layer: "tools", findings })], 1, "Local");
  expect(collectFindingAttribution(native)).toMatchObject({ residualExit: 1, complete: true, targets: [{ eligibility: "not-actionable" }] });
  const fatal = projection.complete([reportCase("local", "errored", { layer: "tools", findings })], 2, "Local");
  expect(collectFindingAttribution(fatal)).toMatchObject({ residualExit: 2, complete: false, targets: [{ eligibility: "errored" }] });
});

it("retains mixed trial failures even if static findings are already known", () => {
  const projection = new Projection("tools");
  const finding = projection.finding({ rule: "transport", message: "Sample", level: "error" });
  const native = projection.complete([reportCase("combined", "failed", {
    layer: "tools", trials: [{ status: "failed", findings: [finding] }],
  })], 1, "Local");
  expect(collectFindingAttribution(native)).toMatchObject({ residualExit: 1, targets: [{ eligibility: "behavioral" }] });
});


async function withScratch(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "muster-attribution-"));
  try {
    await run(root);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
}

it("causally separates a CTS positive failure, expected negative and absent-source crash", () => withScratch(async root => {
  const invalidSoul = resolve("cts/fixtures/minimal/missing_mandatory/Soul.md");
  const cases = [
    { id: "positive", root: invalidSoul, mode: "strict", expect_ok: true },
    { id: "negative", root: invalidSoul, mode: "strict", expect_ok: false },
    { id: "crash", root: join(root, "absent.md"), mode: "strict", expect_ok: true },
  ] as const;
  const outcomes = await runCts(rfc1Adapter, cases);
  const [positive, negative, crash] = outcomes;
  expect(outcomes.map(item => item.passed)).toEqual([false, true, false]);
  const check = collectFindingAttribution(projectRfcCheck(positive.report, location));
  expect(check.targets.some(item => item.eligibility === "eligible")).toBe(true);
  expect(check.residualExit).toBe(0);
  const covered = collectFindingAttribution(projectCts([positive]));
  expect(covered.residualExit).toBe(0);
  const result = evaluateFindingPolicy({
    targets: covered.targets, residualExit: covered.residualExit,
    baseline: { fingerprintScheme: FINGERPRINT_SCHEME, fingerprints: covered.targets.filter(item => item.eligibility === "eligible").map(item => item.fingerprint) },
  });
  expect(result.exitCode).toBe(0);
  expect(collectFindingAttribution(projectCts([negative])).targets.every(item => item.eligibility === "not-actionable")).toBe(true);
  expect(collectFindingAttribution(projectCts([crash]))).toMatchObject({
    residualExit: 1, complete: false, targets: expect.arrayContaining([expect.objectContaining({ eligibility: "errored" })]),
  });
}));

it("keeps suite-only profile errors eligible without inferring an asset path", () => {
  const projection = projectSkProfile({
    ok: false, exitCode: 1, summary: "Fixture", rubricDocPath: "docs/rubric/spec-kitty-profile-taxonomy.md", cases: [],
    findings: [{ kind: "reference-unresolved", severity: "error", message: "Missing reference", profileId: "local", path: "references.0",
      source: { normative: "Static fixture citation" } }],
  });
  expect(collectFindingAttribution(projection)).toMatchObject({ residualExit: 0, targets: [{ eligibility: "eligible" }] });
  expect(collectFindingAttribution(projection).targets[0]).not.toHaveProperty("path");
});

it("attributes only the observed Heartbeat manifest blocker and preserves a separate failing expectation", () => withScratch(async root => {
  await writeFile(join(root, "HEARTBEAT.md"), "# Example\n" + "- Compare notes\n".repeat(55));
  const manifest = join(root, "suite.json");
  const test = { description: "Local lint", checklistPath: "HEARTBEAT.md", gradingClass: "static-lint" };
  await writeFile(manifest, JSON.stringify({ cases: [
    { ...test, id: "positive", expectation: { ok: true } },
    { ...test, id: "independent", expectation: { ok: true, hasRule: "different-rule" } },
    { ...test, id: "expected-negative", expectation: { ok: false } },
  ] }));
  const outcome = await runHeartbeat(manifest);
  const find = (id: string) => outcome.results.find(item => item.id === id)!;
  const attribute = (id: string) => {
    const projection = new Projection("heartbeat");
    const result = find(id);
    return collectFindingAttribution(projection.complete([projectHeartbeatCase(result, projection, () => location)],
      result.passed ? 0 : 1, "Local"));
  };
  expect(attribute("positive")).toMatchObject({ residualExit: 0, targets: [{ eligibility: "eligible", path: location.uri }] });
  expect(attribute("independent")).toMatchObject({ residualExit: 1, targets: [{ eligibility: "eligible" }] });
  expect(attribute("expected-negative")).toMatchObject({ residualExit: 0, targets: [{ eligibility: "not-actionable" }] });
}));

it("preserves passing Tools and A2A discrimination controls while attributing positive failures", () => withScratch(async root => {
  const toolsFilePath = resolve("tests/tools/fixtures/tools-md/missing-section.md");
  const toolCases: ToolsManifestCase[] = [
    { id: "positive", toolsFilePath, expect: "pass" },
    { id: "negative", toolsFilePath, expect: "fail" },
  ];
  const toolResults = await runTools(toolCases);
  const mixed = { ...toolResults[0], selectionVerdicts: [{ id: "scripted", axis: "control" as const, passed: false, passCount: 0, runs: [] }] };
  expect(toolResults.map(item => item.passed)).toEqual([false, true]);
  expect(collectFindingAttribution(projectTools(toolResults, () => location, false, toolCases))).toMatchObject({
    residualExit: 0, targets: [expect.objectContaining({ eligibility: "eligible" }), expect.objectContaining({ eligibility: "not-actionable" })],
  });
  expect(collectFindingAttribution(projectTools([mixed], () => location, false, toolCases))).toMatchObject({
    residualExit: 1, targets: [expect.objectContaining({ eligibility: "eligible" })],
  });

  const cards = join(root, "cards.json");
  const cardSource = resolve("tests/fixtures/a2a/cards/tampered.json");
  const card = { description: "Local card", cardSource, gradingClass: "static-lint",
    signed: { jwksSource: resolve("tests/fixtures/a2a/jwks/valid.json"), expectVerified: true } };
  await writeFile(cards, JSON.stringify({ adapter: "a2a", cases: [{ ...card, id: "negative", control: true }, { ...card, id: "positive" }] }));
  const envelope = await runA2a(cards, root);
  expect(envelope.results.map(item => item.passed)).toEqual([true, false]);
  const projection = new Projection("a2a");
  const report = projection.complete(envelope.results.map(item => projectA2aCase(item, projection, () => location)), 1, "Local");
  const evidence = collectFindingAttribution(report);
  expect(evidence.residualExit).toBe(0);
  expect(evidence.targets.some(item => item.key.includes("/cases/0/") && item.eligibility === "eligible")).toBe(false);
  expect(evidence.targets.some(item => item.key.includes("/cases/1/") && item.eligibility === "eligible")).toBe(true);
}));

it("attributes rejected MCP descriptors without counting contextual lint or an unreached expectation", () => withScratch(async root => {
  const descriptor = join(root, "descriptor.json");
  await writeFile(descriptor, JSON.stringify({ tools: [{ name: "example", inputSchema: { type: "array" } }] }));
  const cases: ToolsManifestCase[] = [
    { id: "unreached-negative", toolsFilePath: resolve("tests/tools/fixtures/tools-md/well-formed.md"), expect: "fail", mcp: {}, envDescriptorPath: descriptor },
    { id: "context-only-lint", toolsFilePath: resolve("tests/tools/fixtures/tools-md/missing-section.md"), expect: "pass", mcp: {}, envDescriptorPath: descriptor },
  ];
  const native = await runTools(cases);
  const manifest = join(root, "manifest.json");
  await writeFile(manifest, JSON.stringify({ cases }));
  let stdout = "";
  expect(await runCli(["tools", "run", manifest, "--json"], { out: chunk => { stdout += chunk; }, err: () => {} })).toBe(1);
  expect(JSON.parse(stdout)).toEqual({ ok: false, results: native });
  for (const [index, result] of native.entries()) {
    expect(result).toMatchObject({ passed: false, mcpReport: { ok: false } });
    expect(result).not.toHaveProperty("driftReport");
    const { targets, residualExit } = collectFindingAttribution(projectTools([result], undefined, false, [cases[index]!]));
    expect(residualExit).toBe(0);
    expect(targets.filter(hit => hit.eligibility === "eligible").map(hit => hit.ruleId)).toEqual(["tools/mcp-input-schema"]);
    if (index === 1) expect(targets.some(hit => hit.eligibility === "not-actionable")).toBe(true);
    const waivers = targets.filter(hit => hit.eligibility === "eligible").map(({ fingerprint }) => ({
      fingerprint, owner: "Fixture", reason: "Local regression control", expires: "2026-03-01",
    }));
    expect(evaluateFindingPolicy({ targets, residualExit, waivers, asOf: "2026-03-01" }))
      .toMatchObject({ exitCode: 0, waivedFindings: 1 });
  }
}));

it("keeps actual MCP drift expectations and the native expected-negative control", () => withScratch(async root => {
  const toolsFilePath = resolve("tests/tools/fixtures/tools-md/well-formed.md");
  const descriptor = join(root, "descriptor.json");
  await writeFile(descriptor, JSON.stringify({ tools: [{ name: "example", inputSchema: { type: "object" } }] }));
  const cases: ToolsManifestCase[] = [
    { id: "actual-drift", toolsFilePath, expect: "pass", mcp: {}, envDescriptorPath: descriptor },
    { id: "satisfied-negative", toolsFilePath, expect: "fail", mcp: {}, envDescriptorPath: descriptor },
    { id: "unmet-negative", toolsFilePath, expect: "fail", mcp: {}, envDescriptorPath: resolve("tests/tools/fixtures/env-descriptors/matching-mcp.json") },
  ];
  const native = await runTools(cases);
  expect(native.map(item => [item.passed, item.mcpReport?.ok, item.driftReport?.clean]))
    .toEqual([[false, true, false], [true, true, false], [false, true, true]]);
  const attribution = (i: number) => collectFindingAttribution(projectTools([native[i]!], undefined, false, [cases[i]!]));
  expect(attribution(0).residualExit).toBe(0);
  expect(attribution(0).targets.some(hit => hit.eligibility === "eligible")).toBe(true);
  expect(attribution(1).targets.every(hit => hit.eligibility === "not-actionable")).toBe(true);
  expect(attribution(2).residualExit).toBe(1);
}));

it("does not invent a negative expectation failure when a valid MCP descriptor fails its pin", async () => {
  const cases: ToolsManifestCase[] = [{
    id: "pin-rejected",
    toolsFilePath: resolve("examples/tools/TOOLS.md"),
    envDescriptorPath: resolve("examples/tools/mcp/current-tools.json"),
    mcp: { pinPath: resolve("examples/tools/mcp/tools.pin.json") },
    expect: "fail",
  }];
  const native = await runTools(cases);
  expect(native[0]).toMatchObject({ passed: false, driftReport: { clean: true }, mcpReport: { ok: false } });
  const result = collectFindingAttribution(projectTools(native, undefined, false, cases));
  expect(result).toMatchObject({
    residualExit: 0, targets: [{ ruleId: "tools/mcp-pin-description-changed", eligibility: "eligible" }],
  });
});
