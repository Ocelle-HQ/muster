# Pre-merge squad record — crosslayer-record-diagnostic-gap (#232)

Point-cut: pre-merge. Target: integrated diff `bfe3985` (code slice of `f27e4b7..dev`).
R1-R3 report-only; findings routed to a fresh fix dispatch (`7c85160`), no fixes inside the squad.

## Roster

| Seat | Lens | Model | Source |
|---|---|---|---|
| M232Correct | correctness (FR-001..003, plants, dossier consistency) | task agent (spark) | reviewer profile |
| M232Blast | blast radius (consumers, goldens, CI, rubric gates) | task agent (spark) | reviewer profile |
| M232Trace | traceability (matrices, evidence, conventions) | task agent (spark) | reviewer profile |

## Round summary

| Lens | sev1 | sev2 | sev3 |
|---|---|---|---|
| M232Correct | 0 | 0 | 0 |
| M232Blast | 0 | 0 | 0 |
| M232Trace | 0 | 1 (acceptance-matrix placeholders, claim-only evidence) | 2 (issue-matrix placeholders; review-model deviation unrecorded) |

## Fix dispatch (outside the squad)

`7c85160`: acceptance-matrix real FR texts + per-criterion evidence; checklists/wp01-evidence.md
(red signature, three plant reds, suite counts, disposition note); issue-matrix titles +
evidence_ref + rationales; TD-4 recording the spark-pool review deviation.

## Carried to landing

CHANGELOG entry lands with the landing pass (`docs(landing)` convention, #228 precedent).