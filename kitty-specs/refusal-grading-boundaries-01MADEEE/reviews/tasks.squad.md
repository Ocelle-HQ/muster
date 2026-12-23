# Post-tasks squad record — refusal-grading-boundaries (issue #251)

Point-cut: post-tasks. Target: `tasks.md` + `tasks/WP01…WP05` prompts (plus the `plan.md` /
`quickstart.md` window statements the ledger touched). Verdict: **R6 PASS** — 13/13 FIX rows
applied and independently verified 14/14; one REJ row left alone; nothing above sev3 unresolved;
no operator decision required.

## Roster and rounds

| Round | Seat | Model | Output |
|---|---|---|---|
| R1-T-L1 | decomposition correctness (architect-alphonso fields; applied, not formally activated) | task pool spark/Qwen4-35B-A3B high | `/tmp/rgb-tasks-squad/R1-T-L1.md` — 8 rows; checker probe in `probe/`, scratch restored |
| R1-T-L2 | doctrine sections + implement-phase readiness (planner-priti fields; same note) | same pool | `R1-T-L2.md` — 5 rows |
| R1-T-L3 | traceability + scope fidelity (lexical-larry fields; same note) | same pool | `R1-T-L3.md` — 5 rows |
| R2 | synthesizer: merge + verify + label | same pool | `R2-T-merged.md` — 14 unique rows R2T-01…14; all CONFIRMED; FIX 13 / REJ 1 |
| R4 | fixer: apply the ledger | same pool | row→landing map in its report; validate-workflow clean ×5 |
| R5 | independent verification + fresh sweep | same pool | `R5-T-verified.md` — 14/14 PASS, sweep clean |

Sources reviewed: tasks.md, the five WP prompts, plan.md, spec.md, quickstart.md,
contracts/refusal-grading-boundaries.md, reviews/plan.squad.md, M52's tasks.md + WP01 prompt
(format precedent), `.kittify/charter/activation.yaml`, `src/crosslayer/rule-survival.ts`,
`docs/rubric/refusal-grading.md`, `tests/scripts/check-rubric-citations.test.ts`.

Model routing deviation (per ground rules): all seats ran on the harness task pool, not the
Sonnet/Opus table — same recorded precedent as the spec and plan phases.

## Severity and dispositions

18 lens rows → 14 unique (merge families: the requirement_refs fm↔body divergence incl. the
WP04 C-005 orphan — L1+L2+L3 → R2T-04; the false node-norris Rulings claim — L2+L3 → R2T-01;
L2's two status-command rows kept separate, different fix legs). Unified severity (higher =
worse): sev3 ×3, sev2 ×6, sev1 ×5. No sev5; no DECISION rows. All 13 FIX rows applied by R4 and
re-verified by R5 at the landed locations; R2T-14 (quickstart run/merge order divergence —
disclosed, harmless) REJ, text untouched.

Key adjudications: **node-norris OVERTURNED from source** — it exists and is charter-activated
(`activation.yaml:183`; `spec-kitty agent profile list` shows it); L1's seat-note "absent —
matches Rulings" was a misread; the Rulings line is corrected, `implementer-ivan` kept per the
M52 remap precedent. **Corpus red-first re-interpretation** (quickstart step-1 corpus-RED command
dead-letter under the lane graph; pre-fix-column substitution at `6f5fa41` as red evidence) is a
recorded, contamination-safe deviation from carry-over item 2's literal wording — acknowledged
explicitly (ledger Adj §4; quickstart annotation), not folded away.

## Decision moments

None opened in the tasks phase — the WP slicing follows the R6-verified plan slice preview and
every requirement mapping derives from the plan's IC map (tasks.md Rulings: "no Decision Moment
opened (hard rule)"). The five BD rows stay binding from the spec phase.

## Orchestrator rulings

1. R5's optional editorial suggestions (residual singular "named citation" phrasings at
   WP02/WP03/WP05 and WP05's old `(:22)`-era rubric numbers, outside the ledger's fix scope) are
   recorded here and NOT folded: R5 judged them benign, they change no gate or AC, and WP05
   T019 re-derives every citation anyway.
2. The tolerated encoding-scan state (exit 1, 14 files "Needs Fix"; M52 shipped the identical
   state) is recorded in tasks.md Rulings per R2T-13 — no `--fix` rewrite of merged-precedent
   files.
3. Commit discipline: the tasks-phase commit carries the full plan-phase artifact set (satisfied —
   `ea268142a4` is an ancestor of the branch HEAD).

## Carried to next phase (implement)

Nothing above sev3 unresolved. Binding inputs for the WP loop:

1. WP01 first and alone (R19 bundle: splitter + markers + export + veto + comments, one lane);
   BD-5 guard red evidence must show individual row failures — if a module-load error masks them,
   switch the guard to dynamic `await import(...)` (WP01 T001 Notes).
2. The citation-gate EXPECTED-RED window covers the subset of the 12 shifted citations whose
   ranges cannot absorb the insertions (probe: ≥2 even at minimal shift — `:317` and `:394-399`);
   record the observed stale set verbatim; WP05 must land in the same PR; STOP only for citations
   outside the 12-item shift list (WP04 T017).
3. Corpus labelling stays contract-derived (D-P4); corpus loads via `JSON.parse(readFileSync(...))`
   with the corrected relative paths (WP02 T008).
4. Lane plan: 5 WPs, pairwise-disjoint ownership, merge order WP01 → (WP02 ∥ WP03 ∥ WP05) → WP04,
   ≤4 concurrent (BD-4); operator handoff (Spark env + FR-004 live verification) is a NON-WP
   post-merge follow-up.
5. `requirement_refs` frontmatter now equals the tasks.md body refs for all five WPs — keep them
   in sync if any ref changes later.