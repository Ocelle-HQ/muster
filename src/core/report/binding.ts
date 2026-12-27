import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { parse, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalJson } from "../canonical-json.js";
import type { ReportArtifact } from "./types.js";

export interface ReportInputObservation {
  readonly role: ReportArtifact["role"];
  /** Absolute access sequence, which may contain dot segments or aliases. */
  readonly path: string;
  readonly sha256: string;
}

const scopes = new AsyncLocalStorage<ReportInputObservation[]>();
const sha256 = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");

export function createReportInputCapture() {
  const observations: ReportInputObservation[] = [];
  return {
    run<T>(work: () => T): T {
      return scopes.run(observations, work);
    },
    snapshot(): readonly ReportInputObservation[] {
      return observations.slice();
    },
  };
}

function recordInput(
  observations: ReportInputObservation[], path: string | undefined, role: ReportArtifact["role"], bytes: Buffer,
): void {
  if (path !== undefined) observations.push({ role, path, sha256: sha256(bytes) });
}

/**
 * Observe the complete Buffer already obtained by a native reader, before decoding.
 * After an async read, pass the absolute path or file URL fixed before opening.
 */
export function observeReportInput(path: string | URL, role: ReportArtifact["role"], bytes: Buffer): void {
  const observations = scopes.getStore();
  if (observations !== undefined) recordInput(observations, anchorReadPath(path), role, bytes);
}

export function readReportInputSync(path: string | URL, role: ReportArtifact["role"]): Buffer {
  const observations = scopes.getStore();
  if (observations === undefined) return readFileSync(path);
  const inputPath = anchorReadPath(path);
  const bytes = readFileSync(path);
  recordInput(observations, inputPath, role, bytes);
  return bytes;
}

function anchorReadPath(path: string | URL): string | undefined {
  if (typeof path !== "string") return fileURLToPath(path);
  if (path === "") return undefined;
  const { root } = parse(path);
  if (root !== "") {
    // Drive-relative and drive-root-relative Windows paths depend on native process state.
    if (process.platform === "win32" && root.length <= 2) return undefined;
    return path;
  }
  const cwd = process.cwd();
  // Keep the original suffix so the filesystem resolves symlinks and dot segments.
  return cwd + (cwd.endsWith(sep) ? "" : sep) + path;
}

export async function readReportInput(path: string | URL, role: ReportArtifact["role"]): Promise<Buffer> {
  const observations = scopes.getStore();
  if (observations === undefined) return readFile(path);
  const inputPath = anchorReadPath(path);
  // The async open can occur after cwd changes; use the frozen raw access path.
  const bytes = await readFile(inputPath ?? path);
  recordInput(observations, inputPath, role, bytes);
  return bytes;
}

function compare(left: string, right: string): number {
  return left < right ? -1 : Number(left > right);
}

/** Project private internal paths using the invocation's existing location and privacy policy. */
export function projectReportArtifacts(
  inputs: readonly ReportInputObservation[],
  identify: (input: ReportInputObservation) => string | undefined,
): ReportArtifact[] {
  const artifacts = new Map<string, ReportArtifact>();
  for (const input of inputs) {
    const id = identify(input);
    if (id === undefined) continue;
    const { role, sha256 } = input;
    artifacts.set(canonicalJson([role, id, sha256]), { role, id, sha256 });
  }
  return [...artifacts.values()].sort((left, right) =>
    compare(left.role, right.role) || compare(left.id, right.id) || compare(left.sha256, right.sha256),
  );
}

/** Bind only index and case snapshots selected by the native replay path. */
export function replayCassetteDigest(files: readonly (readonly [filename: string, sha256: string])[]): string | undefined {
  if (files.length === 0) return undefined;
  const unique = new Map(files.map((file) => [canonicalJson(file), file]));
  const sorted = [...unique.values()].sort(([leftName, leftHash], [rightName, rightHash]) =>
    compare(leftName, rightName) || compare(leftHash, rightHash),
  );
  return sha256(canonicalJson(sorted));
}
