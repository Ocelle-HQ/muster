---
work_package_id: WP03
title: Correction comment draft for issue 207
dependencies:
- WP01
requirement_refs:
- FR-007
planning_base_branch: feat/changelog-accuracy
merge_target_branch: feat/changelog-accuracy
branch_strategy: Planning artifacts for this mission were generated on feat/changelog-accuracy. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/changelog-accuracy unless the human explicitly redirects the landing branch.
subtasks:
- T011
- T012
- T013
history: []
agent_profile: implementer-ivan
authoritative_surface: kitty-specs/changelog-accuracy-01M9E0PQ/decisions/
create_intent:
- kitty-specs/changelog-accuracy-01M9E0PQ/decisions/issue-207-correction.md
execution_mode: planning_artifact
model: sonnet
owned_files:
- kitty-specs/changelog-accuracy-01M9E0PQ/decisions/issue-207-correction.md
role: implementer
tags: []
tracker_refs: []
---
# WP03 — Correction comment draft for issue 207

## ⚡ Do This First: Load Agent Profile

Load `implementer-ivan` with `/ad-hoc-profile-load` before reading anything else. Then read `kitty-specs/changelog-accuracy-01M9E0PQ/spec.md` (FR-007, BD-1 to BD-5, E-1 to E-3), `plan.md` and `research/classification.md` (written by WP01, which is approved before this WP starts). The reviewer is `reviewer-renata` on Opus.

## Objective

Write a ready-to-post GitHub comment for issue Ocelle-HQ/muster#207 at `kitty-specs/changelog-accuracy-01M9E0PQ/decisions/issue-207-correction.md`. It corrects the premise of the OQ-1 decision comment posted on 2026-12-09 at 18:06Z, and reports what the mission decided afterwards. **Nobody posts it from this WP**: the operator (or the orchestrator on the operator's explicit instruction) posts it before the PR is marked ready.

## Workspace and rules

- Repository root checkout (a planning-artifact WP, no worktree). Edit only the file named above.
- The implement prompt that `claim` prints contains generic git add, git commit and move-task steps: **these rules override them**. You never commit and never run `move-task`.
- **No git writes** and **no GitHub writes** (no `gh issue comment`, no labels, no PR actions). Read-only `gh issue view 207 --repo Ocelle-HQ/muster --comments`, `git` and `npm` are fine. The orchestrator commits.
- Plain language, active voice, impact first. No former working name. No AI Act role or high-risk claims. No personal data: no email address, no home path, no `C:\Users\...`.
- Scratch files, if any, use the prefix `m39-wp03-` in the session scratchpad and are deleted afterwards.

## T011 — Draft the comment

Structure (short, about 25 to 40 lines):

1. **Lead (BLUF):** the OQ-1 decision (option b, one 2.0.0 entry) stands, but its premise needs one correction.
2. **Correction:** the comment said v1.0.1 to v1.4.0 were tagged but never published. The registry shows 1.0.1, 1.0.2, 1.0.3, 1.1.0, 1.2.0, 1.2.1, 1.2.2 and 1.3.0 **were** published (npm and GitHub Releases); only v1.4.0 was tagged and never published (#143). Give the evidence in one line each: the `npm view` versions line, the GitHub Releases range, the 1.3.0 publish time.
3. **What this changed in the mission (the two operator decisions, with their reasons):**
   - **BD-4:** four entries now under Unreleased first shipped in the published 1.3.0 (cassette record/replay for `behave run`, the `replayed: true` marker, the stale-cassette failure, the `sop run` mock-stamp fix #90). They go in a minimal, labelled-partial `1.3.0 - 2026-08-07` section; 2.0.0 means everything since 1.3.0. This is a small deviation from the issue's option (b) "fold everything into 2.0.0"; say so.
   - **BD-5:** three user-facing changes had no entry at all: #173 (closes #145), #200 and #202. They get entries in 2.0.0.
4. **Numbers** exactly as in `classification.md`: 38 entries (34 to `2.0.0`, 4 to `1.3.0`); 13 of the 38 entries have commits in no tag (added after v1.4.0); the scope rename (commit 130fdec, also in no tag) had no entry and gets the new breaking-change entry; plus three new entries (#173, #200, #202).
5. **What the operator needs to do:** nothing in the comment itself; the hand-off list is in T012.

## T012 — Posting instructions and checks

Put a short block **above** the comment text, separated by a line `---`, that is NOT part of the comment:

- "Post this as a comment on https://github.com/Ocelle-HQ/muster/issues/207 before the PR is marked ready. Everything below the line is the comment."
- The reminder that the mission PR supersedes the closed PR #215 and that PR #203 should be marked ready only after the mission PR merges into `dev`.

Then check the draft: every URL and issue number resolves (`gh issue view <n> --repo Ocelle-HQ/muster` read-only for 143, 145, 203, 207, 215); no personal data; no former working name; no AI Act wording; no `BREAKING CHANGE` text (the comment is not a commit, but keep the word out anyway).

## T013 — Cross-check every number

For each number and claim in the draft, write one line in the Activity Log text of your report naming the source (`classification.md` section, spec id, or command). Anything the sources do not support is **removed**, not softened.

## Hand-back points

Stop and report when: `classification.md` is missing or its totals differ from 34 / 4; a fact in the draft cannot be supported; you need to post, label or edit anything on GitHub; you need any git write.

## Definition of Done

- The draft exists at the path above, with the posting block and the comment.
- Every number matches `classification.md`; the Activity Log text lists the sources.
- No other file changed. Return the Activity Log text in your report; the orchestrator appends it. Do not edit this WP file.
- Report to the orchestrator: the file path, the sources checked, anything removed, the Activity Log text.

## Reviewer guidance

Re-check each number against `classification.md` and the spec; re-run `npm view @garrison-hq/muster versions time --json` and `gh release list`; confirm that the draft does not claim 2.0.0 is published; confirm that the posting block is clearly separated from the comment; confirm no personal data. Run `grep -inE 'AI Act|high-risk|deployer' kitty-specs/changelog-accuracy-01M9E0PQ/decisions/issue-207-correction.md` (must print nothing; `keycheck.sh` covers paths and emails) and `sed -n '/^---$/,$p' kitty-specs/changelog-accuracy-01M9E0PQ/decisions/issue-207-correction.md | wc -l` (about 25 to 40 lines, the `---` line itself included). Record the verdict with `move-task` from the main checkout.

## Activity Log

- 2026-12-09 - implementer-ivan (WP03, T011-T013 done): created decisions/issue-207-correction.md only (posting block, a rule, then a 24-line comment). No git writes, no GitHub writes, no scratch files. Sources, checked 2026-12-09: the 18:06Z OQ-1 decision and its premise via `gh issue view 207 --comments`; published versions and the 1.3.0 publish time via `npm view @garrison-hq/muster versions time --json`; nine releases v1.0.0 to v1.3.0 and none for v1.4.0 via `gh release list`; the four 1.3.0 entries, counts 38 / 34 / 4 / 21-4-13, the rename commit 130fdec in no tag: research/classification.md sections 2 to 5 and spec BD-1, BD-4, BD-5, E-3, FR-003; PR 215 closed and PR 203 open draft via `gh pr view`; landing order: spec C-004, C-001. Greps for the former working name, AI Act, high-risk, deployer, breaking change, emails and personal paths found nothing. Nothing removed. Flagged by the implementer: the "Reason" sentence under BD-4 is an inference; the orchestrator confirmed it matches the plan's Complexity Tracking row (listing the four as 2.0.0 news would be false).
