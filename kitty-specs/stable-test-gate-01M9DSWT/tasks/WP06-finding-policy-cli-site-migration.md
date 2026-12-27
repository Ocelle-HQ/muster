---
work_package_id: WP06
title: "finding-policy-cli site migration (site 3)"
dependencies: []
requirement_refs:
- FR-002
- NFR-001
- NFR-003
- C-003
tracker_refs:
- "#205"
planning_base_branch: feat/stable-test-gate
merge_target_branch: kitty/mission-stable-test-gate-01M9DSWT
branch_strategy: "Planning artifacts for this mission were generated on feat/stable-test-gate. During /spec-kitty.implement this WP branches from a dependency-specific base; its completed changes merge into the mission branch kitty/mission-stable-test-gate-01M9DSWT (lanes.json mission_branch), and spec-kitty's mission merge lands the mission branch into feat/stable-test-gate (the PR branch) unless the human explicitly redirects the landing branch."
subtasks:
- T023
- T024
- T025
phase: "Phase 3 - Staging migration & redesigns"
model: sonnet
execution_mode: code_change
owned_files:
- tests/report/finding-policy-cli.test.ts
authoritative_surface: tests/report/finding-policy-cli.test.ts
agent: "omp"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP06 — finding-policy-cli site migration (site 3)

## Objective

IC-04 for `tests/report/finding-policy-cli.test.ts`: migrate the site-3 staging dir off the repo
root. Migration-only — the spec site table (row 3) carries no artifact-identity consequence, so no
assertion redesign and no verdict comment.

## Site facts (spec site table row 3)

- Staging: `mkdtemp(join(process.cwd(), ".policy-cli-"))` at `:17`; command exercised:
  `check --adapter heartbeat` — a trusted-root-confined command, so the site needs the stub.

## Procedure

### T023 — Staging migration + stub

- `mkdtemp(join(process.cwd(), ".policy-cli-"))` → `mkdtemp(join(tmpdir(), ".policy-cli-"))`
  (from `node:os`).
- `vi.stubEnv("MUSTER_SOUL_ROOT", <absolute staged root>)` — absolute path required (a relative
  value fails by design, `src/cli/soul-input.ts:10-16`); cleanup per the file's convention
  (`vi.unstubAllEnvs` / `afterEach`).

### T024 — Green, no redesign needed

- File green. Confirm no assertion changes were needed (migration-only site): if an assertion
  breaks on identity, stop and hand back — that would contradict the site table's verdict.

### T025 — Typecheck + cleanup verification

- `pnpm typecheck:tests` green.
- Post-migration the file's staging no longer matches
  `rg -n "mkdtemp\(join\((process|mode)" tests/report/finding-policy-cli.test.ts` (SC-002 end
  state); stub cleanup verified (no env leak into sibling files).
- Hand back: diff, runs, typecheck output.

## Constraints

- Own only `tests/report/finding-policy-cli.test.ts`. No `src/` changes (NFR-003); stub-only
  `MUSTER_SOUL_ROOT` usage (C-003); no new dependencies; C-004 guard untouched.

## Activity Log

- 2026-12-11T16:57:30Z – omp – shell_pid=126497 – Assigned agent via action command
- 2026-12-11T17:46:32Z – omp – shell_pid=126497 – HAND BACK at T024 (classification deviation; no git/status writes). T023 applied exactly as specified, only to `tests/report/finding-policy-cli.test.ts` (owned, in map): added `import { tmpdir } from "node:os"`; staging `mkdtemp(join(process.cwd(), ".policy-cli-"))` → `mkdtemp(join(tmpdir(), ".policy-cli-"))`; `vi.stubEnv("MUSTER_SOUL_ROOT", root)` in beforeEach (absolute staged root; cleanup via the existing afterEach `vi.unstubAllEnvs`). SC-002 end-state grep for this file: no match. Gates: pre-migration baseline `pnpm vitest run tests/report/finding-policy-cli.test.ts` 10/10 green; post-migration same run 8 passed | 2 failed, reproduced identically twice; `pnpm typecheck` + `pnpm typecheck:tests` exit 0; C-004 guard `tests/scripts/check-rubric-citations.test.ts` byte-untouched 20/20 green. T024 confirmation: NEGATIVE — two assertions genuinely require change under the specified migration; site 3 is classified migration-only with no assertion consequence, so per T024 I stopped and hand back instead of redesigning. (1) "rejects narrowed prune, ambiguous policy, and output collisions without writing artifacts" (overlap expectation, red-run ref `:212`): the path-glob waiver (`ruleId: heartbeat/heartbeat/length-advisory`, `path: "**/HEARTBEAT.md"`) can never match the migrated staged checklist — finding locations are attributed only inside the project root (`locate()` src/cli/index.ts:391-396 returns undefined outside `io.cwd`; `safeProjectPath` src/cli/report/finding-attribution.ts; `matchWaiver` src/core/report/finding-policy.ts requires `target.path`), so post-migration waiver 2 is unmatched ("waiver 2 unmatched (prune requested)", gate exit 0) and the overlaps-waiver ambiguity rejection is unreachable for out-of-root inputs. Not fixable without staging under the repo root (violates FR-002), a src change (violates NFR-003), or redesigning the test's waiver input / dropping the overlap assertion (weakens a product guarantee). (2) "rejects permissive RFC pruning without disturbing a waiver active in strict mode" (red-run ref `:220`): checks the committed repo fixture `cts/fixtures/state/trigger_unknown_state/Soul.md`; with `MUSTER_SOUL_ROOT` stubbed to the staged tmp root the fixture is outside the trusted root — direct probe: `cannot read soul document "<repo>/cts/fixtures/state/trigger_unknown_state/Soul.md": Soul input is not a verified file inside the trusted Soul root`, exit 2 vs expected 1. An env-only accommodation exists (re-stub `MUSTER_SOUL_ROOT` to the repo root inside this one test — cf. spec site-table rows 10/11: inputs may stay committed repo fixtures under the default root); intentionally not applied pending reclassification. Decision needed from orchestrator/operator: reclassify WP06 with an approved redesign of both tests (for (2): staged fixture copy or root re-stub; for (1): e.g. a fingerprint-keyed duplicate waiver pair preserving the overlap guarantee, with path-glob matching left to an in-root site), or revert the site and re-plan. Lane left uncommitted with the exact specified T023 diff; evidence in scratch logs `m37-wp06-red-migrated.log`, `m37-wp06-red-repeat.log`, `m37-wp06-c004.log`, `m37-wp06-diff.txt`.
- 2026-12-11T18:11:17Z – omp – shell_pid=126497 – Continuation after orchestrator ruling (WP06 reclassified redesign site; IRC 2026-12-11). Item 2 implemented as ruled: inside the permissive-pruning test only, `vi.stubEnv("MUSTER_SOUL_ROOT", process.cwd())` re-stubs the trusted root over the repo (site-table row 10 precedent; vitest `stubEnv` records the restore point on the first stub only, so the existing afterEach `unstubAllEnvs` still fully restores — verified against the vitest source). That test is green. Item 1 BLOCKED: the approved mechanism (fingerprint-keyed duplicate waiver pair) is rejected by the parser's duplicate-selector guard before matching — `parseFindingWaivers` keys selectors by `canonicalJson([fingerprint])` and throws "Waiver 2 has a duplicate selector." (src/core/report/finding-policy.ts:158-164); this is a pinned product guarantee (tests/report/finding-policy.test.ts:101 pins `toThrow(/duplicate/i)`), confirmed end-to-end by CLI probe (exit 2, stderr "muster: Waiver 2 has a duplicate selector."). CLI-level overlaps rejection remains unreachable for the migrated out-of-root checklist under every waiver-pair shape: identical fingerprint selectors → parser rejects; distinct fingerprint selectors → match different/no targets, no overlap; any ruleId+path waiver → requires `target.path`, attributed only to in-root inputs (`locate()` src/cli/index.ts:391-396). The unit-boundary overlap test (tests/report/finding-policy.test.ts:139-140) uses synthetic targets with explicit paths — which is why overlap is reachable there but not via CLI out-of-root. The overlap test's other expectations remain reachable and pass up to the overlap assertion (output collision "aliases another" exit 2; narrowed prune "unfiltered" exit 2). Gates: owned-file scoped run 1 failed | 9 passed (10), identical twice consecutively — the sole red is the blocked overlap expectation (gate exit 0 vs expected exit 2 "overlaps waiver"); C-004 guard 20/20 green alone and inside the combined scoped run (combined: 1 failed | 29 passed (30) — guard unaffected, no stub leakage); `pnpm typecheck` + `pnpm typecheck:tests` exit 0; SC-002 grep on the owned file: no match; lane diff owned-file only (+5/−1: T023 migration + item 2 re-stub). HAND BACK for an item-1 re-ruling — the overlap clause cannot be implemented as specified; options: (i) drop the overlap clause and rename the test ("rejects narrowed prune and output collisions without writing artifacts") — ambiguity rejection stays covered at the unit boundary (finding-policy.test.ts:139-140) and CLI waiver wiring stays covered by the waivers-visible test (fingerprint suppression/prune); (ii) replace the overlap expectation with the parser's duplicate-selector rejection (duplicate fingerprint pair → exit 2 "duplicate selector", no artifacts written) — guards a different but related pinned guarantee; (iii) an orchestrator/operator alternative. Per the ruling's do-not-silently-drop clause, nothing was dropped pending the re-ruling. Evidence: scratch logs m37-wp06-ruling-run1.log, m37-wp06-ruling-run2.log, m37-wp06-c004-2.log, m37-wp06-combined.log, m37-wp06-typecheck*.log. No git/status/GitHub writes.
- 2026-12-11T18:24:30Z – omp – shell_pid=126497 – Continuation after re-ruling #11 (OPTION 1; supersedes ruling #9's mechanism). Applied to `tests/report/finding-policy-cli.test.ts` (owned only): (a) removed the overlap clause from the overlap test — the ruleId+path-glob waiver-2 selector and the overlaps-waiver rejection check, plus its two aftermath assertions (waivers-unchanged, no-report-dir) and the `absentSideFile` variable; the waivers file remains a single valid fingerprint waiver (the "unfiltered" rejection is thrown in `verifyPassiveRoute` before waiver parsing — src/cli/report/policy-options.ts:46-48 called at :148 — so the file only needs to exist as a regular file); (b) renamed the test to "rejects narrowed prune and output collisions without writing artifacts" (WP05 name-split convention; the name now matches exactly what the test proves). Per ruling #11 no duplicate-selector expectation was swapped in. Kept expectations: output collisions "aliases another" exit 2 + aliased target bytes intact; narrowed prune "unfiltered" exit 2. `tests/report/finding-policy.test.ts` untouched. Gates: `pnpm vitest run tests/report/finding-policy-cli.test.ts` → 10/10 green twice consecutively; combined scoped run (owned + C-004 guard) → 30/30 green (stub-leak check); C-004 guard `tests/scripts/check-rubric-citations.test.ts` → 20/20 green alone, byte-untouched; `pnpm typecheck` + `pnpm typecheck:tests` exit 0; SC-002 grep on the owned file: no match. Lane diff: owned file only (+7/−8 cumulative: T023 migration + ruling #9 item-2 re-stub + ruling #11 overlap removal/rename), uncommitted. Coverage consequence (per ruling #11, recorded): the ambiguity/overlap rejection guarantee is preserved at the unit boundary (tests/report/finding-policy.test.ts:139-140 — the pre-existing lower boundary); CLI waiver wiring stays covered by the waivers-visible test (fingerprint suppression/prune); CLI-level overlap message formatting loses integration coverage as a consequence of the migration — product behaviour: path-glob waivers do not apply to external (out-of-root) inputs, and duplicate fingerprints are parser-rejected. Evidence: m37-wp06-final-run1.log, m37-wp06-final-run2.log, m37-wp06-final-combined.log, m37-wp06-final-c004.log, m37-wp06-final-typecheck*.log, m37-wp06-final-diff.txt. No git/status/GitHub writes.
- 2026-12-11T18:27:28Z – omp – shell_pid=126497 – WP06 site-3 migration + ruling 9/11 redesign applied; overlap clause dropped (guarantee preserved at unit boundary); 10/10 x2; combined 30/30; C-004 20/20; typecheck x2 green
- 2026-12-11T18:27:29Z – omp – shell_pid=126497 – Started review via action command
- 2026-12-11T18:55:24Z – user – shell_pid=126497 – Review passed: gates reproduced (owned file 10/10 x2; C-004 guard 20/20 byte-untouched; combined 30/30; typecheck + typecheck:tests exit 0). Ruling #11 compliance: overlap clause fully gone (no path-glob selector, no overlaps assertion, no absentSideFile), test name matches what it proves, kept expectations (unfiltered exit 2; aliases-another exit 2) byte-identical, finding-policy.test.ts untouched, nothing swapped in; coverage-consequence record matches ruling #11 exactly. Ruling #9 item 2: repo-root re-stub confined to the fixture test; restore semantics verified against vitest 5.1.2 source (stubEnv records restore point on first stub only; unstubAllEnvs fully restores). T023 staging migration + absolute stub per merged convention. Plants (scratch, lane untouched): (a) cwd staging reverted -> SC-002 grep catches, suite green (race invisible to tests); (b) overlap clause restored verbatim -> original red shape reproduced (gate exit 0 vs expected 2 'overlaps waiver', 'waiver 2 unmatched') proving the drop was necessary; (c) re-stub removed -> exit 2 vs 1 trusted-root FILE_ERROR with exact recorded message, proving re-stub load-bearing; (d) cleanup broken -> combined run still 30/30 (no observable leak; cleanup guarantee rests on verified source semantics). Scope: single owned file +7/-8; key confinement clean; SC-002 grep no match on owned file; no frozen surface edited (src/, package.json, lockfile, runner config, C-004 guard, finding-policy.test.ts). No blocking findings; no misstatements in the Activity Log. Note: lane rebased onto mission tip 8d3beb3 (WP07 merged during review; ruling #7 remedy) - reviewed surface byte-identical, sha256-verified.
