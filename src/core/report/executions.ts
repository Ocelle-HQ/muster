import { AsyncLocalStorage } from "node:async_hooks";
import { RequestBudgetExceededError } from "../behavioral/request-budget.js";
import { canonicalJson } from "../canonical-json.js";
import type { ReportExecutionModel } from "./types.js";

export type ReportDispatchSource =
  | { readonly method: "live"; readonly requestedModel?: string }
  | { readonly method: "replay" };

export interface ReportExecutionObservation {
  readonly caseIndex?: number;
  readonly cassetteCaseId?: string;
  readonly hostname?: string;
  readonly cassetteLookup?: true;
  readonly method: "static" | ReportDispatchSource["method"];
  readonly model?: ReportExecutionModel;
}

type SourceSelection = ReportDispatchSource | (() => ReportDispatchSource | undefined);

interface Scope {
  log: Map<string, ReportExecutionObservation>;
  role?: ReportExecutionModel["role"];
  caseIndex?: number;
  cassetteCaseId?: string;
  source?: SourceSelection;
}

const scopes = new AsyncLocalStorage<Scope>();

export function createReportExecutionCapture() {
  const log = new Map<string, ReportExecutionObservation>();
  return {
    run<T>(work: () => T): T { return scopes.run({ log }, work); },
    snapshot(): readonly ReportExecutionObservation[] { return [...log.values()]; },
  };
}

/** The index is the originating projection's case slot, including interrupted cases. */
export function withReportExecutionCase<T>(caseIndex: number, work: () => T, cassetteCaseId?: string): T {
  const scope = scopes.getStore();
  if (scope === undefined) return work();
  return scopes.run({ ...scope, caseIndex, cassetteCaseId }, work);
}

export function withReportExecutionSource<T>(source: SourceSelection | undefined, work: () => T): T {
  const scope = scopes.getStore();
  if (scope === undefined) return work();
  return scopes.run({ ...scope, source }, work);
}

function record(scope: Scope, method: ReportExecutionObservation["method"], model?: ReportExecutionModel): void {
  const { caseIndex, cassetteCaseId } = scope;
  const event = {
    method,
    ...(caseIndex !== undefined && { caseIndex }),
    ...(method === "replay" && cassetteCaseId !== undefined && { cassetteCaseId }),
    ...(model !== undefined && { model }),
  };
  scope.log.set(canonicalJson(event), event);
}

export function observeReportStatic(): void {
  const scope = scopes.getStore();
  if (scope !== undefined) record(scope, "static");
}

type DispatchDetails = Pick<ReportExecutionModel, "sampling"> & { role?: ReportExecutionModel["role"] };

/** Observe an actual sender/replay operation; a budget rejection was never admitted. */
export function observeReportDispatch<T>(details: DispatchDetails, operation: () => Promise<T>): Promise<T> {
  const scope = scopes.getStore();
  if (!scope || scope.caseIndex === undefined) return operation();
  const source = typeof scope.source === "function" ? scope.source() : scope.source;
  return source ? dispatch(scope, source, details, operation) : operation();
}

async function dispatch<T>(
  scope: Scope, source: ReportDispatchSource, details: DispatchDetails, operation: () => Promise<T>,
): Promise<T> {
  const { role, sampling } = details;
  const model = role === undefined ? undefined : {
    role,
    ...(source.method === "live" && source.requestedModel !== undefined && { requestedModel: source.requestedModel }),
    ...(source.method === "live" && sampling !== undefined && { sampling }),
  };
  try {
    const value = await scopes.run({...scope, source, role}, operation);
    record(scope, source.method, model);
    return value;
  } catch (error) {
    if (!(error instanceof RequestBudgetExceededError)) record(scope, source.method, model);
    throw error;
  }
}


/** Record the cassette actually consulted, including a miss without recorded model facts. */
export function observeReportReplayLookup(caseId: string, provenance?: {model: string; hostname: string}, temperature?: number): void {
  const scope = scopes.getStore();
  if ((!scope?.source || typeof scope.source === "function" || scope.source.method !== "replay") || scope.caseIndex === undefined) return;
  const event: ReportExecutionObservation = {
    caseIndex: scope.caseIndex, method:"replay", cassetteCaseId:caseId, cassetteLookup:true,
    ...(provenance && {hostname:provenance.hostname}),
    ...(scope.role && provenance && {model:{role:scope.role, requestedModel:provenance.model,
      ...(Number.isFinite(temperature) && {sampling:{temperature}})}}),
  };
  scope.log.set(canonicalJson(event), event);
}

/** For native adapters returning evidence after they finish and sort their actual results. */
export function observeReportResult(caseIndex: number, method: "static" | "live", requestedModel?: string): void {
  const scope = scopes.getStore();
  if (scope) record({...scope,caseIndex},method,requestedModel ? {role:"subject",requestedModel} : undefined);
}


export function importReportCaseObservations(caseIndex: number, events: readonly ReportExecutionObservation[]): void {
  const scope = scopes.getStore();
  if (!scope) return;
  for (const observation of events) {
    const event = {...observation,caseIndex};
    scope.log.set(canonicalJson(event), event);
  }
}
