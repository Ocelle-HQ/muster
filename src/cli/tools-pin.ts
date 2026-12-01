import { link, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { buildMcpPin, type McpFinding } from "../adapters/tools/mcp.js";
import { canonicalJson } from "../core/canonical-json.js";

function formatFinding(finding: McpFinding): string {
  const name = finding.toolName === undefined ? "" : " " + JSON.stringify(finding.toolName)
    .replace(/[\u007f-\u009f\u2028\u2029]/gu, (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"));
  return `tools[${finding.index}]${name}.${finding.field}: ${finding.message} (${finding.citedRubric})`;
}

export async function writeToolsPin(
  descriptorPath: string,
  outputPath: string,
  onFinding: (text: string) => void
): Promise<0 | 1> {
  const bytesIn = await readFile(descriptorPath);
  // Preserve a BOM for JSON.parse to handle as before.
  const source = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytesIn);
  const descriptor: unknown = JSON.parse(source);
  const result = buildMcpPin(descriptor);
  if (!result.ok) {
    for (const finding of result.findings) onFinding(formatFinding(finding));
    return 1;
  }

  const bytes = canonicalJson(result.pin);
  const output = resolve(outputPath);
  const scratch = await mkdtemp(join(dirname(output), ".muster-tools-pin-"));
  try {
    const complete = join(scratch, "pin.json");
    await writeFile(complete, bytes, { encoding: "utf8", flag: "wx" });
    // The destination is published exclusively only after all bytes are written.
    await link(complete, output);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
  return 0;
}
