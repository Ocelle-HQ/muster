import { createHash } from "node:crypto";
import { portableDiagnosticText, type StaticProjection } from "./static.js";
import type { Finding, ReportLocation } from "../../core/report/types.js";
import type { EndpointConfig } from "../../core/behavioral/types.js";

export interface EndpointIdentity {
  baseUrl?: string;
  hostname?: string;
  model?: string;
  credential?: string;
}

export function endpointIdentity(config: EndpointConfig): EndpointIdentity {
  return { baseUrl: config.baseUrl, model: config.model, credential: process.env[config.apiKeyEnv] };
}

/** Apply only to explicitly selected text fields. Keep unrelated citations intact. */
export function redactEndpoints(identities: EndpointIdentity[]): (value: string) => string {
  const secrets = new Set<string>();
  const hosts = new Set<string>();
  for (const { baseUrl, hostname, model, credential } of identities) {
    if (hostname) {
      hosts.add(hostname);
      // M16 records URL.host, which includes an optional port.
      const bareHost = hostname.replace(/:[0-9]+$/, "");
      if (bareHost) hosts.add(bareHost);
    }
    if (credential) secrets.add(credential);
    if (model) secrets.add(model);
    if (baseUrl) {
      secrets.add(baseUrl);
      try {
        const url = new URL(baseUrl);
        if (url.hostname) hosts.add(url.hostname);
        for (const value of [url.username, url.password]) {
          if (value) secrets.add(value);
        }
      } catch {
        // A malformed configured endpoint still needs literal-value redaction.
      }
    }
  }
  const ordered = [...secrets].sort((left, right) => right.length - left.length);
  const hostPatterns = [...hosts].sort((a, b) => b.length - a.length).map(host =>
    new RegExp(host.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&"), "gi"));
  return value => {
    const text = ordered.reduce((result, secret) => result.split(secret).join("[redacted]"), value);
    return hostPatterns.reduce((result, pattern) => result.replace(pattern, "[redacted]"), text);
  };
}

export function reportTextRedactor(identities: EndpointIdentity[], allowModel = false) {
  const all = [
    ...identities,
    { baseUrl: process.env.MUSTER_ENDPOINT, model: process.env.MUSTER_MODEL, credential: process.env.MUSTER_API_KEY },
    { baseUrl: process.env.MUSTER_BASE_URL, credential: process.env.OPENAI_API_KEY },
    { baseUrl: process.env.MUSTER_A2A_ENDPOINT, credential: process.env.MUSTER_A2A_TOKEN },
  ];
  return redactEndpoints(allowModel ? all.map(({model: _model, ...sensitive}) => sensitive) : all);
}

/** Exclude URI and local path spellings while allowing namespaced model names. */
export function modelNameLooksLikePath(value: string): boolean {
  if (/^[A-Z]:[/\\]/iu.test(value) || /^[/\\]/u.test(value)) return true;
  if (value.split(/[/\\]/u).includes("..")) return true;

  let inScheme = false;
  for (let index = 0; index < value.length; index++) {
    const character = value.charAt(index);
    if (inScheme && character === ":" && value.startsWith("//", index + 1)) return true;
    inScheme = /[a-z]/iu.test(character) || (inScheme && /[0-9+.-]/u.test(character));
  }
  return false;
}

/** Reserve public IDs before assigning deterministic opaque IDs to private values. */
function projectIds(projection: StaticProjection, scrub: (value: string) => string): Map<string, string> {
  const ids = new Set(projection.rules.map(rule => rule.id));
  for (const suite of projection.suites) {
    ids.add(suite.id);
    for (const item of suite.cases) ids.add(item.id);
  }
  const taken = new Set(ids);
  const mapped = new Map<string, string>();
  for (const id of [...ids].sort((left, right) => {
    if (left === right) return 0;
    return left < right ? -1 : 1;
  })) {
    if (scrub(id) === id) continue;
    let opaque = "private-" + createHash("sha256").update(id).digest("hex");
    while (taken.has(opaque)) opaque += "-";
    taken.add(opaque);
    mapped.set(id, opaque);
  }
  return mapped;
}

/** Scrub text in allowlisted report structures, preserving enum and schema values. */
export function scrubProjection<T extends StaticProjection>(projection: T, scrub: (value: string) => string): T {
  const mapped = projectIds(projection, scrub);
  const fields = new Set(["message", "error", "summary", "shortDescription", "subject", "value", "threshold",
    "content", "clauseA", "clauseB", "probe", "rule", "adversarialProbe", "citedSource", "helpUri",
    "id", "ruleId", "logicalPath", "uri", "name"]);
  function visit(value: unknown, key: string): unknown {
    if (typeof value === "string" && (key === "id" || key === "ruleId")) return mapped.get(value) ?? value;
    if (typeof value === "string" && fields.has(key)) return scrub(value);
    if (Array.isArray(value)) return value.map(item => visit(item, key));
    if (value !== null && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, visit(item, name)]));
    }
    return value;
  }
  return visit(projection, "") as T;
}

/** Treat pack citations as display text, with public HTTPS links only. */
export function safeRulePackCitation(citation: string): string {
  const links = citation.replace(/\b(?:https?|file):\/\/[^\s)]+/giu, raw => {
    try {
      const url = new URL(raw);
      if (url.protocol === "https:" && !url.username && !url.password) return raw;
    } catch {
      // Malformed URI text has no report help link.
    }
    return "[private citation URI]";
  });
  const clean = portableDiagnosticText(links, () => undefined);
  return clean.replace(/[\u0000-\u001f\u007f-\u009f]+/gu, " ");
}

/** Waiver text is attached after ordinary report privacy projection. */
export function scrubWaiverSuppression(
  suppression: NonNullable<Finding["suppression"]>,
  scrub: (value: string) => string,
  locate: (value: string) => ReportLocation | undefined,
): NonNullable<Finding["suppression"]> {
  const clean = (value: string) => scrub(portableDiagnosticText(value, locate));
  return { owner: clean(suppression.owner), reason: clean(suppression.reason), expires: suppression.expires };
}
