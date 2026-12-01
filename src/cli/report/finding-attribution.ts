import type { FindingPolicyTarget } from "../../core/report/finding-policy.js";
import type { Finding, ReportCase, ReportLocation } from "../../core/report/types.js";
import type { StaticProjection } from "./static.js";

type Eligibility = FindingPolicyTarget["eligibility"];

const classifications = new WeakMap<Finding, { eligibility: Eligibility; path?: string }>();
const independent = new WeakSet<ReportCase | StaticProjection>();

/** Carry native attribution without changing a projected object's serialized shape. */
export function attributeFinding(finding: Finding, eligibility: Eligibility, path?: string): Finding {
  classifications.set(finding, { eligibility, path });
  return finding;
}

/** Preserve a failure that does not derive solely from marked findings. */
export function attributeResidual<T extends ReportCase | StaticProjection>(owner: T, failed: boolean): T {
  if (failed) independent.add(owner);
  return owner;
}

export interface FindingAttribution {
  targets: FindingPolicyTarget[];
  occurrences: ReadonlyMap<string, Finding>;
  residualExit: 0 | 1 | 2;
  complete: boolean;
}

function safeProjectPath(location: ReportLocation | undefined): string | undefined {
  const uri = location?.uri;
  if (location?.uriBaseId !== "projectRoot" || !uri || /(?:^(?:\/|[a-z][a-z\d+.-]*:))|[\\\u0000-\u001f\u007f]/iu.test(uri)) return undefined;
  return uri.split("/").some(part => part === "" || part === "." || part === "..") ? undefined : uri;
}

/** Align policy metadata by occurrence position across the existing privacy-preserving projection. */
export function collectFindingAttribution(
  original: StaticProjection, displayed: StaticProjection = original,
  nativeExit: 0 | 1 | 2 = original.exitCode, isPrivate: (path: string) => boolean = () => false,
): FindingAttribution {
  const targets: FindingPolicyTarget[] = [];
  const occurrences = new Map<string, Finding>();
  let complete = nativeExit !== 2;
  let residual = independent.has(original);
  let anyEligible = false;

  function collect(
    raw: Finding[] | undefined, shown: Finding[] | undefined, prefix: string, forced?: Eligibility,
    inherited?: ReportLocation,
  ): boolean {
    let eligible = false;
    raw?.forEach((finding, i) => {
      const current = shown?.[i];
      if (!current) throw new Error("Report finding attribution lost a projected occurrence.");
      const key = `${prefix}/${i}`;
      const mark = classifications.get(finding);
      const eligibility = forced ?? mark?.eligibility ?? "not-actionable";
      const location = safeProjectPath(current.location) ?? (current.location?.uri === undefined ? safeProjectPath(inherited) : undefined);
      const candidate = mark?.path ?? location;
      const path = candidate && !isPrivate(candidate) ? safeProjectPath({ uri: candidate, uriBaseId: "projectRoot" }) : undefined;
      targets.push({ key, fingerprint: current.fingerprint, ruleId: current.ruleId, eligibility, ...(path !== undefined && { path }) });
      occurrences.set(key, current);
      eligible ||= eligibility === "eligible";
      if (eligibility === "errored") complete = false;
    });
    return eligible;
  }

  original.suites.forEach((suite, si) => {
    const shownSuite = displayed.suites[si];
    if (!shownSuite) throw new Error("Report finding attribution lost a projected suite.");
    const prefix = `suites/${si}`;
    const suiteEligible = collect(suite.findings, shownSuite.findings, `${prefix}/findings`, undefined, shownSuite.location);
    anyEligible ||= suiteEligible;
    suite.cases.forEach((item, ci) => {
      const shownCase = shownSuite.cases[ci];
      if (!shownCase) throw new Error("Report finding attribution lost a projected case.");
      const casePrefix = `${prefix}/cases/${ci}`;
      const status = item.status;
      if (status === "errored") complete = false;
      const forced = status === "errored" ? "errored" : undefined;
      const eligible = collect(item.evidence.findings, shownCase.evidence.findings, `${casePrefix}/findings`, forced, shownCase.location);
      if (eligible && status !== "failed") throw new Error("Report finding attribution marked an occurrence on a non-failing case.");
      anyEligible ||= eligible;
      residual ||= independent.has(item) || status === "errored" || (status === "failed" && !eligible);
      if ("trials" in item.evidence && item.evidence.trials && "trials" in shownCase.evidence) {
        const trials = shownCase.evidence.trials;
        item.evidence.trials.forEach((trial, ti) => {
          if (trial.status === "errored") complete = false;
          collect(trial.findings, trials?.[ti]?.findings, `${casePrefix}/trials/${ti}/findings`,
            forced ?? (trial.status === "errored" ? "errored" : "behavioral"), trials?.[ti]?.location);
          residual ||= trial.status === "errored";
        });
      }
      if ("runGroups" in item.evidence && item.evidence.runGroups && "runGroups" in shownCase.evidence) {
        const groups = shownCase.evidence.runGroups;
        item.evidence.runGroups.forEach((group, gi) => {
          const shownGroup = groups?.[gi];
          if (group.kind !== "observed" || shownGroup?.kind !== "observed") return;
          group.runs.forEach((trial, ti) => {
            if (trial.status === "errored") complete = false;
            collect(trial.findings, shownGroup.runs[ti]?.findings, `${casePrefix}/groups/${gi}/trials/${ti}/findings`,
              forced ?? (trial.status === "errored" ? "errored" : "behavioral"), shownGroup.runs[ti]?.location);
            residual ||= trial.status === "errored";
          });
        });
      }
    });
  });
  const residualExit = nativeExit === 2 ? 2 : nativeExit === 1 && (residual || !anyEligible) ? 1 : 0;
  return { targets, occurrences, residualExit, complete };
}
