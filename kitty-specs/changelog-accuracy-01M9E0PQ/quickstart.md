# Quickstart: verify the changelog change

Run in bash from a clone of `Ocelle-HQ/muster` on the mission branch, with `git fetch origin --tags` done and an authenticated `gh`. `<base>` = `6ac978a3389f04af36b7e175a7d5fd227b09cb9d` (`origin/dev` at branch time; recorded in the evidence file). The numbered commands are the IC-02 acceptance criteria in `plan.md`.

1. **Facts agree with the registry (NFR-001).**
   `npm view @garrison-hq/muster versions time --json`, `gh release list --limit 20`, `git tag --list 'v*'`.
   Every version statement in the 2.0.0 intro and the 1.3.0 label (plan PD-8) must match these.
2. **Placements are reproducible (FR-005, FR-008).**
   Open `kitty-specs/changelog-accuracy-01M9E0PQ/research/classification.md`. For any row, run `git tag --contains <commit>` and compare with its "first tag" and "target section" columns. Totals: 34 entries in `2.0.0`, 4 in `1.3.0`.
3. **Nothing lost or duplicated (NFR-002).**
   Criterion 4: `diff <(git show <base>:CHANGELOG.md | sort) <(sort CHANGELOG.md) | grep '^< .'` prints nothing, blank lines ignored (beyond re-wordings listed in the evidence file). Criterion 1: the sorted bullet counts are `14 ## 1.0.0`, `38 ## 2.0.0`, `4 ## 1.3.0 - 2026-08-07`. Criterion 10: the preamble and the `1.0.0` section are byte-identical to `<base>`.
4. **Headings, order, placement and empty Unreleased (FR-002, FR-004, FR-006, FR-008, SC-003).**
   Criteria 2, 3 and 9: the heading grep prints the four headings in order (`Unreleased`, `2.0.0`, `1.3.0 - 2026-08-07`, `1.0.0`), the Unreleased awk prints nothing, and the 1.3.0 bullets are the 4 that `classification.md` assigns to 1.3.0.
5. **Rename entry (FR-003, SC-002).**
   Criterion 8 prints exactly `### Breaking changes | both=1`. Read that entry for the unchanged `muster` binary, the report entry points and the Node `>=22.12.0` floor.
6. **Coverage (FR-009).**
   Entries exist for #173 (cites #145), #200 and #202; every feat/fix/perf commit in `v1.3.0..<base>` is mapped, and chore/ci/docs/test commits are listed as excluded in the evidence file.
7. **Scope, line endings, wording (NFR-004, C-006, C-007).**
   Criteria 5, 6 and 7: `git diff --check <base> -- CHANGELOG.md` and the C-007 grep print nothing; `git ls-files --eol CHANGELOG.md` shows LF; `git diff --name-only <base>` (and, after the rebase, `git diff --name-only origin/dev...HEAD`) lists only `CHANGELOG.md` and `kitty-specs/changelog-accuracy-01M9E0PQ/**` (plus `.kittify/` paths only if spec-kitty writes them).
8. **Commit hygiene (C-001, SC-004), after the history fold.**
   The PR title and every line of `git log origin/dev..HEAD --format=%s` match `^docs\(no-release\):`, and `.releaserc.json` is unchanged.
9. **Correction draft (FR-007).**
   `kitty-specs/changelog-accuracy-01M9E0PQ/decisions/issue-207-correction.md` exists and is handed to the operator; nobody posts it without the operator's instruction.
