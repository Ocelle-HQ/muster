import { InvalidArgumentError, type Command } from "commander";

import { writeReport, type ReportWriteRequest } from "./writer.js";

export interface ReportOptions {
  directory: string;
  includeTranscripts: boolean;
  includeTiming: boolean;
}

export function registerReportOptions(command: Command): Command {
  return command
    .option("--report <dir>", "write a separate v1 report to this directory", (value: string) => {
      if (value.trim() === "") throw new InvalidArgumentError("must specify a nonempty directory");
      return value;
    })
    .option("--report-format <list>", "report formats (default: json)", (value: string) => {
      if (value !== "json") throw new InvalidArgumentError("only json is supported");
      return value;
    })
    .option("--report-include-transcripts", "include sanitized transcripts in the report")
    .option("--report-include-timing", "include timing metadata in the report");
}

export function readReportOptions(command: Command): ReportOptions | undefined {
  const options = command.opts<{
    report?: string;
    reportIncludeTranscripts?: boolean;
    reportIncludeTiming?: boolean;
  }>();
  if (options.report === undefined) return undefined;
  return {
    directory: options.report,
    includeTranscripts: options.reportIncludeTranscripts === true,
    includeTiming: options.reportIncludeTiming === true,
  };
}

export type ReportExitCode = ReportWriteRequest["report"]["exitCode"];
export type DeferReport = (prepare: (
  exitCode: ReportExitCode
) => ReportWriteRequest | Promise<ReportWriteRequest>) => void;

export function createReportFinalizer(errLine: (line: string) => void) {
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
        await writeReport(await prepare(exitCode));
      } catch (error) {
        errLine(`muster: could not write report: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    return exitCode;
  }
  return { defer, finish };
}
