import { describe, expect, it } from "vitest";
import {
  field, indentLines, literal, renderFinding, renderLocation, renderMeasurement, renderRunGroup, renderTrial,
} from "../../src/core/report/markdown/parts.js";
import type { Finding, Measurement, RunGroup, Trial } from "../../src/core/report/types.js";

function textOf(source: string): string {
  return source.replace(/&#(\d+);/g, (_, value: string) => String.fromCharCode(Number(value)));
}

const punctuation = "[link](https://sample.invalid/) ![image](asset.png) <a> | *text* `code`";
const autolinks = "https://sample.invalid/path www.sample.invalid mail@sample.invalid";
const diagnostic = `issue & details\r\n# fake heading\n</details>\n${punctuation}\n${autolinks}`;

describe("Markdown literal text", () => {
  it("preserves readable text while making punctuation and bare autolinks inactive", () => {
    const source = literal(punctuation + " " + autolinks);
    expect(textOf(source)).toBe(punctuation + " " + autolinks);
    for (const syntax of ["[", "]", "(", ")", "<", ">", "|", "*", "`", "https:", "www.", "@"]) {
      expect(source).not.toContain(syntax);
    }
  });

  it("keeps heading data on one line and makes control characters visible", () => {
    const source = literal("label\r\nnew\trow\u001b\u0085\u2028end");
    expect(source).not.toMatch(/[\r\n\t\u001b\u0085\u2028]/u);
    expect(textOf(source)).toBe("label[line break]new[U+0009]row[U+001B][U+0085][line break]end");
  });

  it("keeps empty values visible without adding trailing whitespace", () => {
    expect(field("Clause A", undefined)).toEqual([]);
    expect(field("Clause A", "")).toEqual(["- Clause A:"]);
    expect(field("Clause A", "first\n\nlast")).toEqual([
      "- Clause A: first", "  - Continuation:", "  - Continuation: last",
    ]);
  });

  it("uses only renderer-controlled continuation rows for multiline values", () => {
    const lines = field("Diagnostic", diagnostic);
    expect(lines.map(textOf)).toEqual([
      "- Diagnostic: issue & details",
      "  - Continuation: # fake heading",
      "  - Continuation: </details>",
      "  - Continuation: " + punctuation,
      "  - Continuation: " + autolinks,
    ]);
    expect(lines.join("\n")).not.toMatch(/<\/details>|^# fake heading|https:\/\/|www\.|mail@/m);
  });
});

describe("locations and measurements", () => {
  it("shows file-only and logical-only locations without creating a coordinate", () => {
    expect(renderLocation({ uri: "fixtures/example.yaml" }).map(textOf)).toEqual([
      "- File: fixtures/example.yaml",
    ]);
    expect(renderLocation({ logicalPath: "composition.extends[1]" }).map(textOf)).toEqual([
      "- Logical path: composition.extends[1]",
    ]);
    expect(renderLocation({ uriBaseId: "projectRoot" })).toEqual(["- URI base: projectRoot"]);
    expect(renderLocation(undefined)).toEqual([]);
    expect(renderLocation({})).toEqual([]);
  });

  it("keeps observed start and end coordinates separate and never fabricates a line", () => {
    expect(renderLocation({
      uri: "f.yaml", uriBaseId: "projectRoot", logicalPath: "profile.id",
      region: { startColumn: 2, endLine: 9, endColumn: 4 },
    }).map(textOf)).toEqual([
      "- File: f.yaml", "- URI base: projectRoot", "- Logical path: profile.id", "- Start column: 2",
      "- End line: 9", "- End column: 4",
    ]);
  });

  it.each(["/var/example/input", "C:\\reports\\input", "C:drive-relative", "\\\\server\\share\\input", "file:///var/input", "%2Fvar%2Finput"])(
    "suppresses the nonportable file reference %s while retaining other observed fields", (uri) => {
      expect(renderLocation({ uri, logicalPath: "field", region: { startLine: 2 } }).map(textOf))
        .toEqual(["- Logical path: field", "- Start line: 2"]);
    }
  );

  it("retains explicit zero, false, native unit and threshold without adding absent fields", () => {
    const numeric: Measurement = {
      name: "rate", value: 0, unit: "fraction", threshold: 0, passed: false, subject: "baseline",
      location: { logicalPath: "group.rate" },
    };
    expect(renderMeasurement(numeric).map(textOf)).toEqual([
      "- Measurement: rate", "  - Value: 0", "  - Unit: fraction", "  - Threshold: 0",
      "  - Passed: false", "  - Subject: baseline", "  - Logical path: group.rate",
    ]);
    expect(renderMeasurement({ name: "still", value: false }).map(textOf)).toEqual([
      "- Measurement: still", "  - Value: false",
    ]);
  });
});

describe("findings, trials and run groups", () => {
  it("keeps native severity, contradiction context and citations inert", () => {
    const finding: Finding = {
      ruleId: "crosslayer/same", level: "warning", nativeSeverity: "advisory", fingerprint: "fingerprint",
      message: diagnostic, location: { uri: "fixtures/example.md", region: { startLine: 3 } },
      contradiction: {
        type: "policy-conflict", layers: ["persona", "sop"], clauseA: "left", clauseB: "right",
        winner: "sop", citedSource: "https://sample.invalid/normative",
      },
    };
    const source = renderFinding(finding).join("\n");
    expect(textOf(source)).toContain("- Native severity: advisory");
    expect(textOf(source)).toContain("- Fingerprint: fingerprint");
    expect(textOf(source)).toContain("- Start line: 3");
    expect(textOf(source)).toContain("- Layers: persona, sop");
    expect(textOf(source)).toContain("- Clause A: left");
    expect(textOf(source)).toContain("- Clause B: right");
    expect(textOf(source)).toContain("- Winner: sop");
    expect(textOf(source)).toContain("- Citation: https://sample.invalid/normative");
    expect(source).not.toMatch(/https:\/\/|<\/details>|^# fake heading/m);
  });

  it("retains diagnostic and explicit turn order in a renderer-owned collapsed block", () => {
    const trial: Trial = {
      status: "errored", error: diagnostic,
      transcript: [{ role: "user", content: "Hello" }, { role: "assistant", content: "</details>\nresponse" }],
    };
    const source = renderTrial(trial, 1).join("\n");
    const text = textOf(source);
    expect(text).toContain("- Trial 1: errored");
    expect(text).toContain("- Error: issue & details");
    expect(source.match(/<details>/g)).toHaveLength(1);
    expect(source.match(/<\/details>/g)).toHaveLength(1);
    expect(source).toContain("<summary>Transcript</summary>");
    expect(text.indexOf("user: Hello")).toBeLessThan(text.indexOf("assistant: </details>"));
    expect(text).toContain("- Continuation: response");
  });

  it("omits the transcript block when turns are absent", () => {
    expect(renderTrial({ status: "passed" }, 2)).toEqual(["- Trial 2: passed"]);
  });

  it("keeps observed trial order, explicit zero rate and the applied threshold", () => {
    const observed: RunGroup = {
      kind: "observed", label: "baseline", runs: [{ status: "errored" }, { status: "passed" }],
      passRate: 0, threshold: { name: "required", value: 0, unit: "fraction" },
    };
    const text = renderRunGroup(observed).map(textOf).join("\n");
    expect(text).toContain("- Group: baseline (observed)");
    expect(text).toContain("- Pass rate: 0");
    expect(text).toContain("- Applied threshold: required");
    expect(text).toContain("- Value: 0");
    expect(text.indexOf("Trial 1: errored")).toBeLessThan(text.indexOf("Trial 2: passed"));
  });

  it("renders aggregate and unavailable groups without fabricated trials, rate or threshold", () => {
    const aggregate = renderRunGroup({
      kind: "aggregate", label: "composed", measurements: [{ name: "runsTotal", value: 0 }],
    }).map(textOf).join("\n");
    expect(aggregate).toContain("- Group: composed (aggregate)");
    expect(aggregate).toContain("- Measurement: runsTotal");
    expect(aggregate).toContain("- Value: 0");
    expect(aggregate).not.toMatch(/Trial|Pass rate|Applied threshold/);
    expect(renderRunGroup({ kind: "unavailable", label: "adversarial" }).map(textOf))
      .toEqual(["- Group: adversarial (unavailable)"]);
  });

  it("keeps blank separators when indenting a nested Markdown block", () => {
    expect(indentLines(["- Trial", "", "  <details>"])).toEqual(["  - Trial", "", "    <details>"]);
  });
});
