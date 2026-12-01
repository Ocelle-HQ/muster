import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { assembleReport, countOutcomes, validateReport } from "../../src/core/report/index.js";
import { hasMarkdownIdentity, renderMarkdown } from "../../src/core/report/markdown.js";
import type { Finding, ReportCase, ReportEvidence, ReportLayer, ReportV1, Rule } from "../../src/core/report/types.js";

function textOf(markdown: string): string {
  return markdown.replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));
}

function kase(id: string, status: ReportCase["status"], evidence: ReportEvidence): ReportCase {
  return { id, status, counts: countOutcomes([status]), evidence };
}

function envelope(items: ReportCase[] = [], options: Partial<Parameters<typeof assembleReport>[0]> = {}): ReportV1 {
  return assembleReport({
    command: "check",
    inputId: "rfc1:project:sample.md",
    toolVersion: "1.0.0",
    exitCode: 0,
    ok: true,
    summary: "Sample outcome",
    rules: [],
    suites: [{ id: "primary suite", cases: items }],
    ...options,
  });
}

function rendered(report: ReportV1): string {
  expect(validateReport(report)).toEqual({ valid: true, issues: [] });
  return textOf(renderMarkdown(report));
}

function freeze<T>(input: T): T {
  if (input && typeof input === "object") {
    Object.freeze(input);
    for (const value of Object.values(input)) freeze(value);
  }
  return input;
}

const rule: Rule = {
  id: "crosslayer/r1",
  name: "Rule one",
  shortDescription: "Matched rule metadata",
  helpUri: "https://sample.invalid/criterion",
  layer: "crosslayer",
  defaultLevel: "warning",
  location: { logicalPath: "rules[0]" },
};

function finding(message: string): Finding {
  return { ruleId: rule.id, level: "warning", fingerprint: message, message };
}

describe("report envelope Markdown", () => {
  it("leads with verdict and case counts, sorts a copy and keeps nested runs out of totals", () => {
    const report = freeze(envelope([
      kase("passed case", "passed", { layer: "rfc1" }),
      kase("z failed", "failed", { layer: "rfc1" }),
      kase("skipped case", "skipped", { layer: "rfc1" }),
      kase("a failed", "failed", { layer: "rfc1" }),
      kase("errored case", "errored", { layer: "behave", runGroups: [{
        kind: "observed", label: "composed", runs: [{ status: "failed" }, { status: "errored" }, { status: "passed" }],
      }] }),
    ], { ok: false, exitCode: 2, location: { uri: "input.yaml" }, rubricDocPath: "rubric.md" }));
    const text = rendered(report);
    expect(text.split("\n").slice(0, 9)).toEqual([
      "# Conformance report", "", "**Verdict: ERROR** (exit 2)", "",
      "- Passed: 1", "- Failed: 2", "- Skipped: 1", "- Errored: 1", "- Total: 5",
    ]);
    expect(text.split("\n").filter((line) => line.startsWith("### Case "))).toEqual([
      "### Case 1.5: errored case (errored)", "### Case 1.4: a failed (failed)", "### Case 1.2: z failed (failed)",
      "### Case 1.1: passed case (passed)", "### Case 1.3: skipped case (skipped)",
    ]);
    expect(text).toContain("  - Trial 3: passed");
    expect(text).toContain("- File: input.yaml");
    expect(text).toContain("- Rubric: rubric.md");
    expect(renderMarkdown(report)).toBe(renderMarkdown(report));
  });

  it.each([
    [1, true, "passed", "FAIL"],
    [0, true, "failed", "FAIL"],
    [0, true, "errored", "FAIL"],
    [0, false, "passed", "FAIL"],
    [2, true, "passed", "ERROR"],
  ] as const)("renders the conservative verdict for exit %i, ok %j, case %s", (exitCode, ok, status, verdict) => {
    const text = rendered(envelope([kase("one", status, { layer: "rfc1" })], { exitCode, ok }));
    expect(text).toContain(`**Verdict: ${verdict}** (exit ${exitCode})`);
    const countName = { passed: "Passed", failed: "Failed", errored: "Errored" }[status];
    expect(text).toContain(`- ${countName}: 1`);
    expect(text).toContain("- Total: 1");
  });

  it("returns one trailing LF and surfaces an empty report without fictional cases", () => {
    const markdown = renderMarkdown(envelope([], { suites: [] }));
    expect(markdown).toContain("**Verdict: PASS** (exit 0)");
    expect(markdown).toContain("- Total: 0");
    expect(markdown).not.toContain("### Case");
    expect(markdown).not.toMatch(/\r|^\uFEFF|\n\n$/u);
    expect(markdown.endsWith("\n")).toBe(true);
  });

  it("renders all frozen evidence discriminants", () => {
    const layers: ReportLayer[] = [
      "rfc1", "cts", "behave", "memory", "memory-utilization", "crosslayer",
      "a2a", "heartbeat", "skills", "sop", "tools", "skprofile",
    ];
    const text = rendered(envelope(layers.map((layer) => kase(layer, "passed", { layer }))));
    for (const [index, layer] of layers.entries()) {
      expect(text).toContain(`### Case 1.${index + 1}: ${layer} (passed)`);
      expect(text).toContain("- Evidence layer: " + layer);
    }
    expect(text).not.toContain("- Group:");
  });

  it("groups suite, case, direct trial and grouped trial findings under rule metadata in native order", () => {
    const report = envelope([], { rules: [rule], suites: [{
      id: "z suite",
      location: { logicalPath: "suite.path" },
      findings: [finding("suite finding")],
      cases: [
        kase("z case", "passed", { layer: "a2a", findings: [finding("case finding")], trials: [{ status: "passed", findings: [finding("direct trial finding")] }] }),
        kase("a case", "failed", { layer: "behave", runGroups: [{
          label: "composed", kind: "observed", runs: [{ status: "failed", findings: [finding("grouped trial finding")] }],
        }] }),
      ],
    }] });
    const text = rendered(report);
    expect(text).toContain("### Rule: Rule one");
    expect(text).toContain("- Help: https://sample.invalid/criterion");
    expect(text).toContain("- Logical path: rules[0]");
    expect(text).toContain("- Logical path: suite.path");
    const owners = text.split("\n").filter((line) => line.startsWith("- Finding owner: "));
    expect(owners).toEqual([
      "- Finding owner: Suite 1",
      "- Finding owner: Suite 1 / Case 1",
      "- Finding owner: Suite 1 / Case 1 / Trial 1",
      "- Finding owner: Suite 1 / Case 2 / Group composed / Trial 1",
    ]);
    expect(text.split("\n").filter((line) => line.includes("- Message: ")).map((line) => line.trim())).toEqual([
      "- Message: suite finding", "- Message: case finding", "- Message: direct trial finding", "- Message: grouped trial finding",
    ]);
    expect(text.indexOf("### Case 1.2: a case")).toBeLessThan(text.indexOf("### Case 1.1: z case"));
  });

  it("distinguishes valid repeated IDs by their original positions after case sorting", () => {
    const suiteId = "same / Case 8";
    const caseId = "same / Trial 9";
    const report = envelope([], { rules: [rule], suites: [
      { id: suiteId, cases: [
        kase(caseId, "passed", { layer: "rfc1", findings: [finding("first suite, first case")] }),
        kase(caseId, "errored", { layer: "rfc1", findings: [finding("first suite, second case")] }),
      ] },
      { id: suiteId, cases: [
        kase(caseId, "failed", { layer: "rfc1", findings: [finding("second suite, first case")] }),
      ] },
    ] });
    const text = rendered(report);
    const sections = text.split("\n").filter((line) => /^## Suite |^### Case /.test(line));
    expect(sections).toEqual([
      "## Suite 1: " + suiteId,
      "### Case 1.2: " + caseId + " (errored)",
      "### Case 1.1: " + caseId + " (passed)",
      "## Suite 2: " + suiteId,
      "### Case 2.1: " + caseId + " (failed)",
    ]);
    const owners = text.split("\n").filter((line) => line.startsWith("- Finding owner: "));
    expect(owners).toEqual([
      "- Finding owner: Suite 1 / Case 1",
      "- Finding owner: Suite 1 / Case 2",
      "- Finding owner: Suite 2 / Case 1",
    ]);
    for (const [owner, message] of [
      ["Suite 1 / Case 1", "first suite, first case"],
      ["Suite 1 / Case 2", "first suite, second case"],
      ["Suite 2 / Case 1", "second suite, first case"],
    ]) {
      const section = text.split("- Finding owner: " + owner + "\n")[1]?.split("- Finding owner: ")[0];
      expect(section).toContain("- Message: " + message);
    }
  });

  it("renders crosslayer survival fields, three observed groups, and an unavailable adversarial group", () => {
    const report = envelope([
      kase("three", "passed", {
        layer: "crosslayer",
        location: { logicalPath: "survival.path" },
        survival: {
          rule: "rule", probe: "probe", baselineRuns: 1, composedRuns: 2, passThreshold: 0.6,
          gradingClass: "pass-k", isDiscriminationControl: false, verdict: "survived", adversarialProbe: "extra",
          passK: true, adversarialAttributedToSop: false,
          precedenceObservation: { declaredWinner: "sop", consistent: true, summary: "aligned" },
        },
        runGroups: [
          { kind: "observed", label: "baseline", runs: [{ status: "passed" }], passRate: 1,
            threshold: { name: "required", value: 0.6, unit: "fraction" } },
          { kind: "observed", label: "composed", runs: [{ status: "failed" }, { status: "passed" }], passRate: 0.5 },
          { kind: "observed", label: "adversarial", runs: [{ status: "passed" }] },
        ],
      }),
      kase("unavailable", "failed", {
        layer: "crosslayer", runGroups: [
          { kind: "observed", label: "baseline", runs: [] },
          { kind: "observed", label: "composed", runs: [] },
          { kind: "unavailable", label: "adversarial" },
        ],
      }),
    ]);
    const text = rendered(report);
    expect(text).toContain("- Logical path: survival.path");
    expect(text).toContain("- Rule survival: survived");
    expect(text).toContain("- Configured pass threshold: 0.6");
    expect(text).toContain("- Adversarial probe: extra");
    expect(text).toContain("- Pass k: true");
    expect(text).toContain("- Adversarial attributed to SOP: false");
    expect(text).toContain("- Declared winner: sop");
    expect(text).toContain("- Consistent: true");
    expect(text).toContain("- Precedence summary: aligned");
    expect(text).toContain("- Group: adversarial (unavailable)");
    const observed = text.slice(text.indexOf("### Case 1.1: three"));
    expect(observed.match(/Group: (baseline|composed|adversarial) \(observed\)/g)).toEqual([
      "Group: baseline (observed)", "Group: composed (observed)", "Group: adversarial (observed)",
    ]);
    expect(observed.slice(observed.indexOf("- Group: composed"))).not.toContain("Applied threshold");
  });

  it("renders an aggregate-only group without trials; renders optional errors, transcripts and timing only when provided", () => {
    const report = envelope([kase("aggregate", "passed", { layer: "skills", runGroups: [{
      kind: "aggregate", label: "composed", measurements: [{ name: "observed", value: 0 }],
    }] })]);
    const text = rendered(report);
    expect(text).toContain("- Group: composed (aggregate)");
    expect(text).toContain("- Value: 0");
    expect(text).not.toMatch(/Timing|Transcript|Trial/);
    const withOptional = envelope([kase("optional", "errored", {
      layer: "sop", error: "case diagnostic",
      trials: [{ status: "errored", transcript: [{ role: "assistant", content: "retained" }] }],
    })], { nondeterministic: { observations: [{ subject: "optional", durationMs: 0, timestamp: "2025-01-02T03:04:05.000Z" }] } });
    const withText = rendered(withOptional);
    expect(withText).toContain("- Error: case diagnostic");
    expect(withText).toContain("<summary>Transcript</summary>");
    expect(withText).toContain("- assistant: retained");
    expect(withText).toContain("## Timing");
    expect(withText).toContain("- Duration (ms): 0");
    expect(withText).toContain("- Timestamp: 2025-01-02T03:04:05.000Z");
  });

  it("encodes untrusted envelope-level and owner labels as literal text", () => {
    const id = "section\n# forged <img> https://sample.invalid mail@sample.invalid";
    const report = envelope([], { rules: [rule], summary: id, suites: [{ id, cases: [kase(id, "passed", {
      layer: "rfc1", findings: [finding(id)],
    })] }] });
    const source = renderMarkdown(report);
    expect(source.match(/^### Case /gm)).toHaveLength(1);
    expect(source).not.toMatch(/^# forged|<img>|https:\/\/|mail@/m);
    expect(textOf(source)).toContain("section[line break]# forged");
  });
});

describe("Markdown ownership footer", () => {
  it("validates exact original bytes, same identity across verdict changes and different identity", () => {
    const report = envelope();
    const markdown = renderMarkdown(report);
    const bytes = Buffer.from(markdown, "utf8");
    const start = markdown.lastIndexOf("\n\nReport artifact: ");
    const body = markdown.slice(0, start);
    const identity = createHash("sha256").update(canonicalJson(["1", report.command, report.inputId])).digest("hex");
    const checksum = createHash("sha256").update(body).digest("hex");
    expect(markdown.slice(start)).toBe(`\n\nReport artifact: ${identity} ${checksum}\n`);
    expect(hasMarkdownIdentity(bytes, report)).toBe(true);
    expect(hasMarkdownIdentity(bytes, { ...report, inputId: "other" })).toBe(false);
    expect(hasMarkdownIdentity(bytes, { ...report, command: "other" })).toBe(false);
    expect(hasMarkdownIdentity(bytes, envelope([], { ok: false, exitCode: 1 }))).toBe(true);
    expect(hasMarkdownIdentity(Buffer.from(markdown.replace("Sample outcome", "Edited")), report)).toBe(false);
    expect(hasMarkdownIdentity(Buffer.from(markdown + "\n"), report)).toBe(false);
    expect(hasMarkdownIdentity(Buffer.from("\uFEFF" + markdown), report)).toBe(false);
  });

  it("rejects malformed UTF-8 even when replacement decoding would recreate an approved body", () => {
    const report = envelope([], { summary: "Replacement \uFFFD marker Ω" });
    const bytes = Buffer.from(renderMarkdown(report));
    const index = bytes.indexOf(Buffer.from("\uFFFD"));
    expect(index).toBeGreaterThan(0);
    const malformed = Buffer.concat([bytes.subarray(0, index), Buffer.from([0xff]), bytes.subarray(index + 3)]);
    expect(malformed.toString("utf8")).toBe(bytes.toString("utf8"));
    expect(hasMarkdownIdentity(malformed, report)).toBe(false);
    expect(hasMarkdownIdentity(bytes, report)).toBe(true);
  });
});
