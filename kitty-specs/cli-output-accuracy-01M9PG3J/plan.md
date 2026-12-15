# Implementation Plan: CLI output accuracy

**Branch**: `feat/cli-output-accuracy` | **Date**: 2026-12-13 | **Spec**: `kitty-specs/cli-output-accuracy-01M9PG3J/spec.md`
**Input**: Mission specification from `kitty-specs/cli-output-accuracy-01M9PG3J/spec.md` (post-spec squad R6 PASS; BD-001…BD-005 bound)

## Summary

Five reproduced CLI output defects (issue #210, wave 2 of programme #204): (D1) `cts run <missing>` reports a manifest read failure as an Appendix F.1 validation violation; (D2) `run --config <missing>` names the config by basename only; (D3) the behavioral replay success summary counts static cases only ("all 0 case(s) passed" while probes ran); (D4) `memory-utilization` without a reachable endpoint converges on a model-refusal hypothesis (baseline-invalid / all-refuse); (D5) discrimination controls report as product passes in the human summary (skills + a2a). Approach: per-concern fixes with exact string decisions bound here, typed error seams where the spec binds them (DQ-1, BD-004), and one shared legacy-corpus regeneration (BD-003) applied on top of M40 #217's wording (C-005). No new dependencies. No cassette-format change (C-003). FR-009/NFR-003 behavior unchanged (BD-002 option (b)).

## Technical Context

**Language/Version**: TypeScript (strict, `tsc`), Node 22 (v22.22.2 observed)
**Primary Dependencies**: none added — supply-chain check N/A (see `research.md` pins)
**Storage**: N/A; shared fixture corpus `tests/report/fixtures/legacy-expected.json` + `tests/report/legacy-matrix.json`
**Testing**: vitest offline suite (`pnpm test`); red-first evidence per defect (current wrong string captured first, then fixed); `tests/report/legacy-compatibility.test.ts` gates byte parity + `productRevision === matrix.revision` + 76-case count
**Target Platform**: CLI (node), fully offline
**Project Type**: single package (pnpm workspace root)
**Performance Goals**: N/A — wording/attribution changes
**Constraints**: offline suite green (NFR-004); static-only memory output byte-identical (NFR-001); report-JSON measurements unchanged (NFR-002); no FR-009 design change (C-001); M40 region of `src/cli/index.ts` out of scope (C-005)
**Scale/Scope**: 5 defects; `src/core/cts/`, `src/cli/`, `src/adapters/memory/`, `src/adapters/memory-utilization/`, `src/core/behavioral/client.ts`, corpus, docs

## Charter Check

*Gates (AGENTS.md hard rules + repo checks):*

- No `src/core/` file imports `src/adapters/`: the typed manifest error (IC-01) lives in `src/core/cts/` core-local; the `ExecutionError` wrap stays in `src/cli/` (ExecutionError is CLI-only, `cli/index.ts:224-225`). ✓
- No secrets: credential handling untouched; the D4 fix reads no new env. ✓
- One logical change per commit: corpus regeneration (IC-06) is its own commit after the code commits. ✓
- Build/test gates: `pnpm build` (tsc strict) + `pnpm test` offline green on the mission branch (SC-006/NFR-004). ✓

No violations → Complexity Tracking not filled.

## Project Structure

### Source Code (repository root)

```
src/
├── core/
│   ├── cts/manifest.ts            # IC-01: read/parse catch → typed error (was violations)
│   └── behavioral/client.ts       # IC-04: typed connection-class error (BD-004)
├── cli/
│   ├── index.ts                   # IC-01 doCtsRun :638-643; IC-04 :1342-1352/:1427-1446; IC-05 :1949-1965/:2219-2228/:2434-2446
│   ├── repo-config.ts             # IC-02: :58-62 basename split
│   └── repo-inputs.ts             # IC-02: failure() emitter :12-28
└── adapters/
    ├── memory/index.ts            # IC-03: runBehavioralCases :336-346, buildSummary :372-384, counts :491-493
    └── memory-utilization/
        ├── index.ts               # IC-04: error flattening :204-207 (FR-009 counting :217-220 unchanged)
        └── controls.ts            # IC-04: evaluateAllRefuseGuard :68-82 reason reword

tests/
├── unit/cli.test.ts               # IC-01 pin :392-397 (update)
├── report/binding-static-sources.test.ts  # IC-01 union pin :64-66 (update)
├── report/legacy-compatibility.test.ts    # IC-06 gate
├── report/fixtures/legacy-expected.json   # IC-06 rows :135-142, :347/:357
├── legacy-matrix.json (tests/report/)     # IC-06 revision bump
└── cassette/memory*.test.ts, skills/cli.test.ts, a2a/*  # IC-03/IC-05 pins

docs/guides/                       # IC-05: one new page (control-summary semantics)
```

**Structure Decision**: single-package layout unchanged; edits confined to the files above.

## Implementation Concern Map

> Concerns are not WPs; `/spec-kitty.tasks` translates them.

### IC-01 — cts manifest read/parse error (FR-001, SC-001)

- **Purpose**: a manifest read/parse failure prints one line in the `<adapter> manifest read/parse error:` convention instead of an F.1 validation violation; genuine validation violations keep the F.1 wrapper.
- **Relevant requirements**: FR-001; pins `tests/unit/cli.test.ts:392-397`, `tests/report/binding-static-sources.test.ts:64-66`; `tests/cts/suite.test.ts:31-37` needs no branch (collection-time guard).
- **Affected surfaces**: `src/core/cts/manifest.ts` (read catch `:259-264`, parse catch `:267-272` → typed `ManifestReadError`/`ManifestParseError` instead of `Violation[]`), `src/cli/index.ts` `doCtsRun` `:638-643` (catch → `ExecutionError("cts manifest read/parse error: …")`), the two pin test files (deliberate updates).
- **Sequencing/depends-on**: none (independent of IC-02…IC-06).
- **Risks**: DQ-1 resolved here — mechanism **(a) typed core error + CLI wrap** (lens recommendation; the union has no discriminant — `manifest.ts:63-67,254,259-276`; `:69-71` is the `violation()` factory). Exact lines: read failure `cts manifest read/parse error: cannot read cts manifest "<path>": <reason>`; parse failure `cts manifest read/parse error: manifest is not valid YAML: <reason>` — reason carries the typed error's message verbatim (convention precedents `cli/index.ts:1020/:1311/:2291/:2665`). The `isManifestError` union pin (`:64-65`) + snapshot (`:66`) and the `unit/cli.test.ts:396` substring pin are updated deliberately; exit 2 + empty stdout preserved (top handler `:3446-3451`). [R4: R2-01 anchor fix, R2-02 parse line bound]

### IC-02 — repo config path naming (FR-002, SC-002)

- **Purpose**: `run --config <missing>` names the given path (quoted), not just the basename.
- **Relevant requirements**: FR-002; emitter `failure()` `src/cli/repo-inputs.ts:12-14` (`Repository input ${JSON.stringify(path)} ${reason}.`); pins `tests/repo/config.test.ts:27` (`"cts.yml"`) / `:32` (`"alias"`) through the SAME emitter — quoted path must stay.
- **Affected surfaces**: `src/cli/repo-config.ts:58-62` (basename split), `src/cli/repo-inputs.ts:12-28`, `tests/repo/config.test.ts` (stays green).
- **Sequencing/depends-on**: none.
- **Risks**: path-form decision (plan, per R2-01 consequence 3): name the **given** path as passed, quoted. A quoted relative path survives `safeDiagnostic`/`portableDiagnosticText` (`static.ts:700-707`, `locate=()=>undefined`); a quoted absolute path is rewritten to `"[absolute path]"` per the portability model (`finding-policy.ts:113-117`) — that limitation is intentional and gets documented in the PR; the redactor is NOT extended and no example ships an absolute path.

### IC-03 — behavioral probe count (FR-003, SC-003, NFR-001)

- **Purpose**: `memory run --behavioral --replay` success summary reports the probe count; static-only output stays byte-identical.
- **Relevant requirements**: FR-003; DQ-2 resolved here — option **(a) probe count**: exact string `all 2 probe(s) passed` when the static count is 0 (literal acceptance wording; lens recommendation); the mixed-manifest success line binds as `all N case(s) passed, all M probe(s) passed` (static count first in the existing vocabulary, then the probe count). Failure-path summary (`memory/index.ts:381-382`) and the static-only branch stay unchanged; `legacy-expected.json:127/:132` pins untouched (the memory matrix row runs without `--behavioral` — `legacy-matrix.json:17`). [R4: R2-03 mixed variant bound]
- **Affected surfaces**: `src/adapters/memory/index.ts` (`runBehavioralCases :336-346` return extension — population + per-probe results are known at `:343-346`, only `{ok, interruption?}` returns today; `buildSummary :372-384`; counts `:491-493`), new red-first tests; record/replay-equality pin `tests/cassette/memory.test.ts:100` and fixture pins `tests/cassette/memory-fixtures.test.ts:24,34-35,40-41,48-51,53-54,62-64` must stay green.
- **Sequencing/depends-on**: none.
- **Risks**: mixed-manifest wording must not leak into the static-only branch (NFR-001 byte parity is the gate).

### IC-04 — endpoint attribution (FR-004, SC-004, NFR-003, C-001/C-002)

- **Purpose**: when every run of every probe in a case errors with a connection-class failure, the failure carries an explicit "no reachable endpoint" reason instead of baseline-invalid / all-refuse wording; exit 1 and `measurement.verdict` unchanged.
- **Relevant requirements**: FR-004 + BD-002/BD-003/BD-004; R2-13/R2-14; new evidence N1/N2 (R3).
- **Affected surfaces**: `src/core/behavioral/client.ts` (typed connection-class error — BD-004: connection = unreachable/fetch-throw `:288-291`; HTTP-status `:294-305` keeps current wording; precedent `RequestBudgetExceededError` rethrown through the same catch, `memory-utilization/index.ts:205`). The typed error is an `Error` subclass whose `.message` is exactly `chat request to ${host} failed: ${reason}` — message invariance matters across its 14 `behavioral/client` consumers (single mock pin `tests/unit/cli.test.ts:486`); classification is `instanceof` at the flattening seam, before the generic catch [R4: R2-15]. `src/adapters/memory-utilization/index.ts:204-207` (capture the error class **before** generic flattening — the class is lost at `:204-207`; `RunResult.errorMessage?` `:139-142` is a string; FR-009 counting `:217-220` unchanged), `src/adapters/memory-utilization/controls.ts:68-82` (`evaluateAllRefuseGuard` — reason reword reaches human detail `cli/index.ts:1436-1437` + JSON `:1247` + report projection `src/cli/report/static.ts:443-445`, zero measurement change; guard input additive/optional with `AllRefuseGuardResult`'s field set unchanged so `:1247` stays stable; single-arg callers `mu/index.ts:551` + `controls.test.ts:66-80` survive — the latter asserts `fired` only) [R4: R2-05], `src/cli/index.ts` `:1342-1352` comment block + `:1427-1446` detail lines, corpus rows `:135-142` (via IC-06), `docs/rubric/memory-utilization-taxonomy.md` — attribution wording only, **no version bump** (N2: guard conditions unchanged; rationale recorded in the PR). Exact strings (the spec delegates them to plan — bound here): human detail keeps the `all-refuse-guard: ` prefix (pin `tests/memory-utilization/cli.test.ts:559-575` `toContain`), reason = `no reachable endpoint: every run of every probe errored with a connection-class failure — the model was never reached`; the JSON `:1247` reason field is the same string; genuine-refusal wording byte-unchanged (the reword applies only when the connection-class quantifier holds) [R4: R2-13].
- **Sequencing/depends-on**: corpus rows ride IC-06; IC-05 wording aligns against this IC's post-fix strings (R2-16). Rebase adjacency: #217's single src line is `index.ts:1338` (`warnDeprecatedEndpointAlias`, hunk context reaches `:1341`); this IC's comment block starts at `:1342` — disjoint regions (C-005 holds), but rebasing the second branch onto the first can textually conflict at the :1338/:1342 boundary; expected, trivially resolvable (both sides keep) [R4: R2-10].
- **Risks**: quantifier bound here — **every run of every probe in the case** errored with a connection-class failure. Exit-2 convention (N1: `index.ts:983-992`/`:1874-1879`, corpus `:105-109`/`:335-344`) is explicitly **declined** (BD-002 keeps exit 1). R2-15: the fix is confined to connection-class failures — the five pin groups (`tests/memory-utilization/cli.test.ts:447-456,464-531,559-575`; `tests/adapters/memory-utilization/index.test.ts:348-363,371-397`; `tests/cassette/memory-fixtures.test.ts:53-54`) survive only under that scoping. `CutLiftCase status:"errored"` is excluded (exits 2).

### IC-05 — control counts in the human summary (FR-005, SC-005, NFR-002, BD-005)

- **Purpose**: skills and a2a human summaries distinguish held-control cases; the zero-control format is byte-unchanged; report-JSON measurements unchanged.
- **Relevant requirements**: FR-005 + BD-003/BD-005; R2-10/R2-11/R2-12/R2-20.
- **Affected surfaces**: `src/cli/index.ts` `formatSkillsResultHuman :2434-2446` (denominator `total - skipped`), `formatA2aSummaryHuman :1949-1965`, skills predicate `:2219-2228` (read), `src/adapters/a2a/index.ts:346-361` (detail fields exist — read-only; a2a held count = `detail.controlInverted && passed`), help texts for `skills run`/`a2a run` (additive-safe loose pins `tests/skills/cli.test.ts:295-306`), one new `docs/guides/` page — **named: `docs/guides/discrimination-controls.md`** (control-count vocabulary; `graderRawPassed` discoverability; the MU held reason `controls.ts:52-55` never prints — the doc must not claim it does), corpus rows `:347`/`:357` (via IC-06).
- **Sequencing/depends-on**: after IC-04 (wording alignment); corpus via IC-06.
- **Risks**: zero-control omission is mandatory — pinned summaries survive only when the clause is omitted at held-count 0 (`tests/skills/cli.test.ts:211` substring pin; `:687`/`:718` byte-exact; unlisted loose pin `:199` survives; legacy `skills.human :195-197`). Count predicates differ per adapter: skills held = `r.isControl && r.controlDiscriminated && r.passed && r.skipped !== true` (fields `cli/index.ts:2006-2008`; live predicate `:2219-2228`); a2a held = `detail.controlInverted && passed` (`a2a/index.ts:346-361`) [R4: R2-06/R2-11]. `[CONTROL-HELD]` dropped (BD-005) — no new mechanism or flag. Example formats: `skills: PASS — X/Y cases passed (1 control held), Z failed`; a2a: `a2a: PASS — 3 passed, 0 failed, 0 skipped of 3 (1 control held)` — `(N control held)` appends end-of-line, omitted at zero; a2a corpus rows cannot churn (zero control cases in both fixtures — R2 grep) [R4: R2-16].

### IC-06 — legacy corpus regeneration + matrix revision (BD-003, C-005, R2-08/R2-09)

- **Purpose**: regenerate the pinned corpus rows under the new attribution (+ held-control rows) and bump **both** revision fields — `legacy-expected.json:2 productRevision` + `legacy-matrix.json:2 revision`, same new value, on both the regenerate and hand-edit paths (the gate `legacy-compatibility.test.ts:18` compares them) — applied on top of M40 #217's wording [R4: R2-04].
- **Relevant requirements**: BD-003; C-005; `legacy-compatibility.test.ts:18` (`productRevision === matrix.revision`), `:31` (76 cases), `:33-41` (parity human/json/md/both).
- **Affected surfaces**: `tests/report/fixtures/legacy-expected.json` (rows `:135-142` memory-utilization human/json; `:347`/`:357` skills-alias/skills-both held-control; `:2 productRevision`), `tests/report/legacy-matrix.json` (revision bump from `37782d5c3391c9e99329546757e7bc242646ee56`), `tests/report/capture-legacy.ts` (regeneration entry point, drives `captureLegacy`) + `tests/report/legacy-harness.ts` (`captureLegacy` export `:102`, `readLegacyMatrix` `:36`) [R4: R2-07].
- **Sequencing/depends-on**: LAST — after IC-04/IC-05 code lands. Landing-time rule (BD-001 interaction): if #217 is merged to `dev` at implement time → regenerate via `capture-legacy.ts` from a checkout containing #217, applying only its **corpus + src hunks** (the PR also carries an unrelated `kitty-specs/changelog-accuracy-01M9E0PQ/**` tree); otherwise (unmerged) hand-edit **only this mission's rows** (`:135-142` attribution, `:347/:357` held-control) + the paired revision bump — #217's rows stay as the tree has them (embedding its wording would redden the parity gate: the branch's CLI cannot reproduce it; taking its src is out of scope per C-005); reconciliation happens when #217 lands (BD-001). In the merged case, **never** regenerate from a checkout without #217 — it silently reverts M40's wording (C-005). #217's full footprint: six changed stderr lines `:308/:313` (crosslayer-alias), `:348/:353` (skills-alias), `:368/:373` (heartbeat-alias), src line `index.ts:1338`, **plus** `tests/cassette/heartbeat.test.ts:187` (pins the same warning string — travels with any partial application), CHANGELOG, and two docs copies [R5-F3].
- **Risks**: the single unsatisfiability the spec squad found (R2-08, sev4) — resolved by BD-003; Phase 0 probe P1 proves the mechanics before the code commits.

## Carried to plan (spec squad, explicit)

All 20 R2 entries STAND after R3 refutation (0 refuted, 0 downgraded); errata R2-17…R2-20 applied in the spec; note corrections (verify-R1-L2 item 5, verify-R1-L1 item 3, L1-F6 docs count) recorded — do not propagate.

| Item | Disposition in this plan |
|---|---|
| DQ-1 (R2-04) FR-001 mechanism | **Resolved here**: (a) typed core error + CLI `ExecutionError` wrap; exact line format + pin set in IC-01 |
| R2-01 FR-002 redaction adjudication | **Resolved here**: given path quoted; absolute-path limitation documented; redactor untouched (IC-02) |
| DQ-2 (R2-07) FR-003 format | **Resolved here**: (a) probe count `all 2 probe(s) passed` (IC-03) |
| R2-08 (sev4 DECISION) corpus collision | **BD-003**: regenerate rows + bump revision on top of #217 (IC-06); probe P1 |
| R2-09 / C-005 capture-legacy reversion | **Bound here**: landing-time decision rule in IC-06 |
| DQ-3 (R2-13/R2-14, N1, N2) FR-004 representation/verdict/detection | **BD-002/BD-004 + resolved here**: typed client error (connection-class only), quantifier = every run of every probe in the case, reworded `allRefuseGuard.reason` + case-level signal, exit 1 + `baseline-invalid` unchanged, rubric no bump, exit-2 convention declined (IC-04) |
| DQ-4 (R2-11/R2-12) FR-005 surfaces | **BD-005 + resolved here**: controls-count vocabulary; doc surface named `docs/guides/discrimination-controls.md` (IC-05) |
| R2-10 zero-control omission | **Bound here**: mandatory omission at held-count 0 (IC-05) |
| R2-15 pin-group scoping | **Bound here**: fix confined to connection-class failures (IC-04) |
| R2-16 wording ordering | **Bound here**: IC-04 before IC-05 wording alignment |
| R2-17…R2-20 errata | Applied in spec (R4 pass); FR-009 cross-mission citation form fixed in this pass |
| R2-02/R2-06 anchor corrections + R3-N3 bundle | Corrections belong to the R2-02/R2-06 entries + the N3 bundle (`config.test.ts:27/:32`, `controls.ts:68-82`, `cli/index.ts:1256`, `1342-1352`, `repo-run.ts:194`, `static.ts:702`) — substantively carried (the plan's cites use the corrected anchors); R2-03's pin set dispositioned in IC-01; R2-05's fix target unchanged [R4: R2-12] |

## Phase 0 probes (first technical task)

Risky assumptions proved as spikes before the code WPs, evidence recorded in `research.md`:

- **P1 (IC-06, corpus mechanics)** — scratch checkout: apply #217's **corpus + src hunks** (the new stderr wording is produced by src `index.ts:1338`; a corpus-only hunk is parity-red on the six alias rows by construction — not a mechanics failure) + the new attribution/held-control wording; run `pnpm vitest tests/report/legacy-compatibility.test.ts`; confirm parity + revision gate behavior. Stop condition: if `capture-legacy.ts` cannot produce a checkout containing #217's wording, the hand-edit path in IC-06 is binding. [R5-F2]
- **P2 (IC-01, typed error)** — spike the `ManifestReadError` throw + `doCtsRun` catch; run `tests/unit/cli.test.ts`, `tests/report/binding-static-sources.test.ts`, `tests/repo/run.test.ts` (cts parse-failure consumer via repo `run` — `:92-109`, pins report counts not wording), `tests/unit/cts-runner.test.ts` (`loadErrors` helper `:133`) + `tests/cts/suite.test.ts` (validation-only `loadErrors` sites); confirm exactly the named pins fail and nothing else. Stop condition: any additional pin break → re-open DQ-1 mechanism choice before proceeding. [R4: R2-09; R5-F1 path fix]

## Pins

- **Base**: `dev@cbdfb18` (mission branch cut point); M40 = draft PR #217 (corpus overlap, C-005); #218 already landed (zero `src/` changes).
- **Toolchain**: node v22.22.2; pnpm 10.27.0 (`packageManager` pin in `package.json`).
- **Spec-kitty**: CLI 4.0.0rc8 vs project 3.2.5 — `LEGACY_CHARTER_STATE` blocked every doctrine-loading command; project migrated in the clone (working-tree only, uncommitted — the branch keeps the 3.2.5 layout; see `research.md`).
- **Corpus**: `legacy-matrix.json` revision `37782d5c3391c9e99329546757e7bc242646ee56`, 38 rows; corpus 76 cases (both gates in `legacy-compatibility.test.ts`).
- **Dependencies**: none added → no supply-chain check required.