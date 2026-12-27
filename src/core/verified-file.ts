import { constants, type BigIntStats } from "node:fs";
import { open } from "node:fs/promises";
import * as nativePath from "node:path";

export type PathRules = Pick<typeof nativePath, "isAbsolute" | "normalize" | "parse" | "resolve" | "sep">;
export type InputStat = Pick<BigIntStats, "isFile" | "ino" | "dev" | "size" | "ctimeNs" | "mtimeNs">;

export function openCheckedFile(path: string) {
  return open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
}

export function inputVolume(root: string, paths: PathRules): string | undefined {
  if (paths.sep !== "\\") return root === "/" ? root : undefined;
  if (/^[A-Za-z]:\\$/.test(root)) return root.toUpperCase();
  // Only fully qualified drive and ordinary UNC volumes can form a trusted root.
  if (/^\\\\[^\\]+\\[^\\]+\\$/.test(root) && !root.startsWith("\\\\?\\") && !root.startsWith("\\\\.\\")) {
    return root;
  }
  return undefined;
}

export function isContainedInput(root: string, candidate: string, paths: PathRules = nativePath): boolean {
  const parent = paths.normalize(root);
  const child = paths.normalize(candidate);
  const parentRoot = paths.parse(parent).root;
  const childRoot = paths.parse(child).root;
  const volume = inputVolume(parentRoot, paths);
  if (volume === undefined || volume !== inputVolume(childRoot, paths)) return false;

  // Windows relative() folds ordinary component casing, even on case-sensitive directories.
  const parentParts = parent.slice(parentRoot.length).split(paths.sep).filter(Boolean);
  const childParts = child.slice(childRoot.length).split(paths.sep).filter(Boolean);
  return childParts.length > parentParts.length &&
    parentParts.every((component, index) => component === childParts[index]);
}
export function sameFile(expected: InputStat, actual: InputStat): boolean {
  return actual.isFile() && expected.ino > 0n && expected.dev === actual.dev && expected.ino === actual.ino &&
    expected.size === actual.size && expected.ctimeNs === actual.ctimeNs && expected.mtimeNs === actual.mtimeNs;
}
