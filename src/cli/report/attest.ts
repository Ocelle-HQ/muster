import { createHash, randomUUID } from "node:crypto";
import type { BigIntStats } from "node:fs";
import { link, lstat, open, readFile, unlink, type FileHandle } from "node:fs/promises";
import { dirname, sep } from "node:path";
import type { Command } from "commander";
import { buildAttestationStatement, normalizeSubjects, serializeStatement } from "../../core/report/attestation.js";
import type { ReportV1 } from "../../core/report/types.js";
import { validateReport } from "../../core/report/validate.js";

interface AttestOptions {
  report: string;
  subject: string[];
  output?: string;
}

interface AttestIo {
  out: (text: string) => void;
  errLine: (text: string) => void;
}

function code(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) return undefined;
  return typeof error.code === "string" ? error.code : undefined;
}

function sameFile(left: BigIntStats, right: BigIntStats): boolean {
  return left.dev === right.dev && left.ino === right.ino;
}

async function cleanupTemporary(temporary: string, handle: FileHandle): Promise<boolean> {
  let removed = true;
  try {
    const entry = await lstat(temporary, { bigint: true });
    if (sameFile(await handle.stat({ bigint: true }), entry)) await unlink(temporary);
  } catch (error) {
    removed = code(error) === "ENOENT";
  }

  try {
    await handle.close();
  } catch {
    return false;
  }
  return removed;
}

async function publish(destination: string, bytes: string, io: AttestIo): Promise<void> {
  const temporary = `${dirname(destination)}${sep}.muster-attest-${randomUUID()}.tmp`;
  const handle = await open(temporary, "wx", 0o600);
  try {
    await handle.writeFile(bytes, "utf8");
    const opened = await handle.stat({ bigint: true });
    const entry = await lstat(temporary, { bigint: true });
    if (!sameFile(opened, entry) || opened.size !== entry.size || opened.mtimeNs !== entry.mtimeNs) {
      throw new Error("temporary output changed");
    }
    await link(temporary, destination);
  } catch (error) {
    await cleanupTemporary(temporary, handle);
    throw error;
  }

  if (!(await cleanupTemporary(temporary, handle))) {
    io.errLine("muster: attest: statement published; temporary output cleanup failed");
  }
}

async function readReport(path: string): Promise<{ report: ReportV1; sha256: string }> {
  let raw: Buffer;
  try {
    raw = await readFile(path);
  } catch {
    throw new Error("cannot read the report");
  }
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(raw));
  } catch {
    throw new Error("report is not valid UTF-8 JSON");
  }
  if (!validateReport(value).valid) throw new Error("report does not satisfy the report-v1 contract");
  return { report: value as ReportV1, sha256: createHash("sha256").update(raw).digest("hex") };
}

export function registerAttestCommand(program: Command, io: AttestIo, setExit: (code: number) => void): void {
  program.command("attest")
    .description("Emit an unsigned in-toto statement for a v1 report")
    .requiredOption("--report <file>", "read a v1 report from this file")
    .requiredOption("--subject <name@sha256:digest>", "bind a named SHA-256 subject (repeatable)",
      (value: string, previous: string[] = []) => [...previous, value])
    .option("--output <file>", "write to a new file instead of stdout")
    .action(async ({ report: path, subject, output }: AttestOptions) => {
      try {
        const subjects = normalizeSubjects(subject);
        if (output === "") throw new Error("--output requires a nonempty filename");
        const { report, sha256 } = await readReport(path);
        const bytes = serializeStatement(buildAttestationStatement(report, sha256, subjects));
        if (output === undefined) io.out(bytes);
        else await publish(output, bytes, io);
      } catch (error) {
        const failure = code(error);
        const message = failure === "EEXIST" ? "output already exists" : failure ? `cannot write output (${failure})`
          : error instanceof Error ? error.message : "cannot emit statement";
        io.errLine(`muster: attest: ${message}`);
        setExit(2);
      }
    });
}
