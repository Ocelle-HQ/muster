---
work_package_id: WP02
title: Suite grader input-error — gradeStaticLintCase consumes the parse result (FR-001, FR-003)
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-003
planning_base_branch: kitty/mission-a2a-card-parse-validation-01MA38JW
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on kitty/mission-a2a-card-parse-validation-01MA38JW. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into kitty/mission-a2a-card-parse-validation-01MA38JW unless the human explicitly redirects the landing branch; the mission branch reaches its merge target dev by pull request (plan branch contract).
subtasks:
- T007
- T008
- T009
- T010
history:
- at: "2026-12-18T18:05:45Z"
  actor: system
  action: "Prompt generated via /spec-kitty.tasks"
agent_profile: implementer-ivan
role: implementer
agent: omp
model: sonnet
execution_mode: code_change
owned_files:
- src/adapters/a2a/index.ts
- tests/a2a/invalid-card.test.ts
authoritative_surface: src/adapters/a2a/
create_intent:
- tests/a2a/invalid-card.test.ts
---

# WP02 — Suite grader input-error (FR-001, FR-003)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

## Objective

IC-02 (plan.md): the suite grading path consumes the WP01 parse result — `gradeStaticLintCase` (`src/adapters/a2a/index.ts:112-169`) returns `erroredResult(kase, diagnostic)` on `invalid-input` BEFORE any lint/JWS step (PD-2 suite half; PD-4 pre-empt). The well-formed path is untouched (FR-003 ratchet). One changed site.

## Context & Constraints (read first)

- `contracts/a2a-card-parse.md` §Suite grading contract — normative: the parsed branch is unchanged; the invalid-input branch returns `erroredResult` before any lint step with a non-empty deterministic diagnostic (reason class + fixture path + rubric citation); result properties `passed:false, skipped:false, errored:true, detail.error:<diagnostic>`.
- `plan.md` PD-2 (suite half), PD-4, IC-02 row; `spec.md` FR-001/FR-003/SC-004, C-002.
- Parse site: `index.ts:126` (`const card = parseAgentCard(cardRaw, discoveredFrom);`); `discoveredFrom` per-case override at `:125` (`kase.discoveredFrom ?? kase.cardSource`).
- Existing machinery — NO edits there: the file-read-failure guard (`index.ts:117-122`, preserved as the pre-existing sibling failure class), `erroredResult` (`index.ts:381-391`), `applyControlInversion` passthrough for errored results (`index.ts:346-361`), `failed` tally (`index.ts:630`), projection (`src/cli/report/static.ts:608-629`), suite exit (`src/cli/index.ts:1985`).
- Test-file pattern: `tests/a2a/control-errored.test.ts` — `runCase` helper (mkdtemp temp dir + inline manifest JSON + `runManifest` from `../../src/adapters/a2a/index.js`); invalid content is written into the temp dir, so this WP does NOT depend on WP04's fixtures. `VALID_CARD` is read from `tests/fixtures/a2a/cards/valid.json` (read-only use).
- Out of scope (C-002): `transport.ts`, `signature.ts`/JWS step of `lint.ts`, `applyControlInversion` semantics, the request planner.

## Subtasks

### T007 — Red: `tests/a2a/invalid-card.test.ts`

- **Purpose**: pin the input-error classification before the grader change (DIRECTIVE_034; red-first evidence).
- **Steps**: new test file following the `control-errored.test.ts` pattern (temp manifest via `runCase`-style helper; `MUSTER_A2A_ENDPOINT`/`MUSTER_A2A_TOKEN` deleted in `afterEach`). Cases, all `gradingClass: "static-lint"`, invalid content written inline to the temp dir:
  1. empty file, truncated JSON (`'{"name": "trunc'`), `null`, array (`[1, 2, 3]`), scalar (`42`) card contents → case result `passed:false`, `skipped:false`, `errored:true`, `detail.error` a non-empty string naming the reason class, the fixture path, and `docs/rubric/a2a-card-input.md`;
  2. file-read failure (`cardSource: "missing.json"`) → the EXISTING `Cannot read card fixture` errored result — distinct from invalid content, guard preserved;
  3. signed pre-empt (PD-4): a case with `signed: { jwksSource: "jwks/valid.json", expectVerified: true }` and invalid card content → the input-error result, NOT a signature finding (invalid input never reaches `lintCard`/JWS);
  4. control passthrough: `control: true` + invalid content → errored result returned unchanged by `applyControlInversion` — no `controlInverted` in `detail` (reuse the `expectErroredControl` shape from `control-errored.test.ts:100-104`);
  5. summary tally: an invalid case counts into `failed` (`index.ts:630`); `totalCases = passed + failed + skipped` identity holds.
- **Files**: `tests/a2a/invalid-card.test.ts` (new)
- **Validation**: `npx vitest run tests/a2a/invalid-card.test.ts` fails for the right reason — today the invalid contents parse to the silent `emptyCard` and lint clean (QA3-003/E2/E3), so the results are NOT errored. Record the red signature.

### T008 — Parse-site change in `gradeStaticLintCase`

- **Purpose**: the one changed site (PD-2 suite half).
- **Steps**: at `index.ts:126` switch `parseAgentCard(cardRaw, discoveredFrom)` → `parseAgentCardResult(cardRaw, discoveredFrom)` (import from `./card.js`); on `status:"invalid-input"` return `erroredResult(kase, formatInvalidCardDiagnostic(result.reason, discoveredFrom))` immediately — before the JWKS block and `lintCard`; on `status:"parsed"` continue unchanged using `result.card`. The read guard (`:117-122`) and every other site stay byte-identical.
- **Files**: `src/adapters/a2a/index.ts`
- **Validation**: T007 cases 1/3/4/5 go green.

### T009 — FR-003 ratchet + untouched-pin verification

- **Purpose**: the fix must not regress legitimate submissions (SC-004).
- **Steps**:
  1. in `invalid-card.test.ts`: a mixed temp manifest (one invalid case + the valid sibling `cards/valid.json`) → the invalid case is failed/errored and the valid sibling keeps its graded verdict and findings (well-formed path untouched);
  2. verify the untouched-pin set is green with NO edits to those files: `tests/a2a/manifest.test.ts:78-86` (totalCases identity), `:111-121` (`failed:0` → exit 0), `:133-146` (skipped-never-failed); `tests/a2a/control-errored.test.ts:113-118` (errored-control behavior).
- **Files**: `tests/a2a/invalid-card.test.ts` (assertions); the pin files are read-only here.
- **Validation**: **stop condition** — any failure in the untouched-pin set is a stop, not a re-pin.

### T010 — Scoped green + evidence

- **Steps**: `npx vitest run tests/a2a/invalid-card.test.ts tests/a2a/manifest.test.ts tests/a2a/control-errored.test.ts` green; `pnpm typecheck` green. Record gate counts + red-first evidence via `spec-kitty agent tasks add-history WP02 --note "..."` and the Activity Log.

## Test Strategy

- Vitest; scoped runs on the three named files (full suite is the WP04/mission gate — no parallel duplicate runs).
- `pnpm typecheck` after the source edit; offline only — no endpoint configured or read on the static path.

## Definition of Done

- One site changed in `src/adapters/a2a/index.ts`; `erroredResult`/`applyControlInversion`/tally/projection untouched.
- `tests/a2a/invalid-card.test.ts` green covering all five T007 groups + the T009 ratchet; untouched-pin set green without edits.
- Red-first evidence recorded; typecheck clean; edits confined to `owned_files`.

## Risks & Mitigations

- Control asymmetry (OQ-3, research.md:116-122): the `erroredResult` bucket is intrinsically never-inverted — the plan chose this bucket; do not relitigate with a finding-based alternative.
- Signed-case composition (PD-4): the pre-empt return happens before the JWKS/lint block — case 3 pins it.
- Untouched-pin drift → T009 stop-don't-re-pin rule.

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files`; nothing else in the tree may change.
- No network access in the offline suite.
- Any pin drift outside the deliberate-update sets named above is a stop, not a re-pin.