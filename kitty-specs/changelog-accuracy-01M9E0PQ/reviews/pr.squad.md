# Pre-merge squad record: changelog-accuracy (muster#207)

Result: **R6 PASS** on 2026-12-09. Report-only squad over the integrated diff `<base>..HEAD`
(`<base>` = 6ac978a3389f04af36b7e175a7d5fd227b09cb9d); findings were fixed outside the squad.

## Roster

| Seat | Profile | Model | Output |
| --- | --- | --- | --- |
| R1 L1 the product: CHANGELOG diff | reviewer-renata | Sonnet | no finding above sev2; pure restructure plus 4 new bullets; ten criteria pass |
| R1 L2 hygiene, privacy, fold readiness | paula-patterns | Sonnet | sev4 machine-local path; scrub proven safe; fold built on a synthetic repo |
| R1 L3 CI, release, PR readiness | researcher-robbie | Sonnet | nothing above sev2; CI and release safe |
| R2 merge, dedupe, verify | general-purpose | Opus | 16 items; corrected the fold plan and the draft PR body |
| R3 refuter A (privacy, scrub, fold, refs) | general-purpose | Sonnet | all rows survive; two reductions |
| R3 refuter B (decisions, PR text, merge mode) | general-purpose | Sonnet | all rows survive; PR text needs a checklist and a shorter title |

## Findings and rulings

- **Machine-local path (sev4).** spec-kitty writes the absolute clone path into 7 lines of the event log and the derived status snapshot (`feedback_path` and `record_path`). Scrubbed in the history fold with a byte-exact substitution that leaves repo-relative paths; the scrub was run on the real blobs: every event line still parses, event ids and line counts are unchanged. The public GitHub handle in `policy_metadata` stays.
- **Former working name (sev3).** 9 lines of mission docs name it only inside prohibitions and grep guards. Scrubbed in the fold with fixed replacements that keep each prohibition's meaning (ground rule: never in new text). The recorded analysis hashes for spec, plan and tasks are therefore stale; no further work package runs on this mission.
- **Time-sensitive sentence (sev2).** "Of the git tags after 1.3.0, only `v1.4.0` exists" becomes false once `v2.0.0` is tagged. Left as approved (rewording would re-run analyze, WP02, review, accept, merge and the fold); the exact replacement goes in the PR hand-off for the release edit.
- **Closing the issue (sev2).** The default branch is `main` and the PR targets `dev`, so a closing keyword would not fire: the PR uses `Refs #207`.
- **Merge method (sev2).** The repository now allows merge commits only; the four fold commits become public history on `dev`. AGENTS.md still says "squash-merged": left for a follow-up.
- **Fold mechanics (sev3).** The pre-merge backup ref is not HEAD, so a fresh pre-fold backup is taken; the branch is moved with `git reset --keep` so index and working tree follow. Old history persists locally in the reflog, `ORIG_HEAD` files, the backup refs and the `kitty/mission-*` branches; none is pushed, and all are cleaned after the PR is opened.

## Carried to the PR

Nothing above sev3. The PR body carries the hand-off notes (heading date and the replacement sentence, README/site/blog scope, the 2.0.0 release notes divergence, the registry check after publication, the charter wording, baseline-test files, stale analysis hashes, mark the release PR ready only after this one merges).
