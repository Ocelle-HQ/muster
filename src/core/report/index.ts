import { countOutcomes, type ReportSuite, type ReportV1 } from "./types.js";

export type * from "./types.js";
export { mergeReports, type ReportMergeSource } from "./merge.js";
export { renderJUnit } from "./projections/junit.js";
export { renderSARIF } from "./projections/sarif.js";
export { validateReport, loadReportSchema, type ReportValidation, type ValidationIssue } from "./validate.js";

export { countOutcomes } from "./types.js";

type ReportInput = Omit<ReportV1, "schemaVersion" | "counts" | "suites"> & {
  suites: Omit<ReportSuite, "counts">[];
};

/** Assemble from native decisions, keeping nested trials outside the case population. */
export function assembleReport(input: ReportInput): ReportV1 {
  const suites = input.suites.map(suite => ({
    ...suite, counts: countOutcomes(suite.cases.map(item => item.status)),
  }));
  const counts = countOutcomes(suites.flatMap(suite => suite.cases.map(item => item.status)));
  return { ...input, schemaVersion: "1", counts, suites };
}
