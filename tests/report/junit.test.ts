import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assembleReport } from "../../src/core/report/index.js";
import {
  hasJUnitIdentity, renderJUnit,
} from "../../src/core/report/projections/junit.js";
import type { Finding, ReportV1, ReportSuite } from "../../src/core/report/types.js";

function fixture(path: string): ReportV1 {
  return JSON.parse(readFileSync(new URL(`../../fixtures/report/${path}.json`, import.meta.url), "utf8")) as ReportV1;
}

function finding(level: Finding["level"], message: string): Finding {
  return { level, fingerprint: "marker", ruleId: "test-rule", message };
}

function report(suites: Omit<ReportSuite, "counts">[]): ReportV1 {
  return assembleReport({
    toolVersion: "1", command: "check", inputId: "test-id", ok: true,
    exitCode: 0, summary: "sample", rules: [], suites,
  });
}

function zeroCase() {
  return report([{ id: "one", cases: [] }]);
}

describe("JUnit projection", () => {
  it("copies explicit counters and makes the shared k-of-n case one testcase", () => {
    const source = fixture("merged/control/k-of-n");
    expect(renderJUnit(source)).toContain('<testsuite name="demo" tests="1" failures="0" errors="0" skipped="0">');
    expect(renderJUnit(source).match(/<testcase /g)).toHaveLength(1);
    source.counts = { total: 29, passed: 0, failed: 11, errored: 15, skipped: 3 };
    source.suites[0]!.counts = { total: 12, passed: 5, failed: 2, errored: 4, skipped: 1 };
    expect(renderJUnit(source)).toContain('<testsuites name="behave run" tests="29" failures="11" errors="15" skipped="3">');
    expect(renderJUnit(source)).toContain('<testsuite name="demo" tests="12" failures="2" errors="4" skipped="1">');
  });

  it("writes k-of-n runs and run findings as text in source order", () => {
    const xml = renderJUnit(fixture("merged/control/k-of-n"));
    expect(xml.match(/<testcase /g)).toHaveLength(1);
    expect(xml).toMatch(/<system-out>[\s\S]*Run 1: passed[\s\S]*Observed[\s\S]*Run 2: failed[\s\S]*Run 3: errored[\s\S]*<\/system-out>/);
    expect(xml).toContain('name="muster.case.1.group.composed.passRate" value="0.3333333333333333"');
    expect(xml).not.toMatch(/<(?:run|finding|evidence)[\s>]/);
  });

  it("distinguishes native error, failure, skip and passing diagnostic statuses", () => {
    const native = renderJUnit(fixture("merged/control/errored-case"));
    expect(native).toContain('tests="1" failures="0" errors="1" skipped="0"');
    expect(native).toContain("<error");
    expect(native).toContain("Controlled offline endpoint failure");
    expect(native).not.toContain("<failure");
    const source = fixture("merged/control/k-of-n");
    const { cases } = source.suites[0]!;
    cases[0]!.evidence.findings = [
      finding("warning", "A warning"), finding("note", "A note"), finding("error", "Passing observation"),
    ];
    for (const status of ["failed", "skipped"] as const) {
      cases.push({ ...cases[0]!, id: status, status });
    }
    source.suites[0]!.findings = [finding("warning", "Suite observation")];
    const xml = renderJUnit(source);
    const renderedCases = Array.from(xml.matchAll(/<testcase .*?[\s\S]*?<\/testcase>/g), match => match[0]);
    expect(renderedCases[0]).toMatch(/<system-out>[\s\S]*warning.*A warning[\s\S]*note.*A note[\s\S]*Passing observation/);
    expect(renderedCases[0]).not.toMatch(/<(?:failure|error|skipped)(?:\s|\/|>)/);
    expect(renderedCases[1]).toContain("<failure");
    expect(renderedCases[2]).toContain("<skipped");
    expect(renderedCases.every(item => !item.includes("Suite observation"))).toBe(true);
    expect(xml).toMatch(/<\/testcase>[\s\S]*<system-out>warning.*Suite observation/);
  });

  it("keeps group provenance, zero thresholds and all failed-case violations", () => {
    const source = fixture("merged/control/k-of-n");
    const item = source.suites[0]!.cases[0]!;
    item.status = "failed";
    item.evidence = {
      layer: "crosslayer",
      findings: [{
        ...finding("error", "First violation"),
        contradiction: { type: "conflict", layers: ["one", "two"], clauseA: "A<x", clauseB: "B&y", citedSource: "rule" },
      }, finding("error", "Second violation")],
      runGroups: [
        { kind: "observed", label: "baseline", runs: [{
          status: "failed", findings: [finding("error", "Trial violation")],
          transcript: [{ role: "assistant", content: "first" }, { role: "user", content: "second" }],
        }], passRate: 0, threshold: { name: "fraction", value: 0 } },
        { kind: "observed", label: "composed", runs: [],
          passRate: 1, threshold: { name: "limit", value: 0.5 } },
        { kind: "unavailable", label: "adversarial" },
      ],
    };
    const xml = renderJUnit(source);
    const failure = xml.match(/<failure>[\s\S]*?<\/failure>/g);
    expect(failure).toHaveLength(1);
    expect(failure![0]).toMatch(/First violation[\s\S]*A&lt;x[\s\S]*B&amp;y[\s\S]*Second violation[\s\S]*Trial violation/);
    expect(xml).toMatch(/<system-out>[\s\S]*Run 1: failed[\s\S]*Trial violation[\s\S]*assistant: first[\s\S]*user: second/);
    expect(xml).toContain("Group adversarial: unavailable");
    expect(xml).toContain("Group composed: observed");
    for (const [name, value] of [["baseline.passRate", 0], ["baseline.threshold", 0], ["composed.passRate", 1], ["composed.threshold", 0.5]]) {
      expect(xml).toContain(`name="muster.case.1.group.${name}" value="${value}"`);
    }
    expect(xml).not.toMatch(/adversarial\.passRate|<(?:transcript|turn|contradiction)[\s>]/);
    expect(xml.match(/<testsuite /g)).toHaveLength(1);
    expect(xml.match(/<testcase /g)).toHaveLength(1);

    item.evidence = { layer: "skills", runGroups: [
      { kind: "aggregate", label: "composed", measurements: [{ name: "omitted typed field", value: true }],
        passRate: 0.5, threshold: { name: "limit", value: true } },
    ] };
    const aggregateXml = renderJUnit(source);
    expect(aggregateXml).toContain("Group composed: aggregate");
    expect(aggregateXml).toContain('name="muster.case.1.group.composed.threshold" value="true"');
    expect(aggregateXml).not.toMatch(/Run 1:|omitted typed field/);
  });

  it("keeps a deliberately empty clause without adding whitespace", () => {
    const source = fixture("merged/control/k-of-n");
    const item = source.suites[0]!.cases[0]!;
    item.status = "failed";
    item.evidence.findings = [{
      ...finding("error", "Conflicting rules"),
      contradiction: { type: "conflict", layers: ["one", "two"], clauseA: "", clauseB: "stated", citedSource: "rule" },
    }];
    const xml = renderJUnit(source);
    expect(xml).toContain("Clause A:\nClause B: stated");
    expect(xml).not.toContain("Clause A: \n");
  });

  it("retains merged ids, source case order and layer in classname", () => {
    const source = fixture("merged/stack");
    const xml = renderJUnit(source);
    for (const [tag, pattern, ids] of [
      ["testsuite", /<testsuite name="([^"]+)"/g, source.suites.map(suite => suite.id)],
      ["testcase", /<testcase name="([^"]+)"/g, source.suites.flatMap(suite => suite.cases.map(item => item.id))],
    ] as const) {
      expect(Array.from(xml.matchAll(pattern), match => match[1]), tag).toEqual(ids.map(id => id.replaceAll('"', "&quot;")));
    }
    expect(xml).toContain('classname="muster.crosslayer"');
    expect(xml).toContain('classname="muster.rfc1"');
    const one = source.suites.flatMap(suite => suite.cases)[0]!;
    const repeat = renderJUnit(report([{ id: "duplicate", cases: [one, one] }, { id: "duplicate", cases: [] }]));
    expect(repeat.match(/<testsuite name="duplicate"/g)).toHaveLength(2);
    expect(repeat.match(/<testcase /g)).toHaveLength(2);
  });

  it("never invents cases or timing for a fatal empty result", () => {
    const source = { ...zeroCase(), exitCode: 2 as const, ok: false };
    const xml = renderJUnit(source);
    expect(xml).toContain('<testsuites name="check" tests="0" failures="0" errors="0" skipped="0">');
    expect(xml).not.toMatch(/<testcase |\btime(?:stamp)?=/);
  });

  it("uses only one attributable suite observation and preserves actual zero seconds", () => {
    const source = zeroCase();
    const timestamp = "2026-01-01T00:00:00.000Z";
    source.nondeterministic = { observations: [
      { subject: "suite", timestamp, durationMs: 0, hostname: "omitted" },
      { subject: "case/run/1", durationMs: 100 },
    ] };
    const xml = renderJUnit(source);
    expect(xml).toContain(`skipped="0" timestamp="${timestamp}" time="0"`);
    expect(xml).not.toContain("omitted");
    source.nondeterministic.observations[0]!.durationMs = 1234.5;
    expect(renderJUnit(source)).toContain('time="1.2345"');
    source.nondeterministic.observations[0]!.durationMs = 0.0001;
    expect(renderJUnit(source)).toContain('time="0.0000001"');
    delete source.nondeterministic.observations[0]!.durationMs;
    expect(renderJUnit(source)).not.toContain(' time=');
    source.nondeterministic.observations.push({ subject: "one", durationMs: 2 });
    expect(renderJUnit(source)).not.toMatch(/\btime(?:stamp)?=/);
    source.nondeterministic.observations.shift();
    expect(renderJUnit(source)).toContain('time="0.002"');
    source.suites.push({ ...source.suites[0]! });
    expect(renderJUnit(source)).not.toMatch(/\btime(?:stamp)?=/);
    const merged = fixture("merged/stack");
    merged.nondeterministic = { observations: [{ subject: "suite", timestamp }] };
    expect(renderJUnit(merged)).not.toMatch(/\btime(?:stamp)?=/);
  });

  it.each([
    [100_000, "100"],
    [10_000.01, "10.00001"],
    [1e-8, "0.00000000001"],
    [1.2345678901234567, "0.0012345678901234567"],
    [1e22, "10000000000000000000"],
  ])("formats %s milliseconds without rounding or trimming integral zeros", (durationMs, expected) => {
    const source = zeroCase();
    source.nondeterministic = { observations: [{ subject: "suite", durationMs }] };
    expect(renderJUnit(source)).toContain(`time="${expected}"`);
  });

  it("escapes data in every XML context and replaces forbidden code points", () => {
    const control = '<tag>&"\'\t\n\r\u0000\u000b\ud800\ufffe🙂';
    const source = fixture("merged/control/errored-case");
    source.command = control;
    source.suites[0]!.id = control;
    const item = source.suites[0]!.cases[0]!;
    item.id = control;
    item.evidence.error = control;
    item.evidence.findings = [finding("warning", "<?xml-stylesheet?> <!DOCTYPE source> ]]>")];
    const xml = renderJUnit(source);
    expect(xml.match(/name="&lt;tag&gt;&amp;&quot;&apos;&#x9;&#xA;&#xD;����🙂"/g)).toHaveLength(3);
    expect(xml).toContain("&lt;tag&gt;&amp;&quot;&apos;\t\n&#xD;����🙂");
    expect(xml).toContain("&lt;?xml-stylesheet?&gt; &lt;!DOCTYPE source&gt; ]]&gt;");
    expect(xml).not.toMatch(/<tag>|<!DOCTYPE|<\?xml-stylesheet|\ufffe|\ud800/u);
  });

  it("requires exact UTF-8 body and matching format identity", () => {
    const source = zeroCase();
    const xml = renderJUnit(source);
    expect(renderJUnit(source)).toBe(xml);
    expect(hasJUnitIdentity(Buffer.from(xml), source)).toBe(true);
    expect(hasJUnitIdentity(Buffer.from(xml), { ...source, inputId: "different" })).toBe(false);
    expect(hasJUnitIdentity(Buffer.from(xml), { ...source, command: "other" })).toBe(false);
    expect(hasJUnitIdentity(Buffer.from(xml.replace('name="one"', 'name="ONE"')), source)).toBe(false);
    expect(hasJUnitIdentity(Buffer.from("\ufeff" + xml), source)).toBe(false);
    expect(hasJUnitIdentity(Buffer.concat([Buffer.from(xml), Buffer.from([0xff])]), source)).toBe(false);
    expect(hasJUnitIdentity(Buffer.from("plain text"), source)).toBe(false);
  });
});
