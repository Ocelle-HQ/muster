import { readReportInputSync } from "../core/report/binding.js";
import { createHash } from "node:crypto";
import { linkSync, lstatSync, mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { InvalidArgumentError, type Command } from "commander";
import type { ToolChatClient } from "../core/behavioral/client.js";
import { budgetClient, type RequestBudget } from "../core/behavioral/request-budget.js";
import type { ChatClient, EndpointConfig } from "../core/behavioral/types.js";
import { canonicalJson } from "../core/canonical-json.js";
import {
  CassetteIntegrityError, CassetteMissError, computeExchangeDigest, computeRequestHash, isExchangeDigestFormatValid, makeCassetteClient, SCHEMA_VERSION, verifyExchangeDigest,
  type CassetteCaseFile, type CassetteExchange, type CassetteSuiteIndex,
} from "../core/cassette/index.js";
import { resolveExecutionSource } from "../core/execution-source.js";
import {assertCassetteTargets, fileName, forceDescription, forceDiscipline, indexName} from "./cassette-publication.js";

export interface SkillHeartbeatCassetteOptions {
  budget?: RequestBudget;
  cassette?: string;
  force?: boolean;
  record?: boolean;
  replay?: boolean;
  runs?: number;
}

export function registerSkillHeartbeatCassette(command: Command): Command {
  return command.option("--cassette <dir>", "directory for behavioral exchanges")
    .option("--record", "record behavioral exchanges to cassette targets; with no eligible cases, the command records nothing, prints one stderr diagnostic and preserves the verdict and exit code")
    .option("--replay", "replay behavioral exchanges offline")
    .option("--force", forceDescription)
    .option("--runs <n>", "set runs per behavioral input", (value: string) => {
      const runs = Number(value);
      if (!/^\d+$/.test(value) || !positive(runs)) throw new InvalidArgumentError("expected a positive safe integer");
      return runs;
    });
}

export function validateSkillHeartbeatCassette(opts: SkillHeartbeatCassetteOptions): void {
  if (opts.record && opts.replay) throw new Error("--record and --replay are mutually exclusive");
  if (opts.cassette?.trim() === "" || (opts.cassette !== undefined) !== Boolean(opts.record || opts.replay)) {
    throw new Error("--cassette <dir> requires exactly one of --record or --replay");
  }
  if (opts.runs !== undefined && (!opts.cassette || !positive(opts.runs))) {
    throw new Error("--runs requires cassette mode and a positive safe integer");
  }
  if (opts.force && !opts.record) throw new Error(forceDiscipline);
}

const positive = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Version errors name the failing surface's re-record invocation; this seam's
 *  loaders serve the heartbeat family (`heartbeat run` / `skills run`). */
function versionError(got: unknown): CassetteIntegrityError {
  return new CassetteIntegrityError("version",
    `unsupported cassette schema version "${got}": expected "${SCHEMA_VERSION}"; this cassette predates digest support — re-record with the surface's --record (e.g. "heartbeat run --record"; add --force for an existing directory)`);
}

function validateIds(ids: string[]): void {
  const names = new Set([indexName]);
  for (const id of ids) {
    const name = fileName(id).toLowerCase();
    if (!id || names.has(name)) throw new CassetteIntegrityError("shape", "Ambiguous cassette case identity");
    names.add(name);
  }
}

function readOptional(path: string): unknown {
  let data: Buffer;
  try {
    const stat = lstatSync(path, {throwIfNoEntry:false});
    if (stat === undefined) return undefined;
    if (!stat.isFile()) throw new CassetteIntegrityError("io", `Cannot read cassette metadata: ${path}`);
    data = readReportInputSync(path,"cassette");
  } catch (error) {
    if (error instanceof CassetteIntegrityError) throw error;
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new CassetteIntegrityError("io", `Cannot read cassette metadata: ${path}`);
  }
  try { return JSON.parse(new TextDecoder("utf-8", {fatal:true, ignoreBOM:true}).decode(data)); }
  catch { throw new CassetteIntegrityError("corrupt", `Cannot read valid cassette metadata: ${path}`); }
}

function loadCounts(directory: string): Map<string, number> {
  const index = readOptional(join(directory, indexName));
  if (index === undefined) return new Map();
  if (!object(index)) throw new CassetteIntegrityError("shape", "Invalid cassette suite index");
  if (index.schemaVersion !== SCHEMA_VERSION) throw versionError(index.schemaVersion);
  if (typeof index.suiteId !== "string" || typeof index.recordedAt !== "string" || !Number.isFinite(Date.parse(index.recordedAt)) ||
      !Array.isArray(index.cases)) throw new CassetteIntegrityError("shape", "Invalid cassette suite index");
  const entries: [string, number][] = [];
  for (const item of index.cases) {
    if (!object(item) || typeof item.id !== "string" || !positive(item.runs)) throw new CassetteIntegrityError("shape", "Invalid cassette case count");
    entries.push([item.id, item.runs]);
  }
  validateIds(entries.map(([id]) => id));
  return new Map(entries);
}

function validRequest(item: Record<string, unknown>, kind: CassetteExchange["kind"]): boolean {
  const request = item.request;
  if (!object(request) || !Array.isArray(request.messages) || !request.messages.every(message =>
    object(message) && typeof message.content === "string" &&
    (message.role === "system" || message.role === "user" || message.role === "assistant"))) return false;
  if (kind === "chatWithTools") return Array.isArray(request.tools) && Object.hasOwn(item, "response");
  return object(request.opts) && typeof item.response === "string" &&
    (request.opts.temperature === undefined || (typeof request.opts.temperature === "number" && Number.isFinite(request.opts.temperature)));
}

function isExchange(item: unknown, kind: CassetteExchange["kind"]): item is CassetteExchange {
  if (!object(item) || item.kind !== kind || !positive(item.ordinal) ||
      !object(item.provenance) || typeof item.provenance.model !== "string" ||
      typeof item.provenance.hostname !== "string" ||
      (item.durationMs !== undefined && (typeof item.durationMs !== "number" || !Number.isFinite(item.durationMs))) ||
      !validRequest(item, kind)) return false;
  const exchange = item as CassetteExchange;
  return exchange.requestHash === computeRequestHash(exchange.request);
}

function loadExchanges(directory: string, id: string, kind: CassetteExchange["kind"]): CassetteExchange[] {
  const data = readOptional(join(directory, fileName(id)));
  if (data === undefined) return [];
  if (!object(data)) throw new CassetteIntegrityError("shape", "Invalid cassette case metadata");
  if (data.schemaVersion !== SCHEMA_VERSION) throw versionError(data.schemaVersion);
  if (data.caseId !== id || !Array.isArray(data.exchanges)) throw new CassetteIntegrityError("shape", "Invalid cassette case metadata");
  const exchanges: CassetteExchange[] = [];
  const keys = new Set<string>();
  for (const item of data.exchanges) {
    if (!isExchange(item, kind)) throw new CassetteIntegrityError("shape", "Invalid cassette exchange");
    if (!isExchangeDigestFormatValid(item.exchangeDigest)) throw new CassetteIntegrityError("shape", "Missing or malformed cassette exchange digest");
    const key = item.requestHash + ":" + item.ordinal;
    if (keys.has(key)) throw new CassetteIntegrityError("shape", "Duplicate cassette exchange ordinal");
    keys.add(key);
    exchanges.push(item);
  }
  for (const [index, exchange] of exchanges.entries()) {
    verifyExchangeDigest(exchange, { caseId: id, index });
  }
  return exchanges;
}

function normalizeEndpoint(value: string): string {
  const href = new URL(value).href;
  let end = href.length;
  while (href[end - 1] === "/") end--;
  return href.slice(0, end);
}

function endpointEcho(value: string, endpoint: string): boolean {
  for (const locator of value.matchAll(/https?:\/\/[^\s<>"|]+/gi)) {
    const candidate = locator[0].replace(/[.,;!')}]$/, "");
    try {
      if (normalizeEndpoint(candidate) === endpoint) return true;
    } catch {
      // Ordinary content can contain incomplete URL-like text.
    }
  }
  return false;
}

function recordGuard(endpoint: EndpointConfig): (value: string) => boolean {
  const normalized = normalizeEndpoint(endpoint.baseUrl);
  const key = process.env[endpoint.apiKeyEnv];
  const forbidden = [endpoint.baseUrl, normalized, endpoint.apiKeyEnv, key ?? ""].filter(Boolean);
  return value => forbidden.some(secret => value.includes(secret)) || endpointEcho(value, normalized);
}

function containsForbidden(value: unknown, forbidden: (value: string) => boolean): boolean {
  if (typeof value === "string") return forbidden(value);
  if (Array.isArray(value)) return value.some(item => containsForbidden(item, forbidden));
  return object(value) && Object.entries(value).some(([key, item]) =>
    containsForbidden(key, forbidden) || containsForbidden(item, forbidden));
}

function inspectDirectory(directory: string): void {
  const parent = dirname(directory);
  if (parent !== directory) inspectDirectory(parent);
  const item = lstatSync(directory, {throwIfNoEntry:false});
  if (item && !item.isDirectory()) throw new Error("Unsafe cassette directory");
}

function unlinkOwned(staged: string, target: string): void {
  const original = lstatSync(staged);
  const current = lstatSync(target, {throwIfNoEntry:false});
  if (current && sameFile(original, current)) unlinkSync(target);
}

function sameFile(a: {dev:number; ino:number}, b: {dev:number; ino:number}): boolean {
  return a.dev === b.dev && a.ino === b.ino;
}

function rollbackPublished(directory: string, stage: string, published: string[], checkCustody: () => void): void {
  let failed = false;
  for (const name of published.reverse()) {
    try {
      checkCustody();
      unlinkOwned(join(stage, name), join(directory, name));
    } catch {
      failed = true;
    }
  }
  if (failed) throw new Error("Cassette publication rollback was incomplete");
}

function publish(directory: string, entries: [string, string][], warn: (message: string) => void): void {
  inspectDirectory(directory);
  mkdirSync(directory, {recursive:true});
  const root = lstatSync(directory);
  const stage = mkdtempSync(join(directory, ".muster-cassette-stage-"));
  const staging = lstatSync(stage);
  const checkCustody = () => {
    inspectDirectory(directory);
    if (!sameFile(root, lstatSync(directory)) || !sameFile(staging, lstatSync(stage))) {
      throw new Error("Cassette directory identity changed");
    }
  };
  const removeStage = () => {
    checkCustody();
    rmSync(stage, {force:true, recursive:true});
  };
  const published: string[] = [];
  try {
    for (const [name, bytes] of entries) {
      checkCustody();
      writeFileSync(join(stage, name), bytes, {flag:"wx"});
    }
    for (const [name] of entries) {
      checkCustody();
      rmSync(join(directory, name), {force:true});
      linkSync(join(stage, name), join(directory, name));
      published.push(name);
    }
  } catch (error) {
    rollbackPublished(directory, stage, published, checkCustody);
    removeStage();
    throw error;
  }

  try {
    removeStage();
  } catch {
    warn("muster: cassette recorded, but temporary file cleanup was incomplete");
  }
}

const inert: ToolChatClient = {
  async chat() { throw new Error("Unexpected cassette replay transport"); },
  async chatWithTools() { throw new Error("Unexpected cassette replay transport"); },
};

export type CassetteStaleLookup = Pick<CassetteMissError, "kind" | "ordinal" | "requestHash">;

function observeStale(client: ToolChatClient, stale: CassetteStaleLookup[]): ToolChatClient {
  async function observe<T>(call: () => Promise<T>): Promise<T> {
    try { return await call(); }
    catch (error) {
      if (error instanceof CassetteMissError) {
        const {kind, ordinal, requestHash} = error;
        stale.push({kind, ordinal, requestHash});
      }
      throw error;
    }
  }
  return {
    chat: (messages, opts) => observe(() => client.chat(messages, opts)),
    chatWithTools: (messages, tools) => observe(() => client.chatWithTools(messages, tools)),
  };
}

interface CaseInput { id: string; runs: number }

export function readSkillHeartbeatPopulation(directory: string, inputs: CaseInput[], kind: CassetteExchange["kind"], opts: SkillHeartbeatCassetteOptions) {
  inspectDirectory(directory);
  const counts = new Map<string, number>();
  const exchanges = new Map<string, CassetteExchange[]>();
  const ids = inputs.map(item => item.id);
  validateIds(ids);
  const indexed = opts.replay ? loadCounts(directory) : new Map<string, number>();
  validateIds([...new Set([...ids, ...indexed.keys()])]);
  for (const {id, runs} of inputs) {
    const recorded = indexed.get(id);
    if (recorded !== undefined && opts.runs !== undefined && recorded !== opts.runs) {
      throw new Error("--runs conflicts with recorded cassette case count");
    }
    const effective = recorded ?? opts.runs ?? runs;
    if (!positive(effective)) throw new Error("Cassette case count must be a positive safe integer");
    counts.set(id, effective);
    if (opts.replay) exchanges.set(id, loadExchanges(directory, id, kind));
  }
  return {counts,exchanges};
}

export class SkillHeartbeatCassette {
  readonly replayed: boolean;
  private readonly directory: string;
  private readonly counts = new Map<string, number>();
  private readonly exchanges = new Map<string, CassetteExchange[]>();
  private readonly recorded = new Map<string, CassetteExchange[]>();
  private readonly suiteId: string;
  private readonly forbidden: (value: string) => boolean;
  private startedReplay = false;

  constructor(private readonly opts: SkillHeartbeatCassetteOptions, inputs: CaseInput[], kind: CassetteExchange["kind"],
    suiteId: string, private readonly endpoint?: EndpointConfig) {
    validateSkillHeartbeatCassette(opts);
    this.replayed = opts.replay === true && resolveExecutionSource({cassetteReplayConfigured:true}).source === "cassette";
    try {
      this.directory = resolve(opts.cassette ?? ".");
      this.suiteId = suiteId;
      this.forbidden = endpoint ? recordGuard(endpoint) : () => false;
      const population = readSkillHeartbeatPopulation(this.directory, inputs, kind, opts);
      this.counts = population.counts;
      this.exchanges = population.exchanges;
      if (!this.replayed) assertCassetteTargets(this.directory, [...inputs.map(item => fileName(item.id)), indexName], this.opts.force === true);
    } catch (error) {
      if (error instanceof Error && !("code" in error)) throw error;
      throw new Error("Cannot prepare cassette");
    }
  }

  get attemptedReplay(): boolean { return this.startedReplay; }

  start(id: string, live?: () => ChatClient) {
    const runs = this.counts.get(id);
    if (runs === undefined) throw new Error("Unknown cassette case");
    const stale: CassetteStaleLookup[] = [];
    if (this.replayed) {
      const replay = makeCassetteClient(inert, {mode:"replay", caseId:id, replaySource:this.exchanges.get(id) ?? []}) as ToolChatClient;
      const tracking: ToolChatClient = {
        chat: (messages, opts) => { this.startedReplay = true; return replay.chat(messages, opts); },
        chatWithTools: (messages, tools) => { this.startedReplay = true; return replay.chatWithTools(messages, tools); },
      };
      return {runs, stale, client:observeStale(tracking, stale)};
    }
    if (!live || !this.endpoint) throw new Error("Cassette record requires a live behavioral endpoint");
    const sink: CassetteExchange[] = [];
    this.recorded.set(id, sink);
    const inner = live();
    const transport = this.opts.budget ? budgetClient(inner, this.opts.budget) : inner;
    const raw: ToolChatClient = {
      chat: (messages, opts) => transport.chat(messages, opts),
      chatWithTools: "chatWithTools" in transport
        ? (messages, tools) => (transport as ToolChatClient).chatWithTools(messages, tools)
        : inert.chatWithTools,
    };
    const client = makeCassetteClient(raw, {mode:"record", caseId:id, recordSink:sink, endpoint:this.endpoint});
    return {runs, stale, client:client as ToolChatClient};
  }

  finish(warn: (message: string) => void): void {
    if (this.recorded.size === 0) return;
    const files: CassetteCaseFile[] = Array.from(this.recorded, ([caseId, exchanges]) =>
      ({schemaVersion:SCHEMA_VERSION, caseId, exchanges}));
    // Stamp at the serialization choke point (data-model "Writer seams"):
    // in place, before canonicalJson serializes; idempotent.
    for (const file of files) for (const exchange of file.exchanges) exchange.exchangeDigest = computeExchangeDigest(exchange);
    const index: CassetteSuiteIndex = {
      schemaVersion:SCHEMA_VERSION, suiteId:this.suiteId, recordedAt:new Date().toISOString(),
      cases:files.map(({caseId}) => ({id:caseId, runs:this.counts.get(caseId)!})),
    };
    if (containsForbidden([files, index], this.forbidden)) throw new Error("Unsafe cassette content; recording was not published");
    try {
      const entries: [string, string][] = files.map(file => [fileName(file.caseId), canonicalJson(file)]);
      entries.push([indexName, canonicalJson(index)]);
      publish(this.directory, entries, warn);
    } catch {
      throw new Error("Cannot publish complete cassette");
    }
  }
}

export function cassetteSuiteId(layer: string, manifest: string): string {
  return layer + ":" + createHash("sha256").update(manifest).digest("hex");
}
