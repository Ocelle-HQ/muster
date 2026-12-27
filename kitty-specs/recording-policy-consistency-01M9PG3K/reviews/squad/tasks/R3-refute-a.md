# R3-refute-a — refutation round A (rows R2-01, R2-02, R2-12)

Repo: ~/ocelle-hq/muster-recording-policy-consistency, branch feat/recording-policy-consistency.
Pre-fix state 8aed416 re-opened via `git show`; post-fix state f78c073 = HEAD (read-only round; working
tree's ~200 dirty migration entries ignored). Mission dir: kitty-specs/recording-policy-consistency-01M9PG3K.

## R2-01 — P1's gating attribution narrower than the plan's (sev4, FIX) — **SURVIVES**

Anchors re-opened at 8aed416 (all CONFIRMED):
- tasks.md:26 `- **P1 (gate order, gates WP03's mechanism)**` ✓; :31-32 stop condition "…before WP03
  dispatch" ✓; :22-23 probes run "**before any lane dispatch**" ✓; :108 "Dependencies: none (P1
  pre-step gates WP03's consumption)" ✓.
- plan.md:143 `**P1 (IC-02/IC-03, gate order)**` ✓ — the plan attributes P1 to IC-02 (WP01) AND
  IC-03 (WP03); tasks.md attributed it to WP03 only, in the label, the stop condition, and the WP01
  dependency line. The defect (a real cross-artifact inconsistency, three sites) was present at
  8aed416.
- WP01:48-51 plain-Error `assertCassetteTargets` ✓ (the deliverable the stop condition remediates).

Fix check at f78c073: P1 re-labelled "gates WP01+WP03" ✓; stop condition "before WP01/WP03 dispatch" ✓;
WP01 dependency line updated to "gates WP01+WP03" ✓ (the ledger fix named the first two; the third was
a necessary consistency follow-on and was done). Matches the ledger's fix text exactly. Survives.

## R2-02 — NFR-003 dispositioned in no task artifact (sev4, FIX) — **SURVIVES**

Anchors re-opened at 8aed416 (all CONFIRMED):
- spec.md:61 NFR-003 row ✓; plan.md:19 constraint "credential *source* unchanged (NFR-003/codebase
  NFR-005)" ✓; plan.md:27 Charter Check "the repo's secret-shape test stays green" ✓.
- grep `NFR-003|NFR-005` over tasks.md + tasks/*.md at 8aed416 → **zero hits** (re-run this round;
  grep exit 1) ✓ — the ID was dropped between spec and tasks.
- tasks.md:81-82 byte-unchanged-surface block (NFR-001 only) ✓.

Fix check at f78c073: WP02 hard-rule line "Credential source unchanged (NFR-003): the warning names
the unset env var, never its value; the repo's secret-shape test stays green" ✓ (WP02 hard rules);
tasks.md byte-unchanged bullet extended with the same clause ✓. Both fix sites applied, text matches
the ledger. Extra check: the "secret-shape test" the fix pins is real — tests/unit/invariants.test.ts:524
("secret-shaped content at (location only)") ✓, so the fix does not pin a phantom test. Survives.

## R2-12 — shared-file regions prose-enforced only; scopecheck.py file-level (sev2, DECISION) — **SURVIVES**

Finding soundness — anchors re-opened (all CONFIRMED):
- ~/.agents/skills/ocelle-implement/scripts/scopecheck.py: whole-path `fnmatch` over `owned_files` +
  `OC_ALLOW` globs (allow-list at :9, match at :11-12; the ledger's ":8" is an off-by-one on a 15-line
  file — substance correct, not a refutation ground) ✓. No region support of any kind ✓.
- WP02 owned_files includes src/cli/index.ts (:29) and tests/cassette/crosslayer.test.ts (:30) ✓;
  WP03 owned_files includes both (:32, :38) ✓ — either lane may stage any region of either file.
- tasks.md:74-77 strict WP02-before-WP03 ordering ✓ (the clobbering guard the finding relies on).

Recorded-resolution faithfulness (the assignment's second question) — the applied text at tasks.md
(new paragraph after the region table, f78c073):
- Records the ledger's **accept branch** (reviewer-level enforcement), not the alternative
  (protocol strengthening): "Region enforcement is reviewer-level … the reviewer brief diffs the two
  shared files against this table — any edit outside the declared region = reject" ✓ — matches the
  Decision-to-record's quoted reviewer-brief sentence.
- Honesty clause honored: "`scopecheck.py` is file-level only (no mechanical region support)" ✓ —
  the decision's "do not pretend otherwise" is carried verbatim in substance.
- Ordering guard restated ✓. The decision's parenthetical (F1/F2-class rationale) is explanatory,
  not part of the decision to record; its absence is not a faithfulness gap.
- The decision said "add to the reviewer brief"; the reviewer brief lives in the external
  ocelle-implement skill (shared across missions, not this repo's artifact) — recording the rule in
  tasks.md, where the region table and orchestration rules live, is the faithful in-repo expression
  of the decision. No deviation.
Survives.

## New findings (sweep of the touched files at f78c073: tasks.md, tasks/WP02, tasks/WP03, issue-matrix.md)

### N-1 (sev2, FIND) — the sanctioned "separate `it` block" placement for the keyless-warning test
### contradicts the region pin + reject-outside-region rule as applied
- Anchors (f78c073): tasks.md region-table row pins WP02's crosslayer.test.ts region at `:85-96`
  ("contract flip (`:88`) + keyless-warning test"); the new enforcement paragraph says "any edit
  outside the declared region = reject"; tasks.md T003 and WP02 (hard rules + T003, three sites)
  sanction the warning test as "a separate `it` block — fresh root per beforeEach, churn-free" with
  no placement pin. A separate it block placed outside `:85-96` is a sanctioned edit that the
  region rule rejects literally. The ledger's R2-04 fix introduced the option without extending the
  region; the applied combination inherited the contradiction.
- Impact: enforcement self-consistency only — natural placement ("natural home is the `:85-96`
  sequence") stays inside the region, so the bite requires the alternative reading; but the region
  protocol is the enforcement mechanism R2-12 just made reviewer-level, and a reviewer applying it
  literally could reject a fix-compliant edit (or stall the implementer). Same class as R2-13
  (sev2): stale/ambiguous region text weakening the enforcement mechanism.
- Fix: one sentence — either pin the warning-test it block inside the declared region, or extend the
  region-table row's File cell to the new it-block name (content-keyed, per the drift note).
- Ids: tasks.md region table + T003; WP02/T003; IC-01; R2-04, R2-12.

Below-threshold notes (not filed, sev1 or cosmetic): (a) "split per the R2-01 pattern" in WP03's
hard-break list reuses the ledger's own fix wording, where "R2-01" denotes the plan-era post-plan
squad's split pattern — ambiguous against this ledger's R2-01 (P1 gating), pre-existing in the
ledger text, applied faithfully; (b) issue-matrix.md lacks a trailing newline (cosmetic);
(c) issue-matrix.md's "M44 ≈ :887-969" is an approximation of the table's `:887-889` + doBehaveRun
region (marked ≈, not a defect); (d) issue-matrix.md's "FR-037 of the spec-kitty-mission-review skill
Gate-4" citation verified real (skill SKILL.md:578 "Gate 4: Issue matrix (FR-037)").

## Summary

R2-01 SURVIVES; R2-02 SURVIVES; R2-12 SURVIVES (finding sound; recorded resolution faithful to the
ledger's Decision-to-record). 1 new finding: N-1 (sev2) — region-pin vs separate-it-block tension
introduced by the applied R2-03/R2-04 fix combination. No refutations among my rows.