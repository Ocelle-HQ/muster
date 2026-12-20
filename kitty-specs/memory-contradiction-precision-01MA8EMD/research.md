# Research: memory-contradiction-precision (M53, issue #235)

**Date**: 2026-12-20 | **Base**: `dev` @ `04c1e5c` (code base `f27e4b7`; spec base
`6e97eac` fold noted in spec.md) | **Spec evidence**: E1–E9 in `spec.md` (re-verified on
this clone; not duplicated here).

## Mission source

Ocelle-HQ/muster issue #235 (programme #204, wave 2): QA3-001 reported compatible facts
flagged as contradictory after sharing one content word. The issue directs: inspect the
pair classification before choosing a fix; record the actual failing pair in the
regression test; WPs = characterise / refine / measure + rubric; OQ-15 (sufficient
conflict evidence) carried to plan; scope = memory static contradiction lint only.

## Plan-phase probes (executed 2026-12-20; scratch files, not committed)

Toolchain: `pnpm exec tsx` (tsx 4.22.4) on Node 22.22.2, importing the shipped
`FactParser`/`ContradictionLinter` directly. The evidence gate was simulated as a pure
post-filter over the base findings (same effect as inserting it in `classifyPair`, which
the P-3 ID check confirms).

- **P-1 — QA3-001 reproduction** (= spec E3): MEMORY "The backup region is Dublin." /
  "The deploy owner is Mira." + USER "The backup owner is Mira." (no timestamps) → the
  base linter emits 2 findings (`memory-b-0 ↔ user-u-0` sharing "backup",
  `memory-b-1 ↔ user-u-0` sharing "owner"); nothing actually conflicts.
- **P-2 — gate feasibility (scratch corpus)**: the copula/assignment gate drops both
  QA3-001-shaped pairs (keys {backup, region} vs {backup, owner} differ; {deploy, owner}
  vs {backup, owner} differ) and keeps the genuine "preferred contact method is
  email/phone" pair (keys equal, values differ). Lesson: a dated pair whose manifest
  labels are empty gets **no** timestamp (P-4) and falls to the text path.
- **P-3 — shipped-fixture validation**: with the gate applied, `contradictory` keeps
  both base findings with exactly the pinned IDs (`memory-contact-method-0 ↔
  memory-contact-method-1` intra; `memory-contact-method-0 ↔ user-contact-method-0`
  cross); `consistent` 0→0; `stale` 0→0. All nine tests in
  `tests/unit/memory/contradiction.test.ts` stay green (the supersession pair never
  reaches the gate; the discrimination-control disjoint keywords are not topic-related).
- **P-4 — timeSensitive gating**: `FactParser` parses inline ISO dates only for facts
  labelled `timeSensitive: true` (`src/adapters/memory/lint.ts:176-179`; the
  `contradictory` manifest labels `memory-project-status-0/1` accordingly). Consequence
  for WP-1: the corpus must label its dated facts time-sensitive or the supersession
  path never fires.
- **P-5 — designed-corpus enumeration** (`tests/fixtures/memory/contradiction-corpus/`,
  per PD-2): 13 facts across 8 section instances (5 MEMORY + 3 USER). Base run: **18 contradiction findings + 1
  supersession note**; duplicate-text pairs excluded at `contradiction.ts:170` (never
  surface). Under the gate: **3 kept** — `memory-contact-method-0 ↔
  memory-contact-method-1` (intra, copula), `memory-contact-method-0 ↔
  user-contact-method-0` (cross, copula), `memory-project-lead-0 ↔ memory-project-lead-1`
  (intra, assignment "Project lead: Mira./Jonas."); **15 dropped** (the 2 QA3-001 pairs +
  13 cross-talk compatible/ambiguous pairs); supersession
  `memory-project-status-0 → memory-project-status-1` unchanged. Missed conflicts:
  **zero** (all genuine pairs flagged at base and post-fix).
  Counts are plan-time probe outputs; at implementation the corpus texts are
  authoritative (PD-2) and these counts are re-derived over the corpus as built.

## OQ-15 alternatives analysis

- **Evidence gate (chosen, PD-1)**: subject/property/value extraction with copula +
  assignment patterns; deterministic, offline, exactly the issue's "incompatible
  assertions about a common subject and property"; validated by P-2/P-3/P-5.
- **Global shared-word threshold (≥2)**: rejected — the issue forbids adopting a global
  threshold without regression evidence and directs checking short genuine conflicts
  first; a ≥2 threshold breaks single-word-property conflicts ("The deadline is X." vs
  "The deadline is Y." share only "deadline") and does not address the classification
  gap (E2).
- **Negation/polarity detection**: rejected — broader scope, non-deterministic risk;
  value inequality already separates "is not available" from "is available".
- **Embedding/semantic similarity**: rejected — violates NFR-001 (offline, byte-stable)
  and the issue scope (no live inference).

## SC-002 conditional analysis

Spec SC-002 is a pure ratchet (squad ruling 1). Its conditional — a currently-missed
genuine-conflict class to keep SC-002 non-trivial — has no satisfiable member: the base
emits a finding for **every** topic-related, non-supersession, differing-text pair (E2),
so no in-gate genuine conflict is missed; the only miss class (pairs failing
`topicRelated`) is pinned as correct non-findings by the discrimination control (E4 test
6, memory-adapter FR-009), and the evidence gate only narrows. SC-002 therefore stays a
ratchet by design; the precision non-vacuity lives in SC-001. Recorded as a plan ruling
(plan.md Rulings).

## Plan-phase appendix

- **Supply chain**: no dependency add/upgrade/removal → DIRECTIVE_051 checklist not
  triggered (recorded per "silence is not compliance").
- **Probe hygiene**: scratch probe files (`.scratch/`) were used for P-1…P-5 only and
  are removed before the plan commit; nothing probe-derived is committed except the
  recorded outputs above.
- **Carried observations** (not fixed in this mission, per BD-4): RUBRIC_CITATION URL
  host `garrison-hq/muster` vs origin `Ocelle-HQ/muster`; `docs/rubric/recorded-gaps.md`
  RG-006 closes-when names `docs/rubric/*.md` while OQ-16 chose the BRIEF.md surface.