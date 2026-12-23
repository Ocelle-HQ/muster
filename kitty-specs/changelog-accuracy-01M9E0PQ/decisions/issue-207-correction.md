Posting instructions (not part of the comment)

- Post this as a comment on https://github.com/Ocelle-HQ/muster/issues/207 before the PR is marked ready. Everything below the line is the comment.
- The mission PR supersedes the closed PR #215. Mark PR #203 ready only after the mission PR has merged into `dev`.

---
## OQ-1 correction: the decision stands, one premise was wrong

The OQ-1 decision (option b, one 2.0.0 entry) stands. Its premise needs one correction, and the mission made two small changes because of it.

**Correction.** The 2026-12-09 18:06Z comment said v1.0.1 to v1.4.0 were tagged but never published. That is wrong for most of that range:

- Published (npm and GitHub Releases): 1.0.1, 1.0.2, 1.0.3, 1.1.0, 1.2.0, 1.2.1, 1.2.2 and 1.3.0.
- Never published: only v1.4.0. It is tagged, and its publish was lost to the release pipeline problem in #143.
- Evidence: `npm view @garrison-hq/muster versions` lists 1.0.0 to 1.3.0 and nothing newer. `gh release list` shows nine releases, v1.0.0 to v1.3.0 (v1.3.0 is the latest), and no v1.4.0. 1.3.0 was published on 2026-08-07.

**What this changed in the mission** (both are operator decisions):

1. **A small 1.3.0 section (BD-4).** Four entries that sat under Unreleased first shipped in the published 1.3.0: cassette record/replay for `behave run`, the `replayed: true` marker, the stale-cassette failure, and the `sop run` mock-stamp fix (#90). They go in a minimal `1.3.0 - 2026-08-07` section, labelled partial, with a pointer to GitHub Releases for 1.0.1 to 1.2.2. The 2.0.0 section then means everything since 1.3.0. This deviates slightly from option (b), "fold everything into 2.0.0". Reason: those four entries are true of 1.3.0, and putting them under 2.0.0 would tell readers they are new.
2. **Three missing entries (BD-5).** Three user-facing changes had no entry at all: #173 (closes #145), #200 and #202. They get entries in 2.0.0.

**Numbers.**

- The Unreleased list held 38 entries: 34 move to `2.0.0`, 4 to `1.3.0`.
- Placement follows the first tag that contains each entry's commit: 21 in v1.4.0, 4 in v1.3.0, 13 in no tag (added after v1.4.0).
- The scope rename (commit 130fdec, also in no tag) had no entry. It gets a new entry in 2.0.0, marked as breaking, covering the move from `@garrison-hq/muster` to `@ocelle/muster`.
- Counting the rename entry and the three entries above, 2.0.0 gains four new entries on top of the 34 moved ones.

Nothing here claims 2.0.0 is published. The mission PR edits `CHANGELOG.md` on `dev` only; the release itself stays with PR #203.
