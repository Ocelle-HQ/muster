import {lstatSync} from "node:fs";
import {join} from "node:path";

export const indexName = "_suite-index.json";
export const fileName = (id: string): string => id.replace(/[^A-Za-z0-9._-]/g, "_") + ".json";

/** Shared `--force` help description — one source for all three registration surfaces (NFR-002). */
export const forceDescription = "overwrite existing cassette targets";

/** Discipline-line text (R2-12 pinned, never reworded): refuse an existing target unless --force. */
export const forceDiscipline = "--force is meaningful only with --record";

/**
 * Refuses existing cassette targets unless `force` is set (BD-002: uniform refusal).
 * Throws a plain Error containing "already exists" — callers rewrite code-bearing
 * errors, so this must stay code-free.
 */
export function assertCassetteTargets(directory: string, names: string[], force: boolean): void {
  if (force) return;
  for (const name of names) {
    if (lstatSync(join(directory, name), {throwIfNoEntry: false})) {
      throw new Error("Cassette target already exists: " + name);
    }
  }
}
