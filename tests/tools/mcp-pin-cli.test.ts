import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";

describe("tools pin", () => {
  let scratch: string;
  let descriptor: string;
  let output: string;
  const fetchTrap = vi.fn(() => { throw new Error("offline pin must not fetch"); });
  const valid = { tools: [{ name: "lookup", description: "Find a record.", inputSchema: { type: "object" } }] };

  beforeEach(async () => {
    scratch = await mkdtemp(join(tmpdir(), "muster-tools-pin-"));
    descriptor = join(scratch, "tools.json");
    output = join(scratch, "pin.json");
    fetchTrap.mockClear();
    vi.stubGlobal("fetch", fetchTrap);
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await rm(scratch, { recursive: true, force: true });
    expect(fetchTrap).not.toHaveBeenCalled();
  });

  async function pin(destination = output) {
    let stdout = "";
    let stderr = "";
    const status = await runCli(["tools", "pin", descriptor, "--out", destination], {
      out: (text) => { stdout += text; },
      err: (text) => { stderr += text; },
    });
    return { status, stdout, stderr };
  }

  it("writes canonical pin bytes once and preserves the descriptor", async () => {
    const input = JSON.stringify(valid);
    await writeFile(descriptor, input);
    expect(await pin()).toEqual({ status: 0, stdout: "", stderr: "" });
    const text = await readFile(output, "utf8");
    expect(text).toMatch(/^\{"protocolVersion":"2025-06-18","schemaVersion":1,"tools":\[\{"descriptionSha256":"[0-9a-f]{64}","inputSchemaSha256":"[0-9a-f]{64}","name":"lookup"\}\]\}$/u);
    expect(text).not.toContain("Find a record.");
    expect(await readFile(descriptor, "utf8")).toBe(input);
    expect((await readdir(scratch)).sort()).toEqual(["pin.json", "tools.json"]);
  });

  it("reports shape errors and keeps a distinct house policy for empty pin names", async () => {
    await writeFile(descriptor, JSON.stringify({ tools: [{ name: "lookup", inputSchema: { type: "array" } }] }));
    const shape = await pin();
    expect(shape).toMatchObject({ status: 1, stdout: "" });
    expect(shape.stderr).toContain("inputSchema.type");
    expect(shape.stderr).toContain("https://github.com/modelcontextprotocol/modelcontextprotocol/blob/");

    await writeFile(descriptor, JSON.stringify({ tools: [{ name: "", inputSchema: { type: "object" } }] }));
    const policy = await pin();
    expect(policy).toMatchObject({ status: 1, stdout: "" });
    expect(policy.stderr).toContain("Muster pins require a nonempty tool name.");
    expect(policy.stderr).not.toContain("modelcontextprotocol");
    expect(await readdir(scratch)).toEqual(["tools.json"]);
  });

  it("leaves existing destinations and inputs intact, including concurrent claims", async () => {
    const input = JSON.stringify(valid);
    await writeFile(descriptor, input);
    await writeFile(output, "approved pin");
    expect((await pin()).status).toBe(2);
    expect(await readFile(output, "utf8")).toBe("approved pin");
    expect((await pin(descriptor)).status).toBe(2);
    expect(await readFile(descriptor, "utf8")).toBe(input);

    const next = join(scratch, "next.json");
    const results = await Promise.all([pin(next), pin(next)]);
    expect(results.map(({ status }) => status).sort()).toEqual([0, 2]);
    expect(JSON.parse(await readFile(next, "utf8"))).toMatchObject({ schemaVersion: 1 });
    expect((await readdir(scratch)).sort()).toEqual(["next.json", "pin.json", "tools.json"]);
  });

  it("rejects malformed UTF-8 without creating a pin", async () => {
    const malformed = Buffer.concat([
      Buffer.from('{"tools":[{"name":"lookup'),
      Buffer.from([0xc3, 0x28]),
      Buffer.from('","inputSchema":{"type":"object"}}]}'),
    ]);
    await writeFile(descriptor, malformed);

    const result = await pin();
    expect(result).toMatchObject({ status: 2, stdout: "" });
    expect(result.stderr).toMatch(/utf-8/i);
    expect(await readdir(scratch)).toEqual(["tools.json"]);
    expect(await readFile(descriptor)).toEqual(malformed);
  });

  it("preserves a literal replacement character encoded as valid UTF-8", async () => {
    const name = "lookup\uFFFD";
    await writeFile(descriptor, JSON.stringify({ tools: [{ ...valid.tools[0], name }] }));
    expect(await pin()).toEqual({ status: 0, stdout: "", stderr: "" });
    expect(JSON.parse(await readFile(output, "utf8"))).toMatchObject({ tools: [{ name }] });
  });

  it("classifies unreadable, malformed and unsupported descriptor files as execution errors", async () => {
    expect((await pin()).status).toBe(2);
    for (const raw of ["{", "[]", '{"result":{"tools":[]}}']) {
      await writeFile(descriptor, raw);
      expect((await pin()).status).toBe(2);
      expect(await readdir(scratch)).toEqual(["tools.json"]);
    }
  });
});
