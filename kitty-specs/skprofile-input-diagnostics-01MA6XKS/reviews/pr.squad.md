# Pre-merge squad record: skprofile-input-diagnostics (muster #236)

Scope: the integrated implementation diff `origin/dev..HEAD` outside `kitty-specs/` (23 files, +1848 -30), merged tip 5539c99. Report-only R1-R3; fixes by a separate dispatch, then an anchored re-verify.

## Roster

| Seat | Lens | Profile | Model |
|---|---|---|---|
| R1 L1 | spec fidelity and correctness | reviewer-renata | Sonnet |
| R1 L2 | blast radius and boundaries | paula-patterns | Sonnet |
| R1 L3 | test quality, determinism, CI | architect-alphonso | Sonnet |
| R1 L4 | docs, release, hygiene, key confinement | general-purpose | Sonnet |
| R2 | merge and dedupe, verified against HEAD | general-purpose | Opus |
| R3 A / B | refuters (A: sev4-5 + DECISION/REJ; B: sev3 and below) | general-purpose | Sonnet |

## Rounds

- R1: L1 0 findings; L2 1 sev3 + 2 nits; L3 2 sev2 + 3 sev1; L4 1 sev4 + 2 sev1.
- R2: 12 merged items: M-01 (sev 4, FIX in the fold), M-02 (sev 3, DECISION), M-03..M-07 (FIX, sev 1-2), M-08 (sev 1, DECISION), M-09..M-12 (REJ).
- R3: all rows survived or were weakened; none refuted. M-08 weakened to a nit (the fixture sibling takes 46 ms, the corpus sibling about 2.3 s). M-03/M-04/M-06 fixes corrected by refuter B. M-09..M-12 rejections upheld. No new findings.

## Items and dispositions

| Id | Sev | Item | Disposition |
|---|---|---|---|
| M-01 | 4 | 13 personal home paths in spec-kitty state (`status.events.jsonl` 7, `status.json` 6), from 7 commits; commit messages clean; no remote branch has them | FIX in the history fold: scripted redaction to repo-relative paths, exact counts asserted (tasks.md ruling 11) |
| M-02 | 3 | Optional `projectionManifestPath`/`activationConfigPath` missing-file messages print the resolved absolute path (pre-existing at origin/dev) | DECISION: document and defer (BD-6, DM-01MA8AN176YJHRRG4H6ETKSK9G); C-001, follow-up issue and PR body name it |
| M-03 | 1 | CHANGELOG sentence overclaims | FIX: narrowed to `doctrineRoot`, `profilesDir`, `schemaPath` |
| M-04 | 2 | `cli.test.ts:124` stale title, weak assertion | FIX |
| M-05 | 1 | EACCES case bare `.rejects.toThrow()`, stale "rethrows" titles | FIX |
| M-06 | 1 | duplicated local `assertNoPathLeak` | FIX: swap to the shared helper plus EPERM/ERR_* checks so no coverage is lost |
| M-07 | 1 | `__dirname` in `manifest-input.test.ts` | FIX |
| M-08 | 1 | two sibling spawn tests keep the 5 s default | DECISION: no change (DM-01MA8AN7QQ6A0XQW7S3TJQM2XH) |
| M-09..M-12 | - | help text does not name the non-mapping root; nested-subtree naming; error classes not public API; POSIX-redundant slash check | REJ, upheld by R3 |

## Already accepted (not findings)

BD-1 / BD-5 / C-001 residuals (optional-field null/number TypeError, `cases`/`schemaSha` hygiene, manifest-read absolute path); PD-13/PD-14 echoes; WP02 `cause` asserted on the walkRecursive path only; WP04 realpath guard-the-guard vacuous on Windows/Linux and an unreachable rethrow untested; WP05 no `require()` plant and `static.ts` type-only check covers imports only; stale `src/cli/index.ts:NNN` citations outside `docs/rubric` that pre-date the mission.

## Verdict

R1-R3 report-only gate: no residual above sev3 once M-01 is scrubbed in the fold and M-03..M-07 are fixed and re-verified. Fix dispatch (R4) applied M-03..M-07 in cd0363b and cca9dc7; the anchored re-verify and fresh sweep (R5) is below.

## R4 and R5

- R4 (Opus fixer): M-03..M-07 applied as R3 corrected them; gates `tests/skprofile` 16 files, 340 passed, 2 skipped, both typechecks clean.
- R5 (Opus, reviewer-renata): 7 of 7 anchored rows verified (M-03..M-07, M-02/BD-6, M-01 present and unaltered at exactly 13). Fresh sweep: R5-n1 (sev 2) decision records DM-01MA8AN176YJHRRG4H6ETKSK9G and DM-01MA8AN7QQ6A0XQW7S3TJQM2XH existed only in the coordination worktree: copied onto the branch; R5-n3 (sev 1) blank line in the BD list and an 82-column CHANGELOG line: tidied; R5-n4 (sev 1) this section; R5-n2 (sev 1, optional) the `cli.test.ts` doctrineRoot test has no raw-token check (the unavailable-paths tests cover it): left as is.
- **R6: PASS.** Nothing above sev3 is open. Carried to the history fold: M-01 (redact the 13 personal paths in `status.events.jsonl` and `status.json`), use the intended commit trailer, a "why" body on every folded commit.
