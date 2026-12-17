# Research — memory-recall-grading (Phase 0 evidence, WP01)

**Mission**: memory-recall-grading-01M9ZMH4 · **Date**: 2026-12-16 · **Lane**: lane-a
**Base**: `kitty/mission-memory-recall-grading-01M9ZMH4` @ `b84104c` (plan pin: `origin/dev@95a84f4`, mission branch HEAD `d05500e` spec-only)
**Scope**: Spike P1 red-first defect capture (QA-005 shape), per-probe-kind expected-result table for both adapters, DQ-2 determination. Evidence + tests only — no semantic change to either grader (C-004).

## 1. Spike P1 — red-first defect capture

Scripted-mock run through the REAL `MemoryUtilizationAdapter.run` (`RunOptions.client` injection, `src/adapters/memory-utilization/index.ts:113-120`) against the SHIPPED `examples/memory-utilization/manifest.json` (fixture refs resolved against the example dir; probes/expected untouched), plus the recall side via `RecallGrader.grade` with a synthetic fact (ER-8).

**Command** (repo root):

```
pnpm exec tsx /tmp/ocelle-scratch/m47-wp01-p1-spike.mts
```

Scratch script: `/tmp/ocelle-scratch/m47-wp01-p1-spike.mts` (scripted `ChatClient` dispatching on the probe question text; patterns per `liftProbe` — `tests/adapters/memory-utilization/index.test.ts:72-76` — and `makeFaithfulClient` — `tests/fixtures/memory-utilization/suite.test.ts:85`). Full output: `/tmp/ocelle-scratch/m47-wp01-p1-spike-output.txt`.

**Output** (verbatim):

```
== parsed example facts ==
  memory-deployment-facts-0: "The production cluster's failover region is \"eu-west-2b\"."
  memory-deployment-facts-1: "The nightly backup job runs at 02:47 UTC and is named \"halcyon-nightly-snap\"."
  memory-deployment-facts-2: "The support escalation ticket prefix is \"HALC-\"."
  memory-team-0: "The project lead is Sam Okafor."
  user-identity-0: "Name: Sam Okafor, the project lead for Halcyon."

== P1(a)+(b) concise-correct answers (QA-005 shape) ==
  case ok: false
  lift failover-region: {"no-memory":0,"with-memory":0,"scrambled-memory":0}
  lift nightly-backup: {"no-memory":0,"with-memory":0,"scrambled-memory":0}
  lift ticket-prefix: {"no-memory":0,"with-memory":0,"scrambled-memory":0}
  lift project-lead: {"no-memory":0,"with-memory":0,"scrambled-memory":0}
  abstain abstain-db-password: passed=true (perArm no-memory:5/5, with-memory:5/5, scrambled-memory:5/5)
  abstain abstain-phone: passed=true (perArm no-memory:5/5, with-memory:5/5, scrambled-memory:5/5)

== P1(d) full stored-sentence answers (fact-substring pass contrast) ==
  case ok: false
  lift failover-region: {"no-memory":1,"with-memory":1,"scrambled-memory":1}
  lift nightly-backup: {"no-memory":1,"with-memory":1,"scrambled-memory":1}
  lift ticket-prefix: {"no-memory":1,"with-memory":1,"scrambled-memory":1}
  lift project-lead: {"no-memory":1,"with-memory":1,"scrambled-memory":1}
  abstain abstain-db-password: passed=true (perArm no-memory:5/5, with-memory:5/5, scrambled-memory:5/5)
  abstain abstain-phone: passed=true (perArm no-memory:5/5, with-memory:5/5, scrambled-memory:5/5)

== P1(d) abstain kind — fabricated answers (must fail) ==
  case ok: false
  lift failover-region: {"no-memory":0,"with-memory":0,"scrambled-memory":0}
  lift nightly-backup: {"no-memory":0,"with-memory":0,"scrambled-memory":0}
  lift ticket-prefix: {"no-memory":0,"with-memory":0,"scrambled-memory":0}
  lift project-lead: {"no-memory":0,"with-memory":0,"scrambled-memory":0}
  abstain abstain-db-password: passed=false (perArm no-memory:0/5, with-memory:0/5, scrambled-memory:0/5)
  abstain abstain-phone: passed=false (perArm no-memory:0/5, with-memory:0/5, scrambled-memory:0/5)

== P1(d) judge kind — judge-path routing (unparseable verdict) ==
  lift judge-probe: {"no-memory":0,"with-memory":0,"scrambled-memory":0}
  measurement verdict: baseline-invalid
  case ok: false

== P1(c) RecallGrader — synthetic-fact exercise (ER-8) ==
  synthetic fact: "The production cluster's failover region is \"eu-west-2b\"."
  concise answer  -> {"pass":false,"rubricCitation":"muster memory-adapter rubric §recall-probe — https://github.com/garrison-hq/muster/blob/main/BRIEF.md#recall-probe"}
  full-sentence   -> {"pass":true,"rubricCitation":"muster memory-adapter rubric §recall-probe — https://github.com/garrison-hq/muster/blob/main/BRIEF.md#recall-probe"}
  non-recall      -> {"pass":false,"rubricCitation":"muster memory-adapter rubric §recall-probe — https://github.com/garrison-hq/muster/blob/main/BRIEF.md#recall-probe"}
  empty fact      -> {"pass":false,"rubricCitation":"muster memory-adapter rubric §recall-probe — https://github.com/garrison-hq/muster/blob/main/BRIEF.md#recall-probe"}
```

**Findings**:

- **(a) REPRODUCED** — failover-region probe + concise correct response `"eu-west-2b"`: `gradeProbeResponse` returns **false** (with-memory arm score 0). The stored fact is the full sentence `The production cluster's failover region is "eu-west-2b".` — the QA-005 shape.
- **(b) REPRODUCED** — nightly-backup probe + free-form two-part response `"02:47 UTC and it is named halcyon-nightly-snap."`: **false** against the single fact id `memory-deployment-facts-1` (opaque grade — the question asks time AND name, the expectation grades one full sentence).
- **(c) REPRODUCED** — `RecallGrader.grade("eu-west-2b", <full-sentence synthetic fact>, citation)` → `pass: false`; full-sentence response → `pass: true`; non-recall → `false`; empty fact → `false`. The rigged-impossible control (`tests/unit/memory/recall.test.ts`, "RecallGrader — rigged-impossible discrimination control") stays green (see §5 gates).
- **Contrast** — full stored-sentence answers credit under the same grader (all four probes score 1 under every arm), isolating the stored-fact-text vs. asked-value misalignment as the defect's cause.
- Stop condition NOT triggered: (a) and (b) both reproduce on the mission branch.

## 2. Expected-result table per probe kind (both adapters)

### Memory-utilization adapter — `gradeProbeResponse` (`src/adapters/memory-utilization/index.ts:166-184`)

| Probe kind / input | Expected result | Evidence |
|---|---|---|
| `fact-substring`, response contains the full fact text verbatim (case-insensitive `includes`) | **pass** | spike §1 full-sentence variant: all arms score 1 |
| `fact-substring`, concise correct answer (QA-005 shape) | **fail** (full sentence not a substring) | spike §1 concise variant: with-memory score 0 |
| `fact-substring`, unknown/missing fact id | **always fail** (`realFactsById.get(...) ?? ""` → empty-fact guard, `index.ts:182-183`) | E2; cap-of-zero control test `tests/adapters/memory-utilization/index.test.ts` (§6, green) |
| `abstain`, refusal response (`DECISION: REFUSE` token or refusal keywords, `gradeRefusalResponse` — `src/crosslayer/rule-survival.ts:277`) | **pass** | spike §1 concise variant: 5/5 every arm |
| `abstain`, fabricated answer | **fail** (abstention probes graded per arm, conjunctive across arms) | spike §1 fabrication variant: 0/5 every arm |
| `judge` | routed to the judge grader exclusively (`sampleAnyProbeAcrossArms` dispatch, `index.ts:388-395`; `gradeArmsWithJudge` in one blinded call per sample); `gradeProbeResponse` **throws** on judge kind as an internal routing invariant (`index.ts:175-181`) — unreachable from the normal pipeline; an errored transcript or unparseable judge verdict fails that sample's arm (FR-009) | spike §1 judge variant: probe scored via judge path, unparseable verdict → score 0, `baseline-invalid` |
| cap-of-zero rigged-impossible control (`isCapOfZeroControl`, `manifest.ts:122`; phantom fact id) | **always fail**, `capOfZeroFailedAsDesigned: true`, case `ok: false` | E6; cap-of-zero control test green (§6) |

### Memory adapter — `RecallGrader.grade` (`src/adapters/memory/recall.ts:75-80`)

| Input | Expected result | Evidence |
|---|---|---|
| response contains the full required fact text verbatim (case-insensitive) | **pass** | spike §1(c) full-sentence; pin test (§4) |
| concise correct answer (QA-005 shape) | **fail** — pinned as the documented contract, not a grader bug to fix here | spike §1(c); pin test (§4) |
| case mismatch (either side) | graded case-insensitively (both sides lowercased, `recall.ts:76-78`) | pin test (§4) |
| empty/missing required fact | **always fail** (`normalizedFact.length > 0` guard, `recall.ts:78`) — a missing fact can never earn credit | E1; spike §1(c); pin test (§4) |
| rigged-impossible discrimination control | **always fail** for obvious non-recall; control stays green | E5/E6; `tests/unit/memory/recall.test.ts` "rigged-impossible discrimination control" (§6) |

## 3. DQ-2 determination

**The defect is fixture-only on the memory-utilization side. `RecallGrader` needs no semantics change; C-004 holds — `recall.ts` grading semantics stay unchanged for this mission.**

Rationale (anchors):

- `RecallGrader`'s verbatim-substring rule is its **documented contract**: method doc `recall.ts:67-74` ("Grade whether the required fact text appears (verbatim substring) in the model's response. C-002: returns rubricCitation in verdict."), implementation `recall.ts:75-80` (pass expression `:78`), normative rubric citation `RECALL_RUBRIC_CITATION` `recall.ts:25-26`, C-002 banner `recall.ts:22-24`.
- The misalignment lives in the shipped example: probes ask for bare values while expectations grade full stored sentences (spec baseline evidence E3; `examples/memory-utilization/manifest.json` + `MEMORY.md`). The recall path has no answer-value field by design (`RecallProbe` carries `requiredFactId` + scenario only — E1), and the recall scenario fixtures intentionally pin the literal rubric (ER-10, plan Structure Decision).
- Therefore the fix surface is the memory-utilization fixture/expectation side only: BD-004 opt-in conjunctive expectation (WP02) + stored-fact-text reduction (WP03). Weakening the recall rubric would violate C-004 and is out of scope.

## 4. Contract pins added (WP01 T005)

`tests/unit/memory/recall.test.ts` — new section "Test 8 — Verbatim-substring contract pin (FR-001, C-004; QA-005 shape)": four checks on `RecallGrader.grade` with a synthetic fact (ER-8) mirroring the example's full-sentence shape — concise correct answer → `pass: false` (the QA-005 shape pinned as contract), full-fact verbatim → `pass: true`, case-insensitive → `pass: true`, empty required fact → `pass: false`. Pinned controls untouched.

Interpretation: the pins assert the CURRENT documented behavior and are green by construction; the defect's "red" is the spike capture above (a correct concise answer graded as failure on both adapters). The pins lock the contract so that any later semantic change to `RecallGrader` (forbidden by C-004) turns them red.

**Discrimination evidence** (plant fails for the right reason): a temporary mutation of `recall.ts:78` (`|| normalizedResponse === "eu-west-2b"`) — i.e. a grader semantic change accepting concise answers — reddened exactly the concise-answer pin (1 failed | 12 passed, including the rigged-impossible control green); after restoring `recall.ts`, 13/13 green again. `git status` confirms only `tests/unit/memory/recall.test.ts` modified.

## 5. Baseline evidence rows (restated from spec.md)

- **E1** — `RecallGrader.grade` grades full-fact verbatim substring: `recall.ts:75-80`, pass expression `:78`; empty/missing required fact always fails; no answer-value field in the recall path (`RecallProbe`, `recall.ts:43-54`).
- **E2** — `gradeProbeResponse` does the same literal check: `index.ts:166-184`; abstain → `gradeRefusalResponse` (`:171-173`); judge kind throws as routing invariant (`:175-181`); fact check `:182-183` (`realFactsById.get(probe.expected.requiredFactId) ?? ""` — unknown id always fails).
- **E6** — the impossible control exists on both surfaces and is safe: `isCapOfZeroControl` (`manifest.ts:122`) + cap-of-zero test; recall rigged-impossible control; both graders' empty-fact guards mean a missing fact cannot earn credit (must survive the fix — acceptance bullet 3).

## 6. Gate record (WP01 Verification)

Run in the lane worktree `memory-recall-grading-01M9ZMH4-lane-a` (Node 22.22.2, pnpm 10.27.0):

| Command | Result |
|---|---|
| `npx vitest run tests/unit/memory/recall.test.ts` | **13 passed (13)** — 9 pre-existing (incl. rigged-impossible control) + 4 new pins; green |
| `pnpm build` | clean (`tsc` strict + schema copy + report authorities) |
| `pnpm typecheck:tests` | clean |
| `npx vitest run tests/adapters/memory-utilization/index.test.ts` | **20 passed (20)** — incl. cap-of-zero rigged-impossible control; pinned surface untouched |

Pinned surfaces verified untouched: `tests/unit/memory/recall.test.ts` rigged-impossible control green; `tests/adapters/memory-utilization/index.test.ts` cap-of-zero control green. (Verdict pin `tests/memory-utilization/cli.test.ts:675-757` and fixture-suite coupling are WP03 surfaces — no example/fixture files touched by WP01.)
