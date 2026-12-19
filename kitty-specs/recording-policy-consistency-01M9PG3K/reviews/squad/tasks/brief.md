# M44 post-tasks squad — brief

Mission: `recording-policy-consistency-01M9PG3J` (issue Ocelle-HQ/muster#212, M44 of release programme #204).
Clone: `~/ocelle-hq/muster-recording-policy-consistency`, branch `feat/recording-policy-consistency` (HEAD `8aed416`
= finalize-tasks commit on top of the R6-PASS plan `99cfae1`).
Artifacts under review: `kitty-specs/recording-policy-consistency-01M9PG3K/tasks.md` + `tasks/WP01-…`…`WP04-…`
(read the whole files), with `plan.md`, `spec.md` and `research.md` as context. The post-plan squad
record is `reviews/squad/plan/` (R1–R6, R6 PASS at `99cfae1`; R5 fixes applied in the same commit).

## Binding decisions (flag wrong statements or gaps, never relitigate a decision)

- **BD-001**: wave 2 starts before the release gate; gating deferred to landing.
- **BD-002**: OQ-7 = (a) uniform refusal, same-suite included; suite-ownership check subsumed.
- **BD-003**: the rule-survival third guard (`rule-survival.ts:368-374`) joins the drop list + deliberate `rule-survival.test.ts:833-861` update.
- **BD-004**: the refusal set includes `_suite-index.json`; add-a-case needs `--force`.
- **BD-005**: each call site's firing scope preserved (heartbeat/skills non-replay; memory family record-only; uncapped behave record-only pre-flight).
- **BD-006**: (i) `ExecutionError` wrapping at the three bare sites; (ii) cassette-specific class declined (M43 WP1 collision).
- **Plan-resolved decisions** (bound in plan.md — check the tasks carry them, they are NOT owner decisions): D-03 helper shape (`src/cli/cassette-publication.ts`, `assertCassetteTargets(directory, names, force)`, plain Error "already exists"); R5-1 gate-at-top (before `:187-200`/`:201`); F-04 deletion list (ownership block + `expectedSuite` + `suiteId` param symmetric, R2-09); R2-10 warn mechanism (ctor param, `io.errLine` at `:1601`, NOT `MemoryCassetteOptions`); R2-11 (`ExecutionError("behave run: …")` pre-flight convention; capped excluded — no double gate); R2-12 discipline-line exact text; R5-2 capped-record reconciliation (per-invoke `--force` threading, zero hard breaks); F-08 `resolveApiKey` thread deletion; IC-04 rides IC-03 (D-05 rider); IC-05 churn rides its behavior WPs; IC-06 rides WP04.
- **Tasks-phase structure**: the Phase 0 probes (P1/P2) run as an orchestrator pre-step (not a WP) — stop conditions escalate to the operator.

## Rules

- Read-only on the repo: no edits, no commits, no git state mutation (the working tree carries ~200 pre-existing migration-noise entries — leave them). Reading git history is fine.
- Write ONLY your own findings file: `/tmp/ocelle-m44-tasks-squad/R1-Ln.md` (Ln = your lens number).
- Findings format: each finding gets a severity sev1 (nit) … sev5 (blocker), `file:line` evidence verified on the branch, and a proposed fix. Mark each FIND / DECISION / REJ-candidate.
- Cite the tasks' WP/T ids and the plan's IC ids / spec's FR/SC/BD ids you are reviewing against.
- Every file:line anchor you rely on must be re-opened on the branch this round.

## Lenses

- **L1 — feasibility** (profile: reviewer-renata). Question: can WP01…WP04 each be implemented as specified at the cited sites? Verify every anchor in tasks.md + the WP files on the branch (HEAD `8aed416`): `recordTargets :184-209`, `checkTargets :302`, the three guards (`sop-crosslayer-cassette.ts:88-93`, `manifest-runner.ts:382-385`, `rule-survival.ts:368-374`), the `resolveApiKey` chain (`:268-275`/`:590`/`:616`/`:664`/`:675`/`:400`/`:406`), `index.ts` regions `:1601`/`:741-751`/`:887-889`/`:1046`/`:1396-1399`/`:2941-2955`, the test anchors (`crosslayer.test.ts:85-96`/`:131-132`, `memory.test.ts` blocks, `capped-record.test.ts:85-145`, `skills.test.ts:272`, `rule-survival.test.ts:833-861`, `memory-utilization.test.ts:135-136`, `sop.test.ts:147-156`). Is any WP as written unsatisfiable at its cited sites? Does the create_intent path (`src/cli/cassette-publication.ts`) collide with an existing file?
- **L2 — blast radius** (profile: paula-patterns). Question: which existing tests/fixtures pin the strings or shapes each WP changes, and does each WP's owned_files + hard-rules pin set cover them? Cross-check the named pins per WP (WP02: `crosslayer.test.ts:85` `!config` pin, `:85-96` sequence, `rule-survival.test.ts:833-861`; WP03: `skills.test.ts:272` + `:247-255`/`:236-245`, `unit/cli.test.ts:504-544` stays-green vs new assertions, the memory/sop/memory-utilization/capped-record blocks, `heartbeat.test.ts` unowned-survivor, `cli/index.ts:504-544` pinned messages never reworded; WP04: the four doc line ranges). Cross-mission collisions: M43 #211 (not started; `optionalFile :48-57` hunk-adjacent to M43 WP1's throw `:56` — R2-14 note — verify the WPs flag it), M42 #210 (regions of `src/cli/index.ts` disjoint — verify against M42's tasks), #154 WP3 (guides sweep later), #218 landed (zero `src/` changes). Does any WP step on another mission's files?
- **L3 — traceability** (profile: lexical-larry). Question: tasks ↔ plan ↔ spec ↔ issue #212 fidelity. Is every IC-01…IC-06 dispositioned in exactly one WP (IC-04 rides WP03 per the D-05 rider; IC-05's churn rides WP02/WP03 — faithful to the plan's sequencing notes)? Are all FR/SC/NFR/BD + the plan-resolved decisions carried into the WP hard rules? Does the pre-step probe section cover P1/P2 with the plan's stop conditions? Does anything in the tasks exceed the spec's scope or drop a requirement (check NFR-001 byte-unchanged `src/core/cassette/`, NFR-003 credential source, NFR-004 offline, NFR-005)? Are the shared-file regions, merge order (WP01 ∥ WP02 → WP03 → WP04) and dependency edges consistent with the plan's sequencing (IC-03 depends IC-02; IC-01 independent; IC-05 depends IC-01/IC-03; IC-06 depends IC-03)?
- **L4 — design** (profile: designer-dagmar). Question: is the WP decomposition sound — lane mechanics (dependencies, claim order, strict WP02-before-WP03 ordering for the two shared regions), file ownership (`crosslayer.test.ts` has two sequential editors — is the region table + dependency edge sufficient?), model routing vs the ground rules, red-first placement per WP (WP01 build-green only — acceptable for a pure new module?), hand-back points? Any gap the implement phase would trip on (e.g. a WP that cannot start until another merges, the `cli.test.ts` "stays green" pin vs new-assertion ownership in the same file, evidence capture that cannot happen in-lane, the `--help` containment assertions' home test file)?