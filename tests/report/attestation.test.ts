import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Ajv } from "ajv";
import { buildAttestationStatement, normalizeSubjects, serializeStatement } from "../../src/core/report/attestation.js";
import { validateReport } from "../../src/core/report/validate.js";
import { countOutcomes, type ReportV1 } from "../../src/core/report/types.js";

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const check = read("../../fixtures/report/check.json");
const merged = read("../../fixtures/report/merged/stack.json");
const historical = read("./fixtures/report-v1-prior-main.json");
const subject = "@scope/resource:2@sha256:" + "A".repeat(64);

function fromBytes(raw: Buffer, subjects: readonly string[]) {
  const report: ReportV1 = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  const result = validateReport(report);
  if (!result.valid) throw new Error(JSON.stringify(result.issues));
  return buildAttestationStatement(report, createHash("sha256").update(raw).digest("hex"), normalizeSubjects(subjects));
}

describe("report attestation statement", () => {
  it("matches an independent canonical golden and the portable predicate schema", () => {
    const statement = fromBytes(check, [subject]);
    const predicateSchema = JSON.parse(read("../../schemas/attestation-report-v1.json").toString());
    const validate = new Ajv({ strict: true }).compile(predicateSchema);
    expect(validate(statement.predicate), JSON.stringify(validate.errors)).toBe(true);
    expect(validate({ ...statement.predicate, unexpected: true })).toBe(false);
    const invalid = structuredClone(statement.predicate);
    invalid.suites[0].executions![0].models = [{ role: "subject", requestedModel: "synthetic-model" }];
    expect(validate(invalid)).toBe(false);
    expect(statement.predicate.report.sha256).not.toBe(statement.subject[0].digest.sha256);
    expect(serializeStatement(statement)).toBe(read("./fixtures/attestation-statement-v1.json").toString());
  });

  it("binds original bytes and does not inherit producer data for historical suites", () => {
    for (const raw of [check, historical, merged]) expect(validateReport(JSON.parse(raw.toString())).valid).toBe(true);
    const old = fromBytes(historical, [subject]).predicate;
    expect(old.report.sha256).toBe("1159e220d09275b659141ac5a999bd39fd4da57f3dd1ca1e9fcb7b078e0ec315");
    const aggregate = fromBytes(merged, [subject]).predicate;
    const sourceStack: ReportV1 = JSON.parse(merged.toString());
    const sourceStatuses = sourceStack.suites.flatMap(suite => suite.cases.map(item => item.status));
    expect(aggregate.report.sha256).toBe(createHash("sha256").update(merged).digest("hex"));
    expect(aggregate.method).toBe("mixed");
    expect(aggregate.suites.map(suite => suite.id)).toEqual(sourceStack.suites.map(suite => suite.id));
    expect(aggregate.counts).toEqual({
      total: sourceStatuses.length,
      passed: sourceStatuses.filter(status => status === "passed").length,
      failed: sourceStatuses.filter(status => status === "failed").length,
      skipped: sourceStatuses.filter(status => status === "skipped").length,
      errored: sourceStatuses.filter(status => status === "errored").length,
    });
    expect(old.toolName).toBeUndefined();
    expect(old.method).toBe("unknown");
    expect(old.suites).toEqual([{ id: "rfc1", method: "unknown" }]);
    expect(fromBytes(Buffer.concat([historical, Buffer.from(" ")]), [subject]).predicate.report.sha256)
      .not.toBe(old.report.sha256);
  });

  it("retains source order and detects distinct observed methods from individually unknown suites", () => {
    const report: ReportV1 = JSON.parse(merged.toString());
    const behavior = report.suites.find(({ binding }) => binding?.method === "live")!;
    const other = report.suites.find(({ binding }) => binding?.method === "live" && binding !== behavior.binding)!;
    for (const source of [behavior, other]) delete source.binding!.method;
    behavior.binding!.executions = [{ caseIndex: 0, method: "live", models: [
      { role: "judge", requestedModel: "synthetic-judge" },
      { role: "subject", requestedModel: "synthetic-a", sampling: { seed: 1 } },
      { role: "subject", requestedModel: "synthetic-a", sampling: { seed: 2 } },
      { role: "subject", sampling: { seed: 3 } },
    ] }];
    other.binding!.executions = [{ caseIndex: 0, method: "replay", cassetteSha256: "b".repeat(64),
      models: [{ role: "subject", requestedModel: "synthetic-b" }] }];
    function pair(first: typeof behavior, second: typeof other) {
      const counts = { total: 0, passed: 0, failed: 0, skipped: 0, errored: 0 };
      for (const key of Object.keys(counts) as (keyof typeof counts)[]) counts[key] = first.counts[key] + second.counts[key];
      return fromBytes(Buffer.from(JSON.stringify({ ...report, suites: [first, second], counts })), [subject]).predicate;
    }
    const partials = pair(behavior, other);
    expect(partials.method).toBe("mixed");
    expect(partials.suites.map(({ id, method }) => ({ id, method }))).toEqual([
      { id: behavior.id, method: "unknown" }, { id: other.id, method: "unknown" },
    ]);
    expect(partials.suites[0].executions).toEqual([{ caseIndex: 0, method: "live", models: [
      { role: "judge", requestedModel: "synthetic-judge" },
      { role: "subject", requestedModel: "synthetic-a" },
    ] }]);
    expect(partials.suites[1].executions).toEqual([{ caseIndex: 0, method: "replay", models: [
      { role: "subject", requestedModel: "synthetic-b" },
    ] }]);
    const declared = report.suites.find(({ binding }) => binding?.method === "static")!;
    expect(pair(behavior, declared).method).toBe("mixed");
    expect(pair(behavior, declared).suites.map(({ method }) => method)).toEqual(["unknown", "static"]);
  });

  it("retains all count categories and summarizes known, partial and unbound suites", () => {
    const report: ReportV1 = JSON.parse(check.toString());
    const suite = report.suites[0];
    const outcomes = ["passed", "failed", "skipped", "errored"] as const;
    suite.cases = outcomes.map(status => ({ ...suite.cases[0], status, counts: countOutcomes([status]) }));
    report.counts = suite.counts = countOutcomes(outcomes);
    const binding = suite.binding!;
    const predicate = () => fromBytes(Buffer.from(JSON.stringify(report)), [subject]).predicate;
    expect(predicate().counts).toEqual({ total: 4, passed: 1, failed: 1, skipped: 1, errored: 1 });
    expect(predicate().method).toBe("static");
    binding.method = "live";
    binding.executions = [{ caseIndex: 0, method: "live", models: [{ role: "subject", sampling: { seed: 1 } }] }];
    expect(predicate().suites[0].executions).toEqual([{ caseIndex: 0, method: "live" }]);
    expect(predicate().method).toBe("live");
    binding.method = "replay";
    binding.executions = [{ caseIndex: 0, method: "replay", cassetteSha256: "b".repeat(64) }];
    expect(predicate().method).toBe("replay");
    delete binding.method;
    expect(predicate().method).toBe("unknown");
    binding.executions.push({ caseIndex: 1, method: "static" });
    expect(predicate().suites[0].method).toBe("mixed");
    expect(predicate().method).toBe("mixed");
    report.suites = [];
    report.counts = countOutcomes([]);
    expect(predicate().method).toBe("unknown");
  });

  it("sorts normalized subjects and preserves distinct digests for a repeated name", () => {
    const extra = "reg:123/x@earlier@sha256:" + "b".repeat(64);
    const differentDigest = "@scope/resource:2@sha256:" + "c".repeat(64);
    expect(serializeStatement(fromBytes(check, [extra, subject, differentDigest, subject])))
      .toBe(serializeStatement(fromBytes(check, [differentDigest, subject, extra])));
    expect(normalizeSubjects([extra, subject, differentDigest]).map(({ name, digest }) => [name, digest.sha256])).toEqual([
      ["@scope/resource:2", "a".repeat(64)], ["@scope/resource:2", "c".repeat(64)], ["reg:123/x@earlier", "b".repeat(64)],
    ]);
    for (const invalid of ["", "@sha256:" + "a".repeat(64), "bad name@sha256:" + "a".repeat(64),
      "bad\tname@sha256:" + "a".repeat(64), "ok@sha256:" + "g".repeat(64), subject + "\n"]) {
      expect(() => normalizeSubjects([invalid])).toThrow();
    }
    expect(() => normalizeSubjects([])).toThrow();
  });
});
