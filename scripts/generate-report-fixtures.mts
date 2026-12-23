// Run from the package root with pnpm fixtures:report [output-directory].
import { copyFile, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runCli } from "../src/cli/index.js";
import { validateReport } from "../src/core/report/index.js";

export const reportFixtureInputs = [
  ["claude-subagent", ["claude-subagent", "check", "examples/claude-subagent/agents"]],
  ["cursor-rules", ["cursor-rules", "check", "examples/cursor-rules/rules"]],
  ["check", ["check", "cts/fixtures/minimal/missing_mandatory/Soul.md"]],
  ["cts", ["cts", "run", "cts/manifest.yaml", "--filter", "minimal*"]],
  ["behave", ["behave", "run", "examples/behave/manifest.yaml"]],
  ["memory", ["memory", "run", "examples/memory/manifest.json"]],
  ["memory-utilization", ["memory-utilization", "run", "examples/memory-utilization/manifest.json"]],
  ["crosslayer", ["crosslayer", "run", "fixtures/crosslayer/manifest.yaml", "--static-only"]],
  ["a2a", ["a2a", "run", "examples/a2a/manifest.json"]],
  ["heartbeat", ["heartbeat", "run", "examples/heartbeat/manifest.json"]],
  ["skills", ["skills", "run", "examples/skills/manifest.yaml"]],
  ["sop", ["sop", "run", "examples/sop/manifest.yaml"]],
  ["tools", ["tools", "run", "examples/tools/mcp/manifest.yaml"]],
  ["skprofile", ["skprofile", "run", "fixtures/skprofile/manifest.yaml"]],
] as const;

async function generate(outputDir: string, name: string, args: readonly string[]): Promise<void> {
  const temporary = await mkdtemp(join(tmpdir(), "muster-report-golden-"));
  try {
    let diagnostic = "";
    const exit = await runCli([...args, "--report", temporary, "--report-format", "json"], {
      out: () => {},
      err: text => { diagnostic += text; },
      clientFactory: () => ({ async chat() { return "A deterministic sample response."; } }),
      skillsTriggerClientFactory: () => ({ async chatWithTools() { return null; } }),
    });
    const files = await readdir(temporary);
    if (files.length !== 1 || files[0] === undefined) {
      throw new Error(name + ": expected one report. " + diagnostic);
    }
    const bytes = await readFile(join(temporary, files[0]));
    const report = JSON.parse(bytes.toString("utf8"));
    const validation = validateReport(report);
    if (!validation.valid || report.exitCode !== exit) {
      throw new Error(name + ": " + JSON.stringify(validation.issues));
    }
    await writeFile(join(outputDir, name + ".json"), bytes);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  const outputDir = resolve(process.argv[2] ?? "fixtures/report");
  await mkdir(outputDir, { recursive: true });
  for (const name of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY",
    "MUSTER_A2A_ENDPOINT", "MUSTER_A2A_TOKEN", "MUSTER_MODEL"]) delete process.env[name];
  // This process is the offline generator. Never fall through to live transport.
  globalThis.fetch = async () => { throw new Error("offline fixture transport"); };
  for (const [name, args] of reportFixtureInputs) await generate(outputDir, name, args);

  // The two discrimination recipes are inputs. Alternate destinations receive
  // the same source bytes so the controls can be run against the exported set.
  const controlDir = resolve("fixtures/report/control");
  const targetDir = join(outputDir, "control");
  if (targetDir !== controlDir) {
    await mkdir(targetDir, { recursive: true });
    for (const name of ["sop-time.json", "privacy-transcript.json"]) {
      await copyFile(join(controlDir, name), join(targetDir, name));
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
