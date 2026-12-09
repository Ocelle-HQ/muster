import { isAbsolute, relative, sep } from "node:path";
import { observeReportInput } from "../core/report/binding.js";
import type { ReportLocation } from "../core/report/types.js";
import type { RulePackOverride } from "../core/rule-pack/format.js";
import { loadRulePack } from "../core/rule-pack/load.js";
import { decodeRulePackMarkdown, evaluateRulePack, MAX_RULE_PACK_MARKDOWN_BYTES, type RulePackFinding } from "../core/rule-pack/match.js";
import { attributeResidual, type FindingAttribution } from "./report/finding-attribution.js";
import { reportTextRedactor, safeRulePackCitation } from "./report/privacy.js";
import type { SoulInput } from "./soul-input.js";
import { projectRulePack, type StaticProjection } from "./report/static.js";

export interface RulePackCheck {
  markdown: string;
  findings: RulePackFinding[];
  overrides: RulePackOverride[];
  exitCode: 0 | 1;
}

export async function prepareRulePackCheck(input: string, packPath: string, adapter: string, mode: string, projectRoot: string, source: SoulInput): Promise<RulePackCheck> {
  if (adapter !== "markdown" && adapter !== "rfc1") throw new Error("Rule pack check requires the markdown or rfc1 adapter.");
  const pack = await loadRulePack(packPath, (path, bytes) => observeReportInput(path, "rule-pack", bytes));
  if (pack.overrides.length && (adapter !== "rfc1" || mode !== "strict")) {
    throw new Error("Rule pack overrides require a strict RFC check.");
  }
  if (!/\.(?:md|markdown)$/iu.test(input)) throw new Error("Rule pack check requires a Markdown file.");
  const fromRoot = relative(projectRoot, input);
  const portablePath = fromRoot.split(sep).join("/");
  if (!portablePath || isAbsolute(fromRoot) || portablePath === ".." || portablePath.startsWith("../")) {
    throw new Error("Rule pack check requires a project-relative Markdown file.");
  }
  const markdown = decodeRulePackMarkdown(await source.read(input, "checked-file", { maxBytes: MAX_RULE_PACK_MARKDOWN_BYTES }));
  const findings = evaluateRulePack(markdown, portablePath, adapter, pack.rules);
  return { markdown, findings, overrides: pack.overrides,
    exitCode: findings.some(finding => finding.level === "error") ? 1 : 0 };
}

export function rulePackDiagnostics(findings: readonly RulePackFinding[]) {
  const scrub = reportTextRedactor([]);
  return findings.map(({ ruleId, level, citation, message }) => ({
    ruleId: scrub(ruleId), level, citation: scrub(safeRulePackCitation(citation)), message,
  }));
}

export function combinedRulePackProjection(
  check: RulePackCheck, location?: ReportLocation, native?: StaticProjection,
): StaticProjection {
  const pack = projectRulePack(check.findings.map(finding => ({
    ...finding, citation: safeRulePackCitation(finding.citation),
  })), location);
  if (!native) return pack;
  const exitCode = native.exitCode === 0 ? check.exitCode : native.exitCode;
  const projection = { ...native, exitCode, ok: exitCode === 0,
    rules: [...native.rules, ...pack.rules], suites: [...native.suites, ...pack.suites] };
  return attributeResidual(projection, native.exitCode === 1 &&
    !native.suites.some(suite => suite.cases.some(item => item.status === "failed")));
}

interface RulePackPolicy {
  attribution: FindingAttribution;
  protectedOccurrences: readonly { key: string; ruleId: string; level: "warning" | "note" }[];
}

/** Apply policy-only overrides to the observed RFC rule catalog, without changing its report evidence. */
export function applyRulePackOverrides(
  overrides: readonly RulePackOverride[], original: StaticProjection, displayed: StaticProjection,
  attribution: FindingAttribution, diagnose: (text: string) => void, name: (text: string) => string,
): RulePackPolicy {
  const levels = new Map(overrides.map(({ ruleId, level }) => [ruleId, level]));
  const matched = new Map<string, { ruleId: string; level: RulePackOverride["level"] }>();
  original.rules.forEach((rule, index) => {
    const level = levels.get(rule.id);
    if (level && rule.layer === "rfc1") {
      matched.set(displayed.rules[index]!.id, { ruleId: rule.id, level });
      levels.delete(rule.id);
    }
  });
  const missing = levels.keys().next().value;
  if (missing !== undefined) throw new Error(`Rule pack override target ${name(missing)} is absent from the RFC check.`);
  const protectedOccurrences: RulePackPolicy["protectedOccurrences"][number][] = [];
  const targets = attribution.targets.map(target => {
    const override = matched.get(target.ruleId);
    const finding = attribution.occurrences.get(target.key);
    if (!override || !finding || target.eligibility === "errored" || target.eligibility === "behavioral") return target;
    if (finding.level === "error" && override.level !== "error" && target.eligibility === "eligible") {
      protectedOccurrences.push({ key: target.key, ruleId: name(override.ruleId), level: override.level });
      return { ...target, waiverOnly: true };
    }
    if (finding.level === "warning" && override.level === "error") {
      diagnose(`muster: rule pack promotes ${name(override.ruleId)} to error for the gate`);
      return { ...target, eligibility: "eligible" as const };
    }
    if (finding.level !== override.level && finding.level !== "error") {
      diagnose(`muster: rule pack sets ${name(override.ruleId)} to ${override.level} for the gate`);
    }
    return target;
  });
  return { attribution: { ...attribution, targets }, protectedOccurrences };
}
