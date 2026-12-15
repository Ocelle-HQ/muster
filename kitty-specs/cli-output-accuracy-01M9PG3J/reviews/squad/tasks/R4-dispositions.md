# R4 — fixer dispositions — M42 post-tasks squad

Phase author (orchestrator) applied every surviving FIX from R2-merged.md (16 entries; R3 verdicts:
15 STAND incl. severity adjustments, 1 REFUTED (R2-09), 0 label-changes) to `tasks.md` +
`tasks/WP01…WP06` on `feat/cli-output-accuracy` (base `5b44a0e`).

## Applied (14 fixes)

| Entry | Sev (R3) | Fix applied |
|---|---|---|
| R2-01 | sev4 | Parity-window recorded allowance: tasks.md merge-order rule (branch intentionally parity-red between WP04/WP05 merges and WP06; rows `:135-142` WP04, `:347/:357` WP05) + WP04 T019 / WP05 T024 allowance clauses |
| R2-02 | sev3 | tasks.md red-first enumeration adds "WP02 quoted path"; WP06 plant resolved: expected parity failure captured at T025 (no exemption class) |
| R2-03 | sev4 | tasks.md pre-step intro qualified: P2's stop escalates to operator; P1's stop binds the hand-edit path per plan.md:140-141 |
| R2-04 | sev3 | One-line C-003/C-004 hard rule added to WP03 + WP04 (strict carry; optional label upgraded per R3-A's class note) |
| R2-05 | sev2 | `issue-matrix.md` → `issue-matrix.json` (coordination worktree); all placeholder rows get a verdict, not just #210 |
| R2-06 | sev2 | "Each WP is one lane" → "Lanes are as computed in `lanes.json` (lane-a serially runs WP01→WP04→WP05)" |
| R2-08 | sev3 | Citations qualified: `tests/adapters/memory-utilization/controls.test.ts:66-80` (WP04), `src/cli/report/static.ts:700-707` (WP02) |
| R2-10 | sev3 | T007 reworded: keep read keyed on `root` + `basename(full)`; error carries the given path (display-path argument or re-emit at `:61`); emitter text unchanged |
| R2-11 | sev2 | WP01 T002 scope note: refresh `loadManifest` doc comment `:250-253` |
| R2-12 | sev2 | WP03 T012 verify list adds `tests/integration/memory/memory-suite.test.ts:390-400` (read-only) |
| R2-13 | sev2 | BD ids added: WP04 refs +BD-002/BD-003/BD-004; WP05 refs +BD-003/BD-005; WP06 refs +BD-003 + hard-rule line |
| R2-14 | sev2 | WP05 skills clause bound: appends end-of-line after `skippedSuffix` (`cli/index.ts:2436-2438`), consistent with a2a |
| R2-15 | sev3 | tasks.md P1 restored to plan scope: + new attribution/held-control wording, + confirm parity + revision-gate behavior |
| R2-16 | sev2 | WP06 T026 pointer: regeneration scratch checkout follows the P1 probe recipe in research.md § Phase 0 probes |

## Decisions

- **R2-07 (DECISION)**: WP04→WP01 edge KEPT (strictly safer than the plan's silence; already
  encoded in lanes.json lane-a). The optional one-line plan IC-04 note is DEFERRED — the plan is
  R6-PASS and untouched by this round; recorded here as the binder's disposition.

## Refuted / no action

- **R2-09 (REFUTED, R3-B)**: WP02 hard rule already scopes "stays as-is" to the emitter's
  `failure()` message text; R3-B's sev1 wording preference not applied (no defect).

## Deferred (plan touches)

- R2-08's plan-IC-04 bare cite + R2-07's optional plan note: both deferred to the next plan touch
  (plan is post-R6; not touched this round).

## Do-not-propagate honored

R2-09's drop-ownership option not adopted; WP04→WP01 edge not dropped; BD/plan-resolved decisions
not relitigated; R1 clean-areas sections not promoted.