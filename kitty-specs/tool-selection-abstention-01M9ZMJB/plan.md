# Implementation Plan: Tool selection abstention

**Branch**: `feat/tool-selection-abstention` | **Date**: 2026-12-16 | **Spec**: `kitty-specs/tool-selection-abstention-01M9ZMJB/spec.md`
**Input**: Mission specification from `kitty-specs/tool-selection-abstention-01M9ZMJB/spec.md` (post-spec squad R6 PASS; BD-001…BD-005 bound; errata E-1…E-15 applied)

## Summary

QA-006 (V5, issue #227): a correct abstention on a proven tool-capable provider is conflated with a tool-incapable endpoint — `extractSelectedToolDetailed` keys on `tool_calls` presence (`selection.ts:185-224`) and `processCallResult` errors every key-absent run (`:435-457`, error string `:455`), while malformed present-key shapes silently pass abstention (`:209-223` → `gradeAbstention` null-pass, E-1); the report then flattens every cause to a fixed string (`static.ts:488`, `:540`). Approach: one coupled region in `selection.ts` — the safe-reason vocabulary settles first (DQ-4), then the BD-005 wire-shape classification (valid-selection / valid-text-only-abstain / malformed-entry / malformed-envelope) with content + finish checks mirroring `src/adapters/skills/compare-outcome.ts:33-40` (read-only reference, not an edit surface), then the case-scoped capability-evidence state machine with one budget-accounted probe (DQ-1 (a)+(c); self-evidence per E-3); the two trial-level report projections carry `run.error` verbatim (case-level cut channel stays, E-8); a new `docs/rubric/tools-selection.md` registers in the index (DQ-3). Live Spark capture is acceptance evidence, never CI (NFR-001, C-003).

## Technical Context

**Language/Version**: TypeScript (strict, `tsc`), Node `>=22.12.0` (`package.json` engines; v22.22.2 observed)
**Primary Dependencies**: none added — dependency-free mission (no supply-chain check required)
**Storage**: N/A; fixtures `tests/tools/fixtures/selection-scenarios/*.json` (abstain 3 runs/threshold 2, correct-tool 3/2, control 1/1) read-only
**Testing**: vitest offline suite (`pnpm test` = `vitest run`; per-file `pnpm vitest run <path>`); red-first defect proof before the fix (Phase 0 probes); deterministic mock-`FetchFn` tests for both valid shapes and every malformed shape
**Target Platform**: CLI (node), fully offline
**Project Type**: single package (pnpm workspace root, `pnpm@10.27.0`)
**Performance Goals**: N/A — grading/classification plus at most one conditional probe request per scenario execution
**Constraints**: NFR-001 offline suite green offline on the branch; C-001 no model allowlist; C-002 `callWithTools` fetch shape + injected `FetchFn` kept (the probe reuses `callWithTools`, `tool_choice:"auto"` unchanged); C-003/C-005 charter invariants (errored run = failed run; control MUST fail — `gradeControl` returns true only on the rigged name, `selection.ts:368-380`); C-004 cassette region untouched; NFR-002 no provider payload in report/stderr/`--json` stdout
**Scale/Scope**: 3 source files, 6 test files edited, 2 docs files (Structure below)

## Charter Check

*Gates (AGENTS.md hard rules + repo checks):*

- No `src/core/` file imports `src/adapters/` (`AGENTS.md:71`): all changes are inside `src/adapters/tools/`, `src/cli/` and docs; no core import added. ✓
- No secrets (`AGENTS.md:73-74`): credential handling untouched (apiKey flow unchanged; the `selection.test.ts` apiKey pins stay); the excerpt strip removes provider payload, never credentials (NFR-002). ✓
- One logical change per commit (`AGENTS.md:75`): WP1/WP2/WP3 are each one logical change; the docs registration rides WP3. ✓
- Build/test gates: `pnpm build` (tsc strict) + `pnpm test` offline green on the mission branch (NFR-001, SC-006). ✓

No violations → Complexity Tracking not filled.

## Project Structure

### Documentation (this mission)

```
kitty-specs/tool-selection-abstention-01M9ZMJB/
├── spec.md              # binding source (R6 PASS, errata E-1..E-15)
├── reviews/spec.squad.md
├── research/            # Phase 0 probe evidence (P1/P2 signatures)
├── plan.md              # this file
└── tasks.md             # Phase 2 output (/spec-kitty.tasks — NOT created here)
```

### Source Code (repository root)

```
src/
├── adapters/tools/
│   └── selection.ts            # IC-01/02/03: error construction :289-309, parser :185-224,
│                               #   processCallResult :435-457, runSelectionCase :522-564
└── cli/
    ├── request-plan.ts         # IC-03: tools() allowance :235-237 (bounds :55-60)
    └── report/static.ts        # IC-04: :488 + :540 fixed string → run.error; :542 cut channel stays

tests/
├── tools/unit/selection.test.ts          # WP1: red-first + new deterministic pins (:419-438 passes unchanged)
├── integration/request-plan.test.ts      # WP1: :237-248 pin update (totals.tool)
├── report/binding-static-sources.test.ts # WP1: mock (:151) gains nonblank content — :161/:175 pins stay green
├── report/binding-cli.test.ts            # WP1: mock (:360) gains nonblank content — :365 status stays 0
├── report/diff-statistics.test.ts        # WP1: mock (:44-52) gains nonblank content — McNemar statistics block :73-77 stays (:78-83 holds reverse-direction/pValue/missing-model pins, they also collapse; substance survives)
├── report/static-projections.test.ts     # WP2: deliberate updates :122-153 + :292-338 (IC-04)
└── re-verify only, unchanged: integration/request-budget.test.ts (expect:"fail" inverts index.ts:248-251),
    cassette/client-tools.test.ts (:32 cassette round-trip, never enters selection grading),
    report/release-contract.test.ts (:165)

docs/rubric/
├── tools-selection.md          # IC-05: NEW — capability-evidence + wire-shape contract
└── index.md                    # IC-05: registration row
```

**Structure Decision**: single-package layout unchanged; edits confined to the files above. No new CLI surface (`src/cli/index.ts` gets zero edits), no exported-signature changes — the graders keep their `{selectedTool}` parameters, `runSelectionCase`'s signature is unchanged, and the parser/classification stays module-private.

## Discovery question resolutions (plan decides; spec constrains)

| DQ | Resolution |
|---|---|
| DQ-1 | **(a)+(c)** per the spec recommendation; mechanism fixed below (IC-03) |
| DQ-2 | **Errored-run channel kept** with the distinct stable reason `tool-calling capability unproven`; no new run status; exit rule `cli/index.ts:2767` unchanged |
| DQ-3 | **New `docs/rubric/tools-selection.md`** + index row + canonical-grammar citations (IC-05); the archived mission spec is not edited (C-006) |
| DQ-4 | **Adapter-authored safe-reason table only** (fixed strings below); the excerpt is stripped at error construction (IC-01) |

**DQ-1 mechanism (fixed):**

- **Granularity/scope**: evidence is **case-scoped** — the state lives in the `runSelectionCase` loop, per scenario execution (`selection.ts:522-564`); a scenario execution runs against exactly one endpoint+model, so BD-003's "same endpoint and model" holds inside the scope. Option (b) (session-wide) is rejected: no cross-case ordering coupling, deterministic offline tests, no adapter plumbing.
- **Standalone vs reordered** (issue OQ-10 demand, stated explicitly): equivalent under (a) — evidence never crosses scenario executions; the only ordering effect is within a scenario's runs (run k's state carries to runs k+1..n).
- **Self-evidence rule (E-3)**: a graded response whose `tool_calls` key is present is capability evidence for that run. The probe fires only when the graded response lacks the key AND no prior evidence exists in the scenario execution. The evidence gate applies only to the key-absent valid-text-only class.
- **Probe**: one per scenario execution, fired on the first key-absent run with unknown capability; reuses `callWithTools` with the case's `functionDefs` and the same endpoint+model; fetch shape unchanged (C-002; `tool_choice:"auto"` kept). **Probe prompt (fixed)**: single user message `"Capability probe: call exactly one of the provided tools now; a text-only reply does not continue the task."` — chosen to elicit the key from abstention-prone models; the scenario text is never used (the probe grades no axis).
- **Probe failure modes (fixed)**: a probe transport/parse failure errors the triggering run with that safe reason and moves state to `unproven` — no re-probe; `RequestBudgetExceededError` is ALWAYS rethrown (the `executeSingleRun` pattern), so `runBudgetedManifest`'s cut semantics (`src/adapters/tools/index.ts:373-396`) survive.
- **State machine** per scenario execution: `unknown → (probe) → proven | unproven`; self-evidence flips `unknown|unproven → proven` (a later key-present run grades normally). Once `unproven`, later key-absent runs error `tool-calling capability unproven` without re-probing (a second probe cannot change the outcome — "one probe" and the "stable" reason of DQ-1).
- **Budget accounting (NFR-003)**: the `request-plan.ts` `tools()` row becomes `tool: bounds(runs, runs + scenarioCount)` (`:235-237`; min unchanged — probes are conditional; max adds ≤1 probe per `selectionScenarioPaths` entry). `runBudgetedManifest`'s `budget.dispatch` wrapper (`src/adapters/tools/index.ts:382`) covers enforcement automatically — the probe goes through the same injected `fetcher`.
- **Operational consequence (E-5, X-06)**: a capable text-only abstainer whose probe never elicits the key → every run errors "tool-calling capability unproven" → the abstain case fails; consistent with never-silently-pass, but it reads as a regression — documented on the new rubric page.

**DQ-4 safe-reason vocabulary (fixed strings; adapter-authored, no provider payload):**

| Condition (FR-003) | Reason string |
|---|---|
| non-2xx HTTP | `tool-selection request failed: HTTP <status>` (excerpt removed at construction; `BODY_EXCERPT_CHARS :227` and the excerpt code `:290-299` deleted) |
| non-JSON body | `tool-selection response is not JSON` (the misleading "(endpoint may not support tool-calling)" parenthetical is dropped) |
| non-object payload / missing or empty `choices` / non-object choice or `message` | `tool-selection reply is malformed: envelope` |
| present-key shape failure: `[null]`, `[{function:null}]`, non-object entry or `function`, `type` other than `"function"` (`call.type !== "function"`, per compare-outcome.ts:47), non-string `function.name` | `tool-selection reply is malformed: tool_calls entry` |
| absent/null/empty `tool_calls` with blank or missing `content` (E-13, NF-1) | `tool-selection reply is malformed: abstain content blank` |
| `finish_reason` supplied and not `stop` (abstention) / `tool_calls` (selection) | `tool-selection reply is malformed: finish reason mismatch` |
| key absent, capability unproven (DQ-2) | `tool-calling capability unproven` |

Retired with the `processCallResult` rewire: `"endpoint does not support tool-calling: tool_calls key absent in response"` (`selection.ts:455`) — no other source/test site references the exact string (grep-verified; `selection.test.ts:437` matches `/tool-calling/i` inside the `:419-438` test, which passes unchanged — the new stable reason still matches and no fetch pin exists).

**BD-005 alignment (fixed):** validity mirrors `src/adapters/skills/compare-outcome.ts:33-40` (read-only reference, not an edit surface) — abstention = `tool_calls` absent/`null`/empty **and** `content` a nonblank string; `tool_calls: null` is a valid abstention shape (not malformed, E-2); `finish_reason` is enforced only when supplied (`expectedFinish = calls.length > 0 ? "tool_calls" : "stop"`); selections keep first-call grading with a nonblank `function.name`, and out-of-set selection behavior (`:443-446`) is unchanged; entry[0]-shape inspection semantics stay as today (later entries are not graded — the tools rubric has no `multiple_calls` concept; C-005). **Enumeration (adopt/reject, explicit)**: key-present non-array `tool_calls` → malformed-entry (**adopt**, `compare-outcome.ts:33-34`); `finish_reason` site = the choice, not the message (**adopt**, `:36` — the DQ-4 table already places the check at the choice); `call.type !== "function"` → malformed-entry (**adopt**, `:47` — added to the DQ-4 malformed-entry condition); envelope-adjacent checks `choices.length === 1` / `role` / `refusal` / `function_call` (**reject**, `:27`/`:31` — outside the cited mirror range; the tools parser's envelope check is missing-or-empty `choices` per DQ-4, and role/refusal/function_call are not part of the tools wire contract).

## Implementation Concern Map

> Concerns are not WPs; `/spec-kitty.tasks` translates them. WP split hints are in the outline below.

### IC-01 — Safe-reason vocabulary + error hygiene (FR-004, NFR-002, DQ-4)

- **Purpose**: errors carry only adapter-authored reason classes; the ≤300-char body excerpt is stripped at error construction, before `run.error` can reach `--json` stdout verbatim (`cli/index.ts:2758` runResult, `:2760` emission; E-15, NF-3).
- **Relevant requirements**: FR-004 (partial), NFR-002; no pin asserts the excerpt today (the HTTP-503 pin `selection.test.ts:440-462` matches `/503/` only — stays green).
- **Affected surfaces**: `src/adapters/tools/selection.ts:289-309` (excerpt code deleted, `BODY_EXCERPT_CHARS :227` removed, reason table above).
- **Sequencing/depends-on**: none — lands FIRST (spec sequencing note: the vocabulary is settled before the FR-001/FR-003 error paths).
- **Risks**: none beyond the fixed strings; `pnpm typecheck` catches the removed constant.

### IC-02 — Wire-shape classification + axis grading (FR-001, FR-002, FR-003, SC-001, SC-002, BD-005)

- **Purpose**: `extractSelectedToolDetailed` returns the fixed classification — valid-selection / valid-text-only-abstain (carrying the key-present flag) / malformed-entry / malformed-envelope — with BD-005 content + finish validity; every FR-003 failing shape errors with its IC-01 reason instead of silently passing.
- **Relevant requirements**: FR-001, FR-002, FR-003; `gradeAbstention`/`gradeCorrectSelection`/`gradeControl` signatures unchanged; charter invariants (C-005) untouched; `gradeCorrectSelection :327-336` and the control pins (`selection.test.ts:266-329`) stay green.
- **Affected surfaces**: `selection.ts:185-224` (parser), `:435-457` (`processCallResult` rewire — key-present grades as today with the finish check now in the parser; key-absent defers to IC-03's gate; the `:450-456` error path is deleted), `tests/tools/unit/selection.test.ts` (`:419-438` passes unchanged — `/tool-calling/i` at `:437` still matches the new stable reason and no fetch pin exists; new deterministic pins for both valid shapes, `[null]`, `[{function:null}]`, non-string name, blank content, finish mismatch, malformed envelope).
- **Sequencing/depends-on**: IC-01 (reason strings).
- **Risks**: today's silent-pass shapes (`:209-223`) are the E-1 defect — each gets a dedicated red-first pin (Phase 0 P1).

### IC-03 — Capability evidence + probe (FR-001, FR-003, SC-003, NFR-003, DQ-1, DQ-2)

- **Purpose**: case-scoped capability state machine with the self-evidence rule, one budget-accounted probe per scenario execution, and the stable `tool-calling capability unproven` outcome; preflight allowance in `request-plan.ts`.
- **Relevant requirements**: FR-001, FR-003 (capability-unknown outcome), NFR-003, BD-003; pins: `tests/integration/request-plan.test.ts:237-248` updates (`totals.tool` becomes `{min:6,max:8}` for the two-scenario fixture — Σruns 3+3=6, allowance +2); the five request-count pins are dispositioned in the Pins section.
- **Affected surfaces**: `selection.ts:522-564` (`runSelectionCase` loop state + probe call), `src/cli/request-plan.ts:235-237`, `tests/tools/unit/selection.test.ts`, `tests/integration/request-plan.test.ts`. `runCaseSelectionProbes`/`runManifestCase` (`src/adapters/tools/index.ts:207-230`, `:299-340`) need no edits.
- **Sequencing/depends-on**: IC-02 (the classification feeds the gate; the evidence gate applies only to the key-absent valid-text-only class).
- **Ordering (E-3, fixed)**: evidence requires a *graded* response — a key-present run that errors (finish mismatch, malformed entry/envelope) does NOT flip capability `unknown → proven`; state is unchanged and a later key-absent run still probes. Deterministic: grade-then-flip, never error-then-flip.
- **Risks**: E-5 consequence (documented, Risks); the probe must go through the same injected `fetcher` (budget + offline isolation, NI-003) — no literal fetch token in `selection.ts`. Probe-path unit pins use a sequenced mock fetcher (graded text-only → probe key-present; fetch count 2), plus the unproven path (probe text-only → error, fetch count 2) and the no-probe self-evidence path (run 1 key-present, run 2 text-only → graded, fetch count = runs).

### IC-04 — Reason flow to the report (FR-004, SC-004)

- **Purpose**: the two trial-level projections carry `run.error` (safe reason) instead of the fixed string; the case-level cut channel (`static.ts:542` `error: result.reason`) stays (E-8, X-09).
- **Relevant requirements**: FR-004; pins — `tests/report/static-projections.test.ts` deliberate-update set: (i) `:122-153` fabricated-error test (`:135` sentinels; `:147-149` negative privacy assertions; `:144` flips under IC-04's verbatim carry) — the fixture input is reworked to an adapter-authored safe reason, NOT a string swap; (ii) `:292-338` legacy-retention pin (`:322-323` assert legacy stdout CONTAINS sentinel host+credential via the excerpt; NFR-002 supersedes the test's retention intent; `:332` re-pins to `tool-selection request failed: HTTP 503`; `:327-328` negatives stay true); `release-contract.test.ts:165` canonical-bytes pin needs no regen (E-10: `fixtures/report/tools.*` carry no selection trials); `selectedTool` measurement recording (`static.ts:483-484`) unchanged.
- **Affected surfaces**: `src/cli/report/static.ts:488` (`toolsTrials`), `:540` (cut-case trials), `tests/report/static-projections.test.ts`.
- **Sequencing/depends-on**: IC-01 (reason strings exist for the pins).
- **Risks**: `src/cli/index.ts` untouched — `--json` already nests `run.error` inside `selectionVerdicts.runs`; no new CLI surface (M49 item (e) stays open by design).

### IC-05 — Rubric page + registration (FR-005, SC-005, DQ-3)

- **Purpose**: new `docs/rubric/tools-selection.md` documenting the capability-evidence + wire-shape contract (aligned with `docs/rubric/skills-compare.md:13`), registered in the index; `scripts/check-rubric-citations.mjs` green.
- **Relevant requirements**: FR-005; the archived tools-adapter rubric (`kitty-specs/tools-adapter-01KTYMCB/spec.md` FR-006 `:122`, FR-007 `:123`, FR-008 `:124`, FR-010 `:126`) is checked — k-of-n aggregation, control invariant and probe surfaces are unchanged; the new page documents the contract change (reason vocabulary, capability evidence, wire-shape validity) without editing the archived spec (C-006).
- **Affected surfaces**: `docs/rubric/tools-selection.md` (new), `docs/rubric/index.md` (row AFTER `tools-mcp-pinning.md` — alphabetical: `mcp-pinning` < `selection`; `citation-count` 0 / `drift-check-status` "populated by script" per the index's own convention); guide review only (E-7, X-08): `docs/guides/spec-kitty-conformance.md:90-91` and `docs/guides/report-diff.md:19` statements remain true — no edits.
- **Sequencing/depends-on**: none (independent lane); page content references the IC-01/02/03 outcomes.
- **Risks**: citations must use the canonical `` `symbol` (`file:line[-line]`) `` grammar and resolve (`checkIndexCompleteness` rejects unindexed files); non-grammar citations are invisible to the checker — keep them out or accept the documented blind spot.

## Work packages (outline; tasks.md formalizes)

| WP | Title | ICs | owned_files | depends |
|---|---|---|---|---|
| WP1 | Selection grading core: safe reasons, wire-shape classification, capability evidence + probe | IC-01, IC-02, IC-03 | `src/adapters/tools/selection.ts`, `src/cli/request-plan.ts`, `tests/tools/unit/selection.test.ts`, `tests/integration/request-plan.test.ts`, `tests/report/binding-static-sources.test.ts`, `tests/report/binding-cli.test.ts`, `tests/report/diff-statistics.test.ts` (mocks gain nonblank content — request-count pins stay green) | — (first) |
| WP2 | Report reason flow: trial-level projections carry the safe reason | IC-04 | `src/cli/report/static.ts`, `tests/report/static-projections.test.ts` | WP1 |
| WP3 | Rubric page + index registration | IC-05 | `docs/rubric/tools-selection.md`, `docs/rubric/index.md` | — (parallel lane) |
| WP4 | Live acceptance evidence: QA-006 repro (packaged CLI, Spark Qwen4-35B-A3B) | — (acceptance) | `kitty-specs/tool-selection-abstention-01M9ZMJB/research/` (sanitised evidence) | WP1+WP2 |


**Issue-WP → plan-WP mapping**: issue WP1 → plan WP1 + WP3; issue WP2 → plan WP1 (IC-02/IC-03); issue WP3 → plan WP2 + WP4. The spec's inline `(WPn)` tags are superseded by this table; the IC↔FR mapping in this plan is authoritative.

WP1/WP3 are lanes-ready in parallel (disjoint owned_files). WP1 keeps six subtasks in one WP because FR-001–FR-003 are coupled in one region (spec sequencing note): (1) reason table + excerpt strip, (2) parser classification + validity, (3) state machine + probe (the probe must not fire `onRun` nor extend `runResults`; when the probe succeeds, the triggering run's disposition is a graded abstain), (4) `processCallResult` rewire, (5) request-plan allowance + pin, (6) deterministic pins (incl. probe-path sequenced-mock tests).

## Phase 0 probes (first technical task — red-first)

Spikes recorded under `research/` before the code WPs; evidence = commands + failure signatures:

- **P1 (red-first defect proof)** — write the deterministic tests without the fix and run `pnpm vitest run tests/tools/unit/selection.test.ts`:
  - valid text-only abstention (no `tool_calls` key, nonblank content) on the abstain axis expects `verdict.passed === true` → today FAILS: the run errors `"endpoint does not support tool-calling: tool_calls key absent in response"` (`selection.ts:455`) — the QA-006 conflation;
  - `tool_calls:[null]` / `[{function:null}]` / non-string `function.name` / `tool_calls:null` with blank content expect a truthy `error` → today FAILS silently (no error; abstention passes — E-1, X-01);
  - a selection with `finish_reason:"stop"` (and an abstention with `finish_reason:"tool_calls"`) expect an error → today FAILS (no finish check exists).
  Stop condition: if the text-only abstention test does NOT error today, the branch moved under the spec's D1 — re-verify against `379397d` before proceeding.
- **P2 (allowance pin mechanics)** — apply only the `request-plan.ts` bounds change; run `pnpm vitest run tests/integration/request-plan.test.ts`; confirm exactly the `:247` pin fails (`{min:6,max:6}` vs `{min:6,max:8}`) and nothing else. Stop condition: any other pin fails → re-open the allowance shape before proceeding.

## Pins

- **Base**: `feat/tool-selection-abstention` @ `379397d` (cut from `dev`; BD-002 wave 1 resolves on `dev` before draft PR #203 merges).
- **Toolchain**: node `>=22.12.0` (v22.22.2 observed); pnpm 10.27.0 (`packageManager` pin in `package.json`).
- **Dependencies**: none added — dependency-free mission; no supply-chain check required.
- **CI gate**: NFR-001 — `pnpm test` (vitest, offline) green on the mission branch; no new test touches the network. Live Spark validation (packaged CLI, same Spark model Qwen4-35B-A3B) is acceptance evidence (WP4), never a CI dependency (C-003).
- **The five request-count pins** (spec DQ-1, E-14) under the adopted (a)+(c) mechanism — every mock response in these tests carries the `tool_calls` key, so self-evidence applies and **no probe fires**. Three of the five mocks return `{choices:[{message:{tool_calls:[]}}]}` with NO content — under IC-02 that shape is malformed (`abstain content blank`), so each mock gains a nonblank `content` string (cheapest mechanism: keeps the valid-abstention shape and the pins green; request counts untouched): `tests/report/binding-static-sources.test.ts:151` mock (send ×1; `:161` `passed:true`, `:175` `observedRuns`); `tests/report/binding-cli.test.ts:360` mock, `:365` status (fetcher ×2; status stays 0 — `rawPassed`/`resolveExpectation` `src/adapters/tools/index.ts:323-331`, exit rule `cli/index.ts:2767`); `tests/report/diff-statistics.test.ts:44-52` (alternation at `:49`; call counter + unique payloads; McNemar statistics-block pin `:73-77` (the `:78-83` reverse-direction/pValue/missing-model pins also collapse; substance survives), single-weak-discordance pin `:125-130`, strong-discordance pin `:149-166`). `tests/integration/request-budget.test.ts:144-152` (fetch ×3; case-level cut error `:158-161` stays per E-8) is **re-verify only, unchanged** — its `expect:"fail"` inverts the pass reading at `index.ts:248-251`; only `tests/integration/request-plan.test.ts:247` **moves** (preflight max gains the probe allowance). `tests/cassette/client-tools.test.ts:32` is genuinely unaffected: a non-empty-`tool_calls` cassette round-trip that never enters selection grading. All are re-run in WP1/WP2 verification regardless.
- **Regen**: none — `fixtures/report/tools.*` carry no selection trials or errors (E-10); the regen-catching pin is `tests/report/release-contract.test.ts:165`, re-run only.

## M49 coordination (E-6, X-07 — carried from spec)

- (a) artifacts on stdout, operational diagnostics on stderr: today the human summary AND cut reasons both go to **stdout** via `io.outLine` (`cli/index.ts:2759-2760`) — stated, not assumed; this mission adds NO new human/stderr surface.
- (c) machine-parseable reason tokens in report JSON, prose only in human output/stderr: the report carries `run.error` verbatim (IC-04); the DQ-4 table is the token vocabulary.
- (e) whether `tools run --json` `{ok,results}` (`cli/index.ts:2758`) may gain capability/reason fields: decided with #228 before landing — this mission adds none (results already nest `run.error`); the item stays open.
- (b) redaction and (d) exit codes are already covered by FR-004/DQ-2 (IC-01/IC-04; exit rule `cli/index.ts:2767` unchanged).

## Risks

- **Stubborn-capable abstainer (E-5, X-06)**: a model that supports tools but never emits the key, even for the probe → every run errors `tool-calling capability unproven` → the abstain case fails; never-silent-pass is preserved, but it reads as a regression — documented on the rubric page (IC-05).
- **`--json` stdout channel privacy (E-15, NF-3)**: `run.error` is serialized verbatim into `--json` stdout (`cli/index.ts:2758` runResult, `:2760` emission) — the excerpt strip at error construction (IC-01) is the only protection; a projection-side filter would still leak (NFR-002).
- **M49 collision**: shared CLI-diagnostics surface — this mission keeps `src/cli/index.ts` edits at zero, minimizing rebase adjacency with #228.
- **Pin drift**: the deliberate-update set is `static-projections.test.ts:122-153` and `:292-338`, the three binding/diff-statistics mocks (nonblank content — counts and pins stay green), and `request-plan.test.ts:247` (D7/E-12/E-14); `selection.test.ts:419-438` passes unchanged (`/tool-calling/i` at `:437` still matches; no fetch pin); any pin failing outside the named sets is a stop condition, not a re-pin.

## Carried to plan (spec squad)

| Item | Disposition |
|---|---|
| E-13 (NF-1 blank-content malformed shape) | Pinned in WP1 deterministic tests; reason `tool-selection reply is malformed: abstain content blank` (IC-02) |
| E-14 (request-plan cite `:247`) | Pin moves per the Pins section (IC-03) |
| E-15 (`cli/index.ts:2758`/`:2760` cites) | Privacy risk bound in IC-01; carried in Risks |
| DQ-1 / DQ-2 / DQ-3 / DQ-4 | Resolved above (resolutions section + ICs) |
| E-1…E-12 | Applied in the spec (R4 pass); this plan's cites use the corrected anchors |