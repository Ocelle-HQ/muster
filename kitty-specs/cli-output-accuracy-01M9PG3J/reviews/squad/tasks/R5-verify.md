# M42 post-tasks squad — R5: anchored verification of the R4 pass + fresh sweep

Mission `cli-output-accuracy-01M9PG3J` (Ocelle-HQ/muster#210). Verified at HEAD
`7324d9485a603dc49f0f8a5dc8dada70f91eb8e2` (`feat/cli-output-accuracy`, base `5b44a0e`) in
`~/ocelle-hq/muster-cli-output-accuracy`. Inputs: brief.md, R2-merged.md, R3-refute-A/B.md,
R4-dispositions.md. READ-ONLY respected: `git status --porcelain` byte-identical before/after
(200 pre-existing migration-noise entries), HEAD unchanged, no edits/commits/state mutation.
Every anchor below was re-opened on the branch this round.

## Part A — per-R4-entry verdicts

Verdict key: **VERIFIED** = applied as described in R4-dispositions.md, every anchor in the
applied text resolves correctly at HEAD, R3 severity reflected. Deviations are reported as
fresh-sweep findings (Part C), not as application failures — R4-dispositions was the description
of record and each fix matches it.

| Entry | Sev (R3) | Applied as described? | Anchor check | Verdict |
|---|---|---|---|---|
| R2-01 parity allowance | sev4 | yes — tasks.md:84-86 merge-order rule; WP04 T019 :108-110; WP05 T024 :89-92 | rows `:135-142` (legacy-expected.json:135-144 mu human/json) + `:347/:357` (skills-alias/both) ✓; parity gate legacy-compatibility.test.ts:18/:31/:33-41 ✓ | VERIFIED (WP05 clause inaccurate — see F3) |
| R2-02 red-first + WP06 plant | sev3 | yes — tasks.md:96-99 adds "WP02 quoted path" + WP06 plant clause | T025 exists (WP06:74-77) but does not capture the parity failure it is cited as the capture point of — see F4 | VERIFIED (anchor defect — see F4) |
| R2-03 P1/P2 escalation split | sev4 | yes — tasks.md:7-9 splits P2 (operator) / P1 (binds hand-edit path per plan.md:140-141); P1 bullet keeps "no operator needed" (:33) | plan.md:140 = P1 stop binds IC-06 hand-edit path ✓, plan.md:141 = P2 stop re-opens DQ-1 ✓ | VERIFIED |
| R2-04 C-003/C-004 carry | sev3 | yes — WP03:57 + WP04:92 one-line hard rules ("strict carry"; optional label upgraded per R3-A's consistency note) | no new anchors; C-003/C-004 = spec.md:64-65 constraints ✓ | VERIFIED |
| R2-05 issue-matrix.json + all rows | sev2 | yes — tasks.md:100-102 (`issue-matrix.json` (coordination worktree), all placeholder rows) | `.worktrees/cli-output-accuracy-01M9PG3J-coord/kitty-specs/cli-output-accuracy-01M9PG3J/issue-matrix.json` exists, 10 rows, `unknown`/`<fill at WP-implementation time>` placeholders incl. #210 ✓; no issue-matrix.md for this mission ✓ | VERIFIED |
| R2-06 lanes.json wording | sev2 | yes — tasks.md:82-83 "Lanes are as computed in `lanes.json` (lane-a serially runs WP01→WP04→WP05)" | kitty-specs/cli-output-accuracy-01M9PG3J/lanes.json: lane-a wp_ids [WP01,WP04,WP05], lane-b [WP02], lane-c [WP03], lane-d [WP06] depends_on_lanes [lane-a] ✓; computed_at 2026-12-13, sha efa62e1 ✓ | VERIFIED |
| R2-07 WP04→WP01 edge (DECISION) | sev3 | yes — edge kept (tasks.md:80-81, WP04 deps :4-5); plan note deferred (plan.md untouched by 7324d94 — commit stat = 7 task files only) | lanes.json collapse evidence encodes the edge ✓ | VERIFIED |
| R2-08 qualified citations | sev3 | yes — WP04:78 `tests/adapters/memory-utilization/controls.test.ts:66-80`; WP02:50 `src/cli/report/static.ts:700-707` | both files exist at the cited ranges; controls.test.ts:66-80 asserts `result.fired` only ✓; static.ts:700-707 = `portableDiagnosticText` quoted-absolute → `"[absolute path]"` ✓; plan.md:97 bare cite deferred as recorded ✓ | VERIFIED |
| R2-09 (REFUTED) | — | no action taken ✓ — WP02:46-48 emitter rule unchanged | repo-inputs.ts:12-14 `failure()` text byte-matches the rule's quote ✓ | VERIFIED (correctly no-op) |
| R2-10 T007 reword | sev3 | yes for WP02:63-65 ("keep the read keyed on `root` + `basename(full)`; display-path argument through `checkRepoPath`/`readRepoFile`/`inspect`, or re-emit at the `:61` call site; emitter text unchanged") | repo-config.ts:58-62 ✓ (`:61` = `readRepoFile(root,basename(full))`); all three function names exist (repo-inputs.ts:24/:32/:37) ✓; **but tasks.md:130 checklist line not updated — see F2** | VERIFIED (incomplete per R3-B NE-8 — see F2) |
| R2-11 loadManifest doc comment | sev2 | yes — WP01:74-75 scope note | manifest.ts:250-253 doc comment carries the now-false "or the full list of manifest errors as Violations" text ✓; read catch :259-264 ✓, parse catch :267-272 ✓, return type :254 unchanged ✓ | VERIFIED |
| R2-12 memory-suite pin | sev2 | yes — WP03:71-73 adds `tests/integration/memory/memory-suite.test.ts:390-400` read-only | file:390-400 = test 12, `behavioral: false` at :395, "static case(s) failed" :398, `not.toContain("behavioral probe(s)")` :399 ✓ | VERIFIED |
| R2-13 BD ids in refs | sev2 | yes — WP04:12-14 +BD-002/BD-003/BD-004; WP05:10-11 +BD-003/BD-005; WP06:8 +BD-003 and hard-rule line :69 | plan.md:96 "FR-004 + BD-002/BD-003/BD-004" ✓, plan.md:104 "FR-005 + BD-003/BD-005" ✓, plan.md:109/:112 "BD-003; C-005" ✓; spec.md:7-11 all five BD ids exist ✓; WP06:69 "attribution rows per BD-002 + held-control rows" consistent with research.md:38 ✓ | VERIFIED |
| R2-14 skills clause position | sev2 | yes as described (WP05:67-69 binds "end-of-line after `skippedSuffix` ... consistent with a2a") | formatter anchor cli/index.ts:2436-2438 = `skippedSuffix` appended after "failed" ✓; **but the adopted wording is the one R3-B explicitly warned against and contradicts the bound example — see F1** | VERIFIED (content defect — see F1) |
| R2-15 P1 scope restore | sev3 | yes — tasks.md:28-33 restores "+ the new attribution/held-control wording" and "confirming parity + revision-gate behavior" | plan.md:140 verbatim comparison ✓ both elements restored; stop condition carried ✓ | VERIFIED |
| R2-16 T026 recipe pointer | sev2 | yes — WP06:79-81 points at the P1 recipe in `research.md` § Phase 0 probes + "copy resulting rows back into owned_files" | research.md § "Phase 0 probes" exists (:41 header, :43 P1 bullet; 43-line file) ✓; capture-legacy.ts exists ✓; owned_files covers the corpus files ✓ | VERIFIED |

Header claims of R4-dispositions.md: "15/16 STAND (R2-09 refuted)" ✓ (R3-A 0 refuted + R3-B 1
refuted = 16 entries, 15 stand); "14 fixes" ✓ (R2-01..06, 08, 10..16); "R2-07 edge kept; plan
touches deferred" ✓ (plan.md untouched — `git show --stat 7324d94` lists only tasks.md + 6 WP
files).

## Part B — R3 severity adjustments reflected

All 14 fix severities in R4-dispositions.md match the R3-adjusted values exactly: R2-01 sev4
(STAND), R2-02 sev3 (downgraded), R2-03 sev4 (STAND), R2-04 sev3 (downgraded), R2-05 sev2, R2-06
sev2, R2-08 sev3, R2-10 sev3 (STAND), R2-11 sev2 (downgraded), R2-12 sev2 (downgraded), R2-13 sev2
(downgraded), R2-14 sev2 (downgraded + scope narrowed), R2-15 sev3 (STAND), R2-16 sev2
(downgraded). R2-07 recorded as DECISION ✓. No severity drift.

One adjudication deviation, reported under Part C: R3-B's R2-14 verdict explicitly said "do not
adopt that wording" (the end-of-line-after-skippedSuffix fix) "if anything is bound, it should be
the composition, not a new position". R4 adopted the warned-against wording anyway (R2-14 row of
R4-dispositions.md). The application is as described; the described remedy deviates from R3's.

## Part C — fresh-sweep findings (R4-touched text)

### F1 — sev3 · FIND — WP05 skills-clause sentence contradicts the bound example in the same bullet

`tasks/WP05-control-counts.md:65-69`. The bound example (unchanged, :65-66, and verbatim in
R6-PASS plan.md:107) places the held clause **mid-line**: `skills: PASS — X/Y cases passed (1
control held), Z failed`. The R4-added sentence (:67-69) states the skills clause "appends
end-of-line **after** `skippedSuffix` ... consistent with a2a". For held>0 ∧ skipped=0 the two
readings produce different bytes (`... cases passed (1 control held), Z failed` vs
`... cases passed, Z failed (1 control held)`); for held∧skipped>0 they produce different strings
again. R3-B (R3-refute-B.md, R2-14 attack) pre-identified exactly this: "the entry's own suggested
fix ... **contradicts** the bound example's mid-line position — do not adopt that wording; if
anything is bound, it should be the composition, not a new position." An implementer of this
task:high WP cannot satisfy both sentences; the clause is a bound output format. Impact:
ambiguous binding string → wrong CLI output possible; also a tasks-vs-plan fidelity gap (plan.md:107
is mid-line). Proposed fix — replace the position sentence with the composition binding (R3-B's
near-forced composition):

```suggestion
  held)` — `(N control held)` appends end-of-line, omitted at zero. The skills clause keeps the
  bound example's mid-line position; the held∧skipped composition is
  `X/Y cases passed (1 control held), Z failed, N skipped` (`skippedSuffix` stays end-of-line,
  `cli/index.ts:2436-2438`) — the combination is pinned nowhere else (R2-14/R3-B).
```

### F2 — sev3 · FIND — tasks.md:130 still carries the pre-R2-10 "Drop the basename split" instruction

`kitty-specs/.../tasks.md:130` (`- [ ] T007 Drop the basename split in
src/cli/repo-config.ts:58-62.`) contradicts the reworded operative T007 at
`tasks/WP02-repo-config-path.md:63-65` ("keep the read keyed on `root` + `basename(full)`"). R3-B
(R3-refute-B.md, NE-8) stated the R2-10 fix "should touch both"; R4 touched only the WP file. The
top-level checklist therefore still gives the literal misread R2-10 (sev3 STAND) was rated to
remove: dropping the split from the read makes `readRepoFile(root, full)` miss the file
(`join` does not reset on an absolute component) and redden `tests/repo/config.test.ts:29`.
Impact: an implementer/orchestrator reading only the tasks.md checklist receives the forbidden
instruction. Proposed fix:

```suggestion
- [ ] T007 Keep the read keyed on `root` + `basename(full)`; make the error carry the given path (`src/cli/repo-config.ts:58-62`).
```

### F3 — sev2 · FIND — WP05 T024 allowance says "exactly `:347/:357`" but WP04's rows are also red at that point

`tasks/WP05-control-counts.md:90-92`. WP05's lane runs after WP04's merge (lanes.json lane-a serial
WP01→WP04→WP05; WP05 frontmatter deps [WP04]; tasks.md:81 "WP05 after WP04"), so at T024 the
parity test fails on `legacy-expected.json:135-142` (WP04's reworded mu rows, already merged)
**plus** `:347/:357` (this WP's reword). The clause's "fails on exactly `legacy-expected.json:347/:357`"
understates the red window and contradicts the tasks.md merge-order rule it cites (tasks.md:85-86
lists both row sets). Impact: implementer at T024 sees unallowanced-looking `:135-142` failures;
self-resolving via the cited rule, but the per-WP clause is inaccurate. WP04 T019's parallel clause
("exactly `:135-142`") is correct at its point in the sequence — no change needed there. Proposed
fix:

```suggestion
      :295-306/:687/:718` green; record the before/after summaries. Parity allowance (R2-01):
      `legacy-compatibility.test.ts` fails on exactly the stale rows — `legacy-expected.json:135-142`
      (WP04, merged before this lane) + `:347/:357` (this WP) — until WP06 refreshes them —
      tasks.md merge-order rule.
```

### F4 — sev2 · FIND — tasks.md cites T025 as WP06's plant capture point, but T025 captures nothing

`tasks.md:98-99` ("each gate has a plant — WP06's plant is the expected parity failure captured at
T025") vs `tasks/WP06-corpus-regeneration.md:74-77`: T025 is the landing-time decision step
("record the decision + basis in the lane report"); no step of WP06 (T025–T029) is directed to run
`legacy-compatibility.test.ts` and capture the expected failure before T028 verifies green. R4's
R2-02 fix declared the plant but did not add the capture action to the cited subtask, so the
red-first rule points at an action that exists nowhere (R3-B's NE-7 "WP06 has no red-first step"
remains true of the WP text). Impact: the binding red-first rule's evidence requirement for WP06
cannot be satisfied as written; low practical risk (the failure is observable by construction and
the allowance documents it). Proposed fix — add the capture to T025:

```suggestion
- [ ] T025 Decide the path per the landing-time rule (check `git log origin/dev` for #217's
      merge); run `pnpm vitest tests/report/legacy-compatibility.test.ts` and capture the expected
      parity failure (stale rows — the red-first plant, R2-01 allowance); record the decision +
      basis in the lane report. If the P1 pre-step stop condition fired (capture-legacy cannot
      produce a #217 checkout), the hand-edit path is binding regardless.
```

## Sweep notes (no finding)

- tasks.md:84 "Between the WP04/WP05 merges and WP06's" — loose phrasing (the window opens at the
  WP04 merge), but the row sets are enumerated correctly; not a defect.
- WP02:51 `finding-policy.ts:113-117` remains unqualified — pre-existing text (R4 only qualified
  the `static.ts` cite on :50); R2-08's scope did not include it; no new defect.
- WP05:68 unqualified `cli/index.ts` matches the file's existing citation style (:63); not an R2-08
  target.
- WP03:57 / WP04:92 C-003/C-004 lines carry no anchors; consistent with spec.md:64-65 and
  de facto enforcement (no owned_files overlap) as R3-A confirmed.

## Overall verdict

**incorrect** (not "correct"): 13 of 14 R4 fixes are clean and every anchor they cite resolves at
HEAD, but the R4 pass introduced/left 4 text defects — 2 sev3 (F1: R4 adopted the exact wording
R3-B warned against, contradicting the bound skills example; F2: the tasks.md T007 checklist line
contradicts the reworded WP02 T007 that R3-B's NE-8 said to fix together) and 2 sev2 (F3: WP05
T024 "exactly" understates the parity-red window; F4: tasks.md's WP06 plant points at a capture
T025 does not perform). All four are discrete text corrections in the R4-touched files; none
touches a binding decision.

## Repo attestation

`git status --porcelain` byte-identical before and after (200 entries, sha1 of both snapshots
equal); HEAD `7324d9485a603dc49f0f8a5dc8dada70f91eb8e2` unchanged; only read-only operations
(file reads, `git log/show/status`, `git rev-parse`) and this findings file were performed.
