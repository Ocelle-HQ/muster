---
work_package_id: WP04
title: Documentation
dependencies:
- WP03
requirement_refs:
- FR-018
planning_base_branch: fix/241-skprofile-manifest-hygiene
merge_target_branch: fix/241-skprofile-manifest-hygiene
branch_strategy: Planning artifacts for this mission were generated on fix/241-skprofile-manifest-hygiene. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/241-skprofile-manifest-hygiene unless the human explicitly redirects the landing branch.
subtasks:
- T019
- T020
- T021
- T022
history: []
agent_profile: implementer-ivan
authoritative_surface: docs/guides/
create_intent: []
execution_mode: code_change
model: sonnet
owned_files:
- CHANGELOG.md
- docs/guides/spec-kitty-conformance.md
- site/src/content/docs/guides/spec-kitty-conformance.md
- docs/rubric/spec-kitty-profile-taxonomy.md
- fixtures/report/skprofile.json
- fixtures/report/merged/stack.json
role: implementer
tags: []
tracker_refs: []
---

## Do This First: Load Agent Profile

Load your profile before anything else: `/spk-doctrine-profile-load implementer-ivan` (legacy alias `/ad-hoc-profile-load implementer-ivan`). Then continue.

# WP04 — Documentation

## Objective

Record the shipped behaviour (FR-018, charter directive 2): name `schemaSha`, `cases`, `activationConfigPath` and `projectionManifestPath`, and the C-003 exit-code changes, in the CHANGELOG and both guides; add one sentence to the rubric taxonomy §7.2 and update the two report fixtures that pin the taxonomy's hash.


> **Reading the fixture diffs.** Both fixtures are single-line files, so a plain `git diff` shows the whole file. Prove the only change is the hash with `git diff --word-diff=porcelain` (exactly one removed and one added word, the two hashes); apply the same test wherever this prompt says one line or only `rubricSha256` differs. Run the T022 `tsx` check from bash, and report any `node_modules` you created in the lane so the orchestrator can delete it.

## Read first (do not copy)

- `kitty-specs/skprofile-manifest-hygiene-01MAC168/plan.md` PD-16 (wording rules), "WP04".
- `…/spec.md` FR-018, C-002, C-003.
- WP03's final `--help` exit text in `src/cli/index.ts` (match its field names and exit codes).
- Targets: `CHANGELOG.md` `## Unreleased`; `docs/guides/spec-kitty-conformance.md` ~:187 and `site/src/content/docs/guides/spec-kitty-conformance.md` ~:83 (the skprofile exit sentence; identify by content); `docs/rubric/spec-kitty-profile-taxonomy.md` §7.2 (~:419-426).

## Hard rules

1. Touch only `owned_files`; edit only the sentences named here and the two fixture hashes (T021). Plain, short sentences; no "was 0" history outside the CHANGELOG.
2. No `file:line` citation added (§7.2 has none pointing into it).
3. Never commit, merge, checkout, stash, reset or push; no GitHub writes. Delete the site `node_modules`/build cache only if you created it for this run and nothing else needs it; check junctions first. No personal path in the WP log.
4. Builds and tests only via `H` = `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh npx -y pnpm@10.27.0`, one heavy job at a time. If the lane worktree has no root `node_modules`, run `H install --frozen-lockfile` first (`fixtures:report`, vitest and `tsx` need it).

## Subtasks

### T019 — CHANGELOG [P]

One `### Fixed` bullet under `## Unreleased`: malformed `schemaSha`, `cases` and case entries, and the two optional path fields now fail with one field-named line and no local path; skprofile output no longer prints full local paths; exit changes per C-003: bad case entries and a `profilesDir` with no `*.agent.yaml` profile 0 → 2; an empty, absent, directory or unreadable projection `output_path` 2 → 1 (error finding). Mention repo mode's blank id / zero profiles 0 → 2. Reference #241.

### T020 — Guides [P]

In both guides, the skprofile exit sentence names the same fields and exit codes as the `--help` text. The two pages must say the same thing.

### T021 — Taxonomy §7.2 [P]

One sentence: an empty or absent, directory or unreadable `output_path` is reported as `projection-output-missing` the same way.

The taxonomy is hashed into `rubricSha256` (`src/core/report/authority.ts`). After the edit: (1) check the taxonomy file has no CR bytes; (2) `H fixtures:report`; `git status --short` must show `fixtures/report/skprofile.json` as the only changed fixture, differing only in `rubricSha256`; anything else is a stop-and-report; (3) in `fixtures/report/merged/stack.json` replace the old hash `e128dfa261e897603fb8b9ee17dd5de48c44f9c40afad073105759c8b035f269` with the new one (exactly one occurrence; there is no generator for the stack). Record the old and new hash in the WP log.

### T022 — Gate

Red-first does not apply to prose; instead, before editing, grep the four doc files and record that none names `schemaSha`/`cases` exit behaviour yet. Then:

- `node scripts/check-rubric-citations.mjs` exits 0; `cd site && npx -y pnpm@10.27.0 install && bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh npx -y pnpm@10.27.0 build` succeeds. Confirm no other guide sentence cites skprofile exit codes (grep).
- `H vitest run tests/report/release-contract.test.ts tests/report/junit-cli.test.ts tests/report/merge-release.test.ts`: no failure beyond the WP01 T001 baseline, compared by test file and title. On Windows all of `merge-release.test.ts` is red at baseline, so its "regenerates the published stack" test is judged on Linux (accept-phase suite; a red there returns to WP04).
- Stack check (platform-independent; prints `true` on the unmodified repo), from the lane root:

  ```
  node_modules/.bin/tsx -e 'import {readFileSync as r,readdirSync as l} from "node:fs"; import {mergeReports as m} from "./src/core/report/merge.ts"; import {canonicalJson as c} from "./src/core/canonical-json.ts"; const d="fixtures/report/",g=r(d+"merged/stack.json","utf8"); console.log(c(m(l(d).filter(n=>n.endsWith(".json")).map(n=>({filename:n,report:JSON.parse(r(d+n,"utf8"))})),JSON.parse(g).toolVersion))===g)'
  ```

  Expected `true` after T021. `false` means the hand edit of `stack.json` is missing or wrong.

## Definition of Done

- [ ] FR-018 satisfied in all four places, consistent with `--help`.
- [ ] Citation checker and site build pass; the three report test files show no failure beyond the T001 baseline; the stack check prints `true`; only owned files changed, and the fixtures differ only in `rubricSha256`.

## Reviewer guidance

Compare each sentence with C-003 and the help text; check the two guides match and the CHANGELOG bullet sits under `## Unreleased`. Re-run the stack check and confirm each fixture diff is the one hash line.

## Activity Log

- WP04 implemented (implementer-ivan), not committed.
  - Files (all owned): CHANGELOG.md, both spec-kitty-conformance guides, docs/rubric/spec-kitty-profile-taxonomy.md, fixtures/report/skprofile.json, fixtures/report/merged/stack.json.
  - Before editing: none of the four doc files named `schemaSha`, `activationConfigPath`/`projectionManifestPath` exit behaviour or `cases` exit behaviour in this sense (taxonomy describes the optional fields' checks only).
  - Analysis A5 applied: CHANGELOG, guides and taxonomy include a non-string `output_path`.
  - rubricSha256: e128dfa261e897603fb8b9ee17dd5de48c44f9c40afad073105759c8b035f269 -> 1e841c39d9e977fc06ad190d90385be2b504b9ee03bd7df78c2409d2ff8418ec. Each fixture differs only by that hash.
  - Gates: citation checker exit 0; site build 22 pages; stack check `true`; three report test files 25 passed, 6 failed (31), all 6 titles in the T001 Windows baseline (merge-release to be judged on Linux).
  - Built-CLI probes (Windows) confirmed the case, schemaSha, optional-field, zero-profile and output_path exit codes. Unreadable output_path checked in source only; repo-mode exits rest on the WP03 pins (not run here).
