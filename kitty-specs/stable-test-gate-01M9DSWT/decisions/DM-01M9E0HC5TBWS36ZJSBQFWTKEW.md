# Decision Moment `01M9E0HC5TBWS36ZJSBQFWTKEW`

- **Mission:** `stable-test-gate-01M9DSWT`
- **Origin flow:** `specify`
- **Slot key:** `od-003`
- **Input key:** `od-003`
- **Status:** `resolved`
- **Created:** `2026-12-09T18:20:03.130168+00:00`
- **Resolved:** `2026-12-09T18:20:05.275767+00:00`
- **Resolved by:** `MOES-Media`
- **Opened by:** `omp-orchestrator`
- **Other answer:** `false`

## Question

BD-005/OD-001 premise factually wrong: invariants walk() is never called with the repo root (fixed subtrees only), so it cannot race the staging temp dirs. The surface that actually races is NI-001's git-enumerated read path (git ls-files lists untracked temp prefixes; unguarded readFileSync at invariants.test.ts:320 crashes module load on mid-scan vanishing). Corrected question: extend vanished-directory tolerance to NI-001? Squad R2-02 (SEV4), refutation-verified R3-a. Premise correction, not relitigation of od-001.

## Options

- a: keep FR-004 walk() tolerance as defense-in-depth (wording corrected); record NI-001 residual as accepted
- b: re-scope tolerance to NI-001 read loop; drop walk() tolerance
- c: both - keep FR-004 and add NI-001 per-file read ENOENT tolerance

## Final answer

c: both - keep FR-004 walk() tolerance as defense-in-depth AND make NI-001 per-file read ENOENT-tolerant

## Rationale

Closes the race surface that actually races (NI-001) while keeping the harmless defense-in-depth tolerance; BD-005 wording corrected to record the premise fix.

## Change log

- `2026-12-09T18:20:03.130168+00:00` — opened
- `2026-12-09T18:20:05.275767+00:00` — resolved (final_answer="c: both - keep FR-004 walk() tolerance as defense-in-depth AND make NI-001 per-file read ENOENT-tolerant")
