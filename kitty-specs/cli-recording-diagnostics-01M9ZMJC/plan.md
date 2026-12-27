# Implementation Plan: CLI recording diagnostics

**Branch**: `feat/cli-recording-diagnostics` | **Date**: 2026-12-16 | **Spec**: `kitty-specs/cli-recording-diagnostics-01M9ZMJC/spec.md`
**Input**: Mission specification from `kitty-specs/cli-recording-diagnostics-01M9ZMJC/spec.md` (post-spec squad R6 PASS; BD-001…BD-004 bound; errata E-1…E-13 applied; R5 anchored rows 13/13 VERIFIED)

## Summary

Issue #228 (programme #204, wave 2 — target before v2.0.0, must not gate draft PR #203): three reproduced P3 CLI diagnostic defects. QA-001/X1 — `run --config <missing-absolute-path>` reduces the path to `[absolute path]`, so the operator cannot tell which input failed. QA-002/X2 — finding-policy read/parse errors omit the offending input entirely (no option name, no file label). QA-003/X3 — `--cassette <dir> --record` silently records nothing on static-only manifests; for the memory family it is worse than silent: a zero-case `--record` under the behavioral gate WRITES an index-only `_suite-index.json` with exit 0 (the BD-004 defect being fixed). Approach: four FRs as narrow per-seam fixes — (FR-001) bypass the `portableDiagnosticText` absolute-path fold on the run-action stderr line only (`repo-run.ts:204-205`), naming the given path verbatim; (FR-002) label missing/invalid policy inputs at the `loadFindingPolicy` seam with option name + safe identifier (relative verbatim, else basename); (FR-003) one shared no-eligible-cases stderr diagnostic at the five command seams (heartbeat, skills, memory, sop, crosslayer), gated `opts.record === true` never `--replay`, exit code = the static verdict (BD-003), plus the BD-004 empty-recorded publish-skip in `MemoryCassette.finish` mirroring `skill-heartbeat-cassette.ts:353`; (FR-004) help/docs/CHANGELOG guidance. #210 privacy, #211 integrity and #212 overwrite protection (K1–K3) and the wave-1 conventions (E-2) are preserved verbatim.

## Technical Context

**Language/Version**: TypeScript ^6.0.3 (strict, `tsc`), Node ≥22.12.0 (`engines`), ESM (`"type": "module"`)
**Primary Dependencies**: none added — runtime deps unchanged (`ajv` ^8.17.1, `commander` ^15.1.0, `yaml` ^2.9.1); supply-chain check N/A (see Pins)
**Storage**: N/A; fixture corpus `tests/report/fixtures/legacy-expected.json` (crosslayer no-endpoint-fallback pins `:158`/`:163` untouched, E-4)
**Testing**: vitest ^5.1.2 offline suite (`pnpm test`, no network); red-first evidence per defect (current wrong/absent string captured first, then the fixed one); `pnpm typecheck` + `pnpm typecheck:tests` gates
**Target Platform**: CLI (node), fully offline
**Project Type**: single package (pnpm workspace root)
**Performance Goals**: N/A — diagnostics/wording changes only; no hot-path change
**Constraints**: offline suite green (NFR-001/SC-005); no new test contacts an endpoint (NFR-002); report privacy preserved (NFR-003/C-001); no finding-policy decision changes (C-002); no new recording surfaces / cassette-format changes (C-003); `forceDiscipline`/`forceDescription` never reworded (C-004); exit behaviour changes only as FR-003 (C-005); wave-2 merge order (BD-002: wave 1 resolves on dev first; never gates PR #203); inherited wave-1 conventions (E-2: stderr `muster: ` prefix `index.ts:3506` + `repo-run.ts:82/:194/:205`; uniform exit codes `index.ts:11-14` + handler `:3505-3510`; stdout artifact-only `index.ts:16-18`)
**Scale/Scope**: 4 FRs; 6 src files + 5 doc surfaces + CHANGELOG + 5 test files; 5 command seams; 3 test files with deliberate pin updates (E-6)

## Charter Check

*Gates (AGENTS.md hard rules + repo checks):*

- No `src/core/` file imports `src/adapters/` (AGENTS.md:71): the mission edits `src/cli/**`, tests and docs only; `core/report/finding-policy.ts` and `core/behavioral/manifest.ts` stay read-only (core parsers remain filename-free, FR-002). ✓
- No secrets (AGENTS.md:73): credential handling untouched; the new diagnostics quote operator-given paths and option names only; cassette content guards (`containsForbidden`/`containsSecret`) unchanged (K3). ✓
- One logical change per commit (AGENTS.md:75): the four FRs commit separately; BD-004 skip + command diagnostic ride the FR-003 change. ✓
- Build/test gates: `pnpm build` (tsc strict) + `pnpm test` offline green on the mission branch (NFR-001/SC-005). ✓

No violations → Complexity Tracking not filled.

## Project Structure

### Source Code (repository root)

```
src/cli/
├── repo-run.ts                  # IC-01: run-action catch :204-205 (fold bypass); safeDiagnostic :31-35 UNCHANGED
├── report/policy-options.ts     # IC-02: loadFindingPolicy seam :167-171 / :184-185 labelled
├── memory-cassette.ts           # IC-03: finish guard region :547-548 (BD-004 skip) + recorded-presence accessor; IC-04 region; IC-05: --record help :30
├── skill-heartbeat-cassette.ts  # IC-05: --record help :28 (no code change; :353 precedent read-only)
├── sop-crosslayer-cassette.ts   # IC-04: public tape-presence accessors (no-enrollment shape, NF-3)
└── index.ts                     # IC-04: shared message helper + five command seams (memory :1062-1104, crosslayer :1636-1646,
                                 #        heartbeat :1698-1740, skills :2365-2425, sop :2582-2605); IC-05: behave help :2994-3004

tests/
├── repo/run.test.ts                    # IC-01: new absolute+relative missing-config tests (sibling pins :335/:262-269 untouched)
├── report/finding-policy-cli.test.ts   # IC-02: new option-label tests (missing/invalid, separately and together)
└── cassette/memory.test.ts             # IC-03/IC-04: new no-write test + :144-151 update
    cassette/heartbeat.test.ts          # IC-04: :195 record-side update (:194 replay equality stays)
    cassette/crosslayer.test.ts         # IC-04: :107-117 extended for the diagnostic

docs/                                   # IC-05: five guidance surfaces
├── guides/skills-heartbeat-cassettes.md:17
├── memory-cassettes.md:17/:21
├── sop-crosslayer-cassettes.md:17-21   (PLURAL filename)
├── guides/cassette-format.md:13/:95-98/:194-205/:295
└── guides/cassette-migration.md:37
CHANGELOG.md                            # IC-05: new entry under ## Unreleased (:11)
```

**Structure Decision**: single-package layout unchanged; edits confined to the files above. Read-only anchors: `src/cli/repo-inputs.ts:12-14/:24-29/:37-48`, `src/cli/repo-config.ts:58-62`, `src/cli/cassette-publication.ts:4/:8/:11/:18-25`, `src/cli/report/privacy.ts:52/:99-114`, `src/cli/report/static.ts:700-707/:709-722`, `src/core/report/finding-policy.ts:84-101/:147-163`, `src/core/cassette/digest.ts:29/:46-47`, `src/core/cassette/errors.ts:51-60`, `src/core/behavioral/manifest.ts:525`, `src/adapters/a2a/behavioral-manifest.ts:1114`, `src/adapters/memory-utilization/index.ts:640-642`, `src/adapters/heartbeat/index.ts:554-557`.

## Implementation Concern Map

> Concerns are not WPs; `/spec-kitty.tasks` translates them. Every changed region below is owned by exactly one WP (Work Packages + shared-region protocol).

### IC-01 — run-config diagnostic line (FR-001, SC-001, C-001, NFR-003)

- **Purpose**: `run --config <missing>` names the given path verbatim on the operational stderr line for absolute AND relative forms; exit 2 and the report-redaction model unchanged.
- **Relevant requirements**: FR-001; DQ-1 resolved (a) + E-5 mechanism — BYPASS the `portableDiagnosticText` fold on that one line, do NOT extend `locate` (#210 precedent: `cli-output-accuracy-01M9PG3J/plan.md:83` "the redactor is NOT extended"; `R2-merged.md:15-22`; `R3-refuted.md:11`).
- **Affected surfaces**: `src/cli/repo-run.ts` — run-action catch `:204-205` (emit with `reportTextRedactor([])` + control-char strip only — KEEP the redactor, drop only the `portableDiagnosticText` fold; the redactor is the narrowest change consistent with C-001/NFR-003 and is only conditionally active when the seven env identities `privacy.ts:52-60` (`:55-57`) are set); `safeDiagnostic` `:31-35` stays byte-identical for the other four sites `:82`/`:113`/`:128`/`:194` (C-001); `repo-inputs.ts:12-14` emitter + `repo-config.ts:61` display arg read-only; `tests/repo/run.test.ts` additive (absolute + relative missing config → stderr names the path, exit 2, reports stay redacted; new tests clear all seven redactor env vars — inline `vi.stubEnv` per var per the in-file pattern at `run.test.ts:344-347` (the `offline()` idiom at `heartbeat.test.ts:50-57` clears only four of the seven) — so the verbatim-path stderr assertions are deterministic); `tests/repo/config.test.ts:36-37` relative pin green without edit.
- **Sequencing/depends-on**: none (independent of IC-02…IC-06).
- **Risks**: the bypass must not touch the shared `safeDiagnostic` — sibling declared-input pin `run.test.ts:262-269` (→ `:205` catch, `:82` emission fold) and byte pin `:335` stay green; report surfaces (`static.ts:700-707`/`:709-722`, `privacy.ts:52`/`:99-114`) untouched (K3/C-001/NFR-003). No test pins the absolute-path fold today (D1) → fixable without corpus migration.

### IC-02 — finding-policy input labelling (FR-002, SC-002, C-002, NFR-003)

- **Purpose**: missing or invalid `--baseline`/`--waivers` inputs name the responsible option and a safe input identifier on stderr; exit 2; machine-readable stdout stays parseable. (`--write-baseline` is OUT of FR-002 scope: the existence loop `policy-options.ts:167` covers `[baselinePath, waiverPath]` only — write-baseline is optional (`:161`/`:186`, `optional=true` → missing is silent), combination-guard `:150-151` untouched.)
- **Relevant requirements**: FR-002; DQ-2 resolved — relative path quoted verbatim (survives the fold), otherwise basename, prefixed with the option name; labelling ONLY at the `loadFindingPolicy` seam; core parsers stay filename-free; `decideFindingPolicy` entry-index wording (`policy-options.ts:273-277`) as-is.
- **Affected surfaces**: `src/cli/report/policy-options.ts` — anonymous throw `:167-171` (throw `:169`) + the two parse calls `:184-185`; SIBLINGS EXCLUDED (E-3): repo-layer passive throw `repo-run.ts:150` (beforePolicy closure `:147-153`; the throw byte-pinning `tests/repo/run.test.ts:335` flows `repo-run.ts:150` → per-layer catch `:156-157` → `collectLayer` error-plan throw `:79` → emission `repo-run.ts:82` via `safeDiagnostic`, NOT through `policyError`), CLI passive-layer throw `index.ts:380`, `verifyPassiveRoute` throws `policy-options.ts:45/:48/:52/:59`, `policyRouteError` `:299-301` — the last three through `policyError` `index.ts:376-377/:384` (`tests/repo/dispatch.test.ts:133` flows dispatchRepoLayer → runCli → `:384`, verified), all untouched; `src/core/report/finding-policy.ts:84-101`/`:147-163` read-only; `tests/report/finding-policy-cli.test.ts` additive (missing and invalid baseline/waivers inputs, separately and together).
- **Sequencing/depends-on**: none.
- **Risks**: the label must survive `locate=()=>undefined` (`policyError` folds absolute paths → a verbatim absolute `--baseline` path would regress to `[absolute path]`; hence relative-verbatim/basename); stdout discipline `index.ts:16-18` — diagnostics stderr-only.

### IC-03 — memory-family empty-recorded publish-skip (FR-003/BD-004, C-003, K1/K2)

- **Purpose**: `MemoryCassette.finish` returns silently when nothing was recorded — mirroring `skill-heartbeat-cassette.ts:353` (`if (this.recorded.size === 0) return;`) — so a zero-case memory-family `--record` writes nothing. Today it publishes an index-only `_suite-index.json`, exit 0 (the defect being fixed, E-1), reachable only under the behavioral gate: non-repo + `--behavioral` + `--cassette` + `--record` (gate resolution `index.ts:1053`, construction `:1071-1074` with `ids=[]` tolerated; NF-1 precondition wording binds). Without `--behavioral` the memory run is a true silent no-op (IC-04 proxy covers it).
- **Relevant requirements**: FR-003 (memory family), BD-004 (DM `01M9ZT9RR9Y2D76WFYCD4PKSV0`, option a), C-003 (authorised diagnostic behaviour change INSIDE the existing `finish` surface — not a new recording surface), C-005.
- **Affected surfaces**: `src/cli/memory-cassette.ts` — `finish` `:547`, guard region `:547-548` (empty-recorded skip beside the existing early return); tape family delegates here (`sop-crosslayer-cassette.ts:7/:20/:70/:116` — read-only); digest stamping loop (`:553`), `containsSecret` (`:557`), `publish` (`:407`)/`publishEntry` (`:289`), `assertCassetteTargets` untouched (K1/K2); `tests/cassette/memory.test.ts` new test (zero-case record → no cassette written).
- **Sequencing/depends-on**: within WP03, lands with IC-04 (same change); self-contained otherwise.
- **Risks**: the skip must fire only on empty-recorded (never under `--replay`, never on a normal recorded run — mirror `:353` exactly); the verdict/exit path is unchanged (the skip returns before any publish).

### IC-04 — record-gate command-seam diagnostic (FR-003/BD-003/DQ-3, SC-003, C-005)

- **Purpose**: one actionable stderr diagnostic explaining that no exchanges were recorded whenever an explicit record request finds no eligible cases; exit code = the static verdict's (BD-003); never creates, truncates or replaces a cassette, with or without `--force`.
- **Relevant requirements**: FR-003; DQ-3 resolved (post-run proxy for heartbeat/skills + finish-level skip and command diagnostic for memory + tape delegation for sop/crosslayer; shared message helper); gate condition `opts.record === true` — never `--replay` (idiom `index.ts:755/:758`; E-4/NF-6); NF-3 no-enrollment clause; E-6 pin list; E-8 exclusions with reasons.
- **Affected surfaces**: `src/cli/index.ts` — shared message helper (module-level; `io.errLine`, `muster: ` prefix) + five seams: heartbeat post-run proxy `:1714`/`:1734` region (`opts.record === true && cassette === undefined` — session never constructed on a static-only manifest, `adapters/heartbeat/index.ts:554-557`), memory `:1089` region (proxy + constructed-but-empty via IC-03 accessor), skills `:2365-2367`/`:2422` (proxy), sop `:2582-2587`/`:2601` (tape presence), crosslayer `:1636-1646` (tape presence); `src/cli/sop-crosslayer-cassette.ts` — public tape-presence accessors on `SopCassette`/`CrossLayerCassette` (tape built only at enrollment — `:31-36` `if (plans.length)`, `:80` `!cases.length` early return; without enrollment `this.tape?.finish` is a no-op and BD-004's skip is never reached, NF-3); `src/cli/memory-cassette.ts` — public recorded-presence accessor for the memory seam. EXCLUDED with reasons (E-8), no code: behave (loader rejects empty case lists before any cassette gate — `core/behavioral/manifest.ts:525`, a2a variant `adapters/a2a/behavioral-manifest.ts:1114`, `doBehaveRun` throw `index.ts:870-874`, publish block `:988-997` unreachable) and memory-utilization (adapter throw `adapters/memory-utilization/index.ts:640-642` fires before finish `index.ts:1442`; the exclusion is safe only because of that throw). Untouched: crosslayer no-endpoint fallback `index.ts:1581-1584` + corpus pins `legacy-expected.json:158/:163` (E-4). Tests: `tests/cassette/heartbeat.test.ts:184-199` record side only (`:195` updates; `:194` replay equality stays), `tests/cassette/memory.test.ts:144-151` (breaks under record-side detection — update), `tests/cassette/crosslayer.test.ts:107-117` (REAL crosslayer no-eligible pin — extend); unchanged: `tests/cassette/skills.test.ts:223-234`, `tests/cassette/crosslayer.test.ts:82-83` (replay-vs-no-flag equality, E-6). New additive tests (R3 ruling): `tests/cassette/skills.test.ts` + `tests/cassette/sop.test.ts` gain zero-eligible `it(...)` blocks (WP03-owned; no other WP owns them; the unchanged pins above stay green). Skills zero-eligible needs no endpoint — guard `index.ts:2367` `opts.cassette && selected.length` skips construction → exit 0 + stderr diagnostic + empty directory. The sop test is DISTINCT from crosslayer's (per-seam emission: sop constructs `:2582` `opts.cassette || opts.runs !== undefined`, finish `:2601` `if (!report.cutProbes)`) and needs a fixture([])-style enroll-zero manifest (`sop.test.ts:13-20`; `fixture(ks,refs)` always yields judge-probe rules for non-empty ks).
- **Sequencing/depends-on**: IC-03 (same WP; the memory-family diagnostic + skip land together); independent of IC-01/IC-02.
- **Risks**: gate must be `opts.record === true` and never `--replay` (E-4); the diagnostic must not change the exit code (C-005) or stdout (stream discipline); the no-enrollment shape is reachable on sop/crosslayer where `tape` is undefined (NF-3) — accessors cover it; the NF-1 behavioral-gate precondition wording binds in tests/docs.

### IC-05 — help/docs/CHANGELOG guidance (FR-004, SC-004, C-004)

- **Purpose**: CLI help, docs and CHANGELOG explain the chosen no-eligible-cases behaviour; #212/#211 surfaces and strings untouched.
- **Relevant requirements**: FR-004; C-004 — `forceDiscipline` (`cassette-publication.ts:11`, R2-12-pinned) never reworded; `forceDescription` (`:8`) stays the single help source; pin `tests/unit/cli.test.ts:1486-1505` (R2-12 + F-06/SC-003 help pins) green without edit.
- **Affected surfaces**: `--record` option descriptions — `src/cli/skill-heartbeat-cassette.ts:28`, `src/cli/memory-cassette.ts:30`, behave `src/cli/index.ts:2994-3004`; docs — `docs/guides/skills-heartbeat-cassettes.md:17`, `docs/memory-cassettes.md:17/:21`, `docs/sop-crosslayer-cassettes.md:17-21` (PLURAL filename), `docs/guides/cassette-format.md:13/:95-98/:194-205/:295`, `docs/guides/cassette-migration.md:37`; `CHANGELOG.md` — new entry under the EMPTY `## Unreleased` (`:11`; `:13` is `## 2.0.0`) — there are no current Unreleased bullets; `:77-98` (released 2.0.0 `### Added`) and `:189-198` (released 1.3.0 `### Added`) are style precedent only.
- **Sequencing/depends-on**: after WP03 (documents the chosen behaviour + the final diagnostic wording); independent of IC-01/IC-02.
- **Risks**: help edits ADD guidance — no forking or rewording of `forceDescription`/`forceDiscipline` (C-004); `cli.test.ts:1486-1505` must stay green.

### IC-06 — preservation invariants (K1/K2/K3, NFR-001/002/003, C-001…C-005) — cross-cutting verification concern, no code of its own

- **Purpose**: the #210/#211/#212 + wave-1-convention invariants survive every WP.
- **Relevant requirements**: NFR-001/002/003; C-001…C-005; K1–K3; E-2 conventions.
- **Affected surfaces** (verification, read-only): `cassette-publication.ts:8/:11/:18-25` (K1); digest stamping `skill-heartbeat-cassette.ts:356-358` + `memory-cassette.ts` finish loop, `computeExchangeDigest` `core/cassette/digest.ts:29`, `verifyExchangeDigest` `:46-47` → `CassetteIntegrityError` `errors.ts:51-60` → top-level `index.ts:3505` (K2); `reportTextRedactor` `privacy.ts:52`, `scrubProjection` `privacy.ts:99-114`, `portableStaticProjection` `static.ts:709-722` (K3); conventions `index.ts:11-18`/`:3505-3510` (E-2); corpus pins `legacy-expected.json:158/:163`; full offline suite (`pnpm test`).
- **Sequencing/depends-on**: gates every WP merge; final `pnpm test` + `pnpm typecheck` + `pnpm typecheck:tests` at the mission gate (SC-005).
- **Risks**: any pin break beyond the E-6 list is a stop condition — re-open before proceeding.

## Work Packages

| WP | Title (one line) | owned_files | depends |
|---|---|---|---|
| WP01 | Config diagnostics: name the given config path on the run-action stderr line, absolute + relative (FR-001) | `src/cli/repo-run.ts`; `tests/repo/run.test.ts` | — |
| WP02 | Policy diagnostics: label missing/invalid `--baseline`/`--waivers` inputs at the `loadFindingPolicy` seam (FR-002) | `src/cli/report/policy-options.ts`; `tests/report/finding-policy-cli.test.ts` | — |
| WP03 | Record gate: BD-004 publish-skip + five-seam no-eligible diagnostic + E-6 pin updates (FR-003) | `src/cli/memory-cassette.ts` (IC-03/04 regions); `src/cli/sop-crosslayer-cassette.ts`; `src/cli/index.ts` (IC-04 regions + helper); `tests/cassette/memory.test.ts`; `tests/cassette/heartbeat.test.ts`; `tests/cassette/crosslayer.test.ts`; `tests/cassette/skills.test.ts`; `tests/cassette/sop.test.ts` | IC-03 → IC-04 (internal); independent of WP01/WP02 |
| WP04 | Guidance: `--record` help texts, five doc surfaces, CHANGELOG entry (FR-004) | `src/cli/skill-heartbeat-cassette.ts`; `src/cli/memory-cassette.ts` (`:30` region only); `src/cli/index.ts` (`:2994-3004` region only); `docs/guides/skills-heartbeat-cassettes.md`; `docs/memory-cassettes.md`; `docs/sop-crosslayer-cassettes.md`; `docs/guides/cassette-format.md`; `docs/guides/cassette-migration.md`; `CHANGELOG.md` | WP03 (wording + behaviour must land first) |

**Shared-region protocol** (the only multi-editor files, split by disjoint region — region protocol per the #210 plan precedent):

| File | Owner WP | Allowed edit |
|---|---|---|
| `src/cli/index.ts` | WP03 | IC-04 regions only: memory `:1062-1104`, crosslayer `:1636-1646`, heartbeat `:1698-1740`, skills `:2365-2425`, sop `:2582-2605` + module-level message helper |
| `src/cli/index.ts` | WP04 | behave `--record` help `:2994-3004` only (additive guidance) |
| `src/cli/memory-cassette.ts` | WP03 | `finish` guard region `:547-548` + recorded-presence accessor |
| `src/cli/memory-cassette.ts` | WP04 | `--record` option description `:30` only |

**Requirement coverage**: FR-001→WP01/IC-01; FR-002→WP02/IC-02; FR-003→WP03/IC-03+IC-04; FR-004→WP04/IC-05; NFR-001→IC-06 (all WPs gated); NFR-002→WP03/IC-04 + IC-06; NFR-003→IC-01/IC-02 + IC-06; C-001→IC-01; C-002→IC-02; C-003→IC-03; C-004→IC-05; C-005→IC-04; SC-001→WP01; SC-002→WP02; SC-003→WP03; SC-004→WP04; SC-005→IC-06 mission gate.

## Carried to plan (spec errata + squad findings)

Spec errata run E-1…E-13 (the assignment's E-1…E-15 range is conservative — E-14/E-15 do not exist in the spec errata); R5 squad findings NF-1…NF-7; carried squad items from `reviews/spec.squad.md` "Carried to next phase".

| Item | Disposition in this plan |
|---|---|
| BD-001…BD-004 | Bound — not relitigated; BD-004 → IC-03/WP03 |
| DQ-1 (FR-001 policy) | Resolved by spec (a): verbatim given path; fold bypass at `repo-run.ts:204-205` only (IC-01) |
| DQ-2 (FR-002 identifier) | Resolved by spec: seam labelling; relative verbatim, else basename + option name (IC-02) |
| DQ-3 (FR-003 seam/exit) | Resolved by spec: post-run proxy + finish skip + command diagnostic; exit = static verdict (IC-03/IC-04) |
| E-1 (BD-004) | IC-03: empty-recorded publish-skip in `MemoryCassette.finish` (`:547-548`, precedent `skill-heartbeat-cassette.ts:353`); the index-only publish is the defect being fixed |
| E-2 (conventions + merge order) | Technical Context constraints + Pins (BD-002: wave 1 on dev first; merges before v2.0.0; never gates PR #203) |
| E-3 (sibling exclusion) | IC-02: siblings untouched — incl. repo-layer passive throw `repo-run.ts:150` (the `run.test.ts:335` path: emitted at `repo-run.ts:82`, not `policyError`); pins `run.test.ts:335` + `dispatch.test.ts:133` green |
| E-4 (gate + fallback) | IC-04: `opts.record === true` only, never `--replay`; crosslayer fallback `:1581-1584` + corpus `:158/:163` untouched |
| E-5 (five-site enumeration) | IC-01: bypass at `:205` only; `safeDiagnostic` sites `:82/:113/:128/:194` keep the #210 fold (C-001) |
| E-6 (silence-pin list) | IC-04: `heartbeat.test.ts:195` record-side update; `memory.test.ts:144-151` update; `crosslayer.test.ts:107-117` extend; `skills.test.ts:223-234` + `crosslayer.test.ts:82-83` unchanged |
| E-7 (doc surfaces) | IC-05/WP04: five docs + CHANGELOG entry under `## Unreleased` |
| E-8 (exclusions) | IC-04: behave + memory-utilization EXCLUDED with reasons; heartbeat detection described as post-run proxy (`:1714/:1734`), not a CLI gate |
| E-9 (QA-001 scope) | IC-01: run-action catch `:204-205` only; display arg `repo-config.ts:61` |
| E-10 (privacy.ts) | IC-06: `reportTextRedactor` `privacy.ts:52` preserved (E-10: `.js` only in ESM import specifiers) |
| E-11 (spans/gate) | IC-04: gate `:1053`/`:1063`, construction `:1071-1074`, `ids=[]` tolerated; no `static.ts` drift (sub-item (d) dropped) |
| E-12 (cosmetic) | Spec-only; no plan action |
| E-13 (MU exclusion rationale) | IC-04: exclusion safe only because of the adapter throw `adapters/memory-utilization/index.ts:640-642` (before finish `:1442`) |
| NF-1 (behavioral-gate precondition, sev3) | IC-03/IC-04: precondition wording binds (index-only publish reachable only non-repo + `--behavioral` + `--cassette` + `--record`; without `--behavioral` a true silent no-op) |
| NF-2 (cross-mission cite prefixes, sev4) | This plan uses repo-local cite paths throughout |
| NF-3 (no-enrollment tape shape, sev4) | IC-04: tape-presence accessors + command-seam clause (`SopCassette` `:31-36`; `CrossLayerCassette.enroll` `:80`) |
| NF-4…NF-6 (cosmetic, sev5) | Applied in spec (R4'); no plan action |
| NF-7 (observation) | No action (R5 obs) |
| Squad carried: BD-004 publish-skip; gate `opts.record === true`; five-site exclusion list with reasons; behavioral-gate precondition; no-enrollment command-seam clause | Honoured: IC-03; IC-04 (gate); IC-01 (four excluded `safeDiagnostic` sites with reasons) + IC-04 (excluded commands with reasons); IC-03 (NF-1); IC-04 (NF-3) |

## Red-first evidence plan

Commands run offline (`pnpm build` first; `node dist/cli/index.js …`, or `pnpm dev` = tsx). Current output captured BEFORE the fix; tests written to fail on it; then the fix; then green.

1. **QA-001 (WP01)** — `node dist/cli/index.js run --config /tmp/definitely-missing/muster.yaml` → today: `muster: Repository input "[absolute path]" is missing or inaccessible.` exit 2 (D1). Red test (`tests/repo/run.test.ts`): expects stderr to contain the verbatim absolute path → fails pre-fix (`[absolute path]` present). Relative form `run --config nested/missing.yaml` already names the path (`config.test.ts:36-37` pin stays green); report-redaction confirmation: sibling fold pins `run.test.ts:262-269` green + K3 surfaces code-untouched (IC-06).
2. **QA-002 (WP02)** — `node dist/cli/index.js heartbeat run <checklist> --baseline /tmp/definitely-missing.json` → today: `muster: Finding policy input must be an existing regular file.` (anonymous, D2). Red tests (`tests/report/finding-policy-cli.test.ts`): stderr names `--baseline` + safe identifier; missing and invalid baseline/waivers inputs separately and together; stdout parseable; exit 2. Invalid-parse variants today: `Invalid baseline JSON.` / `YAML parse failed.` (anonymous) → labelled post-fix. Sibling pins `run.test.ts:335`/`dispatch.test.ts:133` stay green.
3. **QA-003/BD-004 (WP03)** — (a) memory index-only publish: memory run with `--behavioral --cassette <dir> --record` against a zero-recorded manifest (non-repo) → today `_suite-index.json` is created, exit 0, no warning. Red test: expects NO cassette directory + the diagnostic → fails pre-fix. (b) static-only silence (heartbeat/skills/sop/crosslayer): `--record` on static-only manifests → today no diagnostic; red-first = the three E-6 pins break/extend exactly as listed (`heartbeat.test.ts:195`, `memory.test.ts:144-151`, `crosslayer.test.ts:107-117`) — they are red/updated in the same change.
4. **Green gate (all)** — `pnpm test` (full offline suite, NFR-001/SC-005) + `pnpm typecheck` + `pnpm typecheck:tests`; untouched-pin set green: `config.test.ts:36-37`, `run.test.ts:335`, `dispatch.test.ts:133`, `cli.test.ts:1486-1505`, `skills.test.ts:223-234`, `crosslayer.test.ts:82-83`, `legacy-expected.json` corpus gate.

Failure signatures: WP01 `expect(stderr).toContain("<abs path>")` red while stderr holds `"[absolute path]"`; WP02 `expect(stderr).toContain("--baseline")` red on the anonymous message; WP03 `existsSync(.../_suite-index.json)` true pre-fix where the test expects false, and `toEqual(unchanged)` equality pins red once the stderr diagnostic line lands; WP04 evidence = `--record` help text shows the guidance, `cli.test.ts:1486-1505` green.

## Pins

- **Base**: mission branch `feat/cli-recording-diagnostics` @ `6b88557` (issue filed against `main@3fa6e51`; every spec citation re-verified on the branch; plan-time re-verification 2026-12-16 found no drift).
- **Wave order (BD-002/E-2)**: wave 1 (#226 memory-recall-grading, #227 tool-selection-abstention) resolves on dev first; this mission merges after wave 1, before the v2.0.0 tag, and never gates draft PR #203. Follow-ups #210/#212 preserved; #211 integrity preserved; independent of #226/#227.
- **Toolchain**: node ≥22.12.0; pnpm 10.27.0 (`packageManager`); TypeScript ^6.0.3; vitest ^5.1.2; commander ^15.1.0; yaml ^2.9.1; ajv ^8.17.1 — all unchanged.
- **Dependencies**: none added → no supply-chain check required.
- **Untouched pins (verification only)**: `tests/repo/config.test.ts:36-37`, `tests/repo/run.test.ts:335` (+ `:262-269`), `tests/repo/dispatch.test.ts:133`, `tests/unit/cli.test.ts:1486-1505`, `tests/cassette/skills.test.ts:223-234`, `tests/cassette/crosslayer.test.ts:82-83`, `tests/report/fixtures/legacy-expected.json:158/:163`, `cassette-publication.ts:8/:11`, `skill-heartbeat-cassette.ts:353`.

## Research & risks

**Research**: all discovery questions are bound by the spec (DQ-1/DQ-2/DQ-3 resolved with recommendations; BD-003/BD-004 operator decisions, DM `01M9ZT9RR9Y2D76WFYCD4PKSV0`). No open operator escalation; no Phase-0 probe needed — every mechanism is anchor-verified (R5 13/13 VERIFIED + plan-time re-verification of all cited anchors on 2026-12-16), and the risky mechanics (fold bypass, tape-presence accessor, post-run proxy) are region-local changes guarded by green pins.

**Risks**:

1. **Pin-update coupling (E-6)** — three test files break under the record-side diagnostic; they update in the same WP03 change (spec-bound). Any break beyond the E-6 list is a stop condition (IC-06).
2. **Wave-1 rebase drift** — #226/#227 merge on dev first (BD-002); line cites may shift. Anchors are code regions (function names + quoted strings), not line numbers; re-verify anchors at implement time.
3. **Same-file multi-editor** — `index.ts` (WP03/WP04) and `memory-cassette.ts` (WP03/WP04) split by the shared-region protocol above; WP04 lands after WP03.
4. **Exit-code regression (C-005)** — the diagnostic emits after the verdict is computed; return paths unchanged; tests pin exit per scenario (BD-003).
5. **Help-pin regression (C-004)** — `cli.test.ts:1486-1505` (R2-12 + F-06/SC-003) must stay green; help edits are additive guidance only.
6. **Gate-idiom drift** — `opts.record === true` only, never `--replay` (E-4); the `--cassette`-with-neither-flag validation (`index.ts:755/:758`, behave `:761`) stays untouched.

**Contradictions found at plan time (flagged, not fixed)**: none material. Two minor notes: (a) spec D3 says `SopCassette`/`CrossLayerCassette` "are constructed whenever `--cassette` is given" — the code also constructs `SopCassette` with `--runs` alone (`index.ts:2582`: `opts.cassette || opts.runs !== undefined`); the diagnostic gate (`opts.record === true`) is unaffected. (b) E-7 cites `CHANGELOG.md:77-98/:189-198` as "sections" — both sit inside released notes (2.0.0 `### Added` / 1.3.0 `### Added`); `## Unreleased` (`:11`) is EMPTY and takes the new entry, the cited regions serving as style/precedent only.