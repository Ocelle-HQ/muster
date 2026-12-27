import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { ReportRuleRevision } from "./types.js";

type Authority = Readonly<Omit<ReportRuleRevision, "ruleId">>;
type AuthorityMap = Readonly<Record<string, Authority>>;

const rubrics = [
  "claude-subagent", "cursor-rules", "crosslayer-contradiction-gate", "memory-utilization-taxonomy", "skills-trigger-taxonomy",
  "sop-rule-taxonomy", "spec-kitty-profile-taxonomy", "tools-mcp-pinning",
].map((name) => `docs/rubric/${name}.md`);

const mcpProtocol = "2025-06-18";
const mcpSchema = `https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/${mcpProtocol}/schema.json`;
const mcpTool = `https://modelcontextprotocol.io/specification/${mcpProtocol}/server/tools`;
const rfcSchema = "src/adapters/rfc1/schema.json";
const reportSchema = "schemas/report-v1.json";

/** Build from the reviewed local sources. The dist reader never invokes this function. */
export function deriveReportAuthorities(root: URL): AuthorityMap {
  const digest = (path: string) => createHash("sha256").update(readFileSync(new URL(path, root))).digest("hex");
  return {
    ...Object.fromEntries(rubrics.map((path) => [path, { rubricSha256: digest(path) }])),
    [rfcSchema]: { specVersion: "1.0.0-rc1", schemaSha256: digest(rfcSchema) },
    [reportSchema]: { schemaSha256: digest(reportSchema) },
    [mcpSchema]: { specVersion: mcpProtocol },
    [mcpTool]: { specVersion: mcpProtocol },
  };
}

let shippedAuthorities: AuthorityMap | undefined;

function getReportAuthorities(): AuthorityMap {
  if (shippedAuthorities === undefined) {
    shippedAuthorities = import.meta.url.endsWith(".ts")
      ? deriveReportAuthorities(new URL("../../../", import.meta.url))
      : JSON.parse(readFileSync(new URL("./authorities.json", import.meta.url), "utf8")) as AuthorityMap;
  }
  return shippedAuthorities;
}

/** Resolve a reviewed citation or exact schema path. Unreviewed external URLs stay unknown. */
export function lookupReportAuthority(citation: string): Authority | undefined {
  const source = citation.split("#", 1)[0];
  const localCitation = source.match(/^muster (?:memory-utilization|spec-kitty-profile) rubric .+ — (docs\/rubric\/[^ ]+)$/u);
  const repository = "https://github.com/Ocelle-HQ/muster/blob/main/";
  let key = localCitation?.[1] ?? source;
  if (source.startsWith(repository + "docs/rubric/")) key = source.slice(repository.length);
  if (source === "muster cross-layer rubric (2026)") key = "docs/rubric/crosslayer-contradiction-gate.md";
  const authorities = getReportAuthorities();
  return Object.hasOwn(authorities, key) ? authorities[key] : undefined;
}
