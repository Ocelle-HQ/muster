import { lstat, realpath } from "node:fs/promises";
import * as nativePath from "node:path";
import { observeReportInput, readReportInput } from "../core/report/binding.js";
import { isContainedInput, openCheckedFile, sameFile, type InputStat, type PathRules } from "../core/verified-file.js";

export { isContainedInput } from "../core/verified-file.js";

type Field = "$ref" | "fixturePath";

export class ManifestInputError extends Error {
  constructor(field: Field) {
    super(`Path traversal rejected: ${field} is not a verified file inside the manifest directory.`);
  }
}

function unavailable(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error &&
    (error.code === "ENOENT" || error.code === "ENOTDIR");
}

const fileIO = {
  realpath: (path: string) => realpath(path),
  stat: (path: string): Promise<InputStat> => lstat(path, { bigint: true }),
  open: openCheckedFile,
};

type InputIO = Pick<typeof fileIO, "realpath" | "stat"> & {
  open: (path: string) => Promise<{
    stat: (options: { bigint: true }) => Promise<InputStat>;
    readFile: () => Promise<Buffer>;
    close: () => Promise<void>;
  }>;
};

export function manifestInputs(directory: string, io: InputIO = fileIO, paths: PathRules = nativePath) {
  type Approved = { physical: string; stat: InputStat };
  let physicalRoot: Promise<string> | undefined;
  const approved = new Map<string, Approved>();

  async function inspect(logical: string, field: Field): Promise<Approved> {
    if (!isContainedInput(directory, logical, paths)) throw new ManifestInputError(field);
    const root = await (physicalRoot ??= io.realpath(directory)).catch(() => { throw new ManifestInputError(field); });
    const physical = await io.realpath(logical);
    if (!isContainedInput(root, physical, paths)) throw new ManifestInputError(field);
    const stat = await io.stat(physical);
    if (!stat.isFile() || stat.ino <= 0n) throw new ManifestInputError(field);
    return { physical, stat };
  }

  function resolveRelative(path: string, field: Field): string {
    if (paths.sep === "\\" && /^[A-Za-z]:/.test(path)) throw new ManifestInputError(field);
    return paths.resolve(directory, path);
  }

  return {
    async preflight(path: string): Promise<void> {
      if (paths.isAbsolute(path)) return;
      const logical = resolveRelative(path, "fixturePath");
      const prior = approved.get(logical);
      try {
        const current = await inspect(logical, "fixturePath");
        if (prior && (prior.physical !== current.physical || !sameFile(prior.stat, current.stat))) {
          throw new ManifestInputError("fixturePath");
        }
        approved.set(logical, current);
      } catch (error) {
        if (prior || !unavailable(error)) throw new ManifestInputError("fixturePath");
      }
    },
    async read(path: string, field: Field): Promise<Buffer> {
      if (paths.isAbsolute(path)) return readReportInput(paths.resolve(directory, path), "fixture");
      const logical = resolveRelative(path, field);

      const prior = approved.get(logical);
      let current: Approved;
      try {
        current = await inspect(logical, field);
      } catch (error) {
        if (!prior && unavailable(error)) throw error;
        throw new ManifestInputError(field);
      }
      if (prior && (prior.physical !== current.physical || !sameFile(prior.stat, current.stat))) {
        throw new ManifestInputError(field);
      }
      const handle = await io.open(current.physical).catch(() => { throw new ManifestInputError(field); });
      let bytes: Buffer;
      try {
        if (!sameFile(current.stat, await handle.stat({ bigint: true }))) throw new ManifestInputError(field);
        bytes = await handle.readFile();
        if (BigInt(bytes.length) !== current.stat.size || !sameFile(current.stat, await handle.stat({ bigint: true }))) {
          throw new ManifestInputError(field);
        }
      } catch {
        throw new ManifestInputError(field);
      } finally {
        await handle.close();
      }
      observeReportInput(logical, "fixture", bytes);
      return bytes;
    },
  };
}

export type ManifestInputs = ReturnType<typeof manifestInputs>;
