import { InvalidArgumentError, type Command } from "commander";

import { registerFindingPolicyOptions } from "./policy-options.js";
import { reportFormats, writeReport, type ReportFormat, type ReportWriteRequest } from "./writer.js";

export interface ReportOptions {
  directory: string;
  formats: readonly ReportFormat[];
  includeTranscripts: boolean;
  includeTiming: boolean;
  includeModel?: boolean;
}

export function registerReportOptions(command: Command, policy = false): Command {
  if (policy) registerFindingPolicyOptions(command);
  return command
    .option("--report <dir>", "write a separate v1 report to this directory", (value: string) => {
      if (value.trim() === "") throw new InvalidArgumentError("must specify a nonempty directory");
      return value;
    })
    .option("--report-format <list>", "report formats: json, md, junit (status), sarif (static findings); default: json", (value: string): readonly ReportFormat[] => {
      const tokens = value.split(",");
      const selected = reportFormats.filter(format => tokens.includes(format));
      if (selected.length !== tokens.length) {
        throw new InvalidArgumentError("use json, md, or both without duplicates; junit and sarif can also be selected alone or combined");
      }
      return selected;
    })
    .option("--report-include-transcripts", "include sanitized transcripts in the report")
    .option("--report-include-model", "include safe requested model and observed sampling in the report")
    .option("--report-include-timing", "include timing metadata in the report");
}

export function readReportOptions(command: Command): ReportOptions | undefined {
  const options = command.opts<{
    report?: string;
    reportFormat?: readonly ReportFormat[];
    reportIncludeTranscripts?: boolean;
    reportIncludeTiming?: boolean;
    reportIncludeModel?: boolean;
  }>();
  if (options.report === undefined) return undefined;
  return {
    directory: options.report,
    formats: options.reportFormat ?? ["json"],
    includeTranscripts: options.reportIncludeTranscripts === true,
    ...(options.reportIncludeModel === true && {includeModel:true}),
    includeTiming: options.reportIncludeTiming === true,
  };
}

export type ReportExitCode = ReportWriteRequest["report"]["exitCode"];
export type DeferReport = (prepare: (
  exitCode: ReportExitCode
) => ReportWriteRequest | Promise<ReportWriteRequest>) => void;

export function createReportFinalizer(errLine: (line: string) => void, publish = writeReport) {
  let pending: Parameters<DeferReport>[0] | undefined;
  const defer: DeferReport = (prepare) => { pending = prepare; };
  async function finish(exitCode: number): Promise<number> {
    if (pending) {
      const prepare = pending;
      pending = undefined;
      try {
        if (exitCode !== 0 && exitCode !== 1 && exitCode !== 2) {
          throw new Error("unexpected command exit status");
        }
        await publish(await prepare(exitCode));
      } catch (error) {
        errLine(`muster: could not write report: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    return exitCode;
  }
  return { defer, finish, cancel() { pending = undefined; } };
}
