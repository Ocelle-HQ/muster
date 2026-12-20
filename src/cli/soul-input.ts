import { lstat, realpath, type FileHandle } from "node:fs/promises";
import * as paths from "node:path";
import { observeReportInput } from "../core/report/binding.js";
import { inputVolume, isContainedInput, openCheckedFile, sameFile } from "../core/verified-file.js";

const ROOT_ERROR = "MUSTER_SOUL_ROOT must name an absolute, accessible directory.";
const FILE_ERROR_BASE = "Soul input is not a verified file inside the trusted Soul root";
const RESTRICTION_ERROR = "reference escapes the restricted base directory";

function fullyQualified(path: string): boolean {
  return inputVolume(paths.parse(paths.normalize(path)).root, paths) !== undefined;
}

export async function makeSoulInput(cwd: string, capturedRoot?: string) {
  const setting = capturedRoot ?? process.env["MUSTER_SOUL_ROOT"] ?? cwd;
  const fileError = capturedRoot === undefined
    ? `${FILE_ERROR_BASE} (the working directory by default; set MUSTER_SOUL_ROOT to choose another).`
    : `${FILE_ERROR_BASE} (the repository root).`;
  if (!fullyQualified(setting)) throw new Error(ROOT_ERROR);
  const root = paths.resolve(setting);
  const physicalRoot = await realpath(root).catch(() => { throw new Error(ROOT_ERROR); });
  if (!(await lstat(physicalRoot).catch(() => undefined))?.isDirectory()) throw new Error(ROOT_ERROR);

  function checkSpelling(path: string): void {
    if (!path || (paths.parse(path).root && !fullyQualified(path))) throw new Error(fileError);
  }

  function positional(path: string): string {
    checkSpelling(path);
    return paths.resolve(cwd, path);
  }

  function containsLexically(base: string, logical: string): boolean {
    const relative = paths.relative(base, logical);
    // Windows lexical lookup accepts native case aliases. The real path must
    // still match each trusted directory component exactly before opening.
    return relative !== "" && relative !== ".." && !relative.startsWith(".." + paths.sep) && !paths.isAbsolute(relative);
  }

  async function read(
    logical: string,
    role: "checked-file" | "fixture",
    options?: { restrictTo?: string; maxBytes?: number },
  ): Promise<Buffer> {
    if (!containsLexically(root, logical) && !containsLexically(physicalRoot, logical)) throw new Error(fileError);
    const physical = await realpath(logical);
    if (!isContainedInput(physicalRoot, physical)) throw new Error(fileError);

    if (options?.restrictTo !== undefined) {
      const restriction = await realpath(options.restrictTo).catch(() => { throw new Error(RESTRICTION_ERROR); });
      if (!isContainedInput(restriction, physical)) throw new Error(RESTRICTION_ERROR);
    }

    const before = await lstat(physical, { bigint: true });
    if (!before.isFile() || before.ino <= 0n) throw new Error(fileError);
    const maxBytes = options?.maxBytes;
    if (maxBytes !== undefined && before.size > BigInt(maxBytes)) {
      throw new Error("Rule pack Markdown exceeds the 1 MiB size limit.");
    }
    const handle = await openCheckedFile(physical);
    let bytes: Buffer;
    try {
      const stillVerified = async () => sameFile(before, await handle.stat({ bigint: true })) &&
        await realpath(logical) === physical && sameFile(before, await lstat(physical, { bigint: true }));
      if (!await stillVerified()) throw new Error(fileError);
      bytes = maxBytes === undefined
        ? await handle.readFile()
        : await readBounded(handle, before.size);
      if (BigInt(bytes.length) !== before.size || !await stillVerified()) throw new Error(fileError);
    } finally {
      await handle.close();
    }
    observeReportInput(logical, role, bytes);
    return bytes;
  }

  return { checkSpelling, positional, read };
}

async function readBounded(file: FileHandle, size: bigint): Promise<Buffer> {
  const buffer = Buffer.alloc(Number(size) + 1);
  let offset = 0;
  while (offset < buffer.length) {
    const { bytesRead } = await file.read(buffer, offset, buffer.length - offset, null);
    if (bytesRead === 0) break;
    offset += bytesRead;
  }
  return buffer.subarray(0, offset);
}

export type SoulInput = Awaited<ReturnType<typeof makeSoulInput>>;
