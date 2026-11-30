---
work_package_id: WP03
title: Ship worked Souls and compatibility proofs
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-005
- FR-008
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/resolve-field-provenance
merge_target_branch: feat/resolve-field-provenance
branch_strategy: Planning artifacts for this mission were generated on feat/resolve-field-provenance. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/resolve-field-provenance unless the human explicitly redirects the landing branch.
subtasks:
- T011
- T012
- T013
- T014
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: examples/resolve-field-provenance/Soul.md
create_intent:
- examples/resolve-field-provenance/Soul.md
- examples/resolve-field-provenance/base.md
- examples/resolve-field-provenance/with-state/Soul.md
- examples/resolve-field-provenance/with-state/states.md
- tests/unit/resolve-explain-acceptance.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- examples/resolve-field-provenance/Soul.md
- examples/resolve-field-provenance/base.md
- examples/resolve-field-provenance/with-state/Soul.md
- examples/resolve-field-provenance/with-state/states.md
- README.md
- tests/unit/resolve-explain-acceptance.test.ts
tags: []
shell_pid: "30474"
---

# WP03 — Ship worked Souls and compatibility proofs

Read [spec](../spec.md), [plan](../plan.md), [data model](../data-model.md), [CLI contract](../contracts/explain.md) and [quickstart](../quickstart.md). Use only the owned files listed above.

## Subtasks and acceptance

- [ ] T011 Add a red-first end-to-end expectation for the exact quickstart commands. Supply two shippable trees using only listed files. Assert ordered 55/35/20 and the profile winner; assert the inherited state winner’s referenced file and full nested authored path.
- [ ] T012 Document runnable resolve commands, example output and which setting to edit in README.md. Check the input trees are included by package allowlist and resolve all references from shipped files. Open the printed author files and assert the actual YAML-path values match each winner.
- [ ] T013 Compare ordinary and explained lookup for supported fields of the checked-in composition/order, merge/scalar_replace (voice.formality), profiles/overlay (--profile concise, voice.verbosity) and state/base_explicit CTS cases. Use merge/null_value for unflagged byte parity; its dotted literal extension key is outside the explanation path grammar. Compare implicit/explicit canonical-json directly against checked-in expected bytes with no extra newline, and keep ordinary pretty JSON/YAML coverage.
- [ ] T014 Run pnpm exec vitest run tests/unit/resolve-explain-acceptance.test.ts; plant an incorrect expected winner and verify the test catches it before restoring. Run pnpm typecheck, pnpm typecheck:tests, pnpm build, pnpm test, and the built CLI check on souls/voice-frontdesk/Soul.md and cts run on cts/manifest.yaml. Record baseline differences and actual pass/fail.

## Review and hand-back

Use Node 22 and pnpm 10.27.0. Prefix each heavy suite/build with the shared heavy wrapper exactly once, serially. Give the orchestrator changed paths, base SHA, red-first failure, plant failure, removed-plant confirmation and green commands. Stop for scope exceptions or git/GitHub operations. The independent reviewer reruns the actual gates and hands back findings or approval. Only the orchestrator may commit, integrate, push or open a PR within operator authorization.

## Activity Log

The orchestrator appends dated main-checkout records of the implementer hand-back and reviewer disposition, listing files, gate counts, red-first and plant proofs, and decisions.
- 2026-11-30T15:35:57Z – codex – shell_pid=20891 – Assigned agent via action command

# M23 WP03 implementer hand-back

Lane-c base: `ee6f781351a85668829976218a3fceb69170c7a0`. No git or GitHub writes. Node 22.23.5 and pnpm 10.27.0. Sourced `env` and ran each heavy command under one `heavy` wrapper. Read node-norris, AGENTS.md, implementation rules, the generated prompt, the mission spec, plan, data model, contract and quickstart. The optional charter selectors terminology-canon and code-review-checklist reported no matching charter section.
- 2026-11-30T15:41:21Z – codex – shell_pid=20891 – Ready for review
- 2026-11-30T15:41:23Z – codex – shell_pid=30474 – Started review via action command
- 2026-11-30T15:43:02Z – codex – shell_pid=30474 – Independent GPT review approved. Evidence in kitty-specs/resolve-field-provenance-01M8PFY5/reviews/WP03-review.md.

## Changed paths

- `examples/resolve-field-provenance/Soul.md`
- `examples/resolve-field-provenance/base.md`
- `examples/resolve-field-provenance/with-state/Soul.md`
- `examples/resolve-field-provenance/with-state/states.md`
- `tests/unit/resolve-explain-acceptance.test.ts`
- `README.md`
- `site/src/content/docs/reference/cli.md` (authorized CLI reference)
- `docs/rubric/recorded-gaps.md` and `site/src/content/docs/rubric/recorded-gaps.md` (authorized updates to the five affected source references only, RG-007 and RG-010)

## Red-first, package and plant checks

- Ran `heavy pnpm build` before writing example files. Ran `heavy pnpm exec vitest run tests/unit/resolve-explain-acceptance.test.ts` against its built CLI. The three new example checks failed on status 2 / ENOENT for the missing example roots. The five CTS compatibility cases already passed. See `m23-WP03-red.log`.
- Added both example trees and ran the focused command again. Passed 8/8. The tests assert ordered 55/35/20, the default 35 and selected inherited 10, header selections and exact winner lines. They reopen the printed files and read the full YAML paths. The four CTS explanation checks match independently expected leaves and ordinary output, and the null fixture compares implicit and explicit canonical output to golden bytes without an extra newline and checks ordinary pretty JSON/YAML. See `m23-WP03-green.log`.
- Built and packed with `npm pack --ignore-scripts --json --pack-destination "$scratch"`. Extracted the tarball, exposed the installed runtime dependencies via a symlink, and confirmed the package contains all four example files. The three exact quickstart commands passed from the extracted package root. Both trace commands also passed with bare `--restrict-refs`, confining refs to their example directories. See `m23-WP03-packlist.json` and `m23-WP03-packed-cli.log`.
- Copied the acceptance test to scratch and changed the inherited-state expected winner row from 10 to 11. Ran `heavy pnpm exec vitest run tests/unit/resolve-explain-acceptance.test.ts -t 'locates the inherited quiet state'` in scratch. The assertion failed exactly on that row, with real 10 compared to planted 11. The lane test was never patched. See `m23-WP03-plant.log`.

## Repository gates

- `heavy pnpm install --frozen-lockfile --store-dir pnpm-store` succeeded for the archived lane base. The initial shared-default-store attempt targeted an unavailable home path. The Git archive could not run Git-dependent invariants, so the checkout baseline below is the comparison of record.
- `heavy pnpm typecheck`, `heavy pnpm typecheck:tests`, and `heavy pnpm build` all exited 0.
- Before updating the citations, the baseline checkout run `heavy pnpm exec vitest run --exclude tests/unit/resolve-explain-acceptance.test.ts` returned four pre-existing failures in the register and rubric-citation suites (2153 passed, 4 failed, 3 skipped, 103 files). The implementation run with the new tests, before citation updates, had the same four failures (2161 passed, 4 failed, 3 skipped, 104 files). The exact base archive independently reproduced the same four failures but had one additional import-stage failure for invariants without Git metadata.
- `node dist/cli/index.js check souls/voice-frontdesk/Soul.md` returned `OK`, exit 0. `node dist/cli/index.js cts run cts/manifest.yaml` passed 28/28, exit 0.
- After retargeting the citations, `node scripts/check-rubric-citations.mjs` and `node scripts/check-register-schema.mjs docs/rubric/recorded-gaps.md` validated the original corpus. These file offsets should be rechecked after integration with other CLI work.
- Restored focused verification `heavy pnpm exec vitest run tests/unit/resolve-explain-acceptance.test.ts` passed 8/8, confirming the planted 11 was absent. Final `heavy pnpm test` passed all 104 files with 2165 tests passed and 3 skipped. See `m23-WP03-restored.log` and `m23-WP03-final-test.log`.
- In `site/`, `heavy pnpm install --frozen-lockfile --store-dir pnpm-store` passed. The first build attempted to create a config directory in the inaccessible home path. `ASTRO_TELEMETRY_DISABLED=1 XDG_CONFIG_HOME=m23-WP03-site-config heavy pnpm build` passed, generating all 21 pages. See `m23-WP03-site-build-final.log`.
- `git diff --check` passed. The changelog is reserved for landing.
