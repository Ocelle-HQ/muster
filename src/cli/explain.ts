import { isDeepStrictEqual } from "node:util";
import { InvalidArgumentError } from "commander";
import type { FieldRow, FieldTrace } from "../adapters/rfc1/field-trace.js";
import type { ConformanceReport } from "../core/report.js";

const segment = /^[A-Za-z_][A-Za-z0-9_-]*$/u;
const reserved = new Set(["profiles", "profile_overrides", "state"]);

export function parseExplain(value: string, previous?: string[]): string[] {
  if (previous !== undefined) throw new InvalidArgumentError("--explain may be given only once");
  const path = value.split(".");
  if (!path.every((key) => segment.test(key))) throw new InvalidArgumentError("invalid field path");
  return path;
}

// JSON escapes ASCII controls. Escape additional line and direction controls
// that terminals may interpret even inside a quoted JSON string.
function quoted(value: unknown): string {
  return JSON.stringify(value).replace(
    /[\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/gu,
    (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"),
  );
}

function source(row: FieldRow): string {
  const authored = row.path
    .map((key, index) => (segment.test(key) ? (index ? "." : "") + key : "[" + quoted(key) + "]"))
    .join("");
  return quoted(row.file) + "  " + authored;
}

function hasNonfinite(value: unknown): boolean {
  if (typeof value === "number") return !Number.isFinite(value);
  return value !== null && typeof value === "object" && Object.values(value).some(hasNonfinite);
}

function lookup(value: unknown, path: readonly string[]) {
  for (const key of path) {
    if (Array.isArray(value)) return { status: "list traversal" } as const;
    if (!value || typeof value !== "object" || !Object.hasOwn(value, key)) {
      return { status: "missing" } as const;
    }
    value = (value as Record<string, unknown>)[key];
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    return { status: "mapping" } as const;
  }
  return { status: "present", value } as const;
}

export function renderExplanation(
  path: readonly string[],
  trace: FieldTrace | undefined,
  effective: unknown,
  report: ConformanceReport,
): { ok: boolean; text: string } {
  const field = path.join(".");
  const fail = (text: string) => ({ ok: false, text });
  if (reserved.has(path[0]!)) return fail("unsupported reserved field: " + field);
  const found = lookup(effective, path);
  const rows = trace?.rows ?? [];
  const last = rows.at(-1);
  const lost = last?.kind === "removal" && found.status !== "present" && found.status !== "mapping";
  if (!lost && found.status !== "present") {
    return fail(
      found.status === "missing"
        ? "missing field: " + field
        : "unsupported field " + field + ": " + found.status,
    );
  }
  if (
    found.status === "present" &&
    (last?.kind !== "assignment" || !isDeepStrictEqual(last.value, found.value))
  ) {
    return fail("cannot identify an authored assignment for field " + field);
  }

  const lines = [
    "field " +
      field +
      "   profile " +
      quoted(report.profile) +
      "   state " +
      (report.state === null ? "none" : quoted(report.state)),
  ];
  for (const row of rows) {
    if (hasNonfinite(row.value)) return fail("unsupported nonfinite value at " + source(row));
    const route = row.route.join("/");
    const label = row.phase === "reference" ? route : [row.phase, route].filter(Boolean).join(" ");
    lines.push(
      [
        label,
        source(row),
        quoted(row.value),
        row.kind === "removal" ? "removal" : row === last ? "winner" : "",
      ]
        .filter(Boolean)
        .join("  "),
    );
  }
  if (found.status !== "present") return fail([...lines, "absent; no winning leaf"].join("\n"));
  return { ok: true, text: [...lines, "effective " + quoted(found.value)].join("\n") };
}
