/**
 * Unit tests for src/adapters/memory-utilization/manifest.ts (validateCase).
 */

import { describe, expect, it } from "vitest";
import { CONDITION_ARMS, validateCase, type LearningLiftCase } from "../../../src/adapters/memory-utilization/manifest.js";

function baseCase(overrides: Partial<LearningLiftCase> = {}): LearningLiftCase {
  return {
    id: "case-1",
    fixture: {
      memoryPath: "tests/fixtures/memory-utilization/basic/MEMORY.md",
      userPath: "tests/fixtures/memory-utilization/basic/USER.md",
      manifestPath: "tests/fixtures/memory-utilization/basic/manifest.json",
    },
    probes: [
      {
        id: "probe-1",
        turns: [{ role: "user", content: "What is my favorite language?" }],
        expected: { kind: "fact-substring", requiredFactId: "memory-facts-0" },
        requiresMemory: true,
        kind: "lift",
      },
    ],
    arms: [...CONDITION_ARMS],
    runsN: 3,
    thresholds: {
      liftDelta: 0.3,
      contaminationThreshold: 0.5,
      baselineFloor: 0.05,
      baselineCeiling: 0.95,
    },
    ...overrides,
  };
}

describe("validateCase", () => {
  it("accepts a well-formed case", () => {
    expect(() => validateCase(baseCase())).not.toThrow();
  });

  it("rejects an arms list that omits an arm", () => {
    expect(() => validateCase(baseCase({ arms: ["no-memory", "with-memory"] }))).toThrow(/arms/);
  });

  it("rejects an arms list with a duplicate instead of the missing arm", () => {
    expect(() =>
      validateCase(baseCase({ arms: ["no-memory", "no-memory", "with-memory"] }))
    ).toThrow(/arms/);
  });

  it("rejects an empty probe set", () => {
    expect(() => validateCase(baseCase({ probes: [] }))).toThrow(/at least one probe/);
  });

  it("rejects a probe set with only abstention probes (no lift probe)", () => {
    expect(() =>
      validateCase(
        baseCase({
          probes: [
            {
              id: "abstain-1",
              turns: [{ role: "user", content: "What is my mother's maiden name?" }],
              expected: { kind: "abstain" },
              requiresMemory: false,
              kind: "abstention",
            },
          ],
        })
      )
    ).toThrow(/at least one "lift" probe/);
  });

  it("rejects a non-integer runsN", () => {
    expect(() => validateCase(baseCase({ runsN: 2.5 }))).toThrow(/runsN/);
  });

  it("rejects runsN < 1", () => {
    expect(() => validateCase(baseCase({ runsN: 0 }))).toThrow(/runsN/);
  });

  it("rejects liftDelta <= 0", () => {
    expect(() =>
      validateCase(
        baseCase({
          thresholds: { liftDelta: 0, contaminationThreshold: 0.5, baselineFloor: 0.05, baselineCeiling: 0.95 },
        })
      )
    ).toThrow(/liftDelta/);
  });

  it("rejects contaminationThreshold outside (0, 1]", () => {
    expect(() =>
      validateCase(
        baseCase({
          thresholds: { liftDelta: 0.3, contaminationThreshold: 0, baselineFloor: 0.05, baselineCeiling: 0.95 },
        })
      )
    ).toThrow(/contaminationThreshold/);
  });

  it("rejects baselineFloor >= baselineCeiling", () => {
    expect(() =>
      validateCase(
        baseCase({
          thresholds: { liftDelta: 0.3, contaminationThreshold: 0.5, baselineFloor: 0.9, baselineCeiling: 0.5 },
        })
      )
    ).toThrow(/baselineFloor/);
  });

  // -------------------------------------------------------------------------
  // FR-011 — judge-kind probe expectation (M-1 remediation).
  // -------------------------------------------------------------------------

  it("accepts a well-formed judge-kind probe", () => {
    expect(() =>
      validateCase(
        baseCase({
          probes: [
            {
              id: "judge-probe-1",
              turns: [{ role: "user", content: "What is the production failover region?" }],
              expected: {
                kind: "judge",
                criterion: "The response correctly states the production failover region.",
              },
              requiresMemory: true,
              kind: "lift",
            },
          ],
        })
      )
    ).not.toThrow();
  });

  it("rejects a judge-kind probe with an empty criterion", () => {
    expect(() =>
      validateCase(
        baseCase({
          probes: [
            {
              id: "judge-probe-1",
              turns: [{ role: "user", content: "What is the production failover region?" }],
              expected: { kind: "judge", criterion: "" },
              requiresMemory: true,
              kind: "lift",
            },
          ],
        })
      )
    ).toThrow(/criterion/);
  });

  it("rejects a judge-kind probe with a whitespace-only criterion", () => {
    expect(() =>
      validateCase(
        baseCase({
          probes: [
            {
              id: "judge-probe-1",
              turns: [{ role: "user", content: "What is the production failover region?" }],
              expected: { kind: "judge", criterion: "   \n\t  " },
              requiresMemory: true,
              kind: "lift",
            },
          ],
        })
      )
    ).toThrow(/criterion/);
  });

  // -------------------------------------------------------------------------
  // FR-002/FR-003 (BD-004) — opt-in conjunctive expectation: a second
  // fact-substring union member `requiredFactIds` (every listed fact text
  // must be non-empty and a literal substring of the response;
  // missing/unknown/empty id always fails).
  // -------------------------------------------------------------------------

  function conjunctiveProbe(expected: object): LearningLiftCase["probes"][number] {
    return {
      id: "conj-probe-1",
      turns: [{ role: "user", content: "What is the backup job name and time?" }],
      expected: expected as LearningLiftCase["probes"][number]["expected"],
      requiresMemory: true,
      kind: "lift",
    };
  }

  it("accepts a well-formed conjunctive fact-substring probe", () => {
    expect(() =>
      validateCase(
        baseCase({
          probes: [conjunctiveProbe({ kind: "fact-substring", requiredFactIds: ["memory-facts-0", "memory-facts-1"] })],
        })
      )
    ).not.toThrow();
  });

  it("rejects a conjunctive expectation with an empty requiredFactIds array", () => {
    expect(() =>
      validateCase(
        baseCase({ probes: [conjunctiveProbe({ kind: "fact-substring", requiredFactIds: [] })] })
      )
    ).toThrow(/empty array/);
  });

  it("rejects a conjunctive expectation containing a blank fact id", () => {
    expect(() =>
      validateCase(
        baseCase({ probes: [conjunctiveProbe({ kind: "fact-substring", requiredFactIds: ["memory-facts-0", "   "] })] })
      )
    ).toThrow(/blank fact id/);
  });

  it("rejects the ambiguous form carrying both requiredFactId and requiredFactIds", () => {
    expect(() =>
      validateCase(
        baseCase({
          probes: [
            conjunctiveProbe({
              kind: "fact-substring",
              requiredFactId: "memory-facts-0",
              requiredFactIds: ["memory-facts-1"],
            }),
          ],
        })
      )
    ).toThrow(/both expected\.requiredFactId and expected\.requiredFactIds/);
  });

  it("rejects a non-array requiredFactIds with a descriptive Error, not a TypeError", () => {
    expect(() =>
      validateCase(
        baseCase({ probes: [conjunctiveProbe({ kind: "fact-substring", requiredFactIds: "memory-facts-0" })] })
      )
    ).toThrow(/non-array/);
  });

  it("rejects a fact-substring probe carrying neither requiredFactId nor requiredFactIds", () => {
    expect(() =>
      validateCase(
        baseCase({ probes: [conjunctiveProbe({ kind: "fact-substring" })] })
      )
    ).toThrow(/neither requiredFactId nor requiredFactIds/);
  });
});
