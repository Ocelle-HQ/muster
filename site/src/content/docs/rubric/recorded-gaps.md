---
title: Recorded gaps
description: Current and resolved findings in muster's behavioral and static checks.
---

Current and resolved findings in muster's behavioral and static checks, each with
the schema `id` / `title` / `evidence` / `what-was-tried`
/ `why-left` / `closes-when` / `status`. An entry missing any of these seven
fields is incomplete — that is exactly what `scripts/check-register-schema.mjs`
mechanically enforces, so this register cannot silently decay into a
bare-titles TODO list.

`status` is one of `tracked-defect` (has, or should have, an open issue; not
yet resolved) or `accepted-tradeoff` (a deliberate, possibly-permanent
design choice — closing the underlying GitHub issue does not mean the entry
should be deleted), or `resolved` (retained as historical evidence).

---

### RG-001 — Live control gate satisfiable by a dead endpoint

- **id**: RG-001
- **title**: Live control gate satisfiable by a dead endpoint
- **evidence**: The original live Skills CTS assertion accepted any overall failed verdict, including one caused entirely by endpoint errors. [Original assertion](https://github.com/Ocelle-HQ/muster/blob/b30d4fd853a4b7c8eca5ea04d411afcd2e41447f/tests/cts/skills-suite.test.ts#L420-L425) · [Issue #76](https://github.com/Ocelle-HQ/muster/issues/76)
- **what-was-tried**: PR #109 added `checkControlDiscriminated` (`src/adapters/skills/trigger.ts:516`) and wired it into the live Skills CTS. The check requires positive observed run counts on both axes, zero errored runs, a valid should-trigger rate strictly below a finite threshold in [0, 1], and an overall failed verdict.
- **why-left**: The documentation mission recorded the defect for a separate code change. This entry preserves the original finding.
- **closes-when**: Satisfied by the stricter control assertion in #109. Offline tests cover the check; the live path runs only when an endpoint is configured.
- **status**: resolved

### RG-002 — `isControl` exit-code semantics diverge between `skills` and `a2a`

- **id**: RG-002
- **evidence**: `applyControlInversion` (`src/adapters/a2a/index.ts:333-348`) makes a completed A2A control pass when its grader finds nonconformance. A control with no verdict fails with `errored: true` (#120). A firing skills control counts as a failure and yields exit 1 (garrison-hq/muster#77).
- **what-was-tried**: none — this is a by-design difference between the two adapters, not yet reconciled.
- **why-left**: reconciling requires a behavior decision (which adapter's convention is canonical) that is out of scope here.
- **closes-when**: a muster FR picks one convention and the other adapter is migrated to match it.
- **status**: tracked-defect

### RG-003 — Single-tool bias in the should-trigger axis

- **id**: RG-003
- **evidence**: `gradeAxis` (`src/adapters/skills/trigger.ts:211`) — the aggregate-rate calculation that produces the same 1.0 rate for a placeholder-description skill (10/10) as for a purpose-built weather skill (30/30); garrison-hq/muster#82. Not literally identical raw scores — the shared quantity is the normalized rate, not the count.
- **what-was-tried**: none — this is the grader's current, shipped aggregate-rate design; no alternative discriminative axis has been prototyped.
- **why-left**: fixing requires a richer discriminative axis design sensitive to description quality, independent of tool-set cardinality.
- **closes-when**: a should-trigger axis exists that discriminates by description quality rather than only by aggregate trigger rate.
- **status**: tracked-defect

### RG-004 — Crosslayer contradiction detector's accepted false-negative surface

- **id**: RG-004
- **evidence**: `stripHtmlComments` (`src/crosslayer/contradiction-lint.ts:374`) — one of PR#85's two fixes; `docs/rubric/crosslayer-contradiction-gate.md`'s own "Accepted false-negative surface" section documents the deliberately-accepted remaining gap; garrison-hq/muster#84 (closed), PR#85 (merged).
- **what-was-tried**: HTML-comment-body-leakage stripping and a subject-matter gate; a broader semantic-similarity gate was considered and rejected as out of scope.
- **why-left**: the tradeoff is accepted by design.
- **closes-when**: never, by design, unless a semantic (non-lexical) similarity check is added as new scope.
- **status**: accepted-tradeoff

### RG-005 — Heartbeat behavioral cases time out once an endpoint is configured

- **id**: RG-005
- **title**: Heartbeat behavioral cases time out once an endpoint is configured
- **evidence**: The fixture suite used to call `runManifest` (`src/adapters/heartbeat/index.ts:490`) with the caller's endpoint settings even in tests for static results. With `MUSTER_ENDPOINT` set, 10 of 118 tests hit Vitest's 5-second timeout. [Original fixture call](https://github.com/Ocelle-HQ/muster/blob/cfc7c8852c94dab608cb624a8b511043a2b887c9/tests/heartbeat/fixture-suite.test.ts#L225) · [Issue #75](https://github.com/Ocelle-HQ/muster/issues/75)
- **what-was-tried**: Ordinary fixture tests now use `runOfflineManifest` (`tests/heartbeat/fixture-suite.test.ts:53`), which clears both endpoint variables during the run and restores them afterward. The dedicated live test follows `resolveEndpointBaseUrl` (`tests/heartbeat/fixture-suite.test.ts:329`) and uses the 600,000 ms `LIVE_MANIFEST_TIMEOUT_MS` (`tests/heartbeat/fixture-suite.test.ts:341`). The shipped runner keeps its existing behavior.
- **why-left**: The documentation mission recorded the defect for a separate test-suite fix. This entry retains the original evidence.
- **closes-when**: Satisfied by the offline fixture isolation and the dedicated live timeout. With the same in-process mock delaying each response by 600 ms, the 5-second control timed out after eight of nine replies. The dedicated budget let all nine replies complete.
- **status**: resolved

### RG-006 — No published rubric for four adapters

- **id**: RG-006
- **evidence**: `MUSTER_RUBRIC_CITATION` (`src/crosslayer/contradiction-lint.ts:36`) — crosslayer's findings cite an in-code string constant rather than a published rubric document.
- **what-was-tried**: none — "every check cites a rubric" is currently aspirational for tools, memory, heartbeat, and crosslayer.
- **why-left**: publishing a rubric for these layers is not this docs-only mission's job.
- **closes-when**: each adapter publishes its own rubric document and the [rubric index](/muster/rubric/) is updated to list it.
- **status**: accepted-tradeoff

### RG-007 — `behave`/`a2a` and `skills`/`sop` disagree on what a dead endpoint means for the exit code

- **id**: RG-007
- **evidence**: endpoint-fatal exit 2 in `doBehaveRun` (`src/cli/index.ts:666`) and `doA2aBehavioralRun` (`src/cli/index.ts:1366`) vs. exit 1 on any failure in `doSkillsRun` (`src/cli/index.ts:1793`) and `doSopRun` (`src/cli/index.ts:1919`); garrison-hq/muster#78.
- **what-was-tried**: none — discovered during this mission's own verification pass.
- **why-left**: **this is not two valid per-adapter designs left as an intentional divergence.** `contracts/cli.md` specifies one uniform rule: an endpoint unreachable for the entire run is an execution fault, exit 2. `behave` and `a2a` implement that contract; `skills` and `sop` do not. This is an **open product question**: either the contract should be amended to bless a documented per-adapter divergence, or `skills`/`sop` should be fixed to match the contract they already claim to implement.
- **closes-when**: a muster FR either amends `contracts/cli.md` to document a per-adapter exception, or migrates `skills`/`sop` to exit 2 on total-endpoint-failure.
- **status**: tracked-defect

### RG-008 — Judge OR-of-two-positions leniency

- **id**: RG-008
- **evidence**: `verdictA || verdictB` (`src/adapters/openclaw-sop/judge.ts:271-273`) — a k-of-n run passes if either the "Answer A" or "Answer B" order-swap call voted PASS, not requiring both to agree.
- **what-was-tried**: none — this is the judge's current, shipped design.
- **why-left**: requiring both swap positions to agree would materially change the judge's leniency/strictness balance.
- **closes-when**: a muster FR either affirms OR-of-two as intentional or requires both positions to agree and migrates the implementation.
- **status**: tracked-defect

### RG-009 — `xfail` mechanism is a fixture convention, not a manifest-level feature

- **id**: RG-009
- **evidence**: `xfail_discrimination_control` (`examples/behave/manifest.yaml:34-45`) — the shipped discrimination-control case is named with an `xfail_` prefix and a comment, but nothing in the manifest schema or runner recognizes `xfail_` as special.
- **what-was-tried**: none — the naming convention has been sufficient so far.
- **why-left**: a first-class `xfail` manifest field is a schema/runner change.
- **closes-when**: the manifest schema gains an explicit `xfail` field and the runner reports xfail cases distinctly from ordinary failures.
- **status**: tracked-defect

### RG-010 — Skills static cases never compare `expectations.violations`

- **id**: RG-010
- **evidence**: Prior to #74, the static skills runner derived `passed` solely from `ok === c.expectations.ok` and ignored `expectations.violations`. [Source before the fix](https://github.com/Ocelle-HQ/muster/blob/b5fd4d85e51a3993d4d20e06d1d1c1c36476bff3/src/cli/index.ts#L1487). Register anchor for the comparison: `c.expectations.ok` (`src/cli/index.ts:1527`).
- **what-was-tried**: none — the static runner's `ok`-only comparison predates this mission; no comparison logic for `expectations.violations` has been attempted despite fixtures already declaring violation shapes.
- **why-left**: adding a violations-shape comparison is a behavioral change to the static skills runner.
- **closes-when**: `runStaticSkillCase` additionally compares `c.expectations.violations` (when present) and fails the case on a mismatch.
- **status**: tracked-defect

**Resolved (2026-11-28).** Static skills cases now require the declared `ok` value and an exact path and severity match on one actual finding for each declared pair. Extra findings are allowed. An omitted or empty list requires no pairs. See the [public CLI regression for expected static findings](https://github.com/Ocelle-HQ/muster/blob/main/tests/skills/cli.test.ts#L633).

### RG-012 — SOP static-drift findings are always `severity: "warning"`, never `"error"`

- **id**: RG-012
- **evidence**: `checkRuleTextPresence` (`src/adapters/openclaw-sop/manifest.ts:422-441`) hard-codes `severity: "warning"`; `f.severity !== "error"` (`src/adapters/openclaw-sop/index.ts:156`) means static drift can never by itself make a manifest run fail.
- **what-was-tried**: none — this is the current, shipped severity classification.
- **why-left**: promoting static drift to `error` is a severity-policy decision that would need its own justification.
- **closes-when**: a muster FR either affirms `warning`-only as intentional or promotes drift findings to `error` severity.
- **status**: tracked-defect

### RG-013 — Claude Code subagent documentation can change

- **id**: RG-013
- **title**: Claude Code subagent documentation can change
- **evidence**: The [Claude Code subagents guide](https://code.claude.com/docs/en/sub-agents), reviewed 2026-12-01 UTC, supplies the [static rule excerpts](https://github.com/Ocelle-HQ/muster/blob/main/docs/rubric/claude-subagent.md). The repository's 21 tracked agent definitions produce 17 `unknown-field` warnings for the local `roles` field and zero error findings.
- **what-was-tried**: Verified the published rule text, recorded its fetch date and tested passing and failing controls offline. The project metadata exceptions are `architect-alphonso.md`, `curator-carla.md`, `debugger-debbie.md`, `designer-dagmar.md`, `doctrine-daphne.md`, `frontend-freddy.md`, `generic-agent.md`, `implementer-ivan.md`, `java-jenny.md`, `node-norris.md`, `paula-patterns.md`, `planner-priti.md`, `python-pedro.md`, `randy-reducer.md`, `researcher-robbie.md`, `retrospective-facilitator.md`, and `reviewer-renata.md` under `.claude/agents/`.
- **why-left**: The vendor can update the guide independently. The offline checker intentionally retains the compatibility warnings for local metadata so that authors can see which field Claude Code ignores. Project definitions retain that metadata.
- **closes-when**: A versioned vendor contract covers these fields and the rubric and fixtures cite it.
- **status**: accepted-tradeoff

### RG-014 — Cursor project rule documentation can change

- **id**: RG-014
- **title**: Cursor project rule documentation can change
- **evidence**: The [Agents Window rules guide](https://docs.grok.com/build/agents-window/rules.md), reviewed 2026-12-01 UTC, supplies the [dated trigger table and format evidence](https://github.com/Ocelle-HQ/muster/blob/main/docs/rubric/cursor-rules.md). It distinguishes Agents Window and Terminal UI handling of project rules.
- **what-was-tried**: Verified the vendor rules and help sources, recorded their digests, and added paired offline fixture controls for the four documented trigger modes and local parsing decisions.
- **why-left**: The published documentation can change independently and supplies no complete glob grammar. Muster checks comma-list boundaries and labels the no-metadata default as a project interpretation.
- **closes-when**: A versioned vendor contract covers these format and trigger decisions and the rubric and controls cite that version.
- **status**: accepted-tradeoff
