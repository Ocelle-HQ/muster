---
work_package_id: WP03
title: Deliver the comparison command and versioned evidence
dependencies:
- WP01
- WP02
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- NFR-001
- NFR-002
- C-001
- C-002
tracker_refs: []
planning_base_branch: feat/competing-skill-routing
merge_target_branch: feat/competing-skill-routing
branch_strategy: Planning artifacts for this mission were generated on feat/competing-skill-routing. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/competing-skill-routing unless the human explicitly redirects the landing branch.
subtasks:
- T007
- T008
- T009
- T010
- T011
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent:
- src/adapters/skills/compare.ts
- src/cli/skills-compare.ts
- tests/unit/skills-compare-cli.test.ts
- examples/skills-compare/support-routing.yaml
- examples/skills-compare/track-order/SKILL.md
- examples/skills-compare/manage-return/SKILL.md
- examples/skills-compare/scripted.mjs
- docs/rubric/skills-compare.md
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/adapters/skills/compare.ts
- src/cli/index.ts
- src/cli/skills-compare.ts
- tests/unit/skills-compare-cli.test.ts
- examples/skills-compare/support-routing.yaml
- examples/skills-compare/track-order/SKILL.md
- examples/skills-compare/manage-return/SKILL.md
- examples/skills-compare/scripted.mjs
- docs/rubric/skills-compare.md
- README.md
role: implementer
tags: []
shell_pid: "21254"
---
# WP03 · Deliver the comparison command and versioned evidence

Load .claude/agents/node-norris.md and read spec.md, plan.md, research.md, data-model.md, quickstart.md and tasks.md before editing. Implement only in the orchestrator-materialized lane. Read the shared-file table, hand-back points and orchestration rules. Scope new files to create_intent and edits to owned_files. Use session scratch with m21-wp03 prefix for planted failures and logs.

## T007 · Exercise the public command red first

Test real runCli with credential-free scripted fetch/loopback. Include correct, swapped, none, unknown, multiple, malformed JSON, truncated body after successful headers, non-2xx sentinel and later valid attempt, missing endpoint, unreachable endpoint and ambiguous-only. Assert zero requests for invalid late input, one-per-repeat otherwise, full ordered tools with exact names/descriptions and no parameters, user text only, no labels, auto tool choice and omitted sampling.

## T008 · Collect and grade attempts

Drive WP01 validated rows and WP02 transport/classifier serially. Derive counts from typed attempt events; implement all spec arithmetic, confusion ordering, repeated wrong attempts with one source ID, and the count reconciliation and status/exit matrix. Plant mixed valid/error ambiguous observations: zero scored, null accuracy and exit 1. Provide comparison-only credential-safe endpoint identity using data-model.md's raw-form eligibility; test same-origin deployment paths, malformed URLs, userinfo/path/query/fragment sentinels, /v1?, and normalized dot segments.

## T009 · Render public evidence and human output

Wire CLI subgroup, existing global --json/environment/alias handling and safe diagnostics. Pin every public key/tag in data-model.md with independent consumer assertions including normalized identity, repeat indices, queries, routeCounts and errorCounts. Test absent vs none, correct/scored and scheduled/attempted totals, wrong pair and source IDs, ambiguity, identifiable unknown/multiple names, and escaping of labels. Preserve skills run command, public output and warning precedence; test alias-only stderr and silent canonical precedence. Test both default gpt-4o-mini and an explicit model in the actual request and JSON report. With synthetic keys capture Authorization for MUSTER_API_KEY precedence and OPENAI_API_KEY fallback; assert neither secret appears on stdout/stderr.

## T010 · Ship the worked example and rubric

Set runs: 1 explicitly in the example manifest so four queries schedule four attempts. Keep the default-three control in WP01. Use exactly the two package-direction prompts, address change and ambiguous question in quickstart.md and the accepted spec. Script four observations with one mixed-run child exit 1, check exact totals, names and source IDs, enforce bounded child/cleanup and driver exit 0 only on expected outcome. Plant inherited MUSTER_API_KEY and OPENAI_API_KEY sentinel settings, assert no Authorization reaches loopback. Document optional live use on same manifest, independent M22 evidence reading, owned choices, raw schema v1 and exit codes in the public rubric linked from README via the absolute public Ocelle-HQ/muster repository URL. Verify the installed-reader link offline against the tracked target; keep the package allowlist unchanged.

## T011 · Verify packaged and legacy paths

Run Node 22 frozen install as needed, strict type checks, build, full tests and baseline built CLI/CTS smoke; use package dry-run to verify bundled skills, manifest and script. Invoke actual driver with absolute path from outside checkout. Hold credentials/live model out of acceptance. Record clean command outputs and any skipped opt-in run. Compare single-target test outcomes, fixtures and controls. Trace every spec criterion to explicit command or test and hand off to orchestrator.

## Acceptance and hand-back

Report the red-first diagnostic, plant, restored green outcome, commands, affected files, and any deviations. Reviewer-renata independently replays the negative and positive proofs. Agents perform no Git/GitHub writes or state transitions. Orchestrator owns check, commit, review transition and integration.

## Activity Log

The orchestrator appends the implementer’s files, red-first proof, restored gate counts and decisions in this main-checkout log before independent review.
- 2026-11-30T15:28:38Z – codex – shell_pid=13974 – Assigned agent via action command
- 2026-11-30T15:28:52Z – codex – shell_pid=14378 – Assigned agent via action command

# M21 WP03 implementation evidence

T007–T011 completed in lane-c on Node v22.23.5 with the previously frozen workspace dependency installation. Every heavy build/test invocation used the heavy wrapper once. No Git, GitHub or task-state mutation by implementer.

Changed files: README.md; docs/rubric/{index,skills-compare}.md; site/src/content/docs/reference/cli.md; examples/skills-compare/{support-routing.yaml,scripted.mjs,track-order/SKILL.md,manage-return/SKILL.md}; src/adapters/skills/compare.ts; src/cli/{index,skills-compare}.ts; tests/unit/skills-compare-cli.test.ts. The corpus index entry and CLI reference were authorized. No changelog or package allowlist change. CLI loads the command at dispatch, keeping other command behavior and extant normative code anchor line numbers stable.
- 2026-11-30T15:36:17Z – codex – shell_pid=14378 – Ready for review
- 2026-11-30T15:36:19Z – codex – shell_pid=21254 – Started review via action command
- 2026-11-30T15:37:47Z – codex – shell_pid=21254 – Independent GPT review approved. Evidence in kitty-specs/competing-skill-routing-01M8PFY5/reviews/WP03-review.md.

## Red, negative controls, restoration

- Before implementation, `heavy pnpm exec vitest run tests/unit/skills-compare-cli.test.ts` failed on the production runCli contract: JSON.parse raised “Unexpected end of JSON input” because missing-endpoint comparison had no report (1 failed). Recorded in m21-wp03-red.log.
- On a scratch copy remove the `errors ||` exit-1 predicate from src/cli/skills-compare.ts. `heavy pnpm exec vitest run tests/unit/skills-compare-cli.test.ts -t "continues after stream"` fails: expected exit 1, received 0. Two errors plus a valid abstention on an ambiguous row have zero scored/accuracy null; errors must still fail the run.
- In a scratch copy of the shipped driver remove MUSTER_API_KEY and OPENAI_API_KEY from env exclusion. Run with both set to synthetic sentinels. Driver rejects its loopback observation: “loopback received an Authorization header”; exit 1. The untouched driver passed from /tmp with both credentials, both endpoint variables and model seeded; no Authorization reached loopback. Logs m21-wp03-plant-{ambiguous,auth}.log and m21-wp03-driver.json.
- Real repo full gates initially caught a missing rubric index row and shifted historical CLI anchors. Added the authorized index entry and kept the new import inside the command handler. `node scripts/check-rubric-citations.mjs` and `node scripts/check-register-schema.mjs docs/rubric/recorded-gaps.md` both return OK.
- Restored `heavy pnpm exec vitest run tests/unit/skills-compare-cli.test.ts`: 22 passed. `heavy pnpm typecheck`, `heavy pnpm typecheck:tests`, `heavy pnpm build`: each exit 0. `heavy pnpm test`: 104 files, 2197 passed, three skipped (same skipped count as baseline), no failures. Logs m21-wp03-{green,typecheck,typecheck:tests,build,full}.log. `git diff --check` clean.

## Acceptance trace

- SC-001 / FR-001–002: real CLI preflight proves no dispatch for invalid last label, duplicate ID/candidate, missing directory and reserved name. Exact equality on independently constructed request bodies checks all candidate names and descriptions, order, no parameters/sampling, query text as sole user message, auto selection, model and eight dispatches in query/repeat order. Absolute manifest paths under an independent directory and the outside-checkout driver exercise relative skill resolution.
- SC-002 / FR-003–005: scripted example uses the two specified first-person package questions and explicitly schedules one repeat each. Driver independently requires CLI exit 1, four scheduled/attempted, three scored, two correct, accuracy 2/3, ordered named rows and tagged events, and the sole manage-return → track-order confusion sourced from returned. CLI suite pins repeated confusions, de-duplicated IDs, both tie breaks, route and error counts, ambiguous exclusion, scored denominator and human escaping.
- SC-003 / FR-003/004/006: real client responses cover correct, swapped, abstention, unknown, multiple, invalid JSON, interrupted successful response body, non-2xx with sensitive body and subsequent success. Coverage includes wholly unreachable endpoint, no configured endpoint, all-ambiguous pass and mixed ambiguous error. Absent observations retain schedule and have zero attempts and null accuracy.
- SC-004 / FR-005, C-002, NFR-001: exact independent deep equality asserts all keys and tags in the v1 evidence contract. Separate revisions change description, offered order, model and repeats. Same-origin arbitrary deployment paths, malformed URL, userinfo, query/fragment, bare query delimiter and dot segments are indeterminate. Both model paths, synthetic credential precedence/fallback and canonical/alias warning precedence are covered. Rubric documents independent consumers, reproducibility and exit codes.
- SC-005 / C-001, NFR-002: full suite plus `node dist/cli/index.js check souls/voice-frontdesk/Soul.md` (OK), `node dist/cli/index.js cts run cts/manifest.yaml` (28/28), `node dist/cli/index.js skills run examples/skills/manifest.yaml` (1 passed, 2 endpoint-dependent cases skipped). No single-target source/fixture/control changed.
- Packaging: `npm pack --dry-run --json` lists all four examples/skills-compare files; verified the public README rubric URL maps to the existing checked-out docs/rubric/skills-compare.md. From /tmp, execute `node <absolute lane>/examples/skills-compare/scripted.mjs` with inherited sentinel keys, endpoints and model: driver exit 0, expected CLI exit 1. Live endpoint run deliberately omitted under offline acceptance; rubric documents opt-in command using identical manifest.
- Generated prompt's terminology/review section selectors return “No charter section found” in this checkout. Applied the explicit project charter, repository, implementation and WP instructions. No unresolved operator decision or test failure.
