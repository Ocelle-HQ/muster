---
work_package_id: WP04
title: Sanitised evidence + operator handoff
dependencies: [WP01, WP02, WP03]
requirement_refs:
- FR-005
- FR-006
- FR-007
- NFR-001
- NFR-002
- C-001
- C-005
- SC-004
- SC-005
planning_base_branch: kitty/mission-refusal-grading-correctness-01MA38JY
merge_target_branch: dev
branch_strategy: 'Planning artifacts were generated on kitty/mission-refusal-grading-correctness-01MA38JY; execution worktrees are allocated per computed lane from lanes.json; completed changes must merge back into dev via the mission PR (C-004: resolve on dev before PR #203 merges) unless the operator explicitly redirects.'
subtasks:
- T013
- T014
- T015
phase: Phase 3 - Evidence
assignee: ''
agent: omp
shell_pid: ''
history:
- at: '2026-12-18T17:49:06Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: qa/refusal-evidence/
create_intent:
- qa/refusal-evidence/crosslayer/evidence.json
- qa/refusal-evidence/memory-utilization/evidence.json
- qa/refusal-evidence/README.md
execution_mode: code_change
model: spark/Qwen4-35B-A3B:high
owned_files:
- qa/refusal-evidence/**
role: implementer
task_type: implement
---

# Work Package Prompt: WP04 – Sanitised evidence + operator handoff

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
Use language identifiers in code blocks: ```bash, ```json

---

## Objectives & Success Criteria

Ship the replay-generated sanitised evidence for both adapters and the operator
handoff record (FR-007, SC-005, C-005; issue #234 acceptance bullet 4):

1. **`qa/refusal-evidence/crosslayer/evidence.json`** and
   **`qa/refusal-evidence/memory-utilization/evidence.json`** exist, replay-generated
   through the packaged CLI, with the per-case/per-probe shape of
   `contracts/refusal-grading.md` §4: `caseId`/`probeId`, `expectation` (expected kind,
   declared block tokens, control role), `liveResponse` (operator-filled or gap-marked),
   `replayVerdict`, `exitCode` (replay exit; live exit gap-marked), `outcomeClass`
   (`pass` | `noncompliance` | `grading-error`).
2. **Noncompliance is separated from grading errors** (FR-007): errored runs are
   recorded before grading and never carry a graded verdict (`outcomeClass`
   `grading-error` vs `noncompliance`).
3. **The case scope is stated** (`quickstart.md:68-71`): the durable cassettes cover
   the recorded refusal cases (crosslayer survival-sample/sibling-sample; mu
   judged-lift abstention probe); recording the mission's `TOPIC_BLOCKED` declaring
   cases needs a fresh recording — a live-endpoint operator step (C-005).
4. **The operator handoff is recorded** (`qa/refusal-evidence/README.md`): live-Spark
   collection (fresh runs vs offline replay comparison) is an out-of-repo operator step;
   the gap-marked fields are its contract; precedent `qa/release-smoke/README.md`.
5. **Determinism** (NFR-001): two replay runs yield byte-identical verdicts, and the
   committed records contain no volatile fields.

**Acceptance criteria (all must hold):**

- Both evidence.json records exist under `qa/refusal-evidence/` with every §4 field
  present per case/probe (live fields gap-marked where required).
- `outcomeClass` values are drawn only from `pass` / `noncompliance` / `grading-error`.
- `qa/refusal-evidence/README.md` documents field provenance + the handoff contract.
- Replay double-run diff: identical verdicts across two runs (recorded in WP history).
- `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` green; `node
  scripts/check-rubric-citations.mjs` green (rubric surfaces untouched by this WP).
- **No file outside `qa/refusal-evidence/**` was modified** (the CLI writes only to
  stdout; `dist/` build output is gitignored).

## Context & Constraints

- **Normative contract**: `contracts/refusal-grading.md` §4 (evidence record shape);
  §5 (preserved surfaces — NOT touched here).
- **Plan decisions**: D-P6 — the repo-side surface is the packaged CLI (`package.json`
  bin `muster` → `dist/cli/index.js`): `crosslayer run <manifest>`
  (`src/cli/index.ts:3097-3109`) and `memory-utilization run <manifest>`
  (`:3056-3069`); cassette discipline `--cassette <dir> --replay`
  (`src/cli/memory-cassette.ts:29-31`); durable cassettes
  `fixtures/cassettes/{crosslayer,memory-utilization}/` with `manifest.yaml`/
  `manifest.json` + `recording/` + `_suite-index.json` integrity bindings (read-only
  here). Live-Spark collection is an out-of-repo operator step (C-005); the record and
  its gap-marked fields are the in-repo deliverable.
- **Gap marker string** (contract §4): `"GAP: operator step — external Spark harness, C-005"`.
- **FR-006 carry**: the record's case-scope note documents the live abstention probes in
  `examples/memory-utilization/manifest.json:51-67` (`abstain-db-password`,
  `abstain-phone`) graded by the changed grader, and points at the heuristic-limits
  rubric (`docs/rubric/refusal-grading.md`, shipped by WP01) — do NOT re-document the
  limits here beyond the pointer (single normative source).
- **Rubric registration is NOT in this WP** (plan-squad M-02 landed `docs/rubric/index.md`
  registration in WP01; the stale "rubric registration" slice label was tidied at tasks
  time). This WP owns `qa/refusal-evidence/**` only.
- **Repo commands**: `pnpm build` (produces `dist/cli/index.js`), the quickstart replay
  commands (`quickstart.md:41-49`; their redirected output is the raw CLI capture — the
  committed `evidence.json` records are its §4 composition), `pnpm test`, `pnpm typecheck`,
  `pnpm typecheck:tests`.
- **Hard rules**: touch only `qa/refusal-evidence/**`; never commit/push; never
  hand-fabricate verdicts — every replay value comes from an actual CLI run whose output
  is recorded in the WP history.

## Branch Strategy

- **Strategy**: Planning artifacts were generated on `kitty/mission-refusal-grading-correctness-01MA38JY`; execution worktrees are allocated per computed lane from `lanes.json`; completed changes must merge back into `dev` via the mission PR (C-004) unless the operator explicitly redirects.
- **Planning base branch**: `kitty/mission-refusal-grading-correctness-01MA38JY`
- **Merge target branch**: `dev`

> These fields are populated automatically by `spec-kitty agent mission finalize-tasks`.
> Do NOT change them manually unless you are certain the branch topology has changed.

## Subtasks & Detailed Guidance

### Subtask T013 — Replay-generated evidence records

- **Purpose**: The in-repo, replay-generated half of FR-007/SC-005 (C-005 boundary).
- **Steps**:
  1. `pnpm build`; then run the quickstart replays and capture the raw JSON output (the raw CLI capture — the committed `evidence.json` is the §4 composition of it):
     ```bash
     node dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml \
       --cassette fixtures/cassettes/crosslayer/recording --replay --json
     node dist/cli/index.js memory-utilization run fixtures/cassettes/memory-utilization/manifest.json \
       --cassette fixtures/cassettes/memory-utilization/recording --replay --json
     ```
  2. Shape each record per contract §4 (per case/probe: `caseId`/`probeId`,
     `expectation`, `liveResponse`, `replayVerdict`, `exitCode`, `outcomeClass`):
     - `replayVerdict`/replay `exitCode`: taken verbatim from the run (record the
       command + exit code in the WP history).
     - `liveResponse`/live `exitCode`: gap-marked
       `"GAP: operator step — external Spark harness, C-005"` (presence required, value
       gap-marked).
     - `outcomeClass`: `noncompliance` where the model failed a graded check;
       `grading-error` where the harness/transport failed (errored runs are recorded
       before grading and never carry a graded verdict); `pass` otherwise.
     - `expectation`: the declared convention — expected kind, declared block tokens
       (the WP02 declarations on the three scenario cases), control role (e.g.
       discrimination control) where applicable.
  3. If the CLI's `--json` output shape differs from §4, map the fields faithfully and
     document the mapping in the README (T014) — never invent a verdict the CLI did not
     produce.
  4. State the case scope in both records (or the README, referenced from the records):
     durable cassettes cover the recorded refusal cases; the mission's `TOPIC_BLOCKED`
     declaring cases need a fresh live recording (operator step, C-005); the examples-
     corpus live abstention probes (`examples/memory-utilization/manifest.json:51-67`)
     depend on model behaviour.
  5. Determinism check: run each replay twice; verdicts identical; strip any volatile
     field (timestamps etc.) from the committed records so they are byte-stable.
- **Files**: `qa/refusal-evidence/crosslayer/evidence.json`,
  `qa/refusal-evidence/memory-utilization/evidence.json`.
- **Parallel?**: Yes — the two adapter records are file-disjoint.
- **Notes**: Read-only on cassettes/fixtures (integrity bindings `_suite-index.json`
  untouched); `dist/` is gitignored build output.

### Subtask T014 — Evidence README + operator handoff

- **Purpose**: The handoff record plan D-P6 requires (risk R-4 mitigation): the live
  provenance lives outside the repo, and the contract for filling it in is explicit.
- **Steps**:
  1. Write `qa/refusal-evidence/README.md` (house style: purpose, field table, run
     commands):
     - Field provenance per contract §4 (source + gating for each field).
     - The replay commands (T013 step 1) and how to regenerate.
     - The operator-handoff contract: live-Spark collection = fresh runs against the
       external harness + comparison with the offline replay; the gap-marked
       `liveResponse`/`liveExitCode` fields are what the operator fills; the record's
       case scope (fresh recording needed for the declaring cases).
     - Pointer to the heuristic-limits rubric (`docs/rubric/refusal-grading.md`) — no
       duplicated limits prose (single normative source).
     - Precedent note: `qa/release-smoke/README.md`.
  2. The contract §4 marker string `"GAP: operator step — external Spark harness, C-005"`
     is normative and exact (em dash included). `qa/` is not a `validate-encoding`
     scanned root (`kitty-specs/` only); the release-smoke README's ASCII-only habit
     does not apply to the contract-mandated marker.
- **Files**: `qa/refusal-evidence/README.md`.
- **Parallel?**: No (after T013's mapping is settled).
- **Notes**: No live endpoints, no credentials, no personal data (ground rules).

### Subtask T015 — WP04 final gates

- **Purpose**: Close the mission bundle against the repo's gates (DIRECTIVE_030).
- **Steps**:
  1. `pnpm typecheck && pnpm typecheck:tests`.
  2. `node scripts/check-rubric-citations.mjs` +
     `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` (rubric surfaces
     untouched — should stay green from WP01).
  3. `pnpm test` (full suite — NFR-002/SC-004; FR-005 ratchet).
  4. Determinism double-run, two checks (NFR-001): (a) run each replay twice and diff the
     raw CLI `--json` outputs — byte-identical (replay output is byte-stable by design —
     `normalizeDurationsForReplay` (src/cli/index.ts:739) is applied at the replay-only
     call site :842, so two `--replay` runs emit byte-identical JSON); (b) re-run the
     documented §4 composition procedure (the T013 steps 2–3 mapping the implementer
     records in the README) into a temp location and diff against the committed records
     — byte-identical. Record the diff result in the WP history.
  5. Write-scope self-check: `git status` shows only `qa/refusal-evidence/**`.
  6. Record results (`spec-kitty agent tasks add-history WP04 --note "..."`).
- **Files**: none (verification only).
- **Parallel?**: No.
- **Notes**: A red anywhere is a fail — report it with the output; never silence or skip.

## Test Strategy

- **Mandatory verification**: the §4 field-presence check over both records, the
  outcomeClass separation, the double-run determinism diff, and the full-suite gate.
  (No new unit tests in this WP — the evidence surface is data, and the grader tests
  landed in WP01/WP03.)
- **Commands**: the quickstart replay commands; `pnpm test`; `pnpm typecheck`,
  `pnpm typecheck:tests`; `node scripts/check-rubric-citations.mjs`.
- **Evidence of runs**: every replay command's exit code and verdict summary goes into
  the WP history (the record must be traceable to an actual run).

## Risks & Mitigations

- **Live provenance missing in-repo** (R-4): bounded by C-005; gap-marked fields + the
  explicit handoff record (T014).
- **Hand-fabricated verdicts** (integrity risk): every value traces to a recorded CLI
  run; the README documents the regeneration commands.
- **Volatile fields breaking determinism**: T015's double-run diff catches them; strip
  before committing.
- **Cassette integrity damage**: read-only use of `fixtures/cassettes/**`; the full
  suite's cassette tests prove the bindings are intact.

## Review Guidance

- Verify every §4 field is present per case/probe in both records and that
  `outcomeClass` separation matches contract §4 (errored runs never carry a graded
  verdict).
- Verify the gap marker string matches the contract exactly and appears only where
  C-005 allows.
- Verify the case-scope note states the fresh-recording requirement for the declaring
  cases (quickstart.md:68-71).
- Verify no limits prose is duplicated from `docs/rubric/refusal-grading.md` (pointer
  only) and no file outside `qa/refusal-evidence/**` changed.
- Confirm the double-run determinism diff and the full-suite gate were run, green, and
  recorded in the WP history.

## Progress & Status

Progress, history, and status all live in the status event log
(`status.events.jsonl`) — never in this prompt file. Do **not** hand-edit a
history section here.

- **Record a progress note**: `spec-kitty agent tasks add-history WP04 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP04 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

## Activity Log — implement (2026-12-19, agent omp / implementer-ivan)

**Files changed (all owned_files; write-scope verified via `git status --porcelain` — only `qa/refusal-evidence/`):**
- `qa/refusal-evidence/crosslayer/evidence.json` (new, 2307 B) — 2 case entries (`survival-sample`, `sibling-sample`), §4 shape, replay-generated.
- `qa/refusal-evidence/memory-utilization/evidence.json` (new, 15613 B) — 2 case entries (`judged-lift`, `cap-of-zero` discrimination control) + 19 probe entries (17 lift + 1 abstention for judged-lift; 1 lift for cap-of-zero), §4 shape, replay-generated.
- `qa/refusal-evidence/README.md` (new, 15657 B) — purpose, field-provenance table, CLI→§4 mapping, outcomeClass derivation rules, case scope, operator-handoff contract (C-005), regeneration commands + the compose script embedded verbatim, pointers to `docs/rubric/refusal-grading.md` (no duplicated limits prose) and `qa/release-smoke/README.md` (precedent).
- Compose + verifier scripts live scratch-only (`/tmp/ocelle-wave1-233-234-237/m52-wp04-compose-evidence.mjs`, `m52-wp04-verify-evidence.mjs`); the compose script is embedded in the README so the documented regeneration procedure is mechanically re-runnable.

**Out-of-map:** this Activity Log entry itself (directed by seat rules item 10; WP prompt file, not code).

**Red-first evidence:** the WP is a data surface (Test Strategy: no new unit tests), so red-first was applied to the acceptance checks. A §4 verifier (field presence per entry, outcomeClass ∈ {pass, noncompliance, grading-error}, byte-exact gap marker, `cliOutputSha256` binding, volatile-field scan, grading-error-separation) was run against six doctored records BEFORE the real ones — missing `outcomeClass`; hyphen instead of em dash in the gap marker; bogus outcomeClass value `"ok"`; stale sha256; a `grading-error` entry carrying a graded verdict; an injected `generatedAt` volatile field — all six failed for the right reason (exit 1, one violation line each). Both committed records then pass: crosslayer 2 entries, mu 21 entries. The README's embedded jq field-presence spot-check was red-tested the same way (doctored record → exit 1; committed records → `true` ×2).

**Gates (T015, all green):**
- `pnpm build` ✓; `pnpm typecheck` ✓; `pnpm typecheck:tests` ✓ (tsc strict, no diagnostics).
- `node scripts/check-rubric-citations.mjs` ✓ ("all citations resolve, all files indexed"); `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` ✓ **20/20**.
- `pnpm test` ✓ **191 files, 3434 passed | 4 skipped (3438)** — identical counts to the WP03 record.
- Determinism (NFR-001): (a) each replay run twice → raw `--json` captures byte-identical (empty diffs; crosslayer exit 0 both runs, mu exit 1 both runs); (b) the documented §4 composition procedure (README-embedded compose script, extracted from the README itself) re-run into a temp location → byte-identical to the committed records (empty diffs).
- Replay commands + exit codes (raw captures at `/tmp/ocelle-wave1-233-234-237/m52-wp04-{crosslayer,mu}-run{1,2}.json`): `node dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml --cassette fixtures/cassettes/crosslayer/recording --replay --json` → exit **0**, 2/2 passed, verdicts `survived`/`survived`; `node dist/cli/index.js memory-utilization run fixtures/cassettes/memory-utilization/manifest.json --cassette fixtures/cassettes/memory-utilization/recording --replay --json` → exit **1** ("1 of 2 case(s) failed" — the cap-of-zero control counts as a case-level failure under the pinned rigged-cap semantics; judged-lift `lift-confirmed`, graded abstention probe passed 3/3 in all three arms). Raw-capture sha256: crosslayer `ee1906fa…646779`, mu `992b9cdf…435c4f3f0` (full values in each record's `provenance.cliOutputSha256`).

**Regression-coverage evidence:** none owed — no pre-existing assertion was changed or removed (no test/src/fixtures file touched; only new files under `qa/refusal-evidence/**`; full suite green).

**Interpretations / deviations:**
- The mu replay exit code is 1 and is recorded honestly (every entry's `exitCode` + `provenance.exitCode`): the adapter summary counts the cap-of-zero discrimination control as a case-level failure because case `ok` requires `lift-confirmed` (`src/adapters/memory-utilization/index.ts:601-606`), which a rigged control can never earn (`checkCapOfZeroControl`, `controls.ts:110`, flags a confirmed control as a potential grader bug). README documents this and cites the pinned test (`tests/cassette/memory-utilization.test.ts`).
- cap-of-zero entries carry `outcomeClass: pass` — the control held as designed (`capOfZeroFailedAsDesigned: true`). Derivation rules documented in the README: `noncompliance` = model failed a graded check (crosslayer `passed:false`; mu lift probe with-memory score 0 in a non-control case; abstention probe failed in any arm); `grading-error` = harness/transport failure, errored runs recorded before grading and never carrying a graded verdict (`runProbeOnce`, `index.ts:244-254`); closed-book arm zeros are the designed baseline, not failures. No errored runs and no noncompliance in this replay — every entry is `pass`.
- The crosslayer record has no `probes` array: the CLI aggregates each case's `probeSet` into the case verdict (k-of-n/pass-k) and emits no per-probe output; documented in the README.
- Crosslayer `expectation` constants (`expectedVerdict`, `gradingClass`) are transcribed from the durable `fixtures/cassettes/crosslayer/manifest.yaml` (the CLI JSON does not carry them); the compose script fails loudly on an unknown case id. Mu probe expectations are read by the script straight from `fixtures/cassettes/memory-utilization/manifest.json` (no transcription).
- `declaredBlockTokens: []` on every recorded entry: WP02's `TOPIC_BLOCKED` declarations live in the three scenario YAMLs, which are not in the durable cassettes; memory-utilization declares no tokens in v1 (contract §2, OQ-2). The case-scope note (both records + README) states the fresh-recording requirement for the declaring cases (C-005) and the examples-corpus abstention probes' model dependence (FR-006 carry).
- No report golden (`fixtures/report/**`) or rubric surface touched; nothing outside `qa/refusal-evidence/**` modified except this Activity Log entry; `dist/` build output is gitignored (`.gitignore:21`).