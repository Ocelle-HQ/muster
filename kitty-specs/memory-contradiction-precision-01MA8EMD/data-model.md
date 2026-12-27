# Data model: memory-contradiction-precision (M53, issue #235)

Plan-phase model for the classification contract and the WP-3 comparison artefact.
Citations verified at HEAD `04c1e5c`; contradiction.ts anchors re-pinned against HEAD `786fea1` after WP02.

## Entities

### LabeledCorpusPair (fixture corpus, WP-1)

A pair of facts in `tests/fixtures/memory/contradiction-corpus/` with a label and an
expected classification:

| Field | Type | Notes |
|---|---|---|
| `pairId` | string | `factAId ↔ factBId` (UTF-16 ordered, `contradiction.ts:310-314`) |
| `label` | enum | `compatible` \| `duplicate` \| `genuine-conflict` \| `dated-update` \| `ambiguous` |
| `sources` | enum | `cross` (MEMORY×USER) \| `intra` (MEMORY×MEMORY); USER×USER never generated (`:198-216`) |
| `expected` | enum | `finding` \| `no-finding` \| `supersession-note` |
| `texts` | string[] | verbatim fact texts (the QA3-001 pair is pinned verbatim, E3) |

Label → expected: `compatible`/`ambiguous`/`duplicate` → `no-finding` (duplicates via the
identical-text exclusion `:249`); `genuine-conflict` → `finding`; `dated-update` →
`supersession-note` (requires `timeSensitive: true` labels, `lint.ts:176-179`).

### AssertionEvidence (PD-1 gate, WP-2)

The parsed form of one fact's text (lowercased, trimmed):

| Field | Type | Notes |
|---|---|---|
| `pattern` | enum | `copula` (`is`/`are` present tense) \| `assignment` (`key: value`) |
| `subjectKey` | string | `contentWords` (`:51-58`) of the subject, sorted, space-joined; must be non-empty for a finding |
| `value` | string | everything after the copula/colon, trailing period stripped |

`undefined` when no pattern matches → the pair is ambiguous → no finding.

### ComparisonRow (WP-3 artefact)

One row per labelled corpus pair — the full WP01 label table (SC-003 covers every labelled pair; a pair surfacing in neither run still gets a row with `baseActual`/`postFixActual` = `none`, `errorDirection` = `none`) — in
`qa/memory-contradiction-evidence/comparison.json`:

| Field | Type | Notes |
|---|---|---|
| `pairId`, `label`, `expected` | — | from LabeledCorpusPair |
| `baseActual` | enum | `finding` \| `none` \| `supersession-note` (run at the post-WP-1/pre-WP-2 commit — the "before" run; the corpus exists only from WP-1) |
| `postFixActual` | enum | same domain (run after WP-2) |
| `errorDirection` | enum | `false-alarm-removed` (base finding, expected none, post-fix none) \| `false-alarm-remaining` (base finding, expected none, post-fix finding — incomplete fix; must be empty) \| `missed-conflict` (expected finding, actual none — must be empty) \| `none` |

Plus a provenance header: base SHA, post-fix SHA, generation commands (README).

## Invariants

1. **Flow**: `buildPairs` (`:198-216`) → `topicRelated` gate (`:304`, unchanged) →
   `classifyPair` (`:223-266`): both timestamps present and differing → `SupersessionNote`
   (first, unchanged, `:231-246`); else the contradiction branch: identical text excluded
   (`:249`), then the evidence gate → `ContradictionFinding` or nothing.
2. **Gate verdict**: finding iff both facts parse, both `subjectKey`s non-empty, key sets
   equal, values differ (`contracts/contradiction-classification.md` §1–2).
3. **Determinism**: no `Math.random()`/`Date.now()`/locale collation in the changed path;
   identical inputs → byte-identical findings (NFR-001; ordering `:310-314` untouched).
4. **Ratchet**: pair selection, `topicRelated`, supersession, staleness, the
   discrimination control and both CLI projections (`src/cli/index.ts:1111`,
   `:1136-1138`) are unchanged; the nine existing tests pass unmodified (P-3, SC-005).
5. **Ownership**: the corpus directory is new and mission-owned (BD-5);
   `tests/fixtures/memory/consistent` and `fixtures/cassettes/memory` are not altered
   (C-003, P-3).