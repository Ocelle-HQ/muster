# Spec squad record — mission stable-test-gate-01M9DSWT (issue Ocelle-HQ/muster#205)

Post-spec adversarial squad (R1–R6), run 2026-12-09 by the orchestrator (omp).
Target: `kitty-specs/stable-test-gate-01M9DSWT/spec.md` at the pre-errata revision
(commit `0909a6b`, clone `/home/jeroennouws/ocelle-hq/muster-stable-test-gate`,
branch `feat/stable-test-gate`, HEAD `0909a6b` = dev@6ac978a + mission scaffold).
**Result: R6 PASS.** Spec revised in place (errata below); operator decisions OD-002..OD-004
recorded as Decision Moments. Scratch working dir: `/tmp/oc-m37-spec-squad/`
(R1-L1..L4.md, R2-merged.md, R3-a.md, R3-b.md, brief files).

## Roster and model routing (harness reality)

This harness has no Sonnet/Opus dispatch; seats map to agent types as recorded.

| Round | Seat | Agent type / model | Output |
|---|---|---|---|
| R1-L1 | race-closure feasibility (reviewer-renata seat) | scout, spark/Qwen4-35B-A3B:medium | `R1-L1.md` (F1–F9) |
| R1-L2 | traceability & inventory completeness (lexical-larry seat) | scout, spark/Qwen4-35B-A3B:medium | `R1-L2.md` (F1–F8) |
| R1-L3 | blast radius of moving inputs off the repo root (paula-patterns seat) | scout, spark/Qwen4-35B-A3B:medium | `R1-L3.md` (F1–F10) |
| R1-L4 | test engineering & verification cost (architect-alphonso seat) | scout, spark/Qwen4-35B-A3B:medium | `R1-L4.md` (F1–F3) |
| R2 | merge & label, HEAD-verified (synthesizer-sam seat) | reviewer, spark/Qwen4-35B-A3B:high | `R2-merged.md` (20 items; transcript `history://R2Merge`) |
| R3-a | refuter, SEV4–5 + DECISION/REJ set | reviewer, spark/Qwen4-35B-A3B:high | `R3-a.md` (336 lines) |
| R3-b | refuter, SEV≤3 set | reviewer, spark/Qwen4-35B-A3B:high | `R3-b.md` |
| R4 | fixer (spec errata) | orchestrator (phase author) | spec.md revised |
| R5 | verification | orchestrator (anchored + fresh sweep) | results below |
| R6 | gate | orchestrator | **PASS** |

## Round R1 — 4 lenses in parallel

~30 raw findings (L1: 9, L2: 8, L3: 10, L4: 3). Headlines: BD-005/OD-001's premise
factually wrong (invariants `walk()` never called with the repo root; the racing surface is
NI-001's git-enumerated read path); FR-003/SC-001's CLI-level injection not deterministic
(`walk()` synchronous); site 7 (rule-pack) un-migratable without a src seam; sites 1/2/8
migration inverts tested properties (digest-keyed external ids); spec header names the wrong
mission handle.

## Round R2 — merge, dedupe, label (every item re-verified at HEAD)

20 merged items: 1×SEV5, 5×SEV4, 5×SEV3, 7×SEV2, 2×SEV1.
Labels: 3×DECISION (R2-01 site 7, R2-02 BD-005 premise, R2-03 site 8), 16×FIX,
1×REJ (R2-20, negative-sweep corroboration), 0×UNSUPPORTED.

## Round R3 — refuters (default-refuted; survival requires evidence)

**R3-a** (R2-01..06, R2-20): R2-01 SURVIVES (all legs), R2-02 SURVIVES (all legs),
R2-03 SURVIVES (main collapse claim; coverage sub-claim weakened — binding-cli fixture groups
contain no same-basename pairs, but "site 8 is the only direct pairwise test" verified by
sweep), R2-04 WEAKENED (`walk()` is already called directly from `it()` blocks at
`invariants.test.ts:498`/`:515` — an in-file red-first test needs no export seam; fix
direction survives as clarification), R2-05 SURVIVES, R2-06 SURVIVES, R2-20 SURVIVES
(broader independent sweep: no third repo-root race surface; write surfaces under the repo
root = exactly the 11 inventory sites). No new spec-level findings. Evidence note:
`invariants.test.ts:148`'s comment claims helpers "are exported at module scope" while the
file has zero export statements.

**R3-b** (R2-07..19): 11 SURVIVES, 2 WEAKENED, 0 REFUTED, no new findings.
WEAKENED: R2-08 (the implied gap doesn't exist — FR-002's first sentence + SC-002 already
mandate migrating rows 10/11; clarity fix, not contradiction; writer resolve is at `:289`,
outside the cited `:296-300`), R2-15 (premise (a) "tree static during pnpm test" literally
false — staging churn is the mission's premise; the true premises are "citation corpus static +
all runs succeed"; near-miss `manifest.yaml`: staged AND a cited basename, but its citation is
full-path `examples/behave/manifest.yaml:34-45`, so `isPathMatch` never matches a staged
copy). R2-19 verified against the live issue (Mission-brief table, "No open issue covers
this…", Open questions, footer all omitted from the spec's quotes). R2-18 anchor corrections:
`load.ts:53` (not :52), soul-input dual containment `:42-44` (not :37-38).

## Operator decisions (2026-12-09; one multiple-choice ask; Decision Moments recorded)

- **OD-002** (DM `01M9E0HBEJ0RM7P42ZAKTB2NCQ`, resolves R2-01/site 7) — **(a)** keep site 7
  under cwd with stated reason; amend FR-002/SC-002/acceptance wording; no src change.
- **OD-003** (DM `01M9E0HC5TBWS36ZJSBQFWTKEW`, resolves R2-02/BD-005 premise) — **(c)** both:
  keep FR-004 `walk()` tolerance as defense-in-depth AND make NI-001's per-file read
  ENOENT-tolerant (new FR-005). Premise correction, not a relitigation of od-001.
- **OD-004** (DM `01M9E0HCVMXH811J46PT8WT423`, resolves R2-03/site 8) — **(a)** migrate site 8
  and redesign assertions with distinct bytes per input.
- Site 5 (privacy.test.ts local mode): no operator call needed — squad evidence pins KEEP under
  cwd (namespace contrast; `behave` not root-confined); spec records verdict + reason (R2-10).
- Workspace repair during decision recording: the coordination worktree was materialized empty
  at dev@6ac978a (split-brain warning); applied the warning's documented recovery (a) — removed
  `coordination_branch` from meta.json so the primary checkout is authoritative. The coord
  worktree + branch remain in place inert (clean, at origin/dev, no unique commits); revisit at
  finalize-tasks if lanes materialisation expects them.

## Round R4 — errata applied to spec.md (all surviving items)

| Item(s) | Spec change |
|---|---|
| R2-17 | Header handle corrected to `stable-test-gate-01M9DSWT`; revision line added |
| R2-19 | "quoted in full" → "key passages quoted"; acceptance reproduced verbatim in "Done when" |
| R2-01/OD-002 | FR-002 site-7 exception; SC-002 "site 7 only"; Done-when amendment note; row 7 keep-verdict with reason |
| R2-02/OD-003 | BD-005 amended (premise correction + NI-001); OD-001 annotated; new **FR-005** (NI-001 read tolerance + probe-task note) |
| R2-03/OD-004 | Row 8 migrate+redesign verdict; NFR-004 site-8 redesign clause |
| R2-04 (WEAKENED) | FR-004 states the in-file test seam (`:498`/`:515` precedent, no export needed) |
| R2-05 | NFR-004: external-id form, location loss, site-1 redesign |
| R2-06 | NFR-004: site-2 redesign coverage |
| R2-07 | FR-003 mechanism pinned (in-process `vi.mock("node:fs", importOriginal)`; CLI-level rejected; optional `--import` run); SC-001 rephrased to the no-deletion baseline |
| R2-08 (WEAKENED) | Rows 10/11 explicit migrate verdicts; row 9 stub-follows-root note |
| R2-09 | SC-004 reworded: `src/` + confinement mechanism unmodified; test files updated per verdicts |
| R2-10 | Row 5 keep-verdict (namespace contrast); non-sequitur parenthetical replaced; residual race-surface status recorded |
| R2-11 | NFR-002 pins sequential execution, heavy wrapper, machine, and the per-run PR record schema |
| R2-12 | FR-002/SC-002/inventory state the reproducible broadened grep; issue's 10/7 count recorded as not reproduced |
| R2-13 | FR-001: ENOENT-only catch, re-throw others, ENOTDIR/EACCES/ELOOP rationale |
| R2-14 | FR-004 semantics qualified (roots cannot enumerate staging dirs; subset-skip nuance recorded) |
| R2-15 (WEAKENED) | Inventory section: corrected C-004 premises (corpus static + runs succeed, **not** tree static); `:163` residual window + near-miss recorded; optional guard test noted |
| R2-16 | NFR-004 grounded as derived consequence of FR-002 (sites 1/9) |
| R2-18 | FR-002: absolute-path stub requirement (`soul-input.ts:10-16`); loadRulePack symlink sensitivity moot under OD-002 (site 7 not migrated) — carried to plan as conditional risk |
| R2-20 | REJ — no spec change; recorded as sweep corroboration |
| NFR-003 | Scope sentence extended to the NI-001 scan surface; "no `src/` changes" made explicit |

## Round R5 — verification (orchestrator, post-errata)

- Stale-string sweep: `01M9DS5H`, "quoted in full", old SC-004 contradiction, "expected:
  none", "(OD-001 does not gate this)" — all absent. ✓
- Inventory grep reproduced at HEAD: broadened `mkdtemp\(join\((mode|process)` = **11 sites /
  8 files**; literal single-mode pattern = **10 sites / 8 files** — matches the spec text. ✓
- Errata anchors present (OD-002 ×6, OD-003 ×6, OD-004 ×4, FR-005 ×5, three DM ids,
  ENOENT-only, hoisted-flag-gated, external-id form, NFR-002 record schema, no-src clause,
  heavy wrapper). ✓
- Site table: all 11 rows well-formed (5 columns). ✓
- Decisions ledger: 8 entries (bd-001..004, od-001, od-002..004), all `resolved`, correct
  final answers and DM ids. ✓
- Fresh sweep for errata-introduced regressions: FR/NFR/SC/C numbering intact; cross-references
  (FR-005 ↔ row 5 ↔ inventory note; OD-002 ↔ FR-002/SC-002/Done-when; OD-004 ↔ row 8 ↔
  NFR-004) coherent; no dangling references. ✓

## Round R6 — gate

**PASS.** All three DECISION items resolved with the operator (OD-002/003/004) and recorded as
Decision Moments; all surviving FIX items applied as spec errata (R2-04/R2-08/R2-15 applied in
their weakened framing); R2-20 REJ recorded without change; R5 clean.

## Carried to plan

1. **Probe (first technical task):** NI-001's testable seam — the scan runs at module load;
   pin how FR-005's red-first evidence is produced (in-file helper under hoisted-flag-gated
   `vi.mock("node:fs", importOriginal)`; note `:148`'s comment claims module-scope exports the
   file does not have). Record evidence (test run output, versions) in research.md.
2. **Probe:** FR-003's in-process mechanism against the exported `walk()`/`checkRubricCorpus` —
   confirm the `vi.mock` wrapper deletes the fixture subdirectory after the parent listing and
   does not disturb the script's own module graph; confirm the red-first failure reason is
   ENOENT mid-walk.
3. Per-site migration verdicts (spec table rows 1–11) flow into the plan's Implementation
   Concern map with split hints and file ownership.
4. Sites 1/2 assertion redesigns: plan pins the exact new assertions (external-id behavior /
   redaction properties) against real output (NFR-004: verified, not assumed).
5. NFR-002's ten-run record: plan schedules the runs post-implementation and defines the PR
   record generation (operator step at hand-back).
6. Conditional risk (R2-18b): if any future mission migrates site 7, `loadRulePack`'s strict
   `realpath(path) !== path` rejection (`src/core/rule-pack/load.ts:53`) is more
   symlink-sensitive than soul-input's dual containment (`soul-input.ts:42-44`).
7. Optional guard test (R2-15): assert no staging basename matches a citation-candidate shape —
   plan decides whether to include.