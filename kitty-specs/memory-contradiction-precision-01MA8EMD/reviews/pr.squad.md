# Pre-merge squad record — memory-contradiction-precision (#235)

Point-cut: pre-merge. Target: integrated diff `6e97eac..dev` (bad345c corpus+suite,
7bfc1f2 gate, ae6fb66 artefact+BRIEF+CHANGELOG; fixes 02f7303 + 21a391d + citation re-pin).
R1-R3 report-only; findings routed to a fix dispatch, then re-verified anchored.

## Roster

| Seat | Lens | Model | Source |
|---|---|---|---|
| P235Correct | correctness (gate semantics, corpus honesty, BRIEF vs contract) | task agent (spark) | reviewer profile |
| P235Blast | blast radius (consumers, determinism, CI, #203 exposure) | task agent (spark) | reviewer profile |
| P235Trace | traceability (matrices, conventions, provenance chain) | task agent (spark) | reviewer profile |

## Round summary

| Lens | sev1 | sev2 | sev3 |
|---|---|---|---|
| P235Correct | 0 | 0 | 1 (stale contradiction.ts anchors in the contract + test comment) |
| P235Blast | 0 | 0 | 2 (CHANGELOG/#203 hunk overlap at landing; stale base-pinned contract/data-model citations) |
| P235Trace | 0 | 1 (issue-matrix #235 row never moved past in-mission) | 2 (generic per-FR evidence + undefined R235Rev; dangling FR-010 comment) |

## Fix dispatch (outside the squad)

`02f7303` issue-matrix terminal verdict; `21a391d` per-FR acceptance evidence, FR-010 +
sort-anchor + `:170` comment re-pins, contract/data-model anchors re-pinned at HEAD;
`data-model.md:62` cli projection `:1108` → `:1111`. CHANGELOG/#203 overlap resolved by
rebasing the mission branch onto origin/dev (clean; #235 entry newest-first above #236).

## Carried to landing

None. Merge on operator authorization.