import { canonicalJson } from "../canonical-json.js";
import type { Counts, ExecutionMethod, ReportExecution, ReportSuite, ReportV1 } from "./types.js";
import { loadReportSchema } from "./validate.js";

export const PREDICATE_TYPE = "https://ocelle-hq.github.io/muster/attestation/report/v1";
const STATEMENT_TYPE = "https://in-toto.io/Statement/v1";

export interface AttestationSubject {
  name: string;
  digest: { sha256: string };
}

type Method = ExecutionMethod | "mixed" | "unknown";
type Model = { role: "subject" | "judge"; requestedModel: string };
type Execution = { caseIndex: number; method: ExecutionMethod; models?: Model[] };
type Suite = { id: string; method: Method; toolName?: string; toolVersion?: string; executions?: Execution[] };

export interface AttestationStatement {
  _type: typeof STATEMENT_TYPE;
  subject: readonly AttestationSubject[];
  predicateType: typeof PREDICATE_TYPE;
  predicate: {
    report: { schemaId: string; sha256: string };
    toolName?: string;
    toolVersion: string;
    counts: Counts;
    method: Method;
    suites: Suite[];
  };
}

function compare(left: string, right: string): number {
  return left < right ? -1 : Number(left > right);
}

export function normalizeSubjects(values: readonly string[]): AttestationSubject[] {
  if (values.length === 0) throw new Error("Provide at least one --subject.");
  const suffix = "@sha256:";
  const subjects = values.map(value => {
    const index = value.lastIndexOf(suffix);
    const name = value.slice(0, index);
    const sha256 = value.slice(index + suffix.length);
    if (index < 1 || /[\u0000-\u0020\u007f]/u.test(name) ||
        sha256.length !== 64 || !/^[0-9a-f]{64}$/iu.test(sha256)) {
      throw new Error("Expected --subject <name>@sha256:<64 hexadecimal digits>.");
    }
    return { name, digest: { sha256: sha256.toLowerCase() } };
  });
  const compareSubjects = (left: AttestationSubject, right: AttestationSubject) =>
    compare(left.name, right.name) || compare(left.digest.sha256, right.digest.sha256);
  return subjects.sort(compareSubjects).filter((entry, index) =>
    index === 0 || compareSubjects(subjects[index - 1], entry) !== 0);
}

function projectExecution({ caseIndex, method, models }: ReportExecution): Execution {
  const reportedModels: Model[] = [];
  for (const { role, requestedModel } of models ?? []) {
    if (requestedModel && !reportedModels.some(model => model.role === role && model.requestedModel === requestedModel)) {
      reportedModels.push({ role, requestedModel });
    }
  }
  reportedModels.sort((left, right) =>
    compare(left.role, right.role) || compare(left.requestedModel, right.requestedModel));
  return { caseIndex, method, ...(reportedModels.length && { models: reportedModels }) };
}

function projectSuite({ id, binding }: ReportSuite): Suite {
  if (!binding) return { id, method: "unknown" };
  const executions = binding.executions?.map(projectExecution);
  const observed = new Set(executions?.map(row => row.method));
  return {
    id,
    method: binding.method ?? (observed.size > 1 ? "mixed" : "unknown"),
    toolName: binding.toolName,
    toolVersion: binding.toolVersion,
    ...(executions?.length && { executions }),
  };
}

function summarizeMethod(suites: readonly Suite[]): Method {
  const observed = new Set<ExecutionMethod>();
  for (const suite of suites) {
    if (suite.method === "mixed") return "mixed";
    if (suite.method !== "unknown") observed.add(suite.method);
    for (const row of suite.executions ?? []) observed.add(row.method);
  }
  if (observed.size > 1) return "mixed";
  const first = suites[0]?.method ?? "unknown";
  return suites.every(suite => suite.method === first) ? first : "unknown";
}

/** Build from an already validated report, its raw byte digest, and normalized subjects. */
export function buildAttestationStatement(
  report: ReportV1,
  reportSha256: string,
  subjects: readonly AttestationSubject[],
): AttestationStatement {
  const suites = report.suites.map(projectSuite);
  const { $id: schemaId } = loadReportSchema() as { $id: string };
  return {
    _type: STATEMENT_TYPE,
    subject: subjects,
    predicateType: PREDICATE_TYPE,
    predicate: {
      report: { schemaId, sha256: reportSha256 },
      ...(report.toolName === undefined ? {} : { toolName: report.toolName }),
      toolVersion: report.toolVersion,
      counts: { ...report.counts },
      method: summarizeMethod(suites),
      suites,
    },
  };
}

export function serializeStatement(statement: AttestationStatement): string {
  return canonicalJson(statement) + "\n";
}
