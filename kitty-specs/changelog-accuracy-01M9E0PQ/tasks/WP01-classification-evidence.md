---
work_package_id: WP01
title: Classification evidence
dependencies: []
requirement_refs:
- FR-005
- FR-008
- FR-009
- NFR-001
planning_base_branch: feat/changelog-accuracy
merge_target_branch: feat/changelog-accuracy
branch_strategy: Planning artifacts for this mission were generated on feat/changelog-accuracy. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/changelog-accuracy unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
history: []
agent_profile: researcher-robbie
authoritative_surface: kitty-specs/changelog-accuracy-01M9E0PQ/research/
create_intent:
- kitty-specs/changelog-accuracy-01M9E0PQ/research/classification.md
execution_mode: planning_artifact
model: sonnet
owned_files:
- kitty-specs/changelog-accuracy-01M9E0PQ/research/classification.md
role: implementer
tags: []
tracker_refs: []
---
# WP01 — Classification evidence

## ⚡ Do This First: Load Agent Profile

Load `researcher-robbie` with `/ad-hoc-profile-load` before reading anything else. Then read `kitty-specs/changelog-accuracy-01M9E0PQ/spec.md` (FR-005, FR-008, FR-009, NFR-001, BD-4, BD-5) and `plan.md` (PD-3, PD-5, IC-01, hand-back points). The reviewer is `reviewer-renata` on Opus.

## Objective

Write one evidence file, `kitty-specs/changelog-accuracy-01M9E0PQ/research/classification.md`, that (1) places each of the 38 entries under `## Unreleased` in the base CHANGELOG into the section the spec assigns (`2.0.0` or `1.3.0`), (2) captures the registry, release and tag facts the CHANGELOG will state, and (3) shows that every user-facing commit since 1.3.0 has an entry. A reviewer must be able to check every row from git alone.

`<base>` = `6ac978a3389f04af36b7e175a7d5fd227b09cb9d` (`origin/dev` at branch time). Use `<base>`, never the moving `origin/dev`, for every count.

## Workspace and rules

- Work in the repository root checkout (a planning-artifact WP: no worktree). Edit only `kitty-specs/changelog-accuracy-01M9E0PQ/research/classification.md`.
- The implement prompt that `claim` prints contains generic git add, git commit and move-task steps: **these rules override them**. You never commit and never run `move-task`.
- **No git writes** (no add, commit, merge, rebase, checkout, stash, reset, push) and **no GitHub writes** (no `gh` write calls, comments, labels, PR actions). The orchestrator commits. Read-only `git`, `gh` and `npm` are fine.
- Use `python`, not `python3` (the `python3` on this machine is a broken stub). Python 3.10+, standard library only.
- Key confinement: no personal home paths (`/home/<user>`, `C:\Users\<user>`, `/c/Users/<user>`), email addresses or private keys in any file.
- Scratch files go in the session scratchpad with the prefix `m39-wp01-` and are deleted when the file is assembled. Save everything worth keeping inside `classification.md`.
- No `heavy` job is needed.

## T001 — Script the first-containing-tag classification

Write a short Python script (scratchpad) that:

1. Reads the base file with `subprocess.run(["git", "show", "6ac978a3389f04af36b7e175a7d5fd227b09cb9d:CHANGELOG.md"], capture_output=True)` and decodes it as UTF-8. Do not pass entry text as a shell argument (one entry contains a non-ASCII apostrophe; use argument lists, not a shell string).
2. Collects the bullets under `## Unreleased` (a bullet starts with `- ` at column 0 and runs to the next bullet or heading, across wrapped lines). There must be exactly **38**; stop and hand back otherwise.
3. For each bullet, takes its first 40 characters after `- ` as the search key and runs `git log --reverse --format=%H -S<key> <base> -- CHANGELOG.md`. The first hit is the commit that added the bullet. The key must give exactly one hit per bullet; if one gives none or several, lengthen or shorten the key and say so in the file. If the hit is a docs follow-up rather than the change itself, resolve it to the change commit (`git show` it) and note that in the row.
4. Finds the earliest tag containing that commit: `git tag --contains <sha>`, filtered to `v*`, lowest version wins. No tag means "none".
5. Maps the first tag to the target section per FR-008: `v1.3.0` or earlier → `1.3.0`; `v1.4.0` or none → `2.0.0`.
6. Records, per bullet: the index (1 to 38), the first 70 characters of its first line, the issue or PR numbers cited in it, the first-hit commit SHA (short), the first tag, the target section.

Key the rows by the first-hit commit SHA, not by the cited issue number: one entry cites no number, one cites two (#76 and #109), and one cites an issue where the PR number differs.

Expected result: 21 bullets first in `v1.4.0`, 4 first in `v1.3.0` (all from commit `af23d14`, PR #105: the three cassette entries and the `sop run` mock-stamp fix #90), 13 in no tag. That gives **34 → `2.0.0`** and **4 → `1.3.0`**. If any count differs, **stop and hand back** with the numbers; do not adjust the method to make it fit.

## T002 — Capture registry, release, tag and package facts

Run these read-only commands and paste each command with its output (trimmed to the relevant lines) into the file. They are what the 2.0.0 intro and the 1.3.0 label state (NFR-001).

- `npm view @garrison-hq/muster versions time --json` (versions 1.0.0 to 1.3.0, 1.3.0 published 2026-08-07T20:42:12.842Z)
- `npm view @garrison-hq/muster@1.3.0 gitHead` and `git rev-parse v1.3.0` (both `af23d14946efa353b27f6ba67740463a315cf718`)
- `npm view @ocelle/muster version` (expected: exits non-zero with E404)
- `gh release list --limit 20` (v1.0.0 to v1.3.0 exist; none for v1.4.0)
- `git tag --list 'v*' --sort=version:refname`, `git rev-parse v1.4.0`, `git cat-file -t v1.4.0` (lightweight tag, `ae3b38fc546734abb00c04360375f7f1aa7fac8b`)
- `git rev-list --count v1.3.0..v1.4.0` (38) and `git rev-list --count v1.4.0..<base>` (24)
- `git tag --contains af23d14` (v1.3.0 and v1.4.0) and `git tag --contains 130fdec` (none)
- For the rename entry (WP02 uses these): `git show v1.3.0:package.json` versus `git show <base>:package.json`, quoting only `name`, `bin`, `engines` and `exports` (1.3.0 had `engines.node >=22` and no `exports`; the base has `>=22.12.0` and an `exports` map including the report entry points) and `git show 130fdec --stat | head` (46 files, `BREAKING CHANGE` footer).

If any output contradicts the expectation in brackets, hand back before continuing.

## T003 — Map every feat/fix/perf commit to an entry

1. `git log v1.3.0..<base> --no-merges --format='%h %s'` and keep subjects starting `feat`, `fix` or `perf` (with or without a scope, with or without `!`). Expected: **38**.
2. Map each one to a bullet by **its commit SHA from T001** (34 of the 38 bullets come from commits in this range), never by grepping PR numbers in the CHANGELOG (entries cite issue numbers).
3. Expected result: 34 map to bullets; `130fdec` (the scope rename) is covered by the new BREAKING entry (FR-003); three have no entry: `ae3b38f` (#173, "bound and plan behavioral model requests", closes #145, inside v1.4.0), `d71c33d` (#200) and `6ac978a` (#202). Those three are the BD-5 additions. Any other unmapped commit is a **hand-back point** (operator decision).
4. List the commits in the range that are **not** feat/fix/perf (chore, ci, docs, test, build, refactor, style) as "excluded", with their subjects.

## T004 — Check the 38 entries for stale wording

Search the 38 base bullets for wording that would be false once they move: `unreleased`, `next release`, `x.y.z`, `upcoming`, `this release`, `v1.4`, `1.4.0`. At base this pattern hits only the `## Unreleased` heading (outside the bullets). Grep `2\.1\.0|22\.12` too: the hits are "SARIF 2.1.0" (#96) and "Node 22.12.0" (#150), both format or engine versions, not stale. Record the grep, its hits and your judgement in a section "Re-wording candidates". Expected: none. WP02 applies only the re-wordings listed here (NFR-002).

## T005 — Assemble and self-check the file

Write `classification.md` with these sections, in this order:

1. **Base and method**: `<base>`, the date, the method in five lines, the commands to re-run it.
2. **Facts**: the T002 output.
3. **Classification table**: 38 rows (index, entry start, cited refs, commit, first tag, target section).
4. **Totals check**: first-tag counts (21 / 4 / 13), section counts (34 / 4), the commit total (38 feat/fix/perf commits = 34 bullet commits + `130fdec` + the 3 BD-5 commits `ae3b38f`, `d71c33d`, `6ac978a`), and the statement "matches the expected counts" or the hand-back reason.
5. **Coverage**: the 38 feat/fix/perf commits and their mapping (T003), including the three BD-5 commits and the rename.
6. **Excluded commits**.
7. **Re-wording candidates** (T004).
8. **Appendix**: the script text (so a reviewer can re-run it).

Self-check before reporting: the table has exactly 38 rows; the 38 keys are unique and each yields exactly one first-hit commit (SHAs may repeat: `af23d14` appears four times); the section counts add to 38, the coverage list has 38 commits, no personal path or email is present (`grep -nE 'C:\\Users|/c/Users|/home/|@(gmail|outlook|hotmail|yahoo|icloud)'` finds nothing).

## Hand-back points

Stop and report to the orchestrator when: counts differ from 38 bullets or 21 / 4 / 13; an entry's first tag is a published tag other than `v1.3.0`; a feat/fix/perf commit other than `130fdec`, `ae3b38f`, `d71c33d`, `6ac978a` has no bullet; a command output contradicts an expectation; you need any git or GitHub write.

## Definition of Done

- `classification.md` exists with all 8 sections and the totals asserted.
- Every row is reproducible with `git tag --contains <sha>`.
- The scratch script and temp files are deleted; no other file in the repository changed.
- Return the Activity Log text in your report (files changed, counts, any hand-back, the commands used); the orchestrator appends it. Do not edit this WP file. Do not run `move-task` or `mark-status`.
- Report to the orchestrator: the file path, the counts, the three BD-5 commits, the re-wording result, anything blocking.

## Reviewer guidance

Re-run the script from the appendix (copy the script text, not the repository) and compare the table; spot-check six rows with `git tag --contains`; re-check the T002 outputs (npm, gh, tags); verify the coverage count of 38 and the three unmapped commits; confirm that the file contains no personal path; confirm only `classification.md` changed. Record the verdict with `move-task` from the main checkout.

## Activity Log

- 2026-12-09 - researcher-robbie (WP01, T001-T005 done): created research/classification.md (only file touched). Base 6ac978a. 38 bullets; first tag v1.4.0=21, v1.3.0=4 (af23d14 x4), none=13; sections 2.0.0=34, 1.3.0=4. 38 feat/fix/perf commits in v1.3.0..base = 34 bullet commits + 130fdec (rename) + ae3b38f, d71c33d, 6ac978a (BD-5, no entry); 24 excluded commits listed. T002 npm/gh/tag/package.json facts all as expected (v1.4.0 lightweight tag ae3b38f; no @ocelle/muster on npm; no v1.4.0 release). T004: no re-wording candidates. Self-check clean (38 rows, 38-commit coverage list, no personal paths/emails); scratch files deleted; no commit, no move-task, no git/GitHub writes. Commands: git show/log -S/tag --contains/rev-list/cat-file, npm view, gh release list (read-only).
