// Run from the package root: `pnpm exec tsx scripts/migrate-cassettes-v2.mts`.
// In-place migration of the committed cassette fixtures to schemaVersion "2"
// with exchangeDigest (mission cassette-integrity-01M9XE8E, FR-004/IC-04):
// per case file, add each exchange's digest + bump the version; per suite
// index, bump the version only. Files without a `schemaVersion` (the 7
// non-cassette JSONs — behavioral manifests, tick-state) are skipped.
// Idempotent: re-running on an already-v2 tree is a byte no-op.
// Regenerate-not-merge: this script's output is authoritative for
// fixtures/cassettes/** — no hand edits.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { computeExchangeDigest } from "../src/core/cassette/digest.js";
import { SCHEMA_VERSION, type CassetteExchange } from "../src/core/cassette/types.js";
import { canonicalJson } from "../src/core/canonical-json.js";

const root = resolve("fixtures", "cassettes");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path);
    return name.endsWith(".json") ? [path] : [];
  });
}

let migrated = 0;
let alreadyCurrent = 0;
let skipped = 0;
for (const path of walk(root).sort()) {
  const raw = readFileSync(path, "utf8");
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || !("schemaVersion" in parsed)) {
    skipped++; // Non-cassette JSON: behavioral manifest, tick-state — never touched.
    continue;
  }
  const file = parsed as Record<string, unknown>;
  if (Array.isArray(file.exchanges)) {
    for (const exchange of file.exchanges as CassetteExchange[]) {
      exchange.exchangeDigest = computeExchangeDigest(exchange);
    }
  }
  file.schemaVersion = SCHEMA_VERSION;
  const next = canonicalJson(file);
  if (next === raw) {
    alreadyCurrent++;
    continue;
  }
  writeFileSync(path, next, "utf8");
  migrated++;
}
console.log(`cassettes v2: ${migrated} migrated, ${alreadyCurrent} already current, ${skipped} non-cassettes skipped`);