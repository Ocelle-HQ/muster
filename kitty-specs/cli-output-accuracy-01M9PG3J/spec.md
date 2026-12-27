# CLI output accuracy

Mission cli-output-accuracy-01M9PG3J targets feat/cli-output-accuracy (cut from dev@cbdfb18). M42 of release programme #204, wave 2: the issue brief labels wave 2 post-release (does not gate draft PR #203), but the operator started this mission before the release gate — "we don't want to ship with known bugs" (BD-001); whether it gates the 2.0.0 merge or fast-follows is a landing-time decision. The CLI's failure and summary output misstates what happened in five reproduced ways: manifest read failures reported as validation violations, a missing `--config` reported by basename only, a behavioral replay summary that counts static cases only, an endpoint-missing failure misattributed to model refusal, and discrimination controls reported as product passes. No file overlap with M38 (#206, in flight: package.json/pnpm files); M44 (#212, parallel mission: cassette recording paths) shares `src/cli/index.ts` in disjoint regions (M42 ≈ :1342-1352/:1433-1434/:2219-2228; M44 ≈ :887-969/:1046/:1397-1399/:2941-2955). Soft coordination: M40 (draft PR #217) touches a different region of `src/cli/index.ts` — the merge order is a landing-time concern, not a design one.

## Binding decisions

- **BD-001** — **Start wave 2 before the release gate.** Operator instruction (2026-12-12, chat) overrides the brief's "post-release" timing: known bugs must not ship in 2.0.0. The gating decision (include in the 2.0.0 merge vs fast-follow) is deferred to landing. Decision Moment `01M9PGH0N37FKF36AQ67PVCRC5` (bd-001), resolved.
- **BD-002** — **OQ-5: (b) keep running, fix the attribution.** When every arm of a `memory-utilization` run errors with connection/endpoint-class failures, the case is marked errored with an explicit "no reachable endpoint" reason instead of converging on baseline-invalid / "the model may have refused". FR-009-documented behavior (endpoint always constructed, never silently skipped; an errored run counts as a failed run) is unchanged — no sop-style preflight. Touches verdict precedence (`src/adapters/memory-utilization/verdict.ts`, codebase FR-004) and controls/rubric wording. Decision Moment `01M9PGH1BWDGHXY7W4TZ35GAS8` (bd-002), resolved.
- **BD-003** — **R2-08: regenerate the legacy corpus rows under BD-002's attribution** (+ bump the matrix revision), applied on top of M40 #217's wording (C-005). R3 refuted the byte-stable-scoping option: the pinned rows ARE the BD-002 scenario. Decision Moment `01M9QH6ES57K9R7ESY53Y6BBHV` (bd-003), resolved.
- **BD-004** — **DQ-3: connection-class failures only** (unreachable/fetch-throw) get the new attribution; HTTP-status failures keep current wording. Plan adds the typed client error; the quantifier and verdict-string resolution ride to plan per the ledger recommendation. Decision Moment `01M9QH6ES5CXAJBR74P325ZX53` (bd-004), resolved.
- **BD-005** — **DQ-4: drop `[CONTROL-HELD]`** — the controls-count vocabulary + docs suffice; no new mechanism or flag surface. Decision Moment `01M9QH6ES5TJP6N8MQKZC9RRAG` (bd-005), resolved.

## Baseline evidence (re-verified 2026-12-13 on the mission branch, dev@cbdfb18)

The issue was investigated at 6ac978a; #218 (PR #218, 14 commits, 53 files — kitty-specs planning artifacts, tests, scripts; zero `src/` changes) landed since, so every cited `src/` site was re-verified on the mission branch:

| Fact | Evidence |
|---|---|
| D1 — `cts run <missing>` reports a read failure as an F.1 validation violation | `src/core/cts/manifest.ts:260-264`: the read catch returns `[violation("manifest", "cannot read manifest …: reason")]` instead of throwing; every other adapter uses the `<adapter> manifest read/parse error:` convention; `isManifestError` (`manifest.ts:62-63`) is the consumer contract; the `tests/cts/suite.test.ts:31-37` guard is collection-time and needs no branch (a valid manifest never reaches the read-failure branch); the real pins are `tests/unit/cli.test.ts:392-397` (exit 2, empty stdout, stderr contains "Appendix F.1") and `tests/report/binding-static-sources.test.ts:64-66` (`isManifestError` union contract + snapshot) |
| D2 — `run --config <missing>` names the config by basename only | `src/cli/repo-config.ts:58-62`: `loadRepoConfig` resolves the path, then reads `basename(full)` — the error surfaces the basename; `src/cli/repo-inputs.ts:12-28` |
| D3 — behavioral replay summary counts static cases only | `src/adapters/memory/index.ts:491-492`: `passCount = resolvedManifest.cases.filter((_, i) => lintReports[i]?.ok).length` / `totalCases = resolvedManifest.cases.length`, then `buildSummary(allOk, totalCases, passCount, options.behavioral === true)` — the behavioral probes are not counted. Reproduced live on the repo's own cassette fixture (issue): recall+privacy probes passed, summary said "all 0 case(s) passed" |
| D4 — `memory-utilization` without an endpoint converges on a model-refusal hypothesis | `src/cli/index.ts:1342-1352` documents the split: endpoint construction is the BYOM contract (codebase NFR-003), errored-runs-count-as-failed is `memory-utilization-conformance-01KX1W65#FR-009` — not a silent skip. The defect is the attribution wording: baseline-invalid / "every arm scored zero passes … the model may have refused", exit 1, no configuration explanation. Contrast `sop run`'s SOP_MISSING_ENDPOINT (#98) and crosslayer. The issue's "no test pins either string" is false for the all-refuse string: `legacy-expected.json:135-142` pins it (`memory-utilization.human`, exit 1, `verdict=baseline-invalid`), and the legacy matrix row IS the BD-002 scenario (env-scrubbed harness → `localhost:11434` → all arms error) |
| D5 — discrimination controls report as product passes in the human summary | `src/cli/index.ts:2219-2228`: `passed: (control?.controlDiscriminated ?? verdict.passed) && !hasStale` with `graderRawPassed: verdict.passed` retained — the JSON, report and markdown carry the raw grader result but the human summary has no control vocabulary (round-2 finding 17; a QA agent nearly reported it as a blocker). behave has no control concept; memory-utilization prints the FAILED control reason only when the control failed (`index.ts:1433-1434`); the held-case reason (`controls.ts:54`) is never printed |

## User Scenarios & Testing

1. **Operator runs `cts run` against a manifest that cannot be read.** Expected after the fix: one line in the `<adapter> manifest read/parse error:` convention (FR-001, SC-001).
2. **Contributor points `run --config` at a missing path.** Expected: the message names the given/resolved path, not just the basename (FR-002, SC-002).
3. **QA agent replays a behavioral memory cassette.** Expected: the success summary reports the probe count; the static-only output stays byte-identical and its fixtures stay untouched (FR-003, NFR-001).
4. **Operator runs `memory-utilization` with no endpoint configured.** Expected: the failure names the missing endpoint, not "the model may have refused" (FR-004, SC-004); FR-009 behavior unchanged.
5. **QA reads a skills or a2a summary containing discrimination controls.** Expected: controls are distinguishable in the human summary; `graderRawPassed` discoverable via guide/help; report-JSON measurements unchanged (FR-005, NFR-002).

Testing: the existing offline suite must pass after the changes; each defect gets red-first evidence — a test or captured CLI output showing the current wrong string first, then the fixed one.

## Requirements

### Functional Requirements

| ID | Requirement | Status |
|---|---|---|
| FR-001 | `cts run <missing>` (and any manifest read/parse failure) prints a single line in the `<adapter> manifest read/parse error:` convention instead of an F.1 validation violation; genuine validation violations keep the F.1 wrapper. Pins to satisfy: `tests/unit/cli.test.ts:392-397` and `tests/report/binding-static-sources.test.ts:64-66` (union contract + snapshot); the `tests/cts/suite.test.ts:31-37` guard is collection-time and needs no branch. Plan decides throw-vs-discriminate given the union-contract pin (DQ-1). | Proposed |
| FR-002 | `run --config <missing>` names the given/resolved path. The real emitter is `failure()` at `src/cli/repo-inputs.ts:12-14` → `Repository input ${JSON.stringify(path)} ${reason}.` — the earlier "Repository configuration" example was the issue's misquote; `tests/repo/config.test.ts:27/:32` pin substrings through the SAME emitter (layer inputs), so the quoted path must stay. The error DOES pass through `safeDiagnostic` (command handler `repo-run.ts:204-205`), and `portableDiagnosticText` (`src/cli/report/static.ts:700-707`, `locate=()=>undefined`) rewrites absolute paths to `[absolute path]` per the portability model (`portableComponents`, `finding-policy.ts:113-117`) — an absolute-path example cannot ship as written; the path form (given vs resolved, portable) is a plan decision. | Proposed |
| FR-003 | `memory run --behavioral --replay` success summary reports the probe count (e.g. `all 2 probe(s) passed` or a combined count); the static-only output stays byte-identical (NFR-001); the `legacy-expected.json` pins (L127/L132) stay untouched because the change is scoped to behavioral-mode summaries. | Proposed |
| FR-004 | `memory-utilization` without a reachable endpoint attributes the failure to the missing endpoint per BD-002: when every arm errors with connection/endpoint-class failures, the failure carries an explicit "no reachable endpoint" reason instead of baseline-invalid / all-refuse. Corrections from the post-spec squad: (1) `verdict.ts` carries no error data (errors flatten to message strings upstream: `index.ts:204-207`, `client.ts:288-291`) — the attribution seam must capture the error class upstream; (2) "marked errored" has no existing case status and exit 2 is forbidden (BD-002 keeps exit 1; the in-repo "every run errored → endpoint fatal → exit 2" convention at `index.ts:983-992`/`:1874-1879`, corpus-pinned `legacy-expected.json:105-109`/`:335-344`, is explicitly declined); (3) the corpus rows `legacy-expected.json:135-142` pin the current wording — **resolved BD-003: regenerate the rows under the new attribution + bump the matrix revision**, applied on top of #217's wording (C-005); (4) the reworded "rubric" is versioned (`docs/rubric/memory-utilization-taxonomy.md:2` v2.0.0, breaking-change contract `:31-33`) — versioning implication to name in plan; (5) **resolved BD-004**: attribution scoped to connection-class failures only (unreachable/fetch-throw); HTTP-status failures (reachable endpoint, 401/500) keep current wording; plan adds the typed client error (the shared `chat request to <host> failed:` prefix at `client.ts:288-305` is only fragilely separable by substring); the "every arm errors" quantifier = every run of every probe in the case and `measurement.verdict` stays `baseline-invalid` (string-only change, C-002 satisfied) per the ledger recommendation — plan finalizes the exact strings. FR-009/NFR-003 behavior unchanged: endpoint always constructed (NFR-003 BYOM); errored run counts as failed run (FR-009); no preflight, no silent skip. | Proposed |
| FR-005 | Discrimination controls are distinguishable in the human summary for skills and a2a — corrections from the squad: the adapters do NOT share one inversion. skills: `passed: (control?.controlDiscriminated ?? verdict.passed) && !hasStale` (`index.ts:2219-2228`); a2a: `applyControlInversion` (`a2a/index.ts:346-361`) flips `passed` and records `detail.controlInverted` + `detail.graderRawPassed` — `controlDiscriminated` does not exist in a2a, and the a2a human surface is `formatA2aSummaryHuman` (counts from `detail.controlInverted && passed`). A separate controls count, e.g. `skills: PASS — X/Y cases passed (1 control held), Z failed`, per adapter; the zero-control format must be stated (pinned: `tests/skills/cli.test.ts:211` "15/15 cases passed, 0 failed, 2 skipped", `:687`/`:718` byte-exact; legacy `skills.human` `legacy-expected.json:195-197`). Guide/help document where the raw grader result lives (`graderRawPassed` retained, `passed` inverted); the doc surface is unnamed so far (no `guide` command; `docs/guides/` has 13 pages; #154 WP3 sweeps later) — plan names it. `[CONTROL-HELD]` (the issue's option 1) is **dropped (BD-005)** — the controls-count vocabulary + docs suffice; no new mechanism. **Resolved BD-003: the same corpus regeneration covers the held-control rows `:347`/`:357`.** behave: no control concept — nothing to align, nothing added. | Proposed |

FR-001–FR-003 and FR-005 are independent of each other at the code-region level (L4-F6: wording-level coupling exists via the shared legacy corpus and adjacent `src/cli/index.ts` regions — sequencing note for plan); FR-004 is independent of them too (BD-002 resolved the only gate the issue attached to it), subject to the shared-corpus constraint (C-005/R2-08).

### Non-Functional Requirements

| ID | Requirement | Threshold | Status |
|---|---|---|---|
| NFR-001 | Static-only memory output is byte-identical. | `legacy-expected.json` pins (L127/L132) untouched; the static-only fixture test passes unchanged. | Proposed |
| NFR-002 | Report-JSON measurements (the pinned surface) are unchanged by FR-005. | Report-JSON fixtures unchanged apart from the human-summary strings FR-005 adds; the measurement fields themselves byte-identical. | Proposed |
| NFR-003 | FR-009 behavior is unchanged (BD-002). | No preflight; the endpoint is always constructed; an errored run still counts as a failed run. | Proposed |
| NFR-004 | The full offline suite passes; no new test requires the network. | `pnpm test` green offline on the mission branch. | Proposed |

### Constraints

| ID | Constraint | Status |
|---|---|---|
| C-001 | No FR-009 design change (no sop-style preflight) — BD-002 picks (b); (a) remains an owner decision if FR-009 behavior itself should ever change. | Proposed |
| C-002 | No verdict-precedence change beyond the FR-004 attribution fix. | Proposed |
| C-003 | No cassette-format change (M43 #211 owns the replay side; M44 #212 the recording side). | Proposed |
| C-004 | The `sop`/`crosslayer` missing-endpoint conventions (#98) stay as they are. | Proposed |
| C-005 | The M40 region of `src/cli/index.ts` (deprecation-notice wording, draft PR #217) is out of scope; this mission edits different regions of the same file. `tests/report/fixtures/legacy-expected.json` is SHARED with #217 (stderr lines :348/:352/:365+; `index.ts:1338`): corpus updates for FR-004/FR-005 must apply on top of #217's wording — `capture-legacy.ts` regeneration from a checkout without landed M40 changes silently reverts it. Landing order with M40 is a landing-time concern (BD-001). | Proposed |

## Success Criteria

| ID | Criterion |
|---|---|
| SC-001 | `cts run <missing>` prints one line in the `<adapter> manifest read/parse error:` convention; a test covers it; the genuine-violation path still reports F.1 violations. |
| SC-002 | `run --config <missing>` names the given/resolved path (not just the basename); the redaction contract for the stderr line is confirmed; a test covers it. |
| SC-003 | `memory run --behavioral --replay` success summary reports the probe count; tests cover both modes; the static-only output and its fixtures stay byte-identical. |
| SC-004 | `memory-utilization` without an endpoint attributes the failure to the missing endpoint (BD-002 wording); the FR-009 contract is intact; a test covers the attribution. |
| SC-005 | Skills and a2a human summaries distinguish control-held cases and are documented; the report-JSON measurements stay unchanged. |
| SC-006 | The full offline suite passes on the mission branch. |

## Legal

No AI Act surface: this mission changes CLI error/summary wording and attribution logic. No AI Act role or high-risk claims are made; there are no evidence fields to fill, so the "evidence fields; legal analysis pending" placeholder does not apply here. Credential handling is untouched — no secret is read, stored or echoed differently.

## Done when (issue #210 acceptance, verbatim)

- [ ] `cts run <missing>` prints one line in the `<adapter> manifest read/parse error:` convention; a test covers it.
- [ ] `run --config <missing>` names the given/resolved path (not just the basename); the redaction contract for the operational stderr line is confirmed; a test covers it.
- [ ] `memory run --behavioral --replay` success summary reports the probe count; the static-only output stays byte-identical and its fixtures untouched; tests cover both modes.
- [ ] `memory-utilization` without an endpoint attributes the failure to the missing endpoint per OQ-5's decision; FR-009 behavior changes only if the owner picks (a).
- [ ] Control cases are distinguishable in the human summary (skills and a2a) and documented; the report-JSON measurements stay unchanged.
- [ ] The full offline suite passes.

> OQ-5 is resolved: BD-002 binds option (b) (operator decision 2026-12-12, Decision Moment `01M9PGH1BWDGHXY7W4TZ35GAS8`). The fourth line above quotes the issue's original condition; the decision is recorded in `decisions/` and bound by this spec.

## Mission source (Issue #210, key passages)

> Make what the CLI says when a run fails or finishes accurate, consistent, and correctly attributed.
>
> Robbie found and reproduced three defects at the dev SHA: `cts run <missing>` reports an unreadable manifest as a two-line validation violation instead of a single-line execution error — read failures are funneled into F.1 violations (cts/manifest.ts#L260-L264), while every other adapter uses the `<adapter> manifest read/parse error:` convention; `run --config <missing>` reports the missing config by basename only because `loadRepoConfig` splits root/basename before checking (repo-config.ts#L58-L62, src/cli/repo-inputs.ts:12-28); the memory replay success summary says "all 0 case(s) passed" while behavioral probes ran (memory/index.ts#L491-L492 counts `resolvedManifest.cases` — static only; reproduced live on the repo's own cassette fixture: recall+privacy probes passed, summary said 0).
>
> And `memory-utilization` without an endpoint converges on baseline-invalid/"every arm scored zero passes … the model may have refused" (exit 1, no configuration explanation) — premise correction from the investigation: this is documented FR-009 design … the defect is the **misattribution wording**, and a preflight-style fix would be a design change, not a bug patch. No test pins either of finding 9's strings.
>
> **Round 2 (finding 17 — folded in).** Robbie confirmed that skills discrimination controls report the case `passed: true` when the control held — i.e. when the bad answer was correctly failed — with `graderRawPassed: false` present in the JSON, report and markdown but no control vocabulary in the human summary, so a reader can mistake it for a product pass (a QA agent nearly reported it as a blocker). behave has no discrimination-control concept; memory-utilization words the held reason but prints it only on failure. This folds into M42 rather than becoming its own mission: same output-accuracy surface, same `src/cli/index.ts` region, same wave, and no filed issue covers control wording.
>
> Work packages: 1. `cts run`: distinguish read failure from validation. 2. `run --config`: include the given/resolved path. 3. Memory replay summary counts behavioral probes (static-only output byte-identical). 4. `memory-utilization` attribution (OQ-5). 5. Control cases distinguishable in the human summary (skills and a2a). WP1–WP3 and WP5 are independent; WP4 was gated on OQ-5.
>
> **OQ-5 — memory-utilization approach**: (a) sop-style preflight … (b) keep running, fix the attribution … **Recommend (b)** per Robbie's evidence ("more surgical"; resolves the misattribution without a design change).
>
> Scope: No FR-009 design change unless OQ-5 picks (a). No change to verdict precedence beyond the attribution fix. No cassette-format change. The `sop`/`crosslayer` missing-endpoint conventions (#98) stay as they are.
>
> (Squad annotation — outside the quoted source: OQ-5 resolved by BD-002 option (b); the resolution notes were moved out of the quote in the R4 errata pass.)