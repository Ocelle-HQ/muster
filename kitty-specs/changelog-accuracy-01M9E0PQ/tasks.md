# Tasks: Changelog accuracy

Mission `changelog-accuracy-01M9E0PQ` (muster#207). Branch `feat/changelog-accuracy`, landing branch `feat/changelog-accuracy`, PR into `dev`. `<base>` = `6ac978a3389f04af36b7e175a7d5fd227b09cb9d`.

WP01 (planning lane) → WP03 (planning lane); WP01 → WP02 (code lane A). This line is the dependency graph; execution is strictly serial, WP01 → WP03 → WP02 (rule 2). Three work packages, 13 subtasks. The orchestrator wrap-up (plan IC-04) is not a WP: it needs accept, merge, rebase and the history fold, which all happen after the accept gate.

## Subtask Index

| ID | Description | WP | Parallel |
| --- | --- | --- | --- |
| T001 | Script the first-containing-tag classification of the 38 base Unreleased entries | WP01 | |
| T002 | Capture registry, release, tag and package facts with command output | WP01 | [P] |
| T003 | Map every feat/fix/perf commit in `v1.3.0..<base>` to an entry and list the excluded commits | WP01 | |
| T004 | Check the 38 entries for stale wording (re-wording candidates) | WP01 | [P] |
| T005 | Assemble and self-check `research/classification.md` | WP01 | |
| T006 | Build the new section skeleton with the PD-8 intro and label | WP02 | |
| T007 | Write the one BREAKING rename entry | WP02 | [P] |
| T008 | Move the 34 + 4 entries into their sections without changing text or order | WP02 | |
| T009 | Write the three new entries (#173, #200, #202) at the PD-3 positions | WP02 | [P] |
| T010 | Run the ten acceptance criteria and record the output | WP02 | |
| T011 | Draft the #207 correction comment | WP03 | |
| T012 | Add the posting instructions and check the draft for facts, privacy and wording | WP03 | |
| T013 | Cross-check every number in the draft against `classification.md` and the spec | WP03 | |

## WP01 — Classification evidence

Goal: one evidence file that justifies every placement in the CHANGELOG and every statement of fact, reproducible by a reviewer. Priority: P1, goes first (it is the risky-assumption probe). Independent test: for any row, `git tag --contains <commit>` gives the stated first tag; the totals are 34 for `2.0.0` and 4 for `1.3.0`. Dependencies: none. Implementer `researcher-robbie` / Sonnet; reviewer `reviewer-renata` / Opus. Estimated prompt size: ~170 lines. [Prompt](tasks/WP01-classification-evidence.md)

T001 Script the first-containing-tag classification (WP01)
T002 Capture registry, release, tag and package facts (WP01)
T003 Map feat/fix/perf commits to entries; list excluded commits (WP01)
T004 Check the 38 entries for stale wording (WP01)
T005 Assemble and self-check `research/classification.md` (WP01)

Implementation sketch: T001 and T002 in parallel, T003 uses T001's commit SHAs, T004 reads the base file, T005 assembles and asserts the totals. Risk: counts differ from 21 / 4 / 13 (hand-back). Parallel: T001 with T002 and T004.

## WP02 — CHANGELOG restructure

Goal: `CHANGELOG.md` tells the true history (spec FR-001 to FR-004, FR-006, FR-008, FR-009). Priority: P1. Independent test: acceptance criteria 1 to 10 below. Dependencies: WP01. Implementer `implementer-ivan` / Sonnet; reviewer `reviewer-renata` / Opus. Estimated prompt size: ~230 lines. [Prompt](tasks/WP02-changelog-restructure.md)

T006 Build the new section skeleton with the PD-8 intro and label (WP02)
T007 Write the one BREAKING rename entry (WP02)
T008 Move the 34 + 4 entries without changing text or order (WP02)
T009 Write the three new entries at the PD-3 positions (WP02)
T010 Run the ten acceptance criteria and record the output (WP02)

Implementation sketch: T006 skeleton, T008 moves, T007 and T009 write new text, T010 verifies. Risk: a re-wording, a mis-placed or re-ordered entry (criteria 4, 9, 10 catch them); a wrapped line starting with `- ` (criterion 1 caveat). Parallel: T007 with T009.

## WP03 — Correction comment draft for #207

Goal: a ready-to-post comment that corrects the wrong premise in the 18:06Z OQ-1 comment on issue #207 and reports BD-4 and BD-5 (FR-007). Priority: P2. Independent test: every number and claim in the draft matches `classification.md` and the spec. Dependencies: WP01 (so counts cannot go stale). Implementer `implementer-ivan` / Sonnet; reviewer `reviewer-renata` / Opus. Estimated prompt size: ~110 lines. [Prompt](tasks/WP03-correction-comment-draft.md)

T011 Draft the #207 correction comment (WP03)
T012 Add posting instructions and check facts, privacy and wording (WP03)
T013 Cross-check every number against `classification.md` and the spec (WP03)

## IC-02 acceptance criteria (WP02 review gate; the orchestrator re-runs them after the rebase and the fold)

Run in bash from the repo root of the WP02 workspace; `<base>` is the SHA above.

1. `awk '/^## /{s=$0} /^- /{c[s]++} END{for(k in c)print c[k],k}' CHANGELOG.md | sort` prints exactly `14 ## 1.0.0`, `38 ## 2.0.0` (34 moved + #173, #200, #202 + the rename entry) and `4 ## 1.3.0 - 2026-08-07`, and no `## Unreleased` line. Assumes the intro and label are plain paragraphs and no wrapped line starts with `- ` at column 0.
2. `grep '^## ' CHANGELOG.md` prints exactly `## Unreleased`, `## 2.0.0`, `## 1.3.0 - 2026-08-07`, `## 1.0.0`, in that order.
3. `awk '/^## Unreleased$/{f=1;next} /^## /{f=0} f&&NF' CHANGELOG.md` prints nothing.
4. `diff <(git show <base>:CHANGELOG.md | sort) <(sort CHANGELOG.md) | grep '^< .'` prints nothing (blank lines ignored; unless WP01 lists a re-wording); the `>` lines are only the new text.
5. `git diff --check <base> -- CHANGELOG.md` prints nothing and `git ls-files --eol CHANGELOG.md` shows `w/lf` (`i/lf` once committed).
6. `git diff --name-only <base>` lists only `CHANGELOG.md` and `kitty-specs/changelog-accuracy-01M9E0PQ/**` (plus `.kittify/` paths only if spec-kitty writes them).
7. `git diff <base> -- CHANGELOG.md | grep '^+' | grep -v '^+++' | grep -iE 'provider|deployer|high-risk'` prints nothing.
8. The SC-002 awk in plan.md (criterion 8 there) prints exactly one line, `### Breaking changes | both=1`.
9. **Placement and order.** (a) `awk '/^## /{s=$0} /^- /&&s=="## 1.3.0 - 2026-08-07"' CHANGELOG.md` lists exactly the 4 bullets that `classification.md` assigns to `1.3.0`. (b) This file-free check keys each bullet by its first 60 characters (unique over the 38 base bullets) and compares each section's moved bullets, with their `###` subsection, against the base file order; it writes no file:
   ```
   k(){ awk '/^## /{s=$0} /^### /{h=$0} /^- /{print s"\t"h"\t"substr($0,1,60)}'; }
   b(){ git show <base>:CHANGELOG.md | sed -n '/^## Unreleased$/,/^## 1.0.0$/p' | k | cut -f2,3; }
   for S in '## 2.0.0' '## 1.3.0 - 2026-08-07'; do s(){ sed -n '/^## 1.0.0$/q;p' CHANGELOG.md | k | awk -F'\t' -v S="$S" '$1==S' | cut -f2,3 | grep -Fxf <(b); }; printf '%s ' "$(s|wc -l)"; diff -q <(grep -Fxf <(s) <(b)) <(s) >/dev/null && echo order-ok || echo ORDER-BAD; done
   ```
   It prints exactly `34 order-ok`, then `4 order-ok`. A swapped pair prints `ORDER-BAD`; a bullet moved into the wrong `###` subsection, or a missing one, changes the count.
10. `diff <(git show <base>:CHANGELOG.md | sed -n '1,10p') <(sed -n '1,10p' CHANGELOG.md)` and `diff <(git show <base>:CHANGELOG.md | sed -n '/^## 1.0.0$/,$p') <(sed -n '/^## 1.0.0$/,$p' CHANGELOG.md)` both print nothing.

## Shared-file protocol

| Owner | Editor | Allowed edit |
| --- | --- | --- |
| WP02 | none | `CHANGELOG.md` is edited by WP02 only. |
| WP01 | the orchestrator | `research/classification.md` is written by WP01; on a hand-back the orchestrator appends a correction, nobody else edits it. |
| WP03 | none | `decisions/issue-207-correction.md` is written by WP03 only. |
| spec-kitty | nobody | `status.events.jsonl`, `tasks/*`, `decisions/DM-*.md`, `decisions/index.json`, lane state and `lanes.json` are spec-kitty's; nobody hand-edits them. These and orchestrator commits are exempt from the WP owned-files scope check. |
| spec-kitty | the orchestrator | `tasks/WP*.md` Activity Log: agents return the text in their report; only the orchestrator appends it, and `keycheck.sh` runs on the staged diff before that commit. |

## Hand-back points

An implementing or reviewing agent stops and reports at:

- any commit, push, merge, rebase, stash, checkout or reset, any GitHub or issue action (comment, label, PR): the orchestrator or the operator does it;
- WP01: counts that differ from 21 / 4 / 13 (34 / 4 after placement), or any entry whose first containing tag is a published tag other than v1.3.0, or a feat/fix/perf commit without an entry beyond #173, #200, #202 and the rename (an operator decision);
- WP02: any re-wording beyond the list in `classification.md`, any acceptance criterion that cannot pass, or a hit in criterion 7;
- WP03: any statement of fact the spec and `classification.md` do not support.

## Order of work before the first claim (orchestrator)

1. Patch `claim.sh` and `to-review.sh` for the planning lane (rule 3), and apply the post-tasks text fixes to spec.md, plan.md, tasks.md and the WP prompts. Check that `git ls-files --eol` shows `w/lf` for spec.md, plan.md and tasks.md.
2. Move the stale untracked `status.json` in the mission directory out of the checkout, into the session scratchpad (rename, not delete; it is a regenerable husk). Coord tracks `status.json` and feat does not, so an untracked copy makes the final merge refuse ("untracked working tree files would be overwritten"). Adding its path to `.git/info/exclude` is only a fallback. Never commit it.
3. Commit by explicit path, with keycheck on the staged diff (the owned-files scope check does not apply to orchestrator commits): spec.md, plan.md (it is hashed by the analysis gate and modified), tasks.md, `tasks/WP0*.md`, `decisions/` (DM files, `index.json`) and `status.events.jsonl`. The event log is committed to keep 16 events that exist on no branch (record-analysis would accept it dirty). Its CRLF becomes LF with a warning; that is expected.
4. Confirm `git status --porcelain` in the main checkout is empty.
5. Run `/spec-kitty.analyze`, then `record-analysis`. Every claim checks this report. It hashes spec.md, plan.md and tasks.md, so any later edit to them (a hand-back fix too) invalidates it: make no edits after this point, and after any planning change repeat analyze and record-analysis before the next claim or review. Then check `git status` for an untracked `analysis-report.md` and commit it by path (otherwise the next claim's auto-commit sweeps it in unchecked).
6. Claim WP01.

## Implement-phase orchestration rules

1. **Workspaces.** WP01 and WP03 are `planning_artifact` WPs and run in the repo root checkout on `feat/changelog-accuracy` (no worktree, because lane branches may not carry `kitty-specs/` changes on this machine). WP02 is a `code_change` WP in its own lane worktree. The WP02 agent reads `research/classification.md` from the main checkout at the absolute path the orchestrator gives in its task; it is not copied into the lane. It reads its prompt from the path `claim` prints. The lane's own copies of `kitty-specs/` files are pre-fix text: never read them as current and never edit them. The implement prompt that `claim` prints contains generic `git add`, `git commit` and `move-task` steps: each WP prompt's own rules override them. Agents never commit and never run `move-task`.
2. **Order.** Strictly serial: WP01 → WP03 → WP02, each approved and committed before the next claim. Claim only when `git status --porcelain` in the main checkout is empty: a claim auto-commits any dirty file in the mission directory ("chore: planning artifacts for <slug>") without scopecheck or keycheck. After each claim, run `git log -1 --stat` and keycheck any auto-commit. lane-a is created last, but its base is the coordination branch plus the planning commit (the `lane-planning` dependency resolves to no branch and is skipped), so it does **not** contain `classification.md` or the WP03 draft: rule 1 gives the main-checkout path.
3. **Commits.** The orchestrator commits, after a scope check (only the WP's `owned_files`) and a key check (`keycheck.sh`: no `/home/<user>`, `C:\Users\<user>`, personal email, private-key blocks) on the staged diff. `claim.sh` and `to-review.sh` need the planning-lane patch before WP01; planning WPs then use `to-review.sh WPnn '<subject>' <owned path>` in the main checkout. Without the patch, run `spec-kitty agent action implement WPnn --mission <slug> --agent claude --profile <p>` by hand, read its `Workspace` and prompt lines, and do the to-review steps by hand.
4. **Review.** Every WP gets an independent Opus review by `reviewer-renata` that re-runs the checks itself (WP02: criteria 1 to 10 plus a deliberately broken copy of the file to prove the checks fail when they should; build that copy in a throwaway `git init` repo in the scratchpad whose first commit holds the base `CHANGELOG.md` and the repo's `.gitattributes`, with that commit's SHA standing in for `<base>`, because the git-based criteria prove nothing in a plain folder; never edit the lane's own file). **WP02 `move-task` refusal:** the kitty-specs contamination guard refuses WP02 because lane-a carries coord's bookkeeping files (planning WPs are exempt from this guard). Precondition proof: `git -C <lane> diff --name-only $(git -C <lane> merge-base HEAD feat/changelog-accuracy) HEAD -- kitty-specs/` lists exactly `acceptance-matrix.json`, `issue-matrix.json`, `status.json` and `status.events.jsonl` (the guard's own one-way definition). Never run the restore command the tool suggests: it deletes the coord files on the lane. Only after the lane is clean, the subtasks are marked done and scopecheck and keycheck have passed, the orchestrator uses `move-task --force` with the reason in the note.
5. **Planning edits and line endings.** After every edit, `git ls-files --eol` on spec.md, plan.md and tasks.md shows `w/lf`. Any edit to them repeats analyze and record-analysis (Order of work, step 5). Before accept, re-run analyze only if the report is stale. After any auto-rebase of lane-a, check that `tasks/WP02-*.md` still exists before merge.
6. **Before `spec-kitty merge`.** Save backup refs of every lane tip and of the mission-branch tip (the default merge is a squash and deletes the mission and lane branches). spec-kitty's own merge sets up a union merge driver for `status.events.jsonl`: let it reconcile, never hand-merge it. Regenerate, do not merge, other spec-kitty-generated state files if they conflict. Never create a local `main`. Run `spec-kitty merge --dry-run` first and recheck `git status` (no untracked `status.json`) right before the merge.
7. **History fold (plan PD-6), last step.** After accept, merge and the final rebase on `origin/dev`, before the first push, build the commits with `git commit-tree` by path. The planning commit is the final tree with every WP's owned files reset to `<base>` (`git update-index --force-remove` for `classification.md` and `issue-207-correction.md`, which do not exist at `<base>`). Each WP commit then adds its own owned files at their final state. Every path owned by no WP (event log, `tasks/*`, `decisions/*`, reviews, analysis report, matrices) lands at its final state in the planning commit, never in a fifth commit. All four commits use `docs(no-release):` subjects and the same commit trailer as the other commits. Gates: the branch moves only after `git diff <backup> HEAD` is empty; SC-004 passes; no `BREAKING CHANGE` text in any commit or PR body. A force-push needs the operator's go-ahead if the branch was already pushed.
8. **After the rebase.** Right after the rebase and before the fold, check `git log <base>..origin/dev -- CHANGELOG.md`; anything another change added under `## Unreleased` stays there. Run criteria 1 to 3 then, with their expected outputs adjusted by exactly those entries; criteria 4 and 7 run against the rebased `origin/dev` tip. After the fold, re-run all ten criteria. Also check (IC-04): criterion 6 again as `git diff --name-only origin/dev...HEAD` (NFR-004), the PR title is `docs(no-release): …` (C-001), and WP03's counts equal `classification.md`.
9. **Scratch.** Scripts and copies live in the session scratchpad under a `m39-` prefix and are deleted when their run is finished and the results are saved in the evidence file or the Activity Log.
10. **Hand-off notes** go into the PR body (written by the orchestrator): heading date follow-up; README, `site/`, `blog/` still cite the old scope; the 2.0.0 GitHub Release will list only post-v1.4.0 commits; "first released as `@ocelle/muster`" is checkable on the registry only after publication; the charter says "no v2 major" (stale against the 2.0.0 programme); mark PR #203 ready only after this PR merges.

## Model routing and profiles

| WP | Implementer profile | Implementer model | Reviewer profile | Reviewer model |
| --- | --- | --- | --- | --- |
| WP01 | researcher-robbie | Sonnet | reviewer-renata | Opus |
| WP02 | implementer-ivan | Sonnet | reviewer-renata | Opus |
| WP03 | implementer-ivan | Sonnet | reviewer-renata | Opus |

Never Fable. A WP rejected three times goes to a `paula-patterns` arbiter on Opus.

## Operator steps (not WPs)

1. Post the WP03 correction comment on issue #207 (or tell the orchestrator to post it) before the PR is marked ready.
2. Decide whether to force-push, if the mission branch has been pushed before the fold. The first push and the PR creation also need the operator's explicit confirmation; the orchestrator checks `gh auth status` first.
3. Merge this PR into `dev` before marking PR #203 ready (C-004).
4. After PR #203 publishes 2.0.0: date the `## 2.0.0` heading if wanted, and check the "first released as `@ocelle/muster`" sentence on the registry.
5. Refresh the charter's "no v2 major" intent text if wanted; README, `site/` and `blog/` scope references are separate work.

## Rulings

- **R-1:** WP03 depends on WP01 (the plan said independent). Its counts must equal `classification.md`. No WPs run in parallel: execution is strictly serial, WP01 → WP03 → WP02, because every claim auto-commits dirty mission files.
- **R-2:** WP01 and WP03 are `planning_artifact` WPs (repo root, no worktree). This replaces the plan's note that the FR-007 draft reaches the mission branch through a lane merge: the orchestrator commits it directly in the main checkout.
- **R-3:** WP02 owns only `CHANGELOG.md`, which is outside spec-kitty's `src/` or `tests/` code prefixes; spec-kitty's ownership validation may warn about that and the warning is accepted.
- **R-4:** the plan's IC-04 (wrap-up: fold, rebase, re-run checks, hand-off notes) stays outside the WP list because it must run after accept and merge.
