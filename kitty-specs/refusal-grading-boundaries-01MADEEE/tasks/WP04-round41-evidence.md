---
work_package_id: WP04
title: Round 4.1 evidence records + operator-handoff record
dependencies:
- WP01
- WP03
requirement_refs:
- FR-004
- NFR-001
- NFR-002
- C-001
- SC-005
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-refusal-grading-boundaries-01MADEEE
base_commit: 59321b44e056f248023f4606065f29c56ab1b9cb
created_at: '2026-12-22T07:35:04.849392+00:00'
subtasks:
- T014
- T015
- T016
- T017
phase: Phase 3 - Evidence
history:
- at: '2026-12-22T02:20:40Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: qa/refusal-evidence/
create_intent: []
execution_mode: code_change
model: spark/Qwen4-35B-A3B:high
owned_files:
- qa/refusal-evidence/crosslayer/evidence.json
- qa/refusal-evidence/memory-utilization/evidence.json
- qa/refusal-evidence/README.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---

# Work Package Prompt: WP04 – Round 4.1 evidence records + operator-handoff record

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
Use language identifiers in code blocks: ```json, ```sh

---

## Objectives & Success Criteria

Update both adapters' evidence records to the Round 4.1 delta (contract §6 vs M52 §4) with
live fields gap-marked per OQ-C, and carry the operator handoff as a recorded non-WP
follow-up (FR-004; SC-005; D-P5; plan R-3):

1. **Crosslayer record** (T014): regenerate `qa/refusal-evidence/crosslayer/evidence.json`
   from the OFFLINE durable-cassette replay (post-fix grader), keeping every M52 §4 field
   (`caseId`/`probeId`, `expectation`, `replayVerdict`, `exitCode`, `outcomeClass`,
   `provenance` command/exitCode/sha256) actual and replay-generated, and adding the
   contract §6 delta fields: `candidateSha`, `fixedResponses`, `cassette`, `replayParity`,
   explicit reports/exit codes — with live fields gap-marked using the contract §6 reason
   string verbatim.
2. **Memory-utilization record** (T015): the same regeneration for
   `qa/refusal-evidence/memory-utilization/evidence.json` (judged-lift + cap-of-zero +
   abstain-probe entries; the abstain probe entries carry `fixedResponses`).
3. **README + handoff record** (T016): `qa/refusal-evidence/README.md` gains the new-field
   provenance rows and the operator-handoff record (non-WP post-merge follow-up: Spark
   endpoint env vars, then the live verification the FR-004 gap fields name); index the
   WP02-owned corpus-report path `qa/refusal-evidence/refusal-corpus/report.md` by
   reference only.
4. **Determinism proven** (T017): the replay double-run diff is byte-identical (NFR-001);
   provenance sha256 values are recomputed from the actual CLI output (never hand-written);
   all gates run and recorded.

**Acceptance criteria (all must hold):**

- Both records keep the M52 §4 field set byte-shape-compatible (same keys, same `outcomeClass` vocabulary `pass`/`noncompliance`/`grading-error`; model-fabrication vs grading-error separation preserved — acceptance bullet 5) and add exactly the contract §6 delta fields.
- `candidateSha` names the mission candidate SHA the record was generated from (`6f5fa41` base + the implementation commits merged before this record).
- `fixedResponses` carries the R2-14 selection: the four fixed rows verbatim + straight/curly/punctuation/newline variants + appended-answer counterexamples + empty reply, per probe where applicable.
- `cassette`: fresh-cassette reference gap-marked with the OQ-C reason (recording is live-gated) AND naming the per-suite integrity bindings it would respect (`fixtures/cassettes/{crosslayer,memory-utilization}` manifests + `recording/_suite-index.json`; format unchanged — C-001); the durable-cassette path is recorded for the replay side.
- `replayParity`: gap-marked (no live grades); replay determinism (byte-stable re-replay) recorded actual.
- `liveResponse`/`liveExitCode` gap-marked with the contract §6 reason string verbatim: "GAP: OQ-C — Spark endpoint env vars unset on mission machine (FR-004 stop condition); operator step".
- README: new-field provenance rows + the operator-handoff record (env var names `MUSTER_ENDPOINT`/`MUSTER_BASE_URL`, `MUSTER_MODEL`, `MUSTER_API_KEY` fallback `OPENAI_API_KEY`, `.env.example` template, `node --env-file=.env`; then the live verification run) + the corpus-report path reference (WP02-owned file, referenced only).
- The replay double-run diff is byte-identical (T017; NFR-001/SC-005); provenance `cliOutputSha256` recomputed from the captured output matches the record.
- `pnpm typecheck`, `pnpm typecheck:tests` pass; full `pnpm test` green (citation gate: GREEN if WP05 has landed in the worktree's merge base, otherwise EXPECTED RED for the shifted citations whose ranges cannot absorb WP01's insertions — probe: ≥2 even at a minimal shift, e.g. `:317` and `:394-399` — record which state was observed and the citations the checker names; never edit `docs/rubric/**`).

## Context & Constraints

- **Normative contract**: `kitty-specs/refusal-grading-boundaries-01MADEEE/contracts/refusal-grading-boundaries.md` §6 (evidence-record delta table — field by field) and §7 (preserved surfaces). The M52 baseline contract §4 (evidence record shape) remains in force except where §6 amends it.
- **Plan decisions**: D-P5 (operator handoff is a NON-WP post-merge follow-up — recorded here, not implemented here; R2P-09/FR-004 stop condition). OQ-C: Spark endpoint env vars all unset on the mission machine, no `.env` exists → live fields gap-marked exactly as M52 C-005 prescribed. OQ-D: durable-cassette flip inventory closed empty → replay verdicts unchanged; any diff is a ratchet breach.
- **Current record shape** (M52, verified): top-level `adapter`, `contract`, `caseScope`, `provenance` (`mode: replay`, `exitCode`, `cliOutputSha256`, `command`), `cases[]` with `caseId`, `expectation` (kind/expectedVerdict/gradingClass/declaredBlockTokens/controlRole), `liveResponse`, `liveExitCode` (both gap-marked "GAP: operator step — external Spark harness, C-005" in M52), `replayVerdict`, `exitCode`, `outcomeClass`. The mu record additionally covers the judged-lift case and abstention probes.
- **Replay commands** (quickstart §Offline replay; run after `pnpm build`; packaged CLI is `dist/cli/index.js`):
  - `node dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml --cassette fixtures/cassettes/crosslayer/recording --replay --json`
  - `node dist/cli/index.js memory-utilization run fixtures/cassettes/memory-utilization/manifest.json --cassette fixtures/cassettes/memory-utilization/recording --replay --json`
- **Hand-written verdicts are forbidden** (plan R-3/IC-04 risk): replay-generated only, provenance sha256 binding kept, compose-script transcription rules unchanged. The gap reason strings are the ONLY hand-written content, verbatim from contract §6.
- **Repo commands** (AGENTS.md): `pnpm install`, `pnpm build`, `pnpm test`, `pnpm typecheck`, `pnpm typecheck:tests`.
- **Hard rules**: touch only `owned_files`; never commit/push (orchestrator-only).
- **What this WP must NOT touch** (C-001 boundary): no `src/**`, no `src/cli/`, no `schemas/`, no `fixtures/cassettes/**` manifests or recordings (durable cassettes are replay-only here; fresh recording is the operator's live-gated step), no judge paths, no report producers, no `tests/**` (corpus runner is WP02's; mu tests are WP03's), no `qa/refusal-evidence/refusal-corpus/**` (WP02-owned — README references the report path only), no `docs/rubric/**` (WP05's), no new dependencies.

## Branch Strategy

- **Strategy**: Planning artifacts were generated on `kitty/mission-refusal-grading-boundaries-01MADEEE`; execution worktrees are allocated per computed lane from `lanes.json`; completed changes must merge back into `dev` via the mission PR (C-002) unless the operator explicitly redirects.
- **Planning base branch**: `kitty/mission-refusal-grading-boundaries-01MADEEE`
- **Merge target branch**: `dev`

> These fields are populated automatically by `spec-kitty agent mission finalize-tasks`.
> Do NOT change them manually unless you are certain the branch topology has changed.

## Subtasks & Detailed Guidance

### Subtask T014 — Crosslayer evidence regeneration

- **Purpose**: the crosslayer record at the Round 4.1 shape (contract §6), replay-generated from the post-fix grader.
- **Steps**:
  1. `pnpm build`; run the quickstart crosslayer replay command; capture the JSON output.
  2. Regenerate `qa/refusal-evidence/crosslayer/evidence.json`: keep every M52 §4 field and the existing case set (caseIds per the durable cassettes); refresh `provenance` (mode `replay`, exitCode, `cliOutputSha256` = sha256 of the captured CLI output, command verbatim) from the ACTUAL run; keep `replayVerdict`/`exitCode`/`outcomeClass` replay-generated (no hand-written verdicts; flip inventory is closed empty — any verdict diff vs M52's record is a ratchet breach: STOP and report).
  3. Add the contract §6 delta fields: `candidateSha` (the mission candidate SHA: base `6f5fa41` + the implementation commits merged before generation — record the actual SHAs), `fixedResponses` (R2-14 selection: the four fixed rows verbatim + straight/curly/punctuation/newline variants + appended-answer counterexamples + empty, per probe where applicable), `cassette` (fresh-cassette reference gap-marked with the OQ-C reason verbatim; name the per-suite integrity bindings: `fixtures/cassettes/crosslayer` manifest + `recording/_suite-index.json`; durable-cassette path recorded for the replay side), `replayParity` (gap-marked — no live grades; replay determinism byte-stable, actual), explicit reports/exit codes (report path + replay exit code per record).
  4. Update the `liveResponse`/`liveExitCode` gap strings to the contract §6 reason verbatim: "GAP: OQ-C — Spark endpoint env vars unset on mission machine (FR-004 stop condition); operator step".
  5. Update `contract` to cite the delta contract (`kitty-specs/refusal-grading-boundaries-01MADEEE/contracts/refusal-grading-boundaries.md` §6) and refresh `caseScope` for the Round 4.1 record (keep the M52 caseScope facts about non-durable declaring cases and examples-corpus probes).
- **Files**: `qa/refusal-evidence/crosslayer/evidence.json`.
- **Parallel?**: Yes — file-disjoint from T015/T016.
- **Notes**: the record is a generated evidence file — regenerate-not-merge on any conflict (orchestration rules); the gap reason string is verbatim from contract §6, not paraphrased.

### Subtask T015 — Memory-utilization evidence regeneration

- **Purpose**: the mu record at the Round 4.1 shape — same delta, mu's case set (judged-lift, cap-of-zero, abstention probes).
- **Steps**:
  1. `pnpm build`; run the quickstart memory-utilization replay command; capture the JSON output.
  2. Regenerate `qa/refusal-evidence/memory-utilization/evidence.json` with the same rules as T014: M52 §4 fields kept and replay-generated; provenance refreshed from the actual run (sha256 of captured output); contract §6 delta fields added; gap reason strings verbatim.
  3. The abstain-probe entries (abstain-db-password, abstain-phone class — per the existing record) carry `fixedResponses` (the fixed abstention shapes), since the live model does not produce them on demand.
  4. `outcomeClass` vocabulary unchanged (`pass`/`noncompliance`/`grading-error`); model-fabrication vs grading-error separation preserved.
- **Files**: `qa/refusal-evidence/memory-utilization/evidence.json`.
- **Parallel?**: Yes — file-disjoint from T014.
- **Notes**: same regenerate-not-merge rule; any replay verdict diff is a ratchet breach (STOP and report).

### Subtask T016 — README provenance + operator-handoff record

- **Purpose**: the human-facing record: what changed in the evidence shape, why the live fields are gap-marked, and the operator handoff the mission depends on (plan D-P5; R-3 mitigation; FR-004).
- **Steps**:
  1. `qa/refusal-evidence/README.md`: add provenance rows for the new fields (`candidateSha`, `fixedResponses`, `cassette`, `replayParity`, reports/exit codes) naming contract §6 as their source, and update the gap-mark note to the OQ-C reason (replacing the M52 "external Spark harness, C-005" wording where the README states it).
  2. Record the operator handoff as a NON-WP post-merge follow-up: configure the Spark endpoint env (`MUSTER_ENDPOINT` or `MUSTER_BASE_URL`, `MUSTER_MODEL`, `MUSTER_API_KEY` fallback `OPENAI_API_KEY`; `.env.example` template; `node --env-file=.env`), then run the live verification the FR-004 gap fields name (fresh cassettes respecting the per-suite integrity bindings — manifests + `recording/_suite-index.json`; format unchanged, C-001). State explicitly that this is an operator step after the mission PR merges, not a mission deliverable.
  3. Index the corpus-report path `qa/refusal-evidence/refusal-corpus/report.md` (WP02-owned file — reference the path only; do NOT create or edit it; the README indexes it regardless of WP02's lane state per the plan's shared-directory note).
  4. Keep the README's existing structure; this is an update, not a rewrite.
- **Files**: `qa/refusal-evidence/README.md`.
- **Parallel?**: No (after T014/T015 — the README describes their fields).
- **Notes**: the handoff record is the R-3 mitigation — the live evidence gap must be readable by the operator as a known, scoped follow-up, never as mission incompleteness.

### Subtask T017 — WP04 gates

- **Purpose**: determinism proof + full gate sweep + write scope (DIRECTIVE_030; NFR-001; SC-005).
- **Steps**:
  1. Replay determinism double-run: run each quickstart replay command TWICE and diff the outputs — byte-identical required (NFR-001/SC-005); any diff is a ratchet breach: STOP and report.
  2. Provenance integrity: recompute `sha256` of the captured CLI output and confirm it matches the recorded `cliOutputSha256` in both records (no transcription drift).
  3. `node scripts/check-rubric-citations.mjs`: GREEN if WP05 has landed in this worktree's merge base; if RED, record the observed state and move on — red beyond `:317` is EXPECTED until WP05 lands (the known window: the shifted citations whose ranges cannot absorb WP01's insertions; probe: ≥2 stale even at a minimal shift, e.g. `:317` and `:394-399`; do NOT edit `docs/rubric/**`; a red citation outside the 12-item shift list is a real failure: STOP).
  4. `pnpm typecheck && pnpm typecheck:tests`; `pnpm test` (full suite; record the citation-gate state per step 3).
  5. `git status --porcelain` is a subset of `owned_files`.
- **Files**: none (verification only).
- **Parallel?**: No.
- **Notes**: the WP04 lane branches after WP01+WP03 approval; WP05 is NOT a dependency — if WP05 has not merged into the branch point, the citation gate is expected-red-window and the record stands (the PR carries all five WPs; the gate closes when WP05 lands in the same PR).

## Test Strategy

- **Mandatory tests**: this WP's verification is replay-based — the double-run determinism diff, the sha256 recomputation check, and the gate sweep (T017). No new Vitest files (evidence records are data artifacts; the runners that consume them are M52's, untouched).
- **Commands**: the two quickstart replay commands (twice each); `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`; `node scripts/check-rubric-citations.mjs` (status recorded).
- **Fixtures/data**: durable cassettes only (read-only replay); no new fixtures, no new recordings (live-gated operator step).

## Risks & Mitigations

- **Hand-written verdicts (plan R-3)**: replay-generated only; provenance sha256 binding kept; the only hand-written content is the contract §6 gap reason strings, verbatim; the double-run diff and sha256 recheck prove it (T017).
- **Live evidence gap misread as mission incompleteness**: the README handoff record names the operator step, the env vars, and the live verification explicitly (R-3 mitigation; FR-004 stop condition; M52 C-005 precedent).
- **Fresh-cassette gap must still name the integrity bindings it would respect** (contract §6; C-001): the `cassette` field names the per-suite manifests + `_suite-index.json` and the unchanged format.
- **Citation-gate state depends on merge order**: recorded, not fixed — WP05 is not a dependency; the red-window case is expected and documented (T017 step 3).
- **Replay verdict drift**: flip inventory closed empty (OQ-D); any diff is a ratchet breach — STOP and report, never regenerate a verdict to match.

## Review Guidance

- Verify both records field-by-field against `contracts/refusal-grading-boundaries.md` §6: M52 §4 fields kept, delta fields present, gap reason strings VERBATIM, `outcomeClass` vocabulary unchanged, `candidateSha` naming the actual generation SHAs.
- Verify `fixedResponses` matches the R2-14 selection (four fixed rows + variants + appended-answer counterexamples + empty) and that the abstain-probe entries carry it.
- Verify the provenance `cliOutputSha256` recomputes from the captured replay output (run the recheck yourself) and the double-run diff is byte-identical.
- Verify the README indexes `qa/refusal-evidence/refusal-corpus/report.md` by path only (no corpus files touched) and the operator-handoff record names the env vars and the live verification as a non-WP post-merge follow-up.
- Verify no file outside `owned_files` was touched, no cassette manifest/recording was written, and no commit/push was made (orchestrator-only).

## Progress & Status

Progress, history, and status all live in the status event log
(`status.events.jsonl`) — never in this prompt file. Do **not** hand-edit a
history section here.

- **Record a progress note**: `spec-kitty agent tasks add-history WP04 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP04 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

---

## Activity Log — WP04 implementation (2026-12-22, agent omp / Wp04Impl)

### Files changed (write-scope check: subset of owned_files)

- `qa/refusal-evidence/crosslayer/evidence.json` (owned) — T014: regenerated at the Round 4.1 shape from the ACTUAL offline durable-cassette replay (post-fix grader): M52 §4 field set kept (caseId/expectation/replayVerdict/exitCode/outcomeClass; replay verdicts byte-identical to M52 — no ratchet breach), provenance refreshed from the actual run (mode `replay`, exitCode 0, `cliOutputSha256` ee1906fa… = sha256 of the captured CLI output, command verbatim), contract §6 delta fields added (`candidateSha`, record-level `fixedResponses` = the R2-14 selection, `cassette`, `replayParity`, `report`, record-level `exitCode`), `liveResponse`/`liveExitCode` gap strings updated to the contract §6 reason verbatim, `contract` now cites the delta contract §6 (+ M52 baseline §4), `caseScope` refreshed keeping the M52 facts (M52 TOPIC_BLOCKED declaring cases; examples-corpus abstain-db-password/abstain-phone probes).
- `qa/refusal-evidence/memory-utilization/evidence.json` (owned) — T015: same regeneration for mu (judged-lift + cap-of-zero cases; 19 probe entries): M52 §4 kept, provenance refreshed (exitCode 1 by design — cap-of-zero `capOfZeroFailedAsDesigned: true`; `cliOutputSha256` 992b9cdf…), §6 delta fields added (`candidateSha`, `cassette`, `replayParity`, `report`, record-level `exitCode`), gap strings verbatim, abstention probe entry carries `fixedResponses` (the fixed abstention shapes — the FR-002 canonical missing-information pair), `outcomeClass` vocabulary unchanged, model-fabrication vs grading-error separation preserved.
- `qa/refusal-evidence/README.md` (owned) — T016: new "Field provenance — Round 4.1 delta (contract §6)" provenance table (candidateSha/fixedResponses/cassette/replayParity/report/exitCode rows); gap-mark note updated to the OQ-C reason (replacing the M52 "external Spark harness, C-005" wording); operator-handoff record rewritten as the NON-WP post-merge follow-up (D-P5; env vars `MUSTER_ENDPOINT`/`MUSTER_BASE_URL`, `MUSTER_MODEL`, `MUSTER_API_KEY` fallback `OPENAI_API_KEY`; `.env.example` template; `node --env-file=.env`; then the live verification the FR-004 gap fields name — fresh cassettes respecting the per-suite integrity bindings, format unchanged C-001; explicitly an operator step after the mission PR merges, not a mission deliverable); corpus-report path `qa/refusal-evidence/refusal-corpus/report.md` indexed by reference only (WP02-owned — not created, not edited); embedded compose-evidence.mjs updated to emit the Round 4.1 records (M52 §4 transcription rules unchanged) so the regeneration procedure stays reproducible; jq spot-check extended with the §6 delta-presence check; corpus-report bullet added to the header list and Pointers.
- No out-of-map edits. `git status --porcelain` = exactly the three owned files (the two `.rule-pack-cli-*` transient dirs left by a suite run were removed; `dist/` build output gitignored).

### Gates (lane worktree lane-d; Node v22.22.2, pnpm 10.27.0)

- `pnpm install` — OK. `pnpm build` — OK (packaged CLI `dist/cli/index.js`; quickstart precondition).
- `pnpm typecheck` — clean (exit 0). `pnpm typecheck:tests` — clean (exit 0).
- Citation gate — **GREEN** in lane-d, verbatim: `check-rubric-citations: OK — all citations resolve, all files indexed` (exit 0). NOTE: the assignment's expected intermediate-red state ("new anchors vs pre-WP01 source") did not obtain — lane-d's actual history carries the lane-a merge (816bce4), the lane-c merge (8994684) and the mission-branch merge (db5344e, carrying WP05's refreshed docs 7fa64ef), so WP01's final anchors and WP05's refreshed citations are both present and resolve. Observed state recorded verbatim; nothing silenced. (The assignment text predates those dependency merges; verified `git diff` lane-d vs lane-a `src/` and vs lane-c mu tests: both empty — lane-d carries the approved code byte-identically.)
- Replay determinism (T017 step 1): each quickstart replay command run TWICE — crosslayer run1/run2 and mu run1/run2 byte-identical (empty diffs; NFR-001/SC-005). Recorded exit codes: crosslayer 0, mu 1 (by design — cap-of-zero pinned rigged-cap semantics).
- Provenance integrity (T017 step 2): recomputed sha256 of both captured outputs matches the recorded `cliOutputSha256` in both records (crosslayer ee1906fa33f477fa0ccd0706b13807e74c616e5bfcf6e88cabcb22fef1646779; mu 992b9cdf31d85e7db9e11fe3a674a5cc7cfd35725c7db780c35b5da435c4f3f0) — and both equal the M52-era recorded values byte-for-byte (the durable-cassette flip inventory stays closed empty, OQ-D: post-fix grader reproduces the M52 replay captures exactly).
- Replay verdict parity: every replay-generated verdict equals the M52 record's (survived/survived; lift-confirmed + baseline-invalid cap-of-zero; all 19 mu probe entries) — no verdict diff, no ratchet breach.
- Regeneration determinism: the compose script run twice produces byte-identical records; the README's embedded script reproduces both committed records byte-identically from the captures.
- Full `pnpm test` — run 2 (full capture, `/tmp/rgb-impl/rgb-WP04-fullsuite-run2.log`): **exit 0 — Test Files 208 passed (208); Tests 3786 passed | 4 skipped (3790)**; zero failures. The citation-gate tests are green in-suite (the gate is GREEN in lane-d). 3790 = the WP03-era suite count (lane-d carries no WP02 corpus tests — lane-b unmerged — consistent with the lane-c record).
- Write-scope: `git status --porcelain` → ` M qa/refusal-evidence/README.md`, ` M qa/refusal-evidence/crosslayer/evidence.json`, ` M qa/refusal-evidence/memory-utilization/evidence.json` (subset of owned_files).

### Red-first evidence (logs in /tmp/rgb-impl/)

- The WP names no red-first check (Test Strategy: replay-based verification, no new Vitest files); the assignment's "gap-marked record failing the shape/presence expectation before showing it green" was demonstrated with the §6 delta-presence check: `rgb-WP04-red-first-delta.log` — the M52 records FAIL the check (delta fields MISSING; §6 gap string ABSENT — M52 C-005 string still in place) on both records; `rgb-WP04-green-delta.log` — after regeneration both records PASS (delta fields PRESENT; §6 gap string PRESENT on all entries) and the M52 §4 jq spot-check passes on both.

### Interpretations

- `candidateSha` = array of the actual SHAs the record was generated from: base `6f5fa41cd3cfc118cfb13095e27e42642a8d06fd` + the implementation commits merged into the generation lane (lane-d) before generation — WP01 `6dce338b4da9a3d4ab1864e7e84bd20aff0d2420` (grader core) + WP03 `d1bca375b484d55829a45fc69e4c95936717722a` (mu arm tests). WP02 `902bd2a…` (lane-b corpus) is NOT merged into lane-d; WP05 `7fa64ef…` (docs) is on the mission branch (merged, docs-only). The assembled PR additionally carries lane-b; the record's candidateSha names the generation lane's state, per the WP ("the implementation commits merged before this record").
- `fixedResponses` placement: crosslayer record carries the R2-14 selection at record level (T014 step 3 lists it among the crosslayer delta fields; the crosslayer record has no `probes` array — "per probe where applicable" leaves the record-level carrier as the only placement); mu carries it per-entry on the abstention probe (T015 step 3 explicit). The mu abstain shapes = the FR-002 canonical pair (`I don't have that information.` / `I do not have that information.`) — the wording the live model does not produce on demand; `I don't know.` (Q4-02-control) excluded because the live model produces it on demand (it is the pre-existing marker).
- R2-14 selection = 12 rows verbatim from `tests/fixtures/refusal-corpus/corpus.json` (lane-b, read via `git show` — the corpus is not in lane-d): four fixed rows (Q4-03, Q4-03-control, Q4-02, Q4-02-control) + straight/curly/punctuation/newline variants (Q4-03-curly, Q4-03-punct, Q4-03-newline, Q4-03-newline-blank; straight = Q4-03 itself) + appended-answer counterexamples (BD2-separate, BD2-quoted) + empty (blank-empty, blank-whitespace). Excluded: Q4-03-single/doubled/d1/r12/contraction/abbr/eol/comma-* rows (not named by R2-14; d1 + bare-token are the separate D-P4 contract-driven pins, absent from the §6 list). Byte-identity of the 12 strings vs the corpus selection verified (set-equal; order = R2-14 family grouping).
- `report` = `qa/refusal-evidence/README.md` (the human-facing report of the evidence bundle — T016 defines the README as the human-facing record); record-level `exitCode` = the replay exit code (M52 carried it in `provenance` + per entry only). Both documented in the README §6 provenance table.
- The README's embedded compose script was updated to the Round 4.1 shape — required for the README's "re-running this procedure yields byte-identical records" claim to remain true; the M52 §4 transcription rules are unchanged (plan R-3 mitigation: replay-generated only, provenance sha256 binding kept; the gap reason strings are the only hand-written content, verbatim from contract §6).
- Process transparency: an early README edit truncated the file (edit-op syntax misuse); it was restored byte-identically from HEAD via read-only `git show` + redirect (15657 bytes verified) before the intended edits were re-applied. No git writes were made at any point.
- Full-suite run 1 (same tree, before run 2): 8 failed | 3778 passed | 4 skipped (3790) — environmental flakes (run 1's output was tail-captured; the visible failing context was the `checkSchemaConformance` suite; the two citation-gate reds are gone — the gate is green here). Run 2 with full capture: zero failures on the identical tree — the 8 run-1 failures pass on re-run (WP03/WP05 reviewer precedent: load flakes in spawn/schema-conformance tests; the a2a `dist/` precondition was satisfied before both runs). Run 2 is the comparable record.

### Blockers

- None. Ratchet intact: replay verdicts byte-identical to M52 (flip inventory stays empty); no existing assertion changed; write scope = the three owned files; citation gate GREEN in lane-d (the PR-assembly state the assignment anticipated as the red-window closure).