---
affected_files: []
cycle_number: 1
mission_slug: recording-policy-consistency-01M9PG3K
reproduction_command:
reviewed_at: '2026-12-15T04:15:34Z'
reviewer_agent: M44RevWP03
wp_id: WP03
---

# WP03 review (M44RevWP03) — REJECT: 2 blocking findings

Reviewer re-ran everything on a scratch copy of lane-b @ 76dbf9c and on lane-b itself.
Gates green (typecheck; pnpm test 183 files, 3272 passed | 4 skipped). Red-first drill
reproduces (no-op gate → both new refusal tests red `expected +0 to be 2`). Planted-regression
drill reproduces (gate ignores `--force` → 11 threaded tests fail on the intended assertions;
scratch restored byte-identical, green again). recorded-gaps.md re-anchor verified line-only onto
the same code sites (1003-1012, 1903-1907, 2455, 2587, 2083 all correct). Region confinement OK
(crosslayer hunks inside `:93-94` / keyless block / `:131-132`; index.ts hunks inside the declared
`--force`/validator/pre-flight/wrap regions; the import + BehaveOpts hunks are mechanical parts of
those regions). F-04 deletions complete and symmetric; gate-at-top order correct (inspectDirectory
→ gate → folding/aliasing); BD-005 record-only pre-flight before the case loop, capped excluded
(no double gate); R2-14 minimal (M43 throw intact); it.each split exactly R2-01 (source/hardlink
threaded, five ownership variants untouched); survivors untouched; skills.test.ts and
src/core/cassette/ byte-unchanged; helper consumed via named `CappedBehaveRecording` type (no
ReturnType leakage); discipline/help pins green.

## Blocking

1. **Behave discipline line missing the pinned `behave run: ` prefix.**
   `src/cli/index.ts:754` throws `new ExecutionError(forceDiscipline)` — message is bare
   `--force is meaningful only with --record`. Plan IC-02 (R4-dispositions APPLIED) pins the
   behave variant as `behave run: --force is meaningful only with --record` as an `ExecutionError`
   ("with its in-function prefix convention" — the three sibling validators at :746/:749/:752 all
   carry the explicit prefix; `ExecutionError` has no auto-prefix, `class ExecutionError extends
   Error {}`). The WP03 Activity Log (files-changed list and Interpretations) records "behave
   variant prefixed `behave run: ` per the WP03 convention" — the code contradicts the recorded
   interpretation. The unit test is toContain-based so it is green either variant and cannot catch
   this. Fix: `throw new ExecutionError(\`behave run: ${forceDiscipline}\`)` (keep memory/
   skill-heartbeat validators on the bare plain-Error constant per plan).

2. **Unrecorded assertion deletion in the hard-break test `tests/cassette/memory.test.ts`
   ("blocks normalized endpoint echoes…", inventory :390-408).**
   `expect(blocked.stderr).toContain("Unsafe cassette content");` was deleted from the blocked
   loop. IC-05 allows only `--force` threading at this site — no assertion removal; no decision on
   record. Verified on scratch: with the assertion restored the test passes green, so the deletion
   was unnecessary (the planted-regression evidence itself shows the assertion present and failing
   on the intended message at that run). Restore the line.

## Non-blocking notes

- Nothing else found. All other key checks pass as listed above.