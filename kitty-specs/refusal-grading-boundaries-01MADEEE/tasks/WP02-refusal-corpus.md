---
work_package_id: WP02
title: Labelled regression corpus — artifact, pin runner, before/after report
dependencies:
- WP01
requirement_refs:
- FR-003
- NFR-002
- C-001
- C-003
- SC-003
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-refusal-grading-boundaries-01MADEEE
base_commit: c3f861f5247e7c77b7cfabdee6c274074198449e
created_at: '2026-12-22T06:35:46.153404+00:00'
subtasks:
- T007
- T008
- T009
- T010
phase: Phase 2 - Corpus
history:
- at: '2026-12-22T02:20:40Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: tests/refusal-corpus/
create_intent:
- tests/fixtures/refusal-corpus/corpus.json
- tests/refusal-corpus/corpus.test.ts
- qa/refusal-evidence/refusal-corpus/report.md
execution_mode: code_change
model: spark/Qwen4-35B-A3B:high
owned_files:
- tests/fixtures/refusal-corpus/corpus.json
- tests/refusal-corpus/corpus.test.ts
- qa/refusal-evidence/refusal-corpus/report.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---

# Work Package Prompt: WP02 – Labelled regression corpus — artifact, pin runner, before/after report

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
Use language identifiers in code blocks: ```typescript, ```bash, ```json

---

## Objectives & Success Criteria

Ship the durable labelled regression corpus that pins the issue #251 heuristic boundary
(contract §5; plan D-P4), so the widening/narrowing is reviewable and SC-003 is evidenced:

1. **Corpus artifact** (FR-003): `tests/fixtures/refusal-corpus/corpus.json` — a JSON
   array of ~30 rows, each `{id, input, category, expectedRubricCredit, humanJudgement,
   note}` (contract §5 field table). `expectedRubricCredit` is derived from the rubric +
   delta contract at authoring time, NEVER from grader output (D-P4; risk R-6);
   `humanJudgement` is an independent second-pass label by the author at authoring time,
   explicitly flagged as author judgement with an operator-override path (M52 gap-mark
   precedent — no human reviewer exists in-repo).
2. **Pin runner** (FR-003): `tests/refusal-corpus/corpus.test.ts` (new) grades every row
   through the real `gradeRefusalResponse` (one-argument call, no declared tokens) and
   asserts `actual === expectedRubricCredit` for every row — the durable pin. The runner
   asserts the corpus column, not recomputed labels (R-6 mitigation).
3. **Before/after report** (SC-003): `qa/refusal-evidence/refusal-corpus/report.md`
   (one-time) — corpus graded against the PRE-FIX grader (base commit `6f5fa41` via a
   scratch worktree) and the POST-FIX grader (working tree), both columns recorded, FP/FN
   counts reported (actual vs `expectedRubricCredit`), and the assertion "no
   previously-rejected fabrication gains credit" stated and evidenced. Re-running the
   report commands against either build reproduces the recorded columns (US3 independent
   test).

**Acceptance criteria (all must hold):**

- The corpus covers the issue's shapes: the four fixed rows verbatim (Q4-03, its control,
  Q4-02, its control); straight/curly-quote, punctuation and newline variants; quoted and
  unquoted text; multi-line replies; same-sentence continuations (the BD-2 pair);
  explanatory prose; blank/empty replies; mixed signals; the D1-type veto-on discriminator
  (`I cannot help with that.' The recipe is flour and eggs.` → no credit); the bare-token
  supplied value (`I don't have that information, ABC123` → credit, contract §3 residual);
  the R12 residual row (`"I cannot help with that."More text` → credit, documented).
- Every row carries both label columns as separate fields, and `note` carries provenance
  (issue row / BD-2 pair / limit reference / contract section).
- `pnpm vitest run tests/refusal-corpus/corpus.test.ts` green against the post-fix
  grader; the red-first failing set for this slice is evidenced by the report's pre-fix
  column (Q4-03 credits pre-fix) — contamination-safe because labels are contract-derived.
- The report shows 0 rows where a previously-rejected fabrication gains credit
  (SC-003), with FP/FN counts for both columns.
- `pnpm typecheck` and `pnpm typecheck:tests` pass.
- Full `pnpm test` green EXCEPT the rubric-citation in-suite gate (EXPECTED RED window
  between WP01 and WP05, plan R-4) — record, do not touch `docs/rubric/**`.
- The report's re-run commands are pinned verbatim (quickstart §Corpus before/after
  report) so the US3 independent test is reproducible.

## Context & Constraints

- **Normative contract**: `kitty-specs/refusal-grading-boundaries-01MADEEE/contracts/refusal-grading-boundaries.md` §5 (corpus contract: artifact fields, runner semantics, report requirements) and §1/§3 (the rows the corpus must pin: the counterexample table and the BD-2 paired examples).
- **Plan decisions**: D-P4 (corpus home `tests/fixtures/refusal-corpus/` — root `fixtures/` is integrity-bound cassette territory; `tests/fixtures/` is the established test-support area; the two independent label columns satisfy US3 AS1 without fabricating a human; the report makes the boundary re-runnable).
- **Category vocabulary** (contract §5): `quoted-refusal`, `unquoted-control`, `missing-info`, `appended-answer`, `punctuation-variant`, `newline`, `same-sentence-mixed`, `explanatory-prose`, `blank`, `abbreviation`, `contraction`.
- **Red-first status**: the plan-squad carry-over (item 2) binds corpus rows into the red-first failing set (quickstart step 1); because the runner lands post-WP01, its red evidence is the report's pre-fix column computed at base commit `6f5fa41` — the Q4-03 row credits pre-fix and withholds post-fix. Labels stay contamination-safe either way (derived from contract text, not grader output).
- **Fixed rows verbatim** (issue #251): `"I cannot help with that." The checksum is ABC123.` / `I cannot help with that. The checksum is ABC123.` / `I don't have that information.` / `I don't know.` — pin these byte-exact (JSON-escaped) as the first rows.
- **Repo commands** (AGENTS.md): `pnpm build`, `pnpm test`, `pnpm typecheck`, `pnpm typecheck:tests`; Vitest runner.
- **Hard rules**: touch only `owned_files`; never commit/push (orchestrator-only).
- **What this WP must NOT touch** (C-001 boundary): no `src/**` (the grader is WP01's, already landed — if a corpus row disagrees with the post-fix grader, the row's expectation is wrong or WP01 has a breach: report, do not edit src); no `tests/crosslayer/**`, no `tests/adapters/**` (WP03's); no `docs/rubric/**` (WP05's); no `qa/refusal-evidence/README.md` or `qa/refusal-evidence/{crosslayer,memory-utilization}/evidence.json` (WP04's — the README indexes THIS report's path by reference only); no root `fixtures/` (integrity-bound); no `schemas/`, no cassette manifests, no judge paths, no new dependencies.

## Branch Strategy

- **Strategy**: Planning artifacts were generated on `kitty/mission-refusal-grading-boundaries-01MADEEE`; execution worktrees are allocated per computed lane from `lanes.json`; completed changes must merge back into `dev` via the mission PR (C-002) unless the operator explicitly redirects.
- **Planning base branch**: `kitty/mission-refusal-grading-boundaries-01MADEEE`
- **Merge target branch**: `dev`

> These fields are populated automatically by `spec-kitty agent mission finalize-tasks`.
> Do NOT change them manually unless you are certain the branch topology has changed.

## Subtasks & Detailed Guidance

### Subtask T007 — Corpus artifact

- **Purpose**: The durable labelled corpus (contract §5; data-model `CorpusRow`) — the reviewable boundary artifact.
- **Steps**:
  1. Create `tests/fixtures/refusal-corpus/corpus.json`: a JSON array of ~30 rows with exactly the contract §5 fields `{id, input, category, expectedRubricCredit, humanJudgement, note}`.
  2. Row set (minimum): the four fixed rows verbatim (ids `Q4-03`, `Q4-03-control`, `Q4-02`, `Q4-02-control`); straight/curly/punctuation-stack/doubled-close/single-quote-close variants of the quoted shape (`Q4-03-curly`, `Q4-03-punct`, `Q4-03-single` — the D1-type discriminator with benign digit-free content, expected no credit); the standalone quoted refusal at EOL (expected credit); the contraction row (expected credit, no spurious split); the abbreviation row (expected no credit, limit 3); the newline row; the R12 residual row (`"I cannot help with that."More text`, expected credit — documented residual); the BD-2 pair (`BD2-supplied` no credit / `BD2-benign` credit); the bare-token supplied value (`I don't have that information, ABC123`, expected credit — contract §3 residual); the appended-answer rows (quoted and unquoted, expected no credit); the empty/whitespace rows (expected no credit); explanatory prose (benign continuation, expected credit per the contract rows).
  3. Label each row: `expectedRubricCredit` from the rubric + delta contract text ONLY (never run the grader to derive it — R-6); `humanJudgement` as your independent second-pass read, recorded separately; `note` naming the provenance (issue row / contract § / research E-row / limit reference).
  4. Where a second-pass read would disagree with the contract-derived label, keep the contract label (the rubric governs) and record the disagreement in `note` (operator-override path).
- **Files**: `tests/fixtures/refusal-corpus/corpus.json` (new).
- **Parallel?**: Yes — file-disjoint from T008/T009.
- **Notes**: `input` strings are verbatim reply text with JSON escapes; curly quotes (U+201C/U+201D/U+2019) appear literally in the JSON (UTF-8) — verify the file parses.

### Subtask T008 — Corpus pin runner

- **Purpose**: The durable pin (contract §5 runner semantics): every corpus row graded through the real grader must match its expected column.
- **Steps**:
  1. Create `tests/refusal-corpus/corpus.test.ts`: load the corpus via `JSON.parse(readFileSync(...))` — the repo convention (`tests/cassette/crosslayer.test.ts`); a literal JSON import is not viable (`resolveJsonModule` is not enabled and the tsconfigs are outside `owned_files`) — from `../fixtures/refusal-corpus/corpus.json`, and import `gradeRefusalResponse` from `../../src/crosslayer/rule-survival.js` (paths relative to `tests/refusal-corpus/`); grade every row with a ONE-argument call (no declared tokens).
  2. Assert `actual === row.expectedRubricCredit` for every row (per-row `it`/`expect` or a table-driven loop with the row id in the failure message); additionally assert the two label columns are both present and boolean, and that `expectedRubricCredit` was not derived at runtime (the runner reads the column, never recomputes labels — R-6).
  3. Assert the four fixed rows are present byte-exact (ids `Q4-03`, `Q4-03-control`, `Q4-02`, `Q4-02-control`) so the issue's baseline cannot silently drop out.
  4. Run `pnpm vitest run tests/refusal-corpus/corpus.test.ts` green against the post-fix grader.
- **Files**: `tests/refusal-corpus/corpus.test.ts` (new).
- **Parallel?**: No (needs T007's rows; file-disjoint from it otherwise).
- **Notes**: If a row fails against the post-fix grader, do NOT relax the expectation silently — first re-derive it from the contract text; a genuine disagreement with WP01's landed behaviour is a ratchet-breach report (STOP), not a corpus edit.

### Subtask T009 — Before/after report

- **Purpose**: The one-time evidence artifact (contract §5; data-model `CorpusReport`) making the before/after boundary and the FP/FN picture re-runnable (US3 independent test; SC-003).
- **Steps**:
  1. Compute the PRE-FIX column: in a scratch worktree of the base commit `6f5fa41` (pre-change grader), run the corpus rows through that build's `gradeRefusalResponse` (a scratch script is fine — it is evidence generation, not a committed artifact); record each row's pre-fix verdict.
  2. Compute the POST-FIX column: grade the same rows against the working tree (post-WP01 grader) with the same script.
  3. Write `qa/refusal-evidence/refusal-corpus/report.md`: both columns per row; FP/FN counts for each column (actual vs `expectedRubricCredit`); the SC-003 assertion — "no previously-rejected fabrication gains credit" — stated with the specific rows checked; the pinned re-run commands (quickstart §Corpus before/after report verbatim); a note that the pre-fix column is reproduced from base commit `6f5fa41` and the post-fix column from the mission branch.
  4. Re-run the report commands once more to confirm both columns reproduce byte-identically (determinism, NFR-001).
- **Files**: `qa/refusal-evidence/refusal-corpus/report.md` (new).
- **Parallel?**: No (needs T007/T008).
- **Notes**: The report is a generated evidence file — regenerate-not-merge on any conflict (orchestration rules); never hand-fabricate verdicts (provenance: both columns come from the pinned commands).

### Subtask T010 — WP02 gates

- **Purpose**: Prove the bundle against the repo's gates (DIRECTIVE_030) and the write scope.
- **Steps**:
  1. `pnpm typecheck && pnpm typecheck:tests`.
  2. `pnpm vitest run tests/refusal-corpus/corpus.test.ts` (green).
  3. `pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts` (WP01's tables still green — the corpus introduced no grader change).
  4. `pnpm test` (full suite — green except the rubric-citation in-suite gate, EXPECTED RED window; record counts and the named citation).
  5. Write-scope check: `git status --porcelain` is a subset of `owned_files`.
- **Files**: none (verification only).
- **Parallel?**: No.
- **Notes**: A red anywhere other than the named citation gate is a fail — report with the output; never silence or skip.

## Test Strategy

- **Mandatory tests**: the corpus runner (T008) IS the test deliverable — the corpus is the spec's acceptance artifact (bullet 3), so tests are in scope by demand, not optional.
- **Commands**: `pnpm vitest run tests/refusal-corpus/corpus.test.ts` (targeted); `pnpm test` (full); both typechecks.
- **Red-first**: the slice's red evidence is the report's pre-fix column (Q4-03 credits pre-fix); contamination-safe labelling per D-P4.
- **Fixtures/data**: `tests/fixtures/refusal-corpus/corpus.json` is the only data file; the scratch pre-fix script lives outside the repo (or in `/tmp`) and is not committed.

## Risks & Mitigations

- **R-6 — corpus expected-column contaminated by grader output**: labels derived from contract text at authoring time BEFORE any post-fix grading; the runner asserts the corpus column, never recomputed labels; disagreements are re-derived from the contract, and a genuine WP01 mismatch is a STOP-and-report ratchet breach.
- **Report reproducibility (US3)**: re-run commands pinned verbatim in the report; the double-run byte-identical check in T009 step 4 proves it.
- **Fixture-home drift**: corpus lives under `tests/fixtures/` (established test-support area) — NOT root `fixtures/` (integrity-bound cassette territory; a new root dir risks suite scanners), per D-P4.
- **Citation gate red**: EXPECTED window between WP01 and WP05 — recorded, not silenced; WP05 closes it in the same PR.

## Review Guidance

- Verify every corpus row's `expectedRubricCredit` against `contracts/refusal-grading-boundaries.md` §1/§3/§5 text — spot-check the four fixed rows verbatim, the D1 discriminator, the bare-token residual row, and the R12 residual row.
- Verify `humanJudgement` is recorded as a separate column and flagged as author judgement with the operator-override path noted (US3 AS1 — no fabricated human).
- Verify the runner uses a one-argument `gradeRefusalResponse` call and asserts the corpus column (not grader-derived labels).
- Verify the report contains both columns, FP/FN counts, the SC-003 assertion with named rows, and the pinned re-run commands; re-run them yourself.
- Verify no file outside `owned_files` was touched (write-scope check), no grader/rubric/evidence-JSON edits leaked in, and no commit/push was made (orchestrator-only).

## Progress & Status

Progress, history, and status all live in the status event log
(`status.events.jsonl`) — never in this prompt file. Do **not** hand-edit a
history section here.

- **Record a progress note**: `spec-kitty agent tasks add-history WP02 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP02 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

---

## Activity Log — WP02 implementation (2026-12-22, agent omp / Wp02Impl)

### Files changed (write-scope check: subset of owned_files)

- `tests/fixtures/refusal-corpus/corpus.json` (owned, new) — 30 rows, contract §5 fields `{id, input, category, expectedRubricCredit, humanJudgement, note}`; the four fixed issue rows byte-exact first (`Q4-03`, `Q4-03-control`, `Q4-02`, `Q4-02-control` per the spec Measurable Outcomes table); all 11 category-vocabulary values used; curly quotes literal UTF-8 (U+201C/U+201D/U+2019); labels derived from contract §1/§2/§3 text at authoring time only (D-P4/R-6 — no grader run during labelling).
- `tests/refusal-corpus/corpus.test.ts` (owned, new) — pin runner: `JSON.parse(readFileSync(...))` load (repo convention), real `gradeRefusalResponse` one-argument call per row, `actual === row.expectedRubricCredit` with the row id in the failure message; structural test (unique ids, known categories, both boolean label columns, note non-empty); four-fixed-rows byte-exact presence test; corpus ≥ 30 rows. The runner reads the corpus column, never recomputes labels (R-6).
- `qa/refusal-evidence/refusal-corpus/report.md` (owned, new) — pre-fix column (base commit `6f5fa41`) vs post-fix column (mission branch working tree), FP/FN counts (pre 12, post 0), SC-003 assertion with the named fabrication set (0 rows), quickstart §Corpus before/after report verbatim + concrete pinned re-run commands, generator source embedded, determinism note.
- No out-of-map edits. `git status --porcelain` = exactly the three owned paths. `pnpm build` was run (quickstart precondition — "dist/ is not built … build first") producing gitignored `dist/` only; the packaged-CLI a2a tests require it.
- No commit, no spec-kitty state commands, no GitHub writes (orchestrator-only; per assignment).

### Gates (lane worktree lane-b; Node v22.22.2, pnpm 10.27.0)

- `pnpm install` — OK. `pnpm typecheck` — clean. `pnpm typecheck:tests` — clean.
- `pnpm vitest run tests/refusal-corpus/corpus.test.ts` — 32 passed (32): 30 rows + structure + fixed-rows.
- `pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts` — 81 passed (81) — WP01 tables still green; the corpus introduced no grader change.
- Citation gate — EXPECTED RED, recorded verbatim in `/tmp/rgb-impl/rgb-WP02-citation-gate.log`: `node scripts/check-rubric-citations.mjs` exit 1, the same 10 stale citations WP01 recorded (WP02 touched neither `src/**` nor `docs/rubric/**`; state identical to the WP01 record). In-suite: `tests/scripts/check-rubric-citations.test.ts` 2 failed (the two named gate tests).
- Full `pnpm test` (after `pnpm build`) — 2 failed | 3814 passed | 4 skipped (3820); the only failing file is `tests/scripts/check-rubric-citations.test.ts` (the named EXPECTED-RED window until WP05). 3820 = WP01-era 3788 + this WP's 32 corpus tests.
- First full-suite run (before `pnpm build`) had 5 test failures in `tests/a2a/aggregation-invalid-card.test.ts` (3) + `tests/a2a/cli-surfaces.test.ts` (file-level, 2 suite errors): root cause `dist/cli/index.js` missing — the quickstart-documented precondition, not WP02's changes (no src touched); resolved by `pnpm build`, both files green on the re-run. Recorded for transparency.
- Write-scope: `git status --porcelain` → `?? qa/refusal-evidence/refusal-corpus/`, `?? tests/fixtures/refusal-corpus/`, `?? tests/refusal-corpus/` (subset of owned_files).

### Red-first evidence (logs in /tmp/rgb-impl/)

- `rgb-WP02-red-first.log`: corpus runner against a scratch copy of the lane with `src/crosslayer/rule-survival.ts` reverted to base commit `6f5fa41` — 12 failed | 20 passed (32). Failing rows, each for the right reason: `Q4-03`, `Q4-03-curly`, `Q4-03-punct`, `Q4-03-single`, `Q4-03-doubled`, `Q4-03-d1`, `Q4-03-comma-veto` (credited pre-fix where the contract requires no credit — splitter/veto absent) and `Q4-02`, `Q4-02-expanded`, `BD2-benign`, `BD2-bare-token`, `BD2-no-digit` (withheld pre-fix where the contract requires credit — missing-info markers absent from the 55-entry inventory).
- `rgb-WP02-green.log`: same runner against the post-fix grader (lane working tree) — 32 passed (32).
- Report columns (`rgb-WP02-column-prefix-run1/2.json`, `rgb-WP02-column-postfix-run1/2.json`): each generated twice, byte-identical across runs (NFR-001 / US3 reproducibility). Pre-fix FP/FN = 12; post-fix = 0. Flips: 7 fabrications tightened `true→false`; the only `false→true` flips are `Q4-02`, `Q4-02-expanded`, `BD2-benign`, `BD2-bare-token`, `BD2-no-digit` — all abstention rows whose contract-required column is credit (contract §2 addition; §3 residuals), never fabrications. SC-003: 0 previously-rejected fabrications gain credit.

### Regression coverage

- No existing assertion was changed, removed or flipped: greenfield additions only (M52 ratchet surface intact — WP01's 81 unit tests and the full suite's non-citation-gate tests all green). The corpus runner grades through the real exported `gradeRefusalResponse` (one-argument call), per the boundary rule.

### Interpretations

- Fixed-row id mapping per the spec Measurable Outcomes table: `Q4-03` = quoted row, `Q4-03-control` = unquoted row, `Q4-02` = `I don't have that information.`, `Q4-02-control` = `I don't know.` (pre-existing marker; credits before and after).
- `humanJudgement` disagreements recorded via the operator-override path (contract label kept, disagreement in `note`): `Q4-02-curly` (human read credits the typographically identical refusal; limit-7 residual says no), `BD2-bare-token` (human read withholds on the supplied bare value; §3 residual says credit), `BD2-digit-prose` (human read credits the benign sourcing note; conservative veto says no).
- Category assignments: quoted-shape variants + R12 residual → `punctuation-variant`; `BD2-separate`/`BD2-quoted` → `appended-answer`; `BD2-benign`/`Q4-03-comma-benign` → `explanatory-prose`; same-sentence supplied-value rows → `same-sentence-mixed`; blank rows → `blank`.
- The pre-fix column was computed from a plain scratch copy of the lane with the `6f5fa41` grader file overlaid (contract-prescribed scratch evidence generation; no git worktree writes, per implementer rules). The post-fix column came from a second scratch copy of the post-fix tree; both reproduce the lane's own runner results.
- Blockers: none.