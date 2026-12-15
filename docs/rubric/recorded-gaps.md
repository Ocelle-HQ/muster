---
version: "1.0.0"
date: "2026-07-31"
status: "normative"
---

# Recorded-Gaps Register

Current and resolved findings in muster's behavioral and static checks, each with
the schema `id` / `title` / `evidence` / `what-was-tried`
/ `why-left` / `closes-when` / `status` (FR-003, Key Entities). An entry
missing any of these seven fields is incomplete — that is exactly what
`scripts/check-register-schema.mjs` mechanically enforces, so this register
cannot silently decay into a bare-titles TODO list.

`status` is one of `tracked-defect` (has, or should have, an open issue; not
yet resolved) or `accepted-tradeoff` (a deliberate, possibly-permanent
design choice — closing the underlying GitHub issue does not mean the entry
should be deleted; see the Edge Cases in `spec.md`), or `resolved`
(retained as historical evidence).

---

### RG-001 — Live control gate satisfiable by a dead endpoint

- **id**: RG-001
- **title**: Live control gate satisfiable by a dead endpoint
- **evidence**: The original live Skills CTS assertion accepted any overall failed verdict, including one caused entirely by endpoint errors. [Original assertion](https://github.com/Ocelle-HQ/muster/blob/b30d4fd853a4b7c8eca5ea04d411afcd2e41447f/tests/cts/skills-suite.test.ts#L420-L425) · [Issue #76](https://github.com/Ocelle-HQ/muster/issues/76)
- **what-was-tried**: PR #109 added `checkControlDiscriminated` (`src/adapters/skills/trigger.ts:518`) and wired it into the live Skills CTS. The check requires positive observed run counts on both axes, zero errored runs, a valid should-trigger rate strictly below a finite threshold in [0, 1], and an overall failed verdict.
- **why-left**: The documentation mission recorded the defect for a separate code change. This entry preserves the original finding.
- **closes-when**: Satisfied by the stricter control assertion in #109. Offline tests cover the check; the live path runs only when an endpoint is configured.
- **status**: resolved

### RG-002 — `isControl` exit-code semantics diverge between `skills` and `a2a`

- **id**: RG-002
- **title**: `isControl` exit-code semantics diverge between `skills` and `a2a`
- **evidence**: `applyControlInversion` (`src/adapters/a2a/index.ts:346-361`) makes a completed A2A control pass when its grader finds nonconformance. A control with no verdict fails with `errored: true` (#120). A firing skills control counts as a failure and yields exit 1 (garrison-hq/muster#77).
- **what-was-tried**: none — this is a by-design difference between the two adapters, not yet reconciled.
- **why-left**: reconciling requires a behavior decision (which adapter's convention is canonical) that is out of this docs-only mission's scope.
- **closes-when**: a muster FR picks one convention and the other adapter is migrated to match it.
- **status**: tracked-defect

### RG-003 — Single-tool bias in the should-trigger axis

- **id**: RG-003
- **title**: Single-tool bias in the should-trigger axis
- **evidence**: `gradeAxis` (`src/adapters/skills/trigger.ts:213`) — the aggregate-rate calculation that produces the same 1.0 rate for a placeholder-description skill (10/10) as for a purpose-built weather skill (30/30); garrison-hq/muster#82 (P3/enhancement). Not literally identical raw scores — muster#82's own "identical" framing overstates this; the shared quantity is the normalized rate, not the count.
- **what-was-tried**: none — this is the grader's current, shipped aggregate-rate design; no alternative discriminative axis has been prototyped.
- **why-left**: fixing requires a richer discriminative axis design sensitive to description quality, independent of tool-set cardinality — future work, out of this docs-only mission's scope.
- **closes-when**: a should-trigger axis exists that discriminates by description quality rather than only by aggregate trigger rate.
- **status**: tracked-defect

### RG-004 — Crosslayer contradiction detector's accepted false-negative surface

- **id**: RG-004
- **title**: Crosslayer contradiction detector's accepted false-negative surface
- **evidence**: `stripHtmlComments` (`src/crosslayer/contradiction-lint.ts:303`) — one of PR#85's two fixes (the other being the subject-matter gate); `Accepted false-negative surface` (`docs/rubric/crosslayer-contradiction-gate.md:88`) documents the deliberately-accepted remaining gap: paraphrase conflicts with zero shared word stems are systematically missed; garrison-hq/muster#84 (closed), PR#85 (merged, `16f0d34c3`).
- **what-was-tried**: HTML-comment-body-leakage stripping (3 of 9 bad pairs) and a subject-matter gate; a broader semantic-similarity gate was considered and rejected as out of scope for PR#85.
- **why-left**: the tradeoff is accepted by design — see the rubric document's own "Accepted false-negative surface" reasoning.
- **closes-when**: never, by design, unless a semantic (non-lexical) similarity check is added as new scope.
- **status**: accepted-tradeoff

### RG-005 — Heartbeat behavioral cases time out once an endpoint is configured

- **id**: RG-005
- **title**: Heartbeat behavioral cases time out once an endpoint is configured
- **evidence**: The fixture suite used to call `runManifest` (`src/adapters/heartbeat/index.ts:544`) with the caller's endpoint settings even in tests for static results. With `MUSTER_ENDPOINT` set, 10 of 118 tests hit Vitest's 5-second timeout. [Original fixture call](https://github.com/Ocelle-HQ/muster/blob/cfc7c8852c94dab608cb624a8b511043a2b887c9/tests/heartbeat/fixture-suite.test.ts#L225) · [Issue #75](https://github.com/Ocelle-HQ/muster/issues/75)
- **what-was-tried**: Ordinary fixture tests now use `runOfflineManifest` (`tests/heartbeat/fixture-suite.test.ts:53`), which clears both endpoint variables during the run and restores them afterward. The dedicated live test follows `resolveEndpointBaseUrl` (`tests/heartbeat/fixture-suite.test.ts:329`) and uses the 600,000 ms `LIVE_MANIFEST_TIMEOUT_MS` (`tests/heartbeat/fixture-suite.test.ts:341`). The shipped runner keeps its existing behavior.
- **why-left**: The documentation mission recorded the defect for a separate test-suite fix. This entry retains the original evidence.
- **closes-when**: Satisfied by the offline fixture isolation and the dedicated live timeout. With the same in-process mock delaying each response by 600 ms, the 5-second control timed out after eight of nine replies. The dedicated budget let all nine replies complete.
- **status**: resolved

### RG-006 — No published rubric for four adapters

- **id**: RG-006
- **title**: No published rubric for the tools, memory, heartbeat, or crosslayer adapters
- **evidence**: `MUSTER_RUBRIC_CITATION` (`src/crosslayer/contradiction-lint.ts:37`) — crosslayer's findings cite an in-code string constant rather than a published rubric document, unlike the six documents indexed at `docs/rubric/index.md`.
- **what-was-tried**: none — "every check cites a rubric" is currently aspirational for these four layers.
- **why-left**: publishing a rubric for non-Spec-Kitty layers is not this docs-only mission's job (per garrison-hq/muster#60 §11).
- **closes-when**: each of the four adapters publishes its own `docs/rubric/*.md` document and this index is updated to list it.
- **status**: accepted-tradeoff

### RG-007 — `behave`/`a2a` and `skills`/`sop` disagree on what a dead endpoint means for the exit code

- **id**: RG-007
- **title**: `behave`/`a2a` and `skills`/`sop` disagree on what a dead endpoint means for the exit code
- **evidence**: endpoint-fatal exit 2 in `doBehaveRun` (`return 2` (`src/cli/index.ts:1003-1012`)) and `doA2aBehavioralRun` (`return 2` (`src/cli/index.ts:1903-1907`)) vs. no such special case, exit 1 on any failure in `doSkillsRun` (`return ok ? 0 : 1` (`src/cli/index.ts:2455`)) and `doSopRun` (`report.passed ? 0 : 1` (`src/cli/index.ts:2587`)); garrison-hq/muster#78, reproduced live against `skills run` (`skills: FAIL — 1/3 cases passed, 2 failed`, `$?` = 1).
- **what-was-tried**: none — discovered during this mission's own verification pass; not previously reconciled.
- **why-left**: **this is not "two valid per-adapter designs" left as an intentional divergence.** `contracts/cli.md`'s own uniform exit-code rule (`execution error` (`kitty-specs/cts1-conformance-harness-01KTS86B/contracts/cli.md:8`)) specifies that an endpoint unreachable for the entire run is an execution fault, exit 2. `behave` and `a2a` implement that contract; `skills` and `sop` do not — they exit 1 for the same condition, indistinguishable from an ordinary graded failure. That makes this an **open product question, not a closed design decision**: either the contract should be amended to bless a documented per-adapter divergence, or `skills`/`sop` should be fixed to match the contract they already claim to implement (garrison-hq/muster#78). Reconciling either way is a behavior change to four adapters, out of this docs-only mission's `write_scope` — recorded here, not resolved here.
- **closes-when**: a muster FR either (a) amends `contracts/cli.md` to explicitly document a per-adapter exception for `skills`/`sop`, or (b) migrates `skills`/`sop` to exit 2 on total-endpoint-failure, matching `behave`/`a2a` and the contract's current uniform wording. Either resolution closes this entry; leaving the contract and the code disagreeing does not.
- **status**: tracked-defect

### RG-008 — Judge OR-of-two-positions leniency

- **id**: RG-008
- **title**: Judge OR-of-two-positions leniency
- **evidence**: `verdictA || verdictB` (`src/adapters/openclaw-sop/judge.ts:282-284`) — a k-of-n run passes if *either* the "Answer A" or "Answer B" order-swap call voted PASS, not requiring both to agree.
- **what-was-tried**: none — this is the judge's current, shipped design, not a bug being actively worked.
- **why-left**: requiring both swap positions to agree would materially change the judge's leniency/strictness balance, a grading-semantics decision out of this docs-only mission's scope.
- **closes-when**: a muster FR revisits the order-swap aggregation rule and either affirms OR-of-two as intentional (converting this entry to `accepted-tradeoff`) or requires both positions to agree (AND-of-two) and migrates the implementation.
- **status**: tracked-defect

### RG-009 — `xfail` mechanism is a fixture convention, not a manifest-level feature

- **id**: RG-009
- **title**: `xfail` mechanism is a fixture convention, not a manifest-level feature
- **evidence**: `xfail_discrimination_control` (`examples/behave/manifest.yaml:34-45`) — the shipped discrimination-control case is named with an `xfail_` prefix and a comment ("EXPECTED TO FAIL... Do not \"fix\" it"), but nothing in the manifest schema or runner recognizes `xfail_` as special; it is pure human-readable convention.
- **what-was-tried**: none — the naming convention has been sufficient so far because the case is small and well-commented.
- **why-left**: a first-class `xfail: true` manifest field (distinguishing "this case is supposed to fail" from "this case failed unexpectedly") is a schema/runner change, out of this docs-only mission's scope.
- **closes-when**: the manifest schema gains an explicit `xfail` (or equivalent) field and the runner reports xfail cases distinctly from ordinary failures.
- **status**: tracked-defect

### RG-010 — Skills static cases never compare `expectations.violations`

- **id**: RG-010
- **title**: Skills static cases never compare `expectations.violations`
- **evidence**: Prior to #74, the static skills runner derived `passed` solely from `ok === c.expectations.ok` and ignored `expectations.violations`. [Source before the fix](https://github.com/Ocelle-HQ/muster/blob/b5fd4d85e51a3993d4d20e06d1d1c1c36476bff3/src/cli/index.ts#L1487). Register anchor for the comparison: `c.expectations.ok` (`src/cli/index.ts:2083`).
- **what-was-tried**: none — the static runner's `ok`-only comparison predates this mission; no comparison logic for `expectations.violations` has been attempted despite fixtures already declaring violation shapes.
- **why-left**: adding a violations-shape comparison is a behavioral change to the static skills runner, out of this docs-only mission's scope.
- **closes-when**: `runStaticSkillCase` additionally compares `c.expectations.violations` (when present) against the actual `allViolations` and fails the case on a mismatch.
- **status**: tracked-defect

**Resolved (2026-11-28).** Static skills cases now require the declared `ok` value and an exact path and severity match on one actual finding for each declared pair. Extra findings are allowed. An omitted or empty list requires no pairs. See the [public CLI regression for expected static findings](https://github.com/Ocelle-HQ/muster/blob/main/tests/skills/cli.test.ts#L633).

### RG-012 — SOP static-drift findings are always `severity: "warning"`, never `"error"`

- **id**: RG-012
- **title**: SOP static-drift findings are always `severity: "warning"`, never `"error"`
- **evidence**: `checkRuleTextPresence` (`src/adapters/openclaw-sop/manifest.ts:428-447`) hard-codes `severity: "warning"` for every `RULE_DRIFT`/`TOOL_DRIFT` finding; `f.severity !== "error"` (`src/adapters/openclaw-sop/index.ts:156`) means static drift can never by itself make `ok: false` for a manifest run.
- **what-was-tried**: none — this is the current, shipped severity classification, not a bug being actively worked.
- **why-left**: promoting static drift to `error` (making it manifest-run-blocking) is a severity-policy decision out of this docs-only mission's scope, and would need its own discrimination-control-style justification per the charter.
- **closes-when**: a muster FR either affirms `warning`-only as intentional (converting this entry to `accepted-tradeoff`) or promotes drift findings to `error` severity and updates `checkRuleTextPresence`/`checkToolDrift` accordingly.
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
