import { randomUUID } from "node:crypto";
import { link, mkdtemp, open, readFile, unlink } from "node:fs/promises";
import { basename, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { Command } from "commander";
import { canonicalJson } from "../core/canonical-json.js";
import { mergeReports, validateReport, type ReportV1 } from "../core/report/index.js";
import type { RunCliOptions } from "./index.js";
import { loadRepoConfig, type RepoConfig, type RepoLayer } from "./repo-config.js";
import { createRepoInvocation, dispatchRepoLayer, hasRepoModelCases, repoOperationalReport, type RepoInvocation } from "./repo-dispatch.js";
import { initRepository } from "./repo-init.js";
import { captureRepoLayer, type CapturedRepoLayer } from "./repo-inputs.js";
import { reportTextRedactor } from "./report/privacy.js";
import { portableDiagnosticText } from "./report/static.js";
import { ensureReportDirectory, writeReport, type ReportWriteRequest } from "./report/writer.js";

interface RunOptions {
  config?: string;
  report?: string;
}

interface RepoIo {
  outLine: (text: string) => void;
  errLine: (text: string) => void;
}

interface NativeDispatch {
  runner: typeof import("./index.js").runCli;
  options: Pick<RunCliOptions, "clientFactory" | "skillsTriggerClientFactory" | "toolsFetcher">;
}

function safeDiagnostic(error: unknown): string {
  const message = error instanceof Error ? error.message : "Repository operation failed.";
  return reportTextRedactor([])(portableDiagnosticText(message, () => undefined))
    .replace(/[\u0000-\u001f\u007f-\u009f]+/gu, " ");
}

/** Like `safeDiagnostic` without the `portableDiagnosticText` fold: the run-action stderr line names the operator-given input verbatim (FR-001). */
function runActionDiagnostic(error: unknown): string {
  const message = error instanceof Error ? error.message : "Repository operation failed.";
  return reportTextRedactor([])(message).replace(/[\u0000-\u001f\u007f-\u009f]+/gu, " ");
}

function contains(root: string, child: string): boolean {
  const fragment = relative(root, child);
  return !isAbsolute(fragment) && fragment !== ".." && !fragment.startsWith(".." + sep);
}

function outputParent(root: string, config: RepoConfig, output: string): string {
  if (output.trim() === "") throw new Error("Repository report directory must be nonempty.");
  const parent = resolve(root, output);
  if (!contains(root, parent)) throw new Error("Repository report directory must be inside the configuration root.");
  for (const layer of ["claude-subagent", "cursor-rules"] as const) {
    const directory = config.layers[layer];
    if (directory !== undefined && contains(resolve(root, directory), parent)) {
      throw new Error(`Repository report directory must be outside the checked ${layer} directory.`);
    }
  }
  return parent;
}

async function publishMerged(directory: string, report: ReportV1, io: RepoIo): Promise<void> {
  if (!validateReport(report).valid) throw new Error("Repository aggregate failed v1 validation.");
  const stage = join(directory, `.merge-${randomUUID()}.tmp`);
  const destination = join(directory, "merged.json");
  const bytes = canonicalJson(report);
  const handle = await open(stage, "wx", 0o600);
  try {
    await handle.writeFile(bytes, "utf8");
    await link(stage, destination);
    if (await readFile(destination, "utf8") !== bytes) throw new Error("Repository aggregate changed after publication.");
  } finally {
    await handle.close().catch(() => io.errLine("muster: repository aggregate temporary handle cleanup failed"));
    await unlink(stage).catch(() => io.errLine("muster: repository aggregate temporary file cleanup failed"));
  }
}

type LayerInput = { layer: RepoLayer } & ({ captured: CapturedRepoLayer } | { error: unknown });
type LayerPlan = LayerInput & { fallback: ReportWriteRequest };

async function collectLayer(
  plan: LayerPlan, invocation: RepoInvocation, native: NativeDispatch, io: RepoIo,
) {
  const { layer, fallback } = plan;
  try {
    if ("error" in plan) throw plan.error;
    return await dispatchRepoLayer(layer, plan.captured, invocation, fallback.directory, native.options, native.runner);
  } catch (error) {
    io.errLine(`muster: ${layer}: ${safeDiagnostic(error)}`);
    return { exitCode: 2, request: fallback };
  }
}

async function publishCohort(
  plans: readonly LayerPlan[], directory: string, version: string, invocation: RepoInvocation,
  native: NativeDispatch, io: RepoIo,
): Promise<number> {
  let exit = 0;
  const reports = [];
  const publishedNames = new Set<string>();
  for (const plan of plans) {
    const { layer } = plan;
    const { exitCode, request } = await collectLayer(plan, invocation, native, io);
    exit = Math.max(exit, exitCode);
    try {
      if (!request || request.directory !== directory) throw new Error("Native report is absent or has an unexpected destination.");
      const filename = request.identity.filename;
      if (basename(filename) !== filename || filename === "merged.json" || publishedNames.has(filename)) {
        throw new Error("Native report has an unsafe or duplicate destination.");
      }
      publishedNames.add(filename);
      await writeReport(request);
      if (await readFile(join(directory, filename), "utf8") !== canonicalJson(request.report)) {
        throw new Error("Published native report differs from the collected evidence.");
      }
      reports.push({ filename, report: request.report });
      const { skipped } = request.report.counts;
      io.outLine(`${layer}: effective exit ${exitCode}, native exit ${request.report.exitCode}, ${skipped} skipped${exitCode === 2 ? " (operational failure)" : ""}`);
    } catch (error) {
      io.errLine(`muster: ${layer}: report publication failed: ${safeDiagnostic(error)}`);
      exit = 2;
    }
  }

  if (reports.length !== plans.length) {
    io.errLine("muster: repository report cohort is incomplete; no merged report was published");
    return 2;
  }
  try {
    const merged = mergeReports(reports, version);
    await publishMerged(directory, merged, io);
    io.outLine(`Merged native exit: ${merged.exitCode}`);
    return exit;
  } catch (error) {
    io.errLine(`muster: repository merge failed: ${safeDiagnostic(error)}`);
    return 2;
  }
}

async function runRepository(options: RunOptions, io: RepoIo, version: string, native: NativeDispatch): Promise<number> {
  const configPath = options.config ?? "muster.yaml";
  if (configPath.trim() === "") throw new Error("Repository configuration path must be nonempty.");
  const { root, config } = await loadRepoConfig(configPath);
  const layers = (Object.keys(config.layers) as RepoLayer[]).sort((left, right) => left < right ? -1 : Number(left > right));
  if (layers.length === 0) throw new Error("Repository has no configured layers.");
  const parent = outputParent(root, config, options.report ?? ".muster/reports");
  const invocation = createRepoInvocation(config);
  const enumerated = new Set<string>();
  const inputs: LayerInput[] = [];
  try {
    for (const layer of layers) {
      try {
        const policy = config.policies?.[layer];
        const beforePolicy = invocation.baseUrl && (policy?.baseline || policy?.waivers)
          ? async (inputPath: string) => {
            if (await hasRepoModelCases(layer, inputPath)) {
              throw new Error("Finding policy requires a passive configured layer.");
            }
          }
          : undefined;
        const captured = await captureRepoLayer(root, layer, config, path => { enumerated.add(path); }, beforePolicy);
        inputs.push({ layer, captured });
      } catch (error) {
        inputs.push({ layer, error });
      }
    }
    for (const path of enumerated) {
      if (contains(resolve(root, path), parent)) {
        throw new Error(`Repository report directory must be outside enumerated input ${JSON.stringify(path)}.`);
      }
    }

    await ensureReportDirectory(parent);
    const directory = await mkdtemp(join(parent, "run-"));
    const plans = await Promise.all(inputs.map(async input => ({
      ...input, fallback: await repoOperationalReport(input.layer, root, config.layers[input.layer]!, directory),
    })));
    const filenames = new Set(plans.map(({ fallback }) => fallback.identity.filename));
    if (filenames.size !== plans.length) throw new Error("Repository layers share a native report destination.");
    io.outLine(`Repository reports: ${JSON.stringify(directory)}`);
    return await publishCohort(plans, directory, version, invocation, native, io);
  } finally {
    for (const input of inputs) {
      if ("captured" in input) {
        await input.captured.cleanup().catch(() => io.errLine(`muster: ${input.layer}: input snapshot cleanup failed`));
      }
    }
  }
}

export function registerRepoCommands(
  program: Command, io: RepoIo, setExit: (code: number) => void, version: string, native: NativeDispatch,
): void {
  program.command("init").description("Discover local conformance inputs and write muster.yaml")
    .action(async () => {
      try {
        const { created, diagnostics } = await initRepository(process.cwd());
        for (const note of diagnostics) io.errLine(`muster: ${note}`);
        io.outLine(created.length ? `Created ${created.join(", ")}` : "Repository configuration already exists.");
      } catch (error) {
        io.errLine(`muster: ${safeDiagnostic(error)}`);
        setExit(2);
      }
    });
  program.command("run").description("Run the layers configured for this repository")
    .option("--config <file>", "load an explicit configuration file (default: muster.yaml)")
    .option("--report <dir>", "select a report parent inside the configuration root")
    .action(async (options: RunOptions) => {
      try {
        setExit(await runRepository(options, io, version, native));
      } catch (error) {
        io.errLine(`muster: ${runActionDiagnostic(error)}`);
        setExit(2);
      }
    });
}
