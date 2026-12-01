import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

const fixtures = new URL("fixtures/", import.meta.url);
const toolsFilePath = fileURLToPath(new URL("tools-md/well-formed.md", fixtures));
const descriptorFile = new URL("env-descriptors/matching-mcp.json", fixtures);

describe("opt-in MCP tools runs", () => {
  let scratch: string;
  let manifest: string;
  let descriptor: string;
  let pinPath: string;
  const fetchTrap = vi.fn(() => { throw new Error("offline MCP check must not fetch"); });

  beforeEach(async () => {
    scratch = await mkdtemp(join(tmpdir(), "muster-mcp-run-"));
    manifest = join(scratch, "manifest.json");
    descriptor = join(scratch, "descriptor.json");
    pinPath = join(scratch, "approved.pin.json");
    await writeFile(descriptor, await readFile(descriptorFile));
    fetchTrap.mockClear();
    vi.stubGlobal("fetch", fetchTrap);
    vi.stubEnv("MUSTER_ENDPOINT", "http://offline-mcp.invalid/v1");
    vi.stubEnv("MUSTER_BASE_URL", undefined);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    await rm(scratch, { recursive: true, force: true });
    expect(fetchTrap).not.toHaveBeenCalled();
  });

  async function invoke(argv: string[]) {
    let stdout = "";
    let stderr = "";
    const status = await runCli(argv, {
      out: (value) => { stdout += value; },
      err: (value) => { stderr += value; },
    });
    return { status, stdout, stderr };
  }

  async function manifestWith(fields: Record<string, unknown>, id = "checked-tools") {
    await writeFile(manifest, JSON.stringify({
      cases: [{ id, toolsFilePath, envDescriptorPath: "descriptor.json", ...fields }],
    }));
  }

  async function readTools(): Promise<Array<Record<string, unknown>>> {
    return JSON.parse(await readFile(descriptor, "utf8")).tools;
  }

  it("adds a clean shape result only when explicitly opted in", async () => {
    const tools = await readTools();
    tools[0].description = "Literal replacement character \uFFFD.";
    tools.push({ name: "", inputSchema: { type: "object" } });
    await writeFile(descriptor, JSON.stringify({ tools }));
    await manifestWith({ mcp: {} });
    const checked = await invoke(["tools", "run", manifest, "--json"]);
    expect(checked).toMatchObject({ status: 0, stderr: "" });
    const opted = JSON.parse(checked.stdout);
    expect(opted.results[0].mcpReport).toEqual({ ok: true, findings: [] });

    await manifestWith({});
    const legacy = await invoke(["tools", "run", manifest, "--json"]);
    expect(legacy).toMatchObject({ status: 0, stderr: "" });
    delete opted.results[0].mcpReport;
    expect(JSON.parse(legacy.stdout)).toEqual(opted);
  });

  it("reports shape errors regardless of legacy expected failure", async () => {
    const tools = await readTools();
    tools[0].inputSchema = { type: "array" };
    await writeFile(descriptor, JSON.stringify({ tools }));
    await manifestWith({ mcp: {}, expect: "fail" });
    const result = await invoke(["tools", "run", manifest, "--json"]);
    expect(result).toMatchObject({ status: 1, stderr: "" });
    expect(JSON.parse(result.stdout)).toMatchObject({
      ok: false,
      results: [{ passed: false, lintReport: { ok: true }, mcpReport: {
        ok: false,
        findings: [{ kind: "mcp-input-schema", field: "inputSchema.type" }],
      } }],
    });
    expect(JSON.parse(result.stdout).results[0]).not.toHaveProperty("driftReport");
  });

  it("rejects configured selection even if a legacy runner could skip it", async () => {
    await manifestWith({ mcp: {}, selectionScenarioPaths: [] });
    const result = await invoke(["tools", "run", manifest, "--json"]);
    expect(result).toMatchObject({ status: 2, stdout: "" });
    expect(result.stderr).toContain("selectionScenarioPaths");
  });

  it("rejects incomplete opt-in configuration and malformed pin documents", async () => {
    for (const fields of [{ mcp: null }, { mcp: { pinPath: "" } }, { mcp: {}, envDescriptorPath: undefined }]) {
      await manifestWith(fields);
      expect(await invoke(["tools", "run", manifest, "--json"])).toMatchObject({ status: 2, stdout: "" });
    }
    await writeFile(pinPath, '{"schemaVersion":1,"tools":[]}');
    await manifestWith({ mcp: { pinPath: "approved.pin.json" } });
    const result = await invoke(["tools", "run", manifest, "--json"]);
    expect(result).toMatchObject({ status: 2, stdout: "" });
    expect(result.stderr).toContain("Invalid MCP pin");
  });

  it("reports a description-only edit and stable named evidence through the real side-file path", async () => {
    expect((await invoke(["tools", "pin", descriptor, "--out", pinPath])).status).toBe(0);
    const tools = await readTools();
    const name = tools[0].name;
    tools[0].description = "Updated description.";
    await manifestWith({ mcp: { pinPath: "approved.pin.json" } });
    let expectedFingerprint: string | undefined;
    for (const [index, order] of [tools, [...tools].reverse()].entries()) {
      await writeFile(descriptor, JSON.stringify({ tools: order }));
      const output = join(scratch, String(index));
      const result = await invoke(["tools", "run", manifest, "--json", "--report", output]);
      expect(result).toMatchObject({ status: 1, stderr: "" });
      const native = JSON.parse(result.stdout).results[0];
      expect(native.driftReport.clean).toBe(true);
      expect(native.mcpReport.findings).toEqual([expect.objectContaining({
        kind: "mcp-pin-description-changed", toolName: name, field: "description",
      })]);
      const [file] = await readdir(output);
      const report: ReportV1 = JSON.parse(await readFile(join(output, file), "utf8"));
      expect(validateReport(report).valid).toBe(true);
      expect(report.counts).toMatchObject({ total: 1, failed: 1 });
      const item = report.suites[0].cases[0];
      expect(item.evidence.layer).toBe("tools");
      const [finding, ...rest] = item.evidence.findings ?? [];
      expect(rest).toHaveLength(0);
      expect(finding.ruleId).toBe("tools/mcp-pin-description-changed");
      expect(finding.location?.logicalPath).toContain("description");
      expectedFingerprint ??= finding.fingerprint;
      expect(finding.fingerprint).toBe(expectedFingerprint);
      expect(JSON.stringify(report)).not.toContain("Updated description.");
    }
  });

  it("rejects malformed UTF-8 in the opted-in descriptor and pin without assigning a shape verdict", async () => {
    expect((await invoke(["tools", "pin", descriptor, "--out", pinPath])).status).toBe(0);
    await manifestWith({ mcp: { pinPath: "approved.pin.json" } });
    const original = await readFile(descriptor);
    for (const path of [descriptor, pinPath]) {
      await writeFile(path, Buffer.concat([Buffer.from('{"name":"'), Buffer.from([0xc3, 0x28]), Buffer.from('"}')]));
      const result = await invoke(["tools", "run", manifest, "--json"]);
      expect(result).toMatchObject({ status: 2, stdout: "" });
      expect(result.stderr).toMatch(/utf-8/i);
      await writeFile(descriptor, original);
    }
  });
});
