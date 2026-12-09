import { parseDocument } from "yaml";
import { canonicalJson } from "../canonical-json.js";
import type { Finding } from "./types.js";

export const FINGERPRINT_SCHEME = "muster-finding-v2";
const fingerprintPattern = /^[a-f0-9]{64}$/u;

export interface FindingBaseline {
  readonly fingerprintScheme: typeof FINGERPRINT_SCHEME;
  readonly fingerprints: readonly string[];
}

type Suppression = NonNullable<Finding["suppression"]>;
export type FindingWaiver = Suppression & ({ fingerprint: string } | { ruleId: string; path: string });

export interface FindingPolicyTarget {
  /** Unique key of this projected occurrence, independent of printed messages. */
  readonly key: string;
  readonly fingerprint: string;
  readonly ruleId: string;
  /** A verified project-root-relative source location, if available. */
  readonly path?: string;
  readonly waiverOnly?: boolean;
  readonly eligibility: "eligible" | "not-actionable" | "behavioral" | "errored";
}

export interface FindingPolicyOptions {
  readonly targets: readonly FindingPolicyTarget[];
  readonly baseline?: FindingBaseline;
  readonly waivers?: readonly FindingWaiver[];
  readonly asOf?: string;
  readonly prune?: boolean;
  readonly residualExit: 0 | 1 | 2;
}

export interface FindingPolicyAnnotation {
  key: string;
  baselineState?: "new" | "unchanged";
  suppression?: Suppression;
}

interface StaleWaiver {
  entryIndex: number;
  reason: "expired" | "unmatched";
}

type PolicyIssue =
  | { entryIndex: number; reason: "prohibited-target" }
  | { entryIndex: number; reason: "overlap"; otherEntryIndex: number };

export type FindingPolicyResult =
  | { status: "invalid"; exitCode: 2; issues: PolicyIssue[] }
  | {
    status: "evaluated";
    exitCode: 0 | 1 | 2;
    annotations: FindingPolicyAnnotation[];
    stale: StaleWaiver[];
    survivingWaivers: readonly FindingWaiver[];
    waivedFindings: number;
  };

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasFields(value: Record<string, unknown>, fields: readonly string[]): boolean {
  return Object.keys(value).length === fields.length && fields.every((field) => Object.hasOwn(value, field));
}

function nonempty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFingerprint(value: unknown): value is string {
  return typeof value === "string" && fingerprintPattern.test(value);
}

export function isFindingPolicyDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseFindingBaseline(source: string): FindingBaseline {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    throw new Error("Invalid baseline JSON.");
  }
  if (!object(value) || !hasFields(value, ["fingerprintScheme", "fingerprints"])) {
    throw new Error("Baseline must contain exactly fingerprintScheme and fingerprints.");
  }
  if (value.fingerprintScheme !== FINGERPRINT_SCHEME) {
    throw new Error(`Incompatible baseline fingerprint scheme; regenerate it using ${FINGERPRINT_SCHEME}.`);
  }
  if (!Array.isArray(value.fingerprints) || !value.fingerprints.every(isFingerprint)) {
    throw new Error("Baseline fingerprints must be lowercase SHA-256 values.");
  }
  if (new Set(value.fingerprints).size !== value.fingerprints.length) {
    throw new Error("Baseline contains duplicate fingerprints.");
  }
  return { fingerprintScheme: FINGERPRINT_SCHEME, fingerprints: value.fingerprints };
}

export function serializeFindingBaseline(targets: readonly FindingPolicyTarget[]): string {
  const eligible = targets.filter((item) => item.eligibility === "eligible" && !item.waiverOnly).map((item) => item.fingerprint);
  if (!eligible.every(isFingerprint)) throw new Error("Cannot generate a baseline from an invalid fingerprint.");
  const fingerprints = [...new Set(eligible)].sort((left, right) => left < right ? -1 : Number(left > right));
  return canonicalJson({ fingerprintScheme: FINGERPRINT_SCHEME, fingerprints }) + "\n";
}

export function portableComponents(path: string): string[] | undefined {
  if (/(?:^(?:[/\\]|[a-z]:))|[\\\u0000-\u001f\u007f]/iu.test(path)) return undefined;
  const parts = path.split("/");
  return parts.some((part) => part === "" || part === "." || part === "..") ? undefined : parts;
}

export function globComponents(pattern: string): string[] | undefined {
  if (/(?:^!)|[{}\[\]]|[?*+@!]\(/u.test(pattern)) return undefined;
  const parts = portableComponents(pattern);
  return parts?.some((part) => part !== "**" && part.includes("**")) ? undefined : parts;
}

function parseWaiver(value: unknown, index: number): FindingWaiver {
  const label = `Waiver ${index + 1}`;
  if (!object(value)) throw new Error(`${label} must be a mapping.`);
  const metadata = ["owner", "reason", "expires"];
  const fingerprint = hasFields(value, [...metadata, "fingerprint"]);
  const rulePath = hasFields(value, [...metadata, "ruleId", "path"]);
  if (!fingerprint && !rulePath) {
    throw new Error(`${label} must include owner, reason, expires and exactly one selector.`);
  }
  const { owner, reason, expires } = value;
  if (!nonempty(owner)) throw new Error(`${label} needs a nonempty owner.`);
  if (!nonempty(reason)) throw new Error(`${label} needs a nonempty reason.`);
  if (!isFindingPolicyDate(expires)) throw new Error(`${label} expires must be a valid YYYY-MM-DD date.`);
  if (fingerprint) {
    if (!isFingerprint(value.fingerprint)) throw new Error(`${label} has an invalid fingerprint.`);
    return { fingerprint: value.fingerprint, owner, reason, expires };
  }
  if (!nonempty(value.ruleId)) throw new Error(`${label} needs a nonempty ruleId.`);
  if (!nonempty(value.path) || globComponents(value.path) === undefined) throw new Error(`${label} has an invalid path glob.`);
  return { ruleId: value.ruleId, path: value.path, owner, reason, expires };
}

export function parseFindingWaivers(source: string): FindingWaiver[] {
  let value: unknown;
  try {
    const document = parseDocument(source, { uniqueKeys: true });
    if (document.errors.length > 0) throw new Error("YAML parse failed.");
    value = document.toJS({ maxAliasCount: 100 });
  } catch {
    throw new Error("Invalid waiver YAML; use one document with distinct keys.");
  }
  if (!object(value) || !hasFields(value, ["waivers"]) || !Array.isArray(value.waivers)) {
    throw new Error("Waiver YAML must contain exactly a waivers array.");
  }
  const waivers = value.waivers.map((waiver, index) => parseWaiver(waiver, index));
  const seen = new Set<string>();
  for (const [index, waiver] of waivers.entries()) {
    const key = canonicalJson("fingerprint" in waiver ? [waiver.fingerprint] : [waiver.ruleId, waiver.path]);
    if (seen.has(key)) throw new Error(`Waiver ${index + 1} has a duplicate selector.`);
    seen.add(key);
  }
  return waivers;
}

/** One segment glob. The rolling table keeps wildcard matching bounded. */
function matchComponent(pattern: string, value: string): boolean {
  if (!/[?*]/u.test(pattern)) return pattern === value;
  const characters = Array.from(value);
  let matched = new Uint8Array(characters.length + 1);
  matched[0] = 1;
  for (const token of pattern) {
    const next = new Uint8Array(characters.length + 1);
    if (token === "*") next[0] = matched[0];
    for (let i = 1; i < next.length; i++) {
      if (token === "*") next[i] = matched[i] || next[i - 1];
      else if (token === "?" || token === characters[i - 1]) next[i] = matched[i - 1];
    }
    matched = next;
  }
  return matched[characters.length] === 1;
}

export function matchPath(pattern: readonly string[], path: readonly string[]): boolean {
  let matched = new Uint8Array(path.length + 1);
  matched[0] = 1;
  for (const part of pattern) {
    const next = new Uint8Array(path.length + 1);
    if (part === "**") next[0] = matched[0];
    for (let i = 1; i < next.length; i++) {
      if (part === "**") next[i] = matched[i] || next[i - 1];
      else if (matched[i - 1] && matchComponent(part, path[i - 1])) next[i] = 1;
    }
    matched = next;
  }
  return matched[path.length] === 1;
}

function matchWaiver(waiver: FindingWaiver, targets: readonly FindingPolicyTarget[]): FindingPolicyTarget[] {
  if ("fingerprint" in waiver) return targets.filter((target) => target.fingerprint === waiver.fingerprint);
  const glob = globComponents(waiver.path);
  if (glob === undefined) return [];
  return targets.filter((target) => {
    if (target.ruleId !== waiver.ruleId || target.path === undefined) return false;
    const path = portableComponents(target.path);
    return path !== undefined && matchPath(glob, path);
  });
}

function collectWaivers(waivers: readonly FindingWaiver[], targets: readonly FindingPolicyTarget[], asOf: string) {
  const issues: PolicyIssue[] = [];
  const stale: StaleWaiver[] = [];
  const survivingWaivers: FindingWaiver[] = [];
  const matches = new Map<string, number>();
  for (const [entryIndex, waiver] of waivers.entries()) {
    const matched = matchWaiver(waiver, targets);
    if (matched.some(({ eligibility }) => eligibility === "behavioral" || eligibility === "errored")) {
      issues.push({ entryIndex, reason: "prohibited-target" });
      continue;
    }
    const eligible = matched.filter((target) => target.eligibility === "eligible");
    if (waiver.expires < asOf || eligible.length === 0) {
      stale.push({ entryIndex, reason: waiver.expires < asOf ? "expired" : "unmatched" });
      continue;
    }
    const overlap = eligible.find(({ key }) => matches.has(key));
    if (overlap !== undefined) {
      issues.push({ entryIndex, reason: "overlap", otherEntryIndex: matches.get(overlap.key)! });
      continue;
    }
    survivingWaivers.push(waiver);
    for (const { key } of eligible) matches.set(key, entryIndex);
  }
  return { issues, stale, survivingWaivers, matches };
}

/** Evaluate complete, causally attributed local evidence. No IO or ambient clock. */
export function evaluateFindingPolicy(options: FindingPolicyOptions): FindingPolicyResult {
  const { targets, baseline, waivers, asOf, residualExit, prune } = options;
  if (waivers !== undefined && !isFindingPolicyDate(asOf)) {
    throw new Error("Waiver policy requires a valid as-of YYYY-MM-DD date.");
  }
  if (residualExit === 2) {
    return { status: "evaluated", exitCode: 2, annotations: [], stale: [], survivingWaivers: waivers ?? [], waivedFindings: 0 };
  }
  if (new Set(targets.map(({ key }) => key)).size !== targets.length) {
    throw new Error("Cannot evaluate finding policy with duplicate occurrence keys.");
  }
  const policy = collectWaivers(waivers ?? [], targets, asOf ?? "");
  if (policy.issues.length > 0) return { status: "invalid", exitCode: 2, issues: policy.issues };

  const fingerprints = new Set(baseline?.fingerprints);
  const annotations: FindingPolicyAnnotation[] = [];
  let exitCode = residualExit;
  for (const { key, fingerprint, eligibility, waiverOnly } of targets) {
    if (eligibility !== "eligible") continue;
    const unchanged = fingerprints.has(fingerprint);
    const index = policy.matches.get(key);
    const waiver = index === undefined ? undefined : waivers?.[index];
    const annotation: FindingPolicyAnnotation = { key };
    if (baseline !== undefined) annotation.baselineState = unchanged ? "unchanged" : "new";
    if (waiver !== undefined) annotation.suppression = { owner: waiver.owner, reason: waiver.reason, expires: waiver.expires };
    if (annotation.baselineState !== undefined || annotation.suppression !== undefined) annotations.push(annotation);
    if ((!unchanged || waiverOnly) && waiver === undefined) exitCode = 1;
  }
  if (!prune && policy.stale.length > 0) exitCode = 1;
  return { status: "evaluated", exitCode, annotations, stale: policy.stale, survivingWaivers: policy.survivingWaivers,
    waivedFindings: policy.matches.size };
}
