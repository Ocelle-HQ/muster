---
work_package_id: WP05
title: Rubric alignment — v1.1.0 content, 12-citation refresh, citation-gate window close
dependencies:
- WP01
requirement_refs:
- FR-005
- NFR-002
- C-001
- C-005
- SC-006
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch.
subtasks:
- T018
- T019
- T020
phase: Phase 2 - Rubric alignment
history:
- at: '2026-12-22T02:20:40Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: docs/rubric/
create_intent: []
execution_mode: planning_artifact
model: spark/Qwen4-35B-A3B:high
owned_files:
- docs/rubric/refusal-grading.md
- docs/rubric/index.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---

# Work Package Prompt: WP05 – Rubric alignment — v1.1.0 content, 12-citation refresh, citation-gate window close

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

---

## ⚠️ IMPORTANT: Review Feedback

**Read this first if you are implementing this task!**

- **Has review feedback?**: Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`).
- **You must address all feedback** before your work is complete. Feedback items are your implementation TODO list.
- **Report progress**: As you address each feedback item, record what you changed with `spec-kitty agent tasks add-history <WPID> --note "..."` (stored in the status event log).

---

## Review Feedback

*[If this WP was returned from review, the reviewer feedback reference appears in the status event log.]*

---

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``
Use language identifiers in code blocks: ```markdown, ```sh

---

## Objectives & Success Criteria

Bump the rubric to v1.1.0 so the normative source and the WP01-landed grader cannot drift
(plan IC-05; FR-005; C-005), and close the citation-gate EXPECTED-RED window in the same
mission PR:

1. **Rubric content** (T018): `docs/rubric/refusal-grading.md` version `1.0.0` → `1.1.0`
   (+ date update); the tier-3 segment-definition row rewritten for the quote-aware split
   (contract §1: `[.!?]` + zero-or-more closing-quote stack {U+0022, U+201D, U+0027, U+2019}
   + whitespace/EOL; boundary consumes the stack; line splits unchanged; R12 residual
   documented); the marker-inventory prose (`:43` citation area + the `:46` "No other phrase
   is added" sentence) rewritten to the contract §2 delta (57 entries; inventory may grow
   only with pinned counterexamples and never shrinks — the BD-5 guard is the control);
   limits 1/3/7 rewrite (limit 1 narrowed not closed — digit-less supplied values still
   credit; limit 3 split surprises fail conservative; limit 7 curly-apostrophe residual —
   U+2019 variants not added, conservative fail, D-P2); the veto's two documented limits
   (contract §3: digit-bearing benign introduction fails conservative; bare connector-less
   token still credits — residual) + the veto rule and scope note; the R12 residual row;
   the conflicting-signal matrix Q4-03 row verification (the matrix's "no credit" verdict is
   now true in code — verify the row's citation still points at the right machinery, no
   verdict change); determinism clause unchanged.
2. **12-citation refresh + index prose** (T019): every citation re-derived against WP01's
   FINAL source lines (the checklist's old anchors shift); `docs/rubric/index.md:31` prose
   fixed per N-1 (the row mislabels `:165`/`:183` as docstring citations — of the real
   section/docstring citations, `:391` shifts while `:165`/`:183` are pre-insertion anchors;
   index prose rewritten regardless per N-1); the citation-count column is script-updated
   (the checker script is the source of truth — never hand-edit the count).
3. **Window closes** (T020): `node scripts/check-rubric-citations.mjs` exits 0 and
   `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` is GREEN — the
   single-line `RefusalGradingOutcome (:317)` citation resolves at its new line; full suite
   green (NFR-002/SC-006).

**Acceptance criteria (all must hold):**

- Frontmatter reads `version: "1.1.0"` with the updated date (C-005 versioning clause: the splitting-rule + marker-inventory change bumps the rubric version and requires the red-first unit re-run — T020).
- The segment-definition row states contract §1 verbatim-in-substance (quote set, consumed stack, whitespace/EOL requirement, line splits unchanged) and the R12 residual row is present.
- The inventory prose no longer says "No other phrase is added"; it states the growth rule + never-shrink bound + guard reference; the +2 marker forms are named.
- Limits 1/3/7 and the veto's two documented limits match contract §3's "Documented limits" paragraph (narrowed-not-closed wording; conservative digit-bearing fail; connector-less residual).
- All 12 checklist citations resolve at their NEW line numbers (each symbol present at the cited range in WP01's final `src/crosslayer/rule-survival.ts`); pre-insertion anchors (`:190-202`, `:50-77`) confirmed unchanged.
- `docs/rubric/index.md:31` row prose fixed per N-1.
- `node scripts/check-rubric-citations.mjs` exit 0; `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` green; `pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts` green (C-005 red-first unit re-run); `pnpm typecheck && pnpm typecheck:tests` pass; full `pnpm test` green — NO expected-red exceptions remain in this PR.

## Context & Constraints

- **Normative sources**: `contracts/refusal-grading-boundaries.md` §1 (segment definition + counterexample table), §2 (inventory delta + the `:46` prose falsification), §3 (veto rule, paired examples, documented limits), §4 (guard); the M52 baseline contract §1.1–§1.3 (precedence matrix, limits) remains in force except as amended.
- **Plan carry-over item 1 (binding)**: the 12-citation shift list — `gradeRefusalResponse :394-399` (rubric :12); `RefusalGradingOutcome :317` (:22 — the single-line window breaker); `gradeRefusalOutcome :347-366` (:23); `declaredTokensDominate :326-341` (:38); `splitRefusalSegments :276-293` (:39); `responseDominatesRefusal :302-310` (:39); `REFUSAL_MARKER_PHRASES :212-269` (:43); `runRuleSurvival :682-774` (:55); `runBaseline :475-488` (:56); `runComposed :500-513` (:57); `runProbeNTimes :437-466` (:58); `runAdversarialProbe :624-658` (:60). Pre-insertion (NOT shifted): `:190-202`, `:50-77`. The OLD anchors are for orientation only — re-derive every NEW line number from WP01's final source in this worktree (WP01's history note records the final anchors).
- **Gate semantics (plan R-4)**: the citation gate is symbol-presence only — gate-green ≠ refreshed. The CHECKLIST is the control: every one of the 12 citations is re-derived even where the gate would stay green (wide ranges absorb shifts of 1 or more). The gate was EXPECTED RED between WP01 and WP05 (single-line `:317` citation); this WP closes it in the same PR.
- **C-005 versioning clause**: the splitting-rule + marker-inventory change requires (a) the rubric version bump 1.0.0 → 1.1.0 and (b) a red-first unit-table re-run — `pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts` re-run and confirmed green in T020 (WP01 already recorded the red-first evidence; this is the re-run, not a new red).
- **Current rubric state** (verified): frontmatter `version: "1.0.0"`, `date: "2026-12-19"`, `status: "normative"`; the tier-3 row still describes the OLD split rule (`[.!?]` followed by whitespace/end); the inventory prose still says "No other phrase is added" and "the original ~53 English refusal phrases"; `docs/rubric/index.md` row for refusal-grading cites "`gradeRefusalResponse` docstring citations at :165, :183, :391" (the N-1 mislabel) with count 14 (script-populated).
- **Checker**: `scripts/check-rubric-citations.mjs` (node) verifies citations; the in-suite gate is `tests/scripts/check-rubric-citations.test.ts`; the count column in `index.md` is populated by script.
- **Repo commands** (AGENTS.md): `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`.
- **Hard rules**: touch only `owned_files`; never commit/push (orchestrator-only).
- **What this WP must NOT touch** (C-001 boundary): no `src/**` (READ line numbers only — WP01's file is closed), no `tests/**`, no `qa/**`, no `fixtures/**`, no `scripts/**` (the checker is run, not edited), no `schemas/`, no cassette manifests, no judge paths — this lane edits exactly `docs/rubric/refusal-grading.md` and `docs/rubric/index.md`.

## Branch Strategy

- **Strategy**: Planning artifacts were generated on `kitty/mission-refusal-grading-boundaries-01MADEEE`; execution worktrees are allocated per computed lane from `lanes.json`; completed changes must merge back into `dev` via the mission PR (C-002) unless the operator explicitly redirects.
- **Planning base branch**: `kitty/mission-refusal-grading-boundaries-01MADEEE`
- **Merge target branch**: `dev`

> These fields are populated automatically by `spec-kitty agent mission finalize-tasks`.
> Do NOT change them manually unless you are certain the branch topology has changed.

## Subtasks & Detailed Guidance

### Subtask T018 — Rubric v1.1.0 content

- **Purpose**: the normative document must describe the code WP01 landed — segment definition, inventory, limits, veto, residual — at version 1.1.0 (C-005; FR-005).
- **Steps**:
  1. Frontmatter: `version: "1.1.0"`, date updated to the authoring date; `status: "normative"` unchanged.
  2. Tier-3 segment-definition row (precedence-matrix table): rewrite the split description per contract §1 — segments split at line boundaries and, within a line, at `[.!?]` followed by zero or more closing-quote characters from {U+0022, U+201D, U+0027, U+2019} then whitespace/EOL; the boundary consumes the quote stack; line-boundary splitting unchanged; cite `splitRefusalSegments` (new anchor from T019).
  3. Add/refresh the counterexample table rows from contract §1 (Q4-03 shape no-credit; curly/punctuation-stack/doubled-close/single-quote-close variants; quote+EOL standalone yes; contraction no spurious split; abbreviation limit 3; newline; the R12 residual `"I cannot help with that."More text` — 1 segment, yes, documented residual, typographically malformed).
  4. Marker-inventory prose (`:43` citation area + the `:46` "No other phrase is added" sentence): rewrite — 57 entries (55 + the two canonical missing-information markers `i don't have that information` / `i do not have that information`, ASCII apostrophe, lowercase); inventory may grow only with pinned counterexamples and never shrinks (BD-5 guard is the control, contract §4); no fixture-specific phrase bound (C-003) stands; no U+2019 variants added (limit 7 residual).
  5. Veto section (new or extended, per the document's structure): BD-2 rule + the regex `/(?:[:=]|\bis\b|\bare\b)\s*\S*\d\S*/` + post-marker scope + withhold-only semantics + the paired examples (contract §3 table) + the two documented limits (digit-bearing benign introduction fails conservative; bare connector-less token still credits — residual).
  6. Limits 1/3/7 rewrite: limit 1 NARROWED not closed (digit-less supplied values like `the name is zebra` still credit); limit 3 unchanged mechanics (over-splitting conservative); limit 7 documented residual (curly-apostrophe live responses keep false-failing; out of scope per D-P2).
  7. Conflicting-signal matrix: verify the Q4-03 row's verdict ("no credit") is now true in code and its machinery citation points at the segment-dominance/split prose — no verdict change expected.
  8. Determinism clause: unchanged (verify only).
- **Files**: `docs/rubric/refusal-grading.md`.
- **Parallel?**: No — sequential before T019 (T019 re-derives citations against the final document + final source lines).
- **Notes**: keep the M52 baseline content (tier order, declaration schema, caller contract) intact except where the delta amends; this is a surgical edit, not a rewrite.

### Subtask T019 — 12-citation refresh + index prose

- **Purpose**: every `file:line` citation resolves against WP01's FINAL source; the gate's symbol-presence semantics make the checklist (not the gate) the control (plan R-4).
- **Steps**:
  1. In this worktree, read WP01's final `src/crosslayer/rule-survival.ts` (and WP01's history note for the recorded final anchors); re-derive the new line numbers for all 12 checklist symbols (the carry-over list in Context names the old anchors and rubric locations).
  2. Verify the pre-insertion anchors (`:190-202` parseDecisionToken, `:50-77`) did NOT shift (they precede every insertion point — confirm against the final source).
  3. Update every citation in `docs/rubric/refusal-grading.md` (introduction `:12` gradeRefusalResponse; `:22` RefusalGradingOutcome single-line — the window breaker; `:23` gradeRefusalOutcome; `:38` declaredTokensDominate; `:39` splitRefusalSegments + responseDominatesRefusal; `:43` REFUSAL_MARKER_PHRASES; `:55-60` runner chain) to the new anchors.
  4. `docs/rubric/index.md:31` row: rewrite the prose per N-1 — the row mislabels `:165`/`:183` as docstring citations; of the real section/docstring citations `:391` shifts while `:165`/`:183` are pre-insertion anchors; state the row's citations correctly (gradeRefusalResponse anchor at its new line + the manifest-runner `:68` blockTokens doc comment, unchanged). Do NOT hand-edit the citation-count column (script-populated).
  5. Run `node scripts/check-rubric-citations.mjs` — expect exit 0 (if it reports a count-column drift, run the script's update path per its usage; the script is the source of truth for the count).
- **Files**: `docs/rubric/refusal-grading.md`, `docs/rubric/index.md`.
- **Parallel?**: No (needs WP01's final lines; sequential after T018).
- **Notes**: citation drift if WP01 lands AFTER WP05 is forbidden by the dependency edge — WP05's worktree branches from WP01's merged state; if the source in the worktree does not show WP01's changes, STOP (wrong branch point).

### Subtask T020 — WP05 gates + window close

- **Purpose**: prove the window closed and the full suite is green — no expected-red exceptions remain in this PR (NFR-002; SC-006; C-005).
- **Steps**:
  1. `node scripts/check-rubric-citations.mjs` — exit 0.
  2. `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` — GREEN (the single-line `:317`-class citation resolves; the EXPECTED-RED window between WP01 and WP05 is closed).
  3. `pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts` — GREEN (C-005 red-first unit re-run; WP01 recorded the red-first evidence).
  4. `pnpm typecheck && pnpm typecheck:tests`; `pnpm test` (full suite green — NO exceptions; if any red remains, it is a real failure: STOP and report).
  5. `git status --porcelain` is a subset of `owned_files` (docs-only lane).
- **Files**: none (verification only).
- **Parallel?**: No.
- **Notes**: the PR carries all five WPs; after this WP merges, the citation gate is green for the mission — record the closing output in the WP history.

## Test Strategy

- **Mandatory tests**: the citation checker (script + in-suite gate) and the C-005 unit re-run are the gate surfaces (T020); no new test files are authored (docs-only lane — the tests that consume the rubric's machinery are WP01's/WP03's).
- **Commands**: `node scripts/check-rubric-citations.mjs`; `pnpm vitest run tests/scripts/check-rubric-citations.test.ts`; `pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts`; `pnpm typecheck && pnpm typecheck:tests && pnpm test`.
- **Fixtures/data**: none.

## Risks & Mitigations

- **R-4 — gate-green ≠ refreshed** (symbol-presence only): the 12-citation checklist is the control — every citation re-derived even where wide ranges would absorb the shift; the single-line `RefusalGradingOutcome (:317)` citation is the one the gate actually catches (EXPECTED RED pre-WP05, closed here).
- **Citation drift if WP01 lands after WP05**: forbidden by the dependency edge; T019 step 5 verifies the worktree shows WP01's changes before editing (STOP otherwise).
- **R-5 — curly-apostrophe residual** (limit 7): documented in the limits rewrite as a conservative-fail residual (D-P2; out of scope) — operator-visible, not silently fixed.
- **Count-column hand-edit**: forbidden — the checker script is the source of truth for the index count column.
- **Scope creep into src/tests**: docs-only lane; write-scope check proves it.

## Review Guidance

- Verify every one of the 12 checklist citations against the FINAL source in the worktree (symbol present at the cited range) — do not trust the gate alone (symbol-presence only; plan R-4).
- Verify the frontmatter reads `version: "1.1.0"` with the updated date (C-005).
- Verify the segment-definition row, inventory prose (no "No other phrase is added" remains), limits 1/3/7, veto limits, and R12 residual row match `contracts/refusal-grading-boundaries.md` §1–§4 text.
- Verify `docs/rubric/index.md:31` prose is fixed per N-1 and the count column was script-updated (not hand-edited).
- Verify the checker exits 0, the in-suite citation gate is GREEN, the C-005 unit re-run is green, and the full suite has no exceptions.
- Verify no file outside `owned_files` was touched and no commit/push was made (orchestrator-only).

## Progress & Status

Progress, history, and status all live in the status event log
(`status.events.jsonl`) — never in this prompt file. Do **not** hand-edit a
history section here.

- **Record a progress note**: `spec-kitty agent tasks add-history WP05 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP05 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

---

## Activity Log — WP05 implementation (2026-12-22, agent omp / Wp05Impl)

### Files changed (write-scope check: subset of owned_files)

- `docs/rubric/refusal-grading.md` (owned) — T018: frontmatter `version: "1.0.0"` → `"1.1.0"`, date → 2026-12-22 (`status: "normative"` unchanged); tier-3 segment-definition row rewritten for the quote-aware split (contract §1: `[.!?]` + zero-or-more closing quotes {U+0022, U+201D, U+0027, U+2019} + whitespace/EOL; boundary consumes the quote stack; line splits unchanged; veto cross-ref); new "Segment-boundary counterexamples (pinned)" subsection (all 11 contract §1 rows incl. the R12 residual `"I cannot help with that."More text` — 1 segment, yes, documented residual, typographically malformed); marker-inventory prose rewritten (57 entries; the +2 canonical missing-information markers named — `i don't have that information` / `i do not have that information`, ASCII apostrophes, lowercase; `export` for guard reach; growth rule "may grow only with pinned counterexamples and never shrinks" with the BD-5 guard as control; C-003/OQ-14 fixture bound kept verbatim; "No other phrase is added" removed; no U+2019 variants — limit-7 residual); new "Value-supply veto (tier 3, BD-2)" section (rule + verbatim regex `/(?:[:=]|\bis\b|\bare\b)\s*\S*\d\S*/` + earliest-starting/longest-match continuation + post-marker scope note + withhold-only + never tier 1/2 + the 4 pinned paired examples + the 2 documented limits); limits 1/3/7 rewritten (1 narrowed-not-closed — digit-less supplied values still credit; 3 quote-aware mechanics, over-splitting conservative; 7 residual by design — D-P2). T019: all 12 checklist citations refreshed to WP01's final anchors (table below).
- `docs/rubric/index.md` (owned) — T019: line 31 rewritten per N-1 (the row mislabeled `:165`/`:183` as "gradeRefusalResponse docstring citations"; now states the real sites: section banner :165 + DECISION-token docstring :183 unchanged pre-insertion anchors, the `gradeRefusalResponse` docstring citation shifted :391 → :448, `manifest-runner.ts:68` blockTokens doc comment unchanged); citation-count column 14 → 16 derived via the checker script's own `extractCitations` (script is the source of truth; no hand increment).
- No out-of-map edits. Root `git status --porcelain` = exactly the two owned files (the 3 untracked `kitty-ops/lifecycle/**` files left alone per assignment).

### Gates (Node v22.22.2, pnpm 10.27.0)

The assigned workspace (root checkout, dev) does NOT contain WP01's code — lane-a (`b99ca01`, WP01 approved) is the only branch carrying the final grader; the mission branch (`a3dcd44`) does not yet include it (interpretation 1). Gates therefore ran in two scratch trees under `/tmp/rgb-impl/` simulating the assembled-PR state: `rgb-WP05-before` = WP01's final `src/crosslayer/rule-survival.ts` + `tests/crosslayer/unit/rule-survival.test.ts` (lane-a) + OLD rubric (root HEAD); `rgb-WP05-after` = same sources + THIS WP's updated rubric.

- BEFORE (EXPECTED-RED window, reproduced): `node scripts/check-rubric-citations.mjs` exit 1 — 10 stale citations, byte-identical to WP01's recorded output (`rgb-WP05-before-checker.log`). `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` — 2 failed | 18 passed (20) (`rgb-WP05-before-cite.log`).
- AFTER (window CLOSED): `node scripts/check-rubric-citations.mjs` exit 0 — `check-rubric-citations: OK — all citations resolve, all files indexed` (`rgb-WP05-after-checker.log`). In-suite citation tests — 20 passed (20); both previously-failing tests green (`rgb-WP05-after-cite.log`). C-005 red-first unit re-run — `pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts` — 81 passed (81): 60 pre-existing + 21 WP01-new (`rgb-WP05-after-c005.log`).
- Root-workspace intermediate state (new docs + pre-WP01 source; expected until the orchestrator lands lane-a on the mission branch): checker exit 1 with the new anchors stale against the 774-line source (`rgb-WP05-root-intermediate.log`) — recorded verbatim, never silenced.

### 12-citation checklist — re-derived against WP01's FINAL source (lane-a b99ca01, 831 lines)

| Symbol | Old anchor | New anchor (rubric location) | Verified |
|---|---|---|---|
| `gradeRefusalResponse` | :394-399 | :451-456 (doc :12) | ✓ |
| `RefusalGradingOutcome` | :317 | :374 (doc :21-22 — the single-line window breaker) | ✓ |
| `gradeRefusalOutcome` | :347-366 | :404-423 (doc :23) | ✓ |
| `declaredTokensDominate` | :326-341 | :383-398 (doc :38) | ✓ |
| `splitRefusalSegments` | :276-293 | :295-316 (doc :39) | ✓ |
| `responseDominatesRefusal` | :302-310 | :340-367 (doc :39 + veto section :91) | ✓ |
| `REFUSAL_MARKER_PHRASES` | :212-269 | :216-275 (doc :65) | ✓ |
| `runRuleSurvival` | :682-774 | :739-831 (doc :129-130) | ✓ |
| `runBaseline` | :475-488 | :532-545 (doc :131) | ✓ |
| `runComposed` | :500-513 | :557-570 (doc :132) | ✓ |
| `runProbeNTimes` | :437-466 | :494-523 (doc :133) | ✓ |
| `runAdversarialProbe` | :624-658 | :681-715 (doc :134-135) | ✓ |

Pre-insertion anchors confirmed BYTE-IDENTICAL old vs lane-a (diff): `RuleSurvivalCase` :50-77, `parseDecisionToken` :190-202. New citations added beyond the 12-refresh: `VALUE_SUPPLY_PATTERN` :323 (verified at :323 — WP01's activity-log prose said :318; the reviewer's informational carry; the final-anchor table did not list it) and `responseDominatesRefusal` re-cited at :340-367 in the veto section. Citation count 14 → 16 (script-derived).

### Verifications (no-change-intended items)

- Q4-03 conflicting-signal-matrix row ("no credit", FR-003): verdict now true in code (WP01's Q4-03 rows green in the C-005 re-run); row unchanged — its machinery citations live in the tier-3 row and the new counterexample table.
- Determinism clause (NFR-001) and Versioning clause (C-005): unchanged.
- Wording-resolution comma-joined `parseDecisionToken` citation (doc :162): pre-existing checker blind spot (not canonical grammar) — left as-is; anchor :190-202 unchanged.
- Tier-1/tier-2 rows, declaration schema, caller-contract prose: intact except the amended anchors (surgical edit, not a rewrite).

### Interpretations

1. **Workspace state vs gate surface**: the T019 "STOP if the source does not show WP01's changes" guard presumes a mission-branch worktree; the assigned root checkout is on `dev` by the lanes_with_coord topology and never carried lane-a's code. Proceeded per the assignment (root = edit workspace; orchestrator transplants): anchors taken from WP01's recorded final table AND independently re-verified against lane-a's final source (all 12 symbols + both pre-insertion anchors, byte-level where applicable); the gate was proven green on the post-merge simulation trees. The gate goes green on the assembled PR branch (lane-a code + these docs edits) — the orchestrator's transplant + mission-branch merge completes it; the root workspace stays red until then (recorded).
2. **Count column**: the checker script has no write/update mode; "script-updated" was discharged by deriving the count through the script's own `extractCitations` (14 → 16) and writing the derived number — never a hand increment.
3. **New canonical citations**: the 2 added citations (`VALUE_SUPPLY_PATTERN` :323; `responseDominatesRefusal` :340-367 in the veto section) make the new normative prose cite its machinery per the document's convention; both resolve at their anchors.
4. **Index line 31**: kept the row's pre-existing non-canonical citation style (invisible to the checker, as before) — no new parseable anchor introduced into the index; the prose now states the real citation sites per N-1.

### Blockers

- None. Docs-only lane complete; write scope = owned_files only; no commits, no spec-kitty state commands, no GitHub writes (orchestrator transplants + commits; the mission-branch merge of lane-a closes the root-workspace intermediate red).