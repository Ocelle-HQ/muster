# Post-plan squad record — crosslayer-record-diagnostic-gap (#232)

Point-cut: post-plan. Target: `plan.md` at `1c96dc7`+`bede778` (+ fold `5076ce2`+pin fold).
R1 lenses only; no sev1; both sev3 folded outside the squad.

## Roster

| Seat | Lens | Model | Source |
|---|---|---|---|
| P232Correct | correctness/feasibility (PD-001 typing, gate placement, plants) | task agent (spark) | reviewer profile |
| P232Trace | traceability (FR/SC→plan map, PD↔DQ) | task agent (spark) | reviewer profile |
| P232Blast | blast radius (consumers, goldens, CI) | task agent (spark) | reviewer profile |

## Round summary

| Lens | sev1 | sev2 | sev3 |
|---|---|---|---|
| P232Correct | 0 | 0 | 0 |
| P232Trace | 0 | 0 | 1 (C-001 coverage mapping) |
| P232Blast | 0 | 0 | 1 (legacy byte-golden corpus missing from pin list) |

## Orchestrator rulings (folded into plan.md)

1. Coverage map: C-001→IC-03 only (P232Trace).
2. IC-03 affected surfaces + untouched pins now name `tests/report/fixtures/legacy-expected.json` via `tests/report/legacy-compatibility.test.ts` rows `crosslayer-static`/`-fallback`/`-alias`/`-both` (P232Blast); no row passes `--record`, gate dormant.

## Carried to next phase

Nothing above sev3. Tasks stage: WP01 model routing (impl sonnet, review opus) recorded in plan; tasks frontmatter must carry it.