# Implementation Plan: Changelog accuracy

**Branch**: `feat/changelog-accuracy` (PR target: `dev`) | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `kitty-specs/changelog-accuracy-01M9E0PQ/spec.md` (muster#207)

**Branch contract**: current branch at plan start `feat/changelog-accuracy`; planning/base branch `feat/changelog-accuracy`; spec-kitty merge target `feat/changelog-accuracy`, which then goes to `dev` by pull request; `branch_matches_target` is true.

## Summary

Restructure `CHANGELOG.md` so it tells the true version history (spec FR-001 to FR-009): a `2.0.0` section with the scope rename as one BREAKING entry, a minimal partial `1.3.0` section for the 4 entries that already shipped in the published 1.3.0 (BD-4), entries for the 3 user-facing changes that never had one (BD-5), and an empty `## Unreleased` heading. Every placement is justified by a reproducible evidence file, and a ready-to-post correction comment for issue #207 is drafted for the operator. Only `CHANGELOG.md` and mission files change.

## Technical Context

**Language/Version**: Markdown (`CHANGELOG.md`, Keep a Changelog headings); verification with git 2.x, npm 10, `gh` 2.x and Python 3.10+ (stdlib only, invoked as `python`) read-only scripts run from the scratchpad, never shipped
**Primary Dependencies**: none added; the repo's `docs(no-release)` rule in `.releaserc.json` and the release guard `scripts/release-guard.mjs` are read, not changed
**Storage**: files in the repository (`CHANGELOG.md`, `kitty-specs/changelog-accuracy-01M9E0PQ/**`)
**Testing**: no code under test. Acceptance is checked by the spec's commands: registry and tag agreement (NFR-001), entry preservation (NFR-002), diff allowlist (NFR-004), commit-subject pattern after the history fold (SC-004), wording grep (C-007)
**Target Platform**: GitHub repository Ocelle-HQ/muster, PR into `dev`
**Project Type**: single repository, documentation change
**Performance Goals**: N/A
**Constraints**: no release-pipeline change (C-002), no GitHub Release backfill (C-003), LF line endings (C-006), `docs(no-release):` on every commit and the PR title (C-001), PR #215 untouched (C-005)
**Scale/Scope**: 1 file edited (about 212 lines today), 38 entries moved (34 to `2.0.0`, 4 to `1.3.0`), 3 entries added plus 1 rename entry, 1 evidence file, 1 comment draft

## Charter Check

Charter present at `.kittify/charter/charter.md`.

- **Languages, testing, supply chain:** not applicable. No code or dependency changes.
- **Conventional Commits and release scopes (AGENTS.md):** met by C-001 (`docs(no-release):`).
- **Cite a normative source for claims:** met by FR-005 and NFR-001: every version statement rests on captured `git tag`, `npm view` and `gh release list` output.
- **Flagged, not a gate for this mission:** the charter's intent text says "there is no v2 major". The release programme (#204) and PR #203 release **2.0.0** because the breaking rename (commit 130fdec) forces a major under Conventional Commits, and the release guard forecasts 2.0.0. The charter statement is stale against that decision. This mission documents the 2.0.0 history as decided; refreshing the charter is for the operator (listed in the hand-off).
- **Project Directive 2 (keep documentation synchronized):** satisfied by deferral. README, `site/` and `blog/` still cite `@garrison-hq/muster` (spec Assumptions); the operator owns them through the hand-off.
- **Exception Policy:** BD-4 deviates from the issue's OQ-1 option (b); its one-line justification is recorded under Complexity Tracking and in the mission work log before accept.
- **Branch strategy, required PR checks:** the PR into `dev` must pass `build + test`, the SonarCloud scan (`ci.yml`, on every `pull_request`) and `release-smoke-rehearsal` (`pull_request` into `dev`). Docs-only, so all are expected green.

Post-design re-check: no new gaps.

## Phase 0 and Phase 1 outputs

- `research.md`: decisions with rationale, evidence snapshot, risky assumptions and their probes.
- `quickstart.md`: how a reviewer reproduces every check.
- `data-model.md` and `contracts/`: not produced; no data or interfaces are involved.

## Project Structure

### Documentation (this mission)

```
kitty-specs/changelog-accuracy-01M9E0PQ/
├── spec.md                          # committed
├── plan.md                          # this file
├── research.md                      # decisions and evidence snapshot
├── quickstart.md                    # reviewer verification steps
├── research/classification.md       # FR-005 evidence file (produced at implement time)
├── decisions/issue-207-correction.md  # FR-007 comment draft (produced at implement time)
├── reviews/                         # squad records
└── tasks.md                         # produced by /spec-kitty.tasks
```

### Source Code (repository root)

```
CHANGELOG.md                         # the only repository file this mission edits
```

**Structure Decision**: no source tree changes. The target layout of `CHANGELOG.md` is:

1. preamble (unchanged)
2. `## Unreleased` (empty heading, no subheadings; FR-006)
3. `## 2.0.0` (undated): intro paragraph with the version-history note (FR-001; final text in PD-8); `### Breaking changes` with one entry for the rename, the install commands, the unchanged `muster` binary, the report entry points that exist only under `@ocelle/muster`, and the Node `>=22.12.0` floor (FR-003); `### Added`; `### Fixed`
4. `## 1.3.0 - 2026-08-07` (exact heading text): a label that it is partial (entries that were under Unreleased at the tag) with a pointer to GitHub Releases for the full 1.3.0 notes and for 1.0.1 to 1.2.2 (final text in PD-8); `### Added` (3 cassette entries); `### Fixed` (the `sop run` mock-stamp fix, #90)
5. `## 1.0.0` (unchanged)

## Planning decisions

- **PD-1 (section order):** newest first, as above. Matches the file's existing `Unreleased`, then `1.0.0` order.
- **PD-2 (heading dates):** `1.3.0` carries the date from `npm view @garrison-hq/muster time` as BD-4 states; `2.0.0` stays undated (spec assumption: dating it after publication is an operator follow-up); the existing undated `## 1.0.0` is not touched (NFR-003). The mixed dating is accepted and called out in the hand-off.
- **PD-3 (entry order and text):** moved entries keep their text and their file order within `### Added` and `### Fixed`; nothing is re-sorted (the existing order is not strictly by date). New entries go at fixed positions. `### Fixed` (2.0.0) starts with: the #202 entry, then the existing "Scope RFC-1 document reads to a trusted root" entry (#201), then the #200 entry, then the existing crosslayer entry (#192); the rest of the list is unchanged. `### Added` (2.0.0): the #173 entry goes directly after "Review changes to a local MCP tool list (#146)" and before "Replay skills and heartbeat checks offline (#161)"; the rest is unchanged. Re-wording of a moved entry follows IC-01's re-wording list only (NFR-002).
- **PD-4 (new entry voice and format):** bold lead sentence naming the user-facing impact, then a short plain explanation, with the issue reference where one exists (`#145` for #173) and the PR reference otherwise (`#200`, `#202`). Wording is written from the commit and its diff, not from memory (FR-009). Moved entries stay byte-identical, including wrapping. New entries use the same blank line between bullets and the same wrap width as their neighbouring entries; no new line starts with `- ` except a bullet.
- **PD-5 (classification method):** `<base>` = `6ac978a3389f04af36b7e175a7d5fd227b09cb9d` (`origin/dev` at branch time; IC-01 records it). For each of the 38 entries in `git show <base>:CHANGELOG.md`, find the first commit that added its bullet (`git log -S`), resolve it to the change commit when the bullet was added by a docs follow-up, then take the earliest tag containing it (`git tag --contains`). Entries with no tag or first in v1.4.0 go to `2.0.0`; entries first in v1.3.0 or earlier go to `1.3.0` (FR-008). Both counts (34 and 4) are asserted by the evidence file. FR-009 coverage is checked per feat/fix/perf commit in `v1.3.0..<base>` (38 commits), mapped by closing issue or commit, never by PR-number grep. Commits after `<base>` are handled only in IC-04 (`git log <base>..origin/dev -- CHANGELOG.md`, spec edge case): an entry another change added to `## Unreleased` meanwhile stays under `## Unreleased` (a rebase can silently move it under `## 2.0.0`, so IC-04 checks), the expected outputs of criteria 1, 3, 4 and 7 are adjusted by exactly those entries, and criteria 4 and 7 are then taken against the rebased `origin/dev` tip instead of `<base>`.
- **PD-6 (history fold and landing):** the orchestrator does it; no implementing agent rewrites history. Two commits already fail `^docs\(no-release\):` (`2500b8c` scaffold, `6a2631b` plan), and later spec-kitty commits will too (`auto_commit: true`).
  1. Before the first claim (the analysis gate needs a clean tree; `tasks.md` "Order of work before the first claim" governs): commit `decisions/` (the DM files and `index.json`) and `status.events.jsonl`; accept blocks on dirty or untracked files. The FR-007 draft reaches the mission branch through IC-03's own WP commit and lane merge, not through this commit, so it is never added twice. `status.events.jsonl` is CRLF in the working copy on this machine; `git add` normalizes it to LF with a warning, which is expected and harmless.
  2. Before `spec-kitty merge`: store backup refs of every lane tip and of the mission-branch tip. Its default is a squash that makes one `feat(<mission_branch>): squash merge of mission` commit and deletes the mission and lane branches.
  3. Fold at the end: after accept, `spec-kitty merge` and the final rebase on `origin/dev`, before the first push. Store a backup ref of `HEAD`.
  4. Target layout (ground rule): one `docs(no-release):` planning commit, then one `docs(no-release):` commit per WP. Spec-kitty bookkeeping and orchestrator-only commits are attributed to their WP by tree, not by subject.
  5. Build it with `git commit-tree` (no cherry-pick, no `rebase -i`). Lane tips and the squash merge do not give cumulative per-WP trees, so build tree k by path: in a temporary index, `read-tree` the final tree, reset the paths owned by WPs later than k to their state in the previous commit, `write-tree`, then `commit-tree` with the previous commit as parent. The last tree is the final tree, so tree equality holds by construction.
  6. Gates: `git diff <backup> HEAD` is empty; SC-004 passes; no commit body and no PR body contains `BREAKING CHANGE`.
  7. A force-push needs the operator's go-ahead if the branch was already pushed (it is unpushed today). The PR title is `docs(no-release): ...` because the PR is squash-merged.
- **PD-7 (no PR #215):** the closed PR #215 and its branch are not used, reopened or deleted (C-005).
- **PD-8 (final intro and label text):** IC-02 uses this text as written (only line wrapping may change; each `npm install -g ...` command stays on one line). Both are plain paragraphs, not bullets.
  - Under `## 2.0.0`: "2.0.0 is the first version released as `@ocelle/muster`. Versions 1.0.1 to 1.3.0 were published to npm as `@garrison-hq/muster`, like 1.0.0; 1.3.0 (2026-08-07) was the last. Of the git tags after 1.3.0, only `v1.4.0` exists, and it was never published (#143). This section covers everything since 1.3.0, including the changes in that tag."
  - Under `## 1.3.0 - 2026-08-07`: "This section is partial: it lists only the entries that were under Unreleased when v1.3.0 was tagged. The full 1.3.0 notes, and the notes for 1.0.1 to 1.2.2, are on [GitHub Releases](https://github.com/Ocelle-HQ/muster/releases)."
  - Both rest on `npm view @garrison-hq/muster versions time`, `gh release list` and `git tag` (NFR-001). "First version released as `@ocelle/muster`" becomes checkable on the registry only after publication; the hand-off says so.

## Complexity Tracking

| Deviation | Justification (one line) | Record |
| --- | --- | --- |
| Partial `1.3.0` section instead of the issue's OQ-1 option (b) "fold everything into 2.0.0" | 4 entries provably shipped in the published 1.3.0; listing them as 2.0.0 news would be false (BD-4). | DM `01M9E1JVY5Y82674Y6SXA5H41B`; also in the mission work log before accept |

## Implementation Concern Map

*Concerns, not work packages: `/spec-kitty.tasks` decides the WP split.*

| ID | Concern | Owns (files) | Depends on | Split hint |
| --- | --- | --- | --- | --- |
| IC-01 | Classification evidence at `<base>` = `6ac978a3389f04af36b7e175a7d5fd227b09cb9d`: reproduce the facts (registry, releases, tags), classify the 38 entries by first containing tag, list feat/fix/perf coverage of `v1.3.0..<base>`, record `<base>`, list excluded chore/ci/docs/test commits (FR-005, FR-008, FR-009, NFR-001 evidence capture). The classification is scripted: a Python file in the scratchpad reads `git show <base>:CHANGELOG.md` itself, so no non-ASCII entry text is passed as a shell argument. Evidence rows are keyed by the first-hit commit SHA, not by the cited issue number. A section "Re-wording candidates" records the stale-wording grep over the base Unreleased bullets and its result (expected: none). Counts that differ from 34 / 4 are a hand-back point. | `kitty-specs/changelog-accuracy-01M9E0PQ/research/classification.md` | none | one unit; the risky assumption probe, so it goes first |
| IC-02 | CHANGELOG restructure: empty Unreleased, `2.0.0` section with the PD-8 intro and one BREAKING entry, partial `1.3.0` section with the PD-8 label, moved entries, 3 new entries at the PD-3 positions (FR-001 to FR-004, FR-006, FR-008 by applying IC-01's placements, FR-009, NFR-001 for the statements in the file, NFR-002, NFR-003, C-006, C-007). Applies only the re-wordings IC-01 lists; any other re-wording is a hand-back point and the orchestrator appends it to classification.md. Acceptance criteria below. | `CHANGELOG.md` | IC-01 (placements) | one unit: a single file cannot be split between editors without conflicts |
| IC-03 | Correction comment draft for #207: corrects the "v1.0.1-v1.4.0 never published" premise, reports BD-4 and BD-5 (FR-007). Any count it quotes must equal the classification.md totals; IC-04 checks this, and an IC-01 hand-back re-opens IC-03. | `kitty-specs/changelog-accuracy-01M9E0PQ/decisions/issue-207-correction.md` | none (facts are in the spec and the DM records) | independent; may run in parallel with IC-01 |
| IC-04 | Orchestrator wrap-up, no file edits: commit `decisions/` and `status.events.jsonl` before the first claim, the history fold (PD-6), rebase on `origin/dev` and `git log <base>..origin/dev -- CHANGELOG.md`, re-run of every IC-02 acceptance command after the rebase and fold, IC-03 counts, C-001 (PR title and commit subjects), SC-004. The orchestrator writes the hand-off notes into the PR body: heading date follow-up, README/`site/`/`blog/` still cite the old scope, 2.0.0 GitHub Release divergence, "first released as `@ocelle/muster`" checkable only after publication, charter staleness, mark PR #203 ready only after this PR merges. | none | IC-02, IC-03 | orchestrator wrap-up, not a work package |

**IC-02 acceptance criteria** (checked in WP review; IC-04 re-runs them; run in bash from the repo root, `<base>` as above):

1. Bullet counts: `awk '/^## /{s=$0} /^- /{c[s]++} END{for(k in c)print c[k],k}' CHANGELOG.md | sort` prints exactly `14 ## 1.0.0`, `38 ## 2.0.0` (34 moved + 3 new for #173, #200, #202 + 1 rename) and `4 ## 1.3.0 - 2026-08-07`, and no `## Unreleased` line. This assumes the intro and label are plain paragraphs and no wrapped line starts with `- ` at column 0.
2. Headings and their order: `grep '^## ' CHANGELOG.md` prints exactly `## Unreleased`, `## 2.0.0`, `## 1.3.0 - 2026-08-07`, `## 1.0.0`, in that order.
3. Empty Unreleased (FR-004, FR-006): `awk '/^## Unreleased$/{f=1;next} /^## /{f=0} f&&NF' CHANGELOG.md` prints nothing.
4. Nothing lost (NFR-002): `diff <(git show <base>:CHANGELOG.md | sort) <(sort CHANGELOG.md) | grep '^< .'` prints nothing, blank lines ignored (unless IC-01 lists a re-wording); the `>` lines are only the new text.
5. LF (C-006): `git diff --check <base> -- CHANGELOG.md` prints nothing and `git ls-files --eol CHANGELOG.md` shows `w/lf` (`i/lf` once committed). The diff is taken against the working tree, so it works before the orchestrator commits the WP.
6. Scope (NFR-004): `git diff --name-only <base>` lists only `CHANGELOG.md` and `kitty-specs/changelog-accuracy-01M9E0PQ/**` (plus `.kittify/` paths only if spec-kitty writes them); IC-04 also runs `git diff --name-only origin/dev...HEAD` after the rebase.
7. Wording (C-007): `git diff <base> -- CHANGELOG.md | grep '^+' | grep -v '^+++' | grep -iE 'provider|deployer|high-risk'` prints nothing. Any hit is a hand-back point.
8. Rename entry (SC-002): `awk '/^#/{h=$0;b=0;next} /^- /{n++;s[n]=h;b=1} /^$/{b=0} b{t[n]=t[n]" "$0} END{for(i=1;i<=n;i++) if(t[i]~/@garrison-hq\/muster|@ocelle\/muster/) print s[i]" | both="(index(t[i],"npm install -g @garrison-hq/muster")>0 && index(t[i],"npm install -g @ocelle/muster")>0)}' CHANGELOG.md` prints exactly one line, `### Breaking changes | both=1`: one bullet holds both commands and no other bullet names either package (the PD-8 intro is a paragraph, not a bullet).
9. Placement (FR-008, SC-003): `awk '/^## /{s=$0} /^- /&&s=="## 1.3.0 - 2026-08-07"' CHANGELOG.md` lists exactly the 4 bullets that `classification.md` assigns to `1.3.0` (compare their first lines), so no entry is swapped between sections.
10. Untouched text (NFR-003): `diff <(git show <base>:CHANGELOG.md | sed -n '1,10p') <(sed -n '1,10p' CHANGELOG.md)` (the preamble) and `diff <(git show <base>:CHANGELOG.md | sed -n '/^## 1.0.0$/,$p') <(sed -n '/^## 1.0.0$/,$p' CHANGELOG.md)` (the `1.0.0` section) both print nothing.

**Shared-file protocol:** `CHANGELOG.md` has one owner (IC-02); `classification.md` has one owner (IC-01), plus orchestrator appends on a hand-back. No other concern edits them. Spec-kitty owns `status.events.jsonl`, `tasks/*`, `decisions/DM-*.md`, `decisions/index.json` and the lane state; nobody hand-edits them. Those spec-kitty and orchestrator writes are exempt from the WP owned-files scope check.

**Hand-back points:** an implementing agent stops and reports at: any commit, push, PR, issue comment or label (orchestrator or operator); a classification result that puts an entry in an unexpected section (for example a published tag other than v1.3.0); a feat/fix/perf commit with no entry beyond #173, #200 and #202 (operator decision).

## Risky assumptions and probes

1. *The classification (21 / 4 / 13) holds.* Reproduced by the spec squad (`reviews/spec.squad.md`) and re-run independently by the post-plan squad L1 (to be recorded in `reviews/plan.squad.md`); IC-01 reproduces it first and fails loudly if the counts differ.
2. *The `2.0.0` heading equals what the release guard forecasts.* Read at `scripts/release-guard.mjs` (previous tag v1.4.0 plus a breaking commit gives 2.0.0; a manual bootstrap needs `expected_version` to match). Not executed: it is a pipeline step owned by PR #203, not this mission.
3. *`docs(no-release)` cannot release.* `.releaserc.json` has an explicit `no-release` rule and `branches` is `["main"]`. Hygiene only: `dev` never releases.
