---
work_package_id: WP02
title: CHANGELOG restructure
dependencies:
- WP01
requirement_refs:
- C-006
- C-007
- FR-001
- FR-002
- FR-003
- FR-004
- FR-006
- FR-008
- FR-009
- NFR-001
- NFR-002
- NFR-003
- NFR-004
planning_base_branch: feat/changelog-accuracy
merge_target_branch: feat/changelog-accuracy
branch_strategy: Planning artifacts for this mission were generated on feat/changelog-accuracy. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/changelog-accuracy unless the human explicitly redirects the landing branch.
subtasks:
- T006
- T007
- T008
- T009
- T010
history: []
agent_profile: implementer-ivan
authoritative_surface: CHANGELOG.md
create_intent: []
execution_mode: code_change
model: sonnet
owned_files:
- CHANGELOG.md
role: implementer
tags: []
tracker_refs: []
---
# WP02 — CHANGELOG restructure

## ⚡ Do This First: Load Agent Profile

Load `implementer-ivan` with `/ad-hoc-profile-load` before reading anything else. Then read `kitty-specs/changelog-accuracy-01M9E0PQ/spec.md` (FR-001 to FR-004, FR-006, FR-008, FR-009, NFR-001 to NFR-004, C-006, C-007, BD-1, BD-4, BD-5), `plan.md` (Structure Decision, PD-1 to PD-4, PD-8, IC-02) and `research/classification.md` (approved WP01 output). The reviewer is `reviewer-renata` on Opus.

## Objective

Restructure `CHANGELOG.md` so it tells the true version history. Only `CHANGELOG.md` changes in this WP.

`<base>` = `6ac978a3389f04af36b7e175a7d5fd227b09cb9d`. The original file is `git show <base>:CHANGELOG.md`.

## Workspace and rules

- Work **only** in your lane worktree (given in your task by the orchestrator). Edit only `CHANGELOG.md`. Read `research/classification.md` in the main checkout at the absolute path the orchestrator gives in your task; do not copy it into the lane. Read this prompt from the path `claim` printed. The implement prompt that `claim` prints contains generic git add, git commit and move-task steps: **these rules override them**; you never commit and never run `move-task`. The lane's own copies of `kitty-specs/` files are stale pre-fix text: never use them and never edit them.
- **No git writes** (no add, commit, merge, rebase, checkout, stash, reset, push) and **no GitHub writes**. At a hand-back point, stop and report. The orchestrator commits after a scope check and a key check.
- Use `python`, not `python3`. Keep LF line endings (`.gitattributes` enforces `eol=lf`); never save CRLF.
- Key confinement: no personal home paths, email addresses or private keys in the file.
- Voice: plain language, active voice, impact first; no former working name; no AI Act role or high-risk claims; no `BREAKING CHANGE` text in the file's new prose beyond the `### Breaking changes` heading.
- Scratch files: prefix `m39-wp02-` in the session scratchpad; delete them when done.

## Target layout

```
<preamble, lines 1-10, unchanged>
## Unreleased                         (empty: no bullets, no subheadings)
## 2.0.0                              (undated)
  <PD-8 intro paragraph>
  ### Breaking changes                (one bullet: the rename)
  ### Added                           (moved entries + #173)
  ### Fixed                           (moved entries + #200, #202)
## 1.3.0 - 2026-08-07                 (exact heading)
  <PD-8 label paragraph>
  ### Added                           (the 3 cassette entries)
  ### Fixed                           (the `sop run` mock-stamp fix, #90)
## 1.0.0                              (unchanged, line for line)
```

Use a blank line between a heading and its first bullet. Keep each moved bullet's original blank-line spacing (the original is not uniform: some bullets are blank-separated, some tight); new entries are blank-separated. Spacing is cosmetic and not machine-checked.

## T006 — Build the section skeleton with the PD-8 text

Use this text as written (only line wrapping may change; each `npm install -g ...` command stays on one line; both paragraphs are plain paragraphs, not bullets).

Under `## 2.0.0`:

> 2.0.0 is the first version released as `@ocelle/muster`. Versions 1.0.1 to 1.3.0 were published to npm as `@garrison-hq/muster`, like 1.0.0; 1.3.0 (2026-08-07) was the last. Of the git tags after 1.3.0, only `v1.4.0` exists, and it was never published (#143). This section covers everything since 1.3.0, including the changes in that tag.

Under `## 1.3.0 - 2026-08-07`:

> This section is partial: it lists only the entries that were under Unreleased when v1.3.0 was tagged. The full 1.3.0 notes, and the notes for 1.0.1 to 1.2.2, are on [GitHub Releases](https://github.com/Ocelle-HQ/muster/releases).

`## Unreleased` stays as an empty heading (a blank line, then the next `##` heading). The preamble (lines 1 to 10) and the `## 1.0.0` section stay byte-identical.

## T007 — Write the one BREAKING rename entry

One bullet under `### Breaking changes`, in the file's bold-lead voice, that contains **both** literal commands `npm install -g @garrison-hq/muster` and `npm install -g @ocelle/muster`, and says, in plain language: the package moved from the old scope to `@ocelle/muster` (from 2.0.0); the `muster` command name is unchanged; the report entry points (take the exact names from the base `package.json` `exports` map, quoted in `classification.md` section "Facts") exist only under `@ocelle/muster`; and the Node floor is `>=22.12.0` (it was `>=22`). Use the facts captured in `classification.md` (T002 of WP01) and check them against `git show 130fdec --stat` and `git show <base>:package.json`. Do not invent behaviour. Reference the rename commit or issue only if you can verify the number; otherwise cite none. This must be the **only** bullet in the file that names either package (the intro paragraph is a paragraph, not a bullet).

## T008 — Move the 34 + 4 entries

For each row of the classification table (WP01):

- target `2.0.0`: move the bullet, unchanged, into `### Added` or `### Fixed` of the `2.0.0` section, in the subsection it came from, **keeping its file order** within that subsection (the original order is not strictly by date; do not re-sort);
- target `1.3.0`: move the 4 bullets into the `1.3.0` section: the 3 cassette entries under `### Added`, the `sop run` mock-stamp fix (#90) under `### Fixed`, in their original relative order.

Moved bullets stay **byte-identical**, including wrapping. The only exceptions are re-wordings listed in `classification.md` under "Re-wording candidates" (expected: none). Any other change you think is needed is a **hand-back point**: report it, the orchestrator decides and appends it to `classification.md`.

## T009 — Write the three new entries at the PD-3 positions

Write each entry from the commit and its diff, not from memory (`git show <sha>`), in the style of its neighbours: bold lead sentence naming the user-facing impact with its reference, then a short plain explanation. Same blank lines and wrap width as the neighbours. No new line may start with `- ` except a bullet.

| Entry | Commit | Section | Position | Reference |
| --- | --- | --- | --- | --- |
| Bounded behavioral model requests | `ae3b38f`, "feat(cli): bound and plan behavioral model requests (#173)", closes #145 | `2.0.0` `### Added` | directly after the entry "Review changes to a local MCP tool list (#146)" and before "Replay skills and heartbeat checks offline (#161)" | `#145` |
| Hardening fix | `6ac978a`, "fix: remove super-linear model path and Markdown fence matching (#202)" | `2.0.0` `### Fixed` | first entry of the subsection | `#202` |
| Hardening fix | `d71c33d`, "fix: remove super-linear trimming from redaction and JUnit (#200)" | `2.0.0` `### Fixed` | after the existing entry starting "**Scope RFC-1 document reads to a trusted root.**" and before the existing entry starting "Crosslayer verifies that relative case includes" | `#200` |

`### Fixed` therefore starts: the #202 entry, then the existing trusted-root entry, then the #200 entry, then the existing crosslayer entry; the rest of the list is unchanged. (The trusted-root and crosslayer entries came from PRs #201 and #192, but their text cites no such number: find them by their opening words.) Write what a user notices (for example slow or unbounded behaviour on large input) and what they should expect now; if a commit's diff does not show a user-visible effect, say so plainly in one clause instead of guessing, and report it.

## T010 — Run the ten acceptance criteria

Run each command in bash from the lane worktree root, put the command and its output in your report (the orchestrator appends it to the Activity Log), and report any criterion that does not pass. Write no file into the lane other than `CHANGELOG.md`.

1. `awk '/^## /{s=$0} /^- /{c[s]++} END{for(k in c)print c[k],k}' CHANGELOG.md | sort` prints exactly `14 ## 1.0.0`, `38 ## 2.0.0` and `4 ## 1.3.0 - 2026-08-07`, and no `## Unreleased` line (34 moved + the 3 new entries + the rename = 38). This assumes no wrapped line starts with `- ` at column 0.
2. `grep '^## ' CHANGELOG.md` prints exactly `## Unreleased`, `## 2.0.0`, `## 1.3.0 - 2026-08-07`, `## 1.0.0`, in that order.
3. `awk '/^## Unreleased$/{f=1;next} /^## /{f=0} f&&NF' CHANGELOG.md` prints nothing.
4. `diff <(git show 6ac978a3389f04af36b7e175a7d5fd227b09cb9d:CHANGELOG.md | sort) <(sort CHANGELOG.md) | grep '^< .'` prints nothing (blank lines ignored; unless `classification.md` lists a re-wording); the `>` lines are only the new text.
5. `git diff --check 6ac978a3389f04af36b7e175a7d5fd227b09cb9d -- CHANGELOG.md` prints nothing, and `git ls-files --eol CHANGELOG.md` shows `w/lf` (`i/lf` once committed).
6. `git diff --name-only 6ac978a3389f04af36b7e175a7d5fd227b09cb9d` lists only `CHANGELOG.md` and `kitty-specs/changelog-accuracy-01M9E0PQ/**` (plus `.kittify/` paths only if spec-kitty wrote them).
7. `git diff 6ac978a3389f04af36b7e175a7d5fd227b09cb9d -- CHANGELOG.md | grep '^+' | grep -v '^+++' | grep -iE 'provider|deployer|high-risk'` prints nothing.
8. `awk '/^#/{h=$0;b=0;next} /^- /{n++;s[n]=h;b=1} /^$/{b=0} b{t[n]=t[n]" "$0} END{for(i=1;i<=n;i++) if(t[i]~/@garrison-hq\/muster|@ocelle\/muster/) print s[i]" | both="(index(t[i],"npm install -g @garrison-hq/muster")>0 && index(t[i],"npm install -g @ocelle/muster")>0)}' CHANGELOG.md` prints exactly one line: `### Breaking changes | both=1`.
9. **Placement and order.** (a) `awk '/^## /{s=$0} /^- /&&s=="## 1.3.0 - 2026-08-07"' CHANGELOG.md` lists exactly the 4 bullets that `classification.md` assigns to `1.3.0`. (b) This file-free check keys each bullet by its first 60 characters (unique over the 38 base bullets) and compares each section's moved bullets, with their `###` subsection, against the base file order; it writes no file:
   ```
   k(){ awk '/^## /{s=$0} /^### /{h=$0} /^- /{print s"\t"h"\t"substr($0,1,60)}'; }
   b(){ git show 6ac978a3389f04af36b7e175a7d5fd227b09cb9d:CHANGELOG.md | sed -n '/^## Unreleased$/,/^## 1.0.0$/p' | k | cut -f2,3; }
   for S in '## 2.0.0' '## 1.3.0 - 2026-08-07'; do s(){ sed -n '/^## 1.0.0$/q;p' CHANGELOG.md | k | awk -F'\t' -v S="$S" '$1==S' | cut -f2,3 | grep -Fxf <(b); }; printf '%s ' "$(s|wc -l)"; diff -q <(grep -Fxf <(s) <(b)) <(s) >/dev/null && echo order-ok || echo ORDER-BAD; done
   ```
   It prints exactly `34 order-ok`, then `4 order-ok`. A swapped pair prints `ORDER-BAD`; a bullet moved into the wrong `###` subsection, or a missing one, changes the count.
10. `diff <(git show 6ac978a3389f04af36b7e175a7d5fd227b09cb9d:CHANGELOG.md | sed -n '1,10p') <(sed -n '1,10p' CHANGELOG.md)` and `diff <(git show 6ac978a3389f04af36b7e175a7d5fd227b09cb9d:CHANGELOG.md | sed -n '/^## 1.0.0$/,$p') <(sed -n '/^## 1.0.0$/,$p' CHANGELOG.md)` both print nothing.

## Hand-back points

Stop and report when: a re-wording beyond the list seems necessary; an entry's placement in `classification.md` looks wrong; a criterion cannot pass; criterion 7 hits; you cannot verify a fact for the rename or a new entry; you need any git or GitHub write.

## Definition of Done

- `CHANGELOG.md` matches the target layout; criteria 1 to 10 pass.
- Only `CHANGELOG.md` changed (criterion 6); scratch files deleted.
- Return the Activity Log text in your report (what changed, the criteria output, any hand-back); the orchestrator appends it. Do not edit this WP file. Do not run `move-task` or `mark-status`.
- Report: the changed file, the 10 outputs, the three new entries' text, anything blocking.

## Reviewer guidance

Re-run all ten criteria yourself on the lane, including both parts of criterion 9 (placement and order: expected `34 order-ok`, then `4 order-ok`). Then make a **deliberately broken copy** of the file in a throwaway `git init` repo in the scratchpad (first commit = the base `CHANGELOG.md` plus the repo's `.gitattributes`; that commit's SHA stands in for `<base>`; the git-based criteria prove nothing in a plain folder; never edit the lane's own file): swap one entry between the 2.0.0 and 1.3.0 sections; swap two adjacent entries inside `### Added`; delete one entry; add the word "provider"; put the sections in the wrong order; save with CRLF; show that the criteria that should fail do fail; delete the repo. Read the PD-8 intro and label against `npm view`, `gh release list` and `git tag`; read the rename entry against `git show 130fdec` and the two `package.json` versions; read the three new entries against their commits; check that no moved bullet changed. Record the verdict with `move-task` from the main checkout; if the kitty-specs contamination guard refuses it, report that and stop (the orchestrator applies tasks.md rule 4; never run the restore the tool suggests).

## Activity Log

- 2026-12-09 implementer-ivan (sonnet): WP02 implemented in lane-a, CHANGELOG.md only. Layout: empty Unreleased; 2.0.0 (PD-8 intro, one Breaking-changes bullet for the rename, Added, Fixed); 1.3.0 - 2026-08-07 (PD-8 label, 3 Added, 1 Fixed); 1.0.0 unchanged. Moved the 34 + 4 bullets byte-identical in original order; no re-wording. New entries from ae3b38f (#145), 6ac978a (#202) and d71c33d (#200). Orchestrator-requested follow-up applied before the commit: removed "change import paths" from the rename entry (1.3.0 had no exports or main) and the clause "the commit shows no other user-visible effect" from the #202 and #200 entries. Criteria 1-10 pass (the orchestrator re-ran all ten on the final file): criterion 1 gives 14 / 38 / 4 for 1.0.0 / 2.0.0 / 1.3.0; 9b gives 34 order-ok and 4 order-ok; 8 gives "### Breaking changes | both=1". No hand-back.
