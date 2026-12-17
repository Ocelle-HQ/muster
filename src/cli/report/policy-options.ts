import { reportSuffix } from "./writer.js";
import { constants, type BigIntStats } from "node:fs";
import { link, lstat, mkdtemp, open, readFile, realpath, rename, rm, stat, unlink, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import type { Command } from "commander";
import { isSeq, parseDocument } from "yaml";
import {
  evaluateFindingPolicy, isFindingPolicyDate, parseFindingBaseline, parseFindingWaivers, serializeFindingBaseline,
  type FindingBaseline, type FindingWaiver,
} from "../../core/report/finding-policy.js";
import type { Finding } from "../../core/report/types.js";
import type { FindingAttribution } from "./finding-attribution.js";
import type { StaticProjection } from "./static.js";
import type { ReportWriteRequest } from "./writer.js";

interface PolicyFlags {
  baseline?: string;
  writeBaseline?: string;
  waivers?: string;
  pruneWaivers?: boolean;
  asOf?: string;
}

export function registerFindingPolicyOptions(command: Command): Command {
  return command
    .option("--baseline <file>", "ignore matching actionable static findings in an existing baseline")
    .option("--write-baseline <file>", "write fingerprints from this complete static check")
    .option("--waivers <file>", "apply an external static finding waiver file")
    .option("--prune-waivers", "remove expired and unmatched waivers after a complete static check")
    .option("--as-of <date>", "evaluate waivers on a UTC calendar date (YYYY-MM-DD)");
}

export function hasFindingPolicyOptions(command: Command): boolean {
  const { baseline, writeBaseline, waivers, pruneWaivers, asOf } = command.optsWithGlobals<PolicyFlags>();
  return baseline !== undefined || writeBaseline !== undefined || waivers !== undefined ||
    pruneWaivers === true || asOf !== undefined;
}

function verifyPassiveRoute(command: Command, route: string, repository = false): void {
  const options = command.optsWithGlobals<{
    plan?: boolean; replay?: boolean; record?: boolean; cassette?: string; behavioral?: boolean;
    baseUrl?: string; staticOnly?: boolean; pruneWaivers?: boolean; filter?: string;
    profile?: string; state?: string; mode?: string; adapter?: string; restrictRefs?: string | boolean;
  }>();
  if (options.plan) throw new Error("Finding policy cannot be combined with --plan.");
  if (options.pruneWaivers && (options.filter !== undefined || options.profile !== undefined ||
      options.state !== undefined || options.restrictRefs !== undefined)) {
    throw new Error("Finding policy prune needs a complete, unfiltered static population.");
  }
  const rfcCheck = route === "check" && (options.adapter === undefined || options.adapter === "rfc1");
  if (options.pruneWaivers && rfcCheck && options.mode !== "strict") {
    throw new Error("Finding policy prune needs strict mode for an RFC check.");
  }
  const endpoint = !repository && (options.baseUrl || process.env.MUSTER_ENDPOINT || process.env.MUSTER_BASE_URL || process.env.MUSTER_A2A_ENDPOINT);
  const passive = route === "check" || route === "cts run" || route === "skprofile run" ||
    route === "heartbeat run" || route === "skills run" || route === "tools run" || route === "a2a run" ||
    (route === "memory run" && !options.behavioral) || (route === "crosslayer run" && (options.staticOnly || repository));
  if (!passive || endpoint || options.record || options.replay || options.cassette !== undefined) {
    throw new Error(policyRouteError());
  }
}

function missing(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

async function optionalStat(path: string, follow = false): Promise<BigIntStats | undefined> {
  try {
    return await (follow ? stat(path, { bigint: true }) : lstat(path, { bigint: true }));
  } catch (error) {
    if (!missing(error)) throw error;
    return undefined;
  }
}

function sameFile(x: BigIntStats | undefined, y: BigIntStats | undefined): boolean {
  return x !== undefined && y !== undefined && x.dev === y.dev && x.ino === y.ino;
}

function sameSnapshot(x: BigIntStats | undefined, y: BigIntStats | undefined): boolean {
  if (x === undefined || y === undefined) return x === y;
  return sameFile(x, y) && x.size === y.size && x.mtimeNs === y.mtimeNs &&
    x.ctimeNs === y.ctimeNs && x.nlink === y.nlink;
}

interface PolicyPath {
  path: string;
  canonical: string;
  info?: BigIntStats;
}

async function canonicalDestination(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch (error) {
    const parent = dirname(path);
    if (!missing(error) || path === parent) throw error;
    return join(await canonicalDestination(parent), basename(path));
  }
}

async function policyPath(path: string): Promise<PolicyPath> {
  return { path, canonical: await canonicalDestination(path), info: await optionalStat(path, true) };
}

function checkAlias(left: PolicyPath, right: PolicyPath): void {
  if (left.path === right.path || left.canonical === right.canonical || sameFile(left.info, right.info)) {
    throw new Error("Finding policy file aliases another input or report destination.");
  }
}

export interface PolicyFileSnapshot {
  path: string;
  canonical: string;
  info?: BigIntStats;
  bytes?: Buffer;
}

/** Record the target state against which an explicit mutation will be checked. */
export async function readPolicySnapshot(path: string, optional = false): Promise<PolicyFileSnapshot> {
  const info = await optionalStat(path);
  const canonical = await canonicalDestination(path);
  if (info === undefined && optional) return { path, canonical };
  if (!info?.isFile() || info.nlink !== 1n) throw new Error("Finding policy output must be a regular file without aliases.");
  const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    if (!sameSnapshot(info, await handle.stat({ bigint: true }))) throw new Error("Finding policy file changed while being read.");
    const bytes = await handle.readFile();
    if (!sameSnapshot(info, await optionalStat(path))) throw new Error("Finding policy file changed while being read.");
    return { path, canonical, info, bytes };
  } finally {
    await handle.close();
  }
}

export interface LoadedFindingPolicy {
  paths: readonly string[];
  baseline?: FindingBaseline;
  waivers?: FindingWaiver[];
  asOf?: string;
  prune: boolean;
  writeBaseline?: PolicyFileSnapshot;
  pruning?: PolicyFileSnapshot;
}

/** Option-name + fold-safe identifier prefix for loadFindingPolicy diagnostics (DQ-2). */
function policyInputLabel(option: string, given: string): string {
  const absolute = given.startsWith("/") || given.startsWith("\\\\") || /^[A-Za-z]:[\\/]/u.test(given);
  return `${option} "${absolute ? basename(given) : given}"`;
}

export async function loadFindingPolicy(command: Command, route: string, primaryInput: string, repository = false): Promise<LoadedFindingPolicy | undefined> {
  if (!hasFindingPolicyOptions(command)) return undefined;
  verifyPassiveRoute(command, route, repository);
  const flags = command.optsWithGlobals<PolicyFlags>();
  if (flags.writeBaseline !== undefined && (flags.baseline !== undefined || flags.waivers !== undefined || flags.pruneWaivers)) {
    throw new Error("Finding policy baseline generation cannot be combined with policy application or prune.");
  }
  if ((flags.pruneWaivers || flags.asOf !== undefined) && flags.waivers === undefined) {
    throw new Error("Finding policy --as-of and --prune-waivers require --waivers.");
  }
  const absolute = (path: string | undefined) => {
    if (path === undefined) return undefined;
    if (path.trim() === "") throw new Error("Finding policy paths must be nonempty.");
    return resolve(path);
  };
  const writePath = absolute(flags.writeBaseline);
  const baselinePath = absolute(flags.baseline);
  const waiverPath = absolute(flags.waivers);
  const paths = [writePath, baselinePath, waiverPath].filter((path): path is string => path !== undefined);
  const resolvedPaths = await Promise.all(paths.map(policyPath));
  const primary = await policyPath(resolve(primaryInput));
  for (const [option, given, resolved] of [
    ["--baseline", flags.baseline, baselinePath], ["--waivers", flags.waivers, waiverPath],
  ] as const) {
    if (given !== undefined && resolved !== undefined &&
        !resolvedPaths.find(entry => entry.path === resolved)?.info?.isFile()) {
      throw new Error(`${policyInputLabel(option, given)}: Finding policy input must be an existing regular file.`);
    }
  }
  resolvedPaths.forEach((path, index) => {
    checkAlias(path, primary);
    for (const other of resolvedPaths.slice(0, index)) checkAlias(path, other);
  });

  const asOf = waiverPath === undefined ? undefined : flags.asOf ?? new Date().toISOString().slice(0, 10);
  if (asOf !== undefined && !isFindingPolicyDate(asOf)) throw new Error("Finding policy --as-of must be a valid YYYY-MM-DD date.");

  const prune = flags.pruneWaivers === true;
  const pruning = prune && waiverPath !== undefined ? await readPolicySnapshot(waiverPath) : undefined;
  const waiverBytes = waiverPath === undefined ? undefined : pruning?.bytes ?? await readFile(waiverPath);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const labelParse = <T>(option: string, given: string, parse: () => T): T => {
    try {
      return parse();
    } catch (error) {
      throw new Error(`${policyInputLabel(option, given)}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  const baselineSource = baselinePath === undefined ? undefined : decoder.decode(await readFile(baselinePath));
  const baseline = baselineSource === undefined || flags.baseline === undefined ? undefined
    : labelParse("--baseline", flags.baseline, () => parseFindingBaseline(baselineSource));
  const waivers = waiverBytes === undefined || flags.waivers === undefined ? undefined
    : labelParse("--waivers", flags.waivers, () => parseFindingWaivers(decoder.decode(waiverBytes)));
  const writeBaseline = writePath === undefined ? undefined : await readPolicySnapshot(writePath, true);
  return { paths, baseline, waivers, asOf, prune, writeBaseline, pruning };
}

/** Verify collisions against actually opened native inputs and requested sibling report files. */
export async function checkFindingPolicyDestinations(
  policy: LoadedFindingPolicy, inputs: readonly string[], report?: ReportWriteRequest,
): Promise<void> {
  const targets = report ? (report.formats ?? ["json"]).map(format => {
    return resolve(report.directory, report.identity.filename.replace(/\.json$/u, reportSuffix[format]));
  }) : [];
  const [policyFiles, sources, reports] = await Promise.all([
    Promise.all(policy.paths.map(policyPath)),
    Promise.all([...new Set(inputs)].map(policyPath)),
    Promise.all(targets.map(path => policyPath(path).catch(() => {
      throw new Error("Finding policy could not resolve the requested report destination.");
    }))),
  ]);
  for (const file of policyFiles) for (const source of [...sources, ...reports]) checkAlias(file, source);
  for (const file of reports) for (const source of sources) checkAlias(file, source);
}

export function prunedWaiverBytes(snapshot: PolicyFileSnapshot, removed: readonly number[]): string {
  const document = parseDocument(snapshot.bytes?.toString("utf8") ?? "");
  const entries = document.get("waivers", true);
  if (!isSeq(entries)) throw new Error("Cannot prune without a valid waiver sequence.");
  const rejected = new Set(removed);
  entries.items = entries.items.filter((_, index) => !rejected.has(index));
  return document.toString();
}

/** Serialize cooperating writers and refuse a target changed since policy validation. */
export async function publishFindingPolicy(snapshot: PolicyFileSnapshot, content: string): Promise<void> {
  const parent = dirname(snapshot.path);
  const lockPath = join(parent, `.${basename(snapshot.path)}.muster-policy.lock`);
  const lock = await open(lockPath, "wx", 0o600);
  try {
    const staging = await mkdtemp(join(parent, ".muster-policy-"));
    try {
      const file = join(staging, "replacement");
      await writeFile(file, content, { mode: 0o600, flag: "wx" });
      const current = await readPolicySnapshot(snapshot.path, true);
      if (current.canonical !== snapshot.canonical || !sameSnapshot(current.info, snapshot.info) ||
          (snapshot.bytes !== undefined && !current.bytes?.equals(snapshot.bytes))) {
        throw new Error("Finding policy file changed since validation.");
      }
      if (!sameFile(await lock.stat({ bigint: true }), await optionalStat(lockPath))) {
        throw new Error("Finding policy publication lock changed.");
      }
      if (snapshot.info === undefined) await link(file, snapshot.path);
      else await rename(file, snapshot.path);
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  } finally {
    try {
      if (sameFile(await lock.stat({ bigint: true }), await optionalStat(lockPath))) await unlink(lockPath);
    } finally {
      await lock.close();
    }
  }
}

interface PolicyDecision {
  exitCode: 0 | 1 | 2;
  waivedFindings?: number;
  mutation?: { snapshot: PolicyFileSnapshot; content: string };
}

export function decideFindingPolicy(
  policy: LoadedFindingPolicy, attribution: FindingAttribution, projection: StaticProjection,
  scrubSuppression: (value: NonNullable<Finding["suppression"]>) => NonNullable<Finding["suppression"]>,
  diagnose: (message: string) => void,
): PolicyDecision {
  if ((policy.writeBaseline || policy.pruning) && !attribution.complete) {
    throw new Error("Finding policy cannot update a file after incomplete static evaluation.");
  }
  if (policy.writeBaseline) {
    const protectedError = attribution.targets.some(target => target.waiverOnly);
    return { exitCode: protectedError && attribution.residualExit === 0 ? 1 : attribution.residualExit, mutation: {
      snapshot: policy.writeBaseline, content: serializeFindingBaseline(attribution.targets),
    } };
  }
  const result = evaluateFindingPolicy({
    targets: attribution.targets, residualExit: attribution.residualExit,
    baseline: policy.baseline, waivers: policy.waivers, asOf: policy.asOf, prune: policy.prune,
  });
  if (result.status === "invalid") {
    const issues = result.issues.map(issue => issue.reason === "overlap"
      ? `waiver ${issue.entryIndex + 1} overlaps waiver ${issue.otherEntryIndex + 1}`
      : `waiver ${issue.entryIndex + 1} targets behavioral or errored evidence`);
    throw new Error(issues.join(", "));
  }
  const counts = Array.from({ length: projection.suites.length }, () => 0);
  for (const { key, baselineState, suppression } of result.annotations) {
    const finding = attribution.occurrences.get(key);
    if (!finding) throw new Error("Finding policy lost a projected occurrence.");
    if (baselineState !== undefined) finding.baselineState = baselineState;
    if (suppression !== undefined) {
      finding.suppression = scrubSuppression(suppression);
      counts[Number(key.split("/")[1])] += 1;
    }
  }
  projection.suites.forEach((suite, index) => { suite.waivedFindings = counts[index]; });
  for (const { entryIndex, reason } of result.stale) {
    diagnose(`muster: waiver ${entryIndex + 1} ${reason}${policy.prune ? " (prune requested)" : ""}`);
  }
  const mutation = policy.pruning && result.stale.length > 0
    ? { snapshot: policy.pruning, content: prunedWaiverBytes(policy.pruning, result.stale.map(item => item.entryIndex)) }
    : undefined;
  return { exitCode: result.exitCode, waivedFindings: result.waivedFindings, mutation };
}

export function policyRouteError(): string {
  return "Finding policy requires a proven offline static route without an endpoint or cassette.";
}
