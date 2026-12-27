# R3-refute-B — M42 post-plan squad, refuter B (sev ≤ 3 entries)

Mission `cli-output-accuracy-01M9PG3J` (Ocelle-HQ/muster#210), plan @ `008f94d`, branch
`feat/cli-output-accuracy`. Scope per ledger severity column: **R2-01…R2-13 + R2-16** (14 entries;
R2-14/R2-15 are sev4 and out of scope). Every cited file:line re-opened on the branch this round;
live PR #217 re-checked via `gh pr diff` (read-only). Repo untouched (see Repo state).

## Verdict table

| ID | Sev | Verdict | Re-read evidence (branch, this round) |
|---|---|---|---|
| R2-01 | 2 | **STAND** | `manifest.ts:69-71` is the `violation()` factory; union `CtsCase[] \| Violation[]` is `loadManifest`'s return type at `:254`, duck-typed by `isManifestError` `:63-67`. plan.md:75 cites `:69-71,259-276` for "the union has no discriminant" — claim holds, anchor wrong. Fix (re-anchor `:63-67,254`) still needed. |
| R2-02 | 3 | **STAND** | Read catch `:259-264`, parse catch `:267-272`, current violation `manifest is not valid YAML: ${reason}` at `:271` — all confirmed. Precedents confirmed byte-exact: `cli/index.ts:1020/:1311/:2291/:2665` all `<adapter> manifest read/parse error: ${errorMessage(error)}`. plan.md:75 binds one exact line (read variant) only; parse variant unbound while FR-001 covers read/parse. |
| R2-03 | 3 | **STAND** | Success branch `memory/index.ts:378-379` (`all ${totalCases} case(s) passed`), counts `:491-493` confirmed. Grep re-run: no `.ts` test contains "case(s) passed" (only `legacy-expected.json`); matrix `memory` row `legacy-matrix.json:17` runs without `--behavioral`; `cassette/memory.test.ts:104` "counts the single memory case" confirmed; `memory-suite.test.ts:395-401` (static-failure, `:399` not.toContain) confirmed. Mixed-success string unbound under literal DQ-2 option (a). |
| R2-04 | 2 | **STAND** | Gate `legacy-compatibility.test.ts:18` `expect(corpus.productRevision).toBe(matrix.revision)` confirmed; `:31` 76-case count, `:33-41` parity confirmed. `productRevision` exists only in fixture + gate (grep -l: 2 files); both `:2` lines carry `37782d5c…`. plan.md:111/:113 name the matrix for the bump only; the fixture's paired field is nowhere named. |
| R2-05 | 3 | **STAND** | `src/cli/report/static.ts:443-445` projects `item.allRefuseGuard.reason` — absent from plan.md:97 (names only `cli/index.ts:1436-1437` + `:1247`, both confirmed). `evaluateAllRefuseGuard` single-arg at `mu/index.ts:551` and `controls.test.ts:66-80` (asserts `fired` only) confirmed. `RunResult.errorMessage?` string-only `:139-142`; flattening `:204-207`; lift/abstention split `:527-528`; abstention run separately `:555` — all confirmed. Plan binds no class-retention, arm-scope, or guard-param decision. |
| R2-06 | 3 | **STAND** | `SkillsCaseResult` fields `isControl`/`graderRawPassed`/`controlDiscriminated` at `cli/index.ts:2006-2008`; live predicate `(control?.controlDiscriminated ?? verdict.passed) && !hasStale` at `:2219-2228` — confirmed. plan.md:107 says only "Count predicates differ per adapter (R2-11)"; the skills held predicate is derivable but unbound. |
| R2-07 | 1 | **STAND** | Both `tests/report/capture-legacy.ts` and `tests/report/legacy-harness.ts` exist; `captureLegacy` exported at `legacy-harness.ts:102`. plan.md:113 names `legacy-harness.ts` with the parenthetical "(capture-legacy.ts regeneration path)" — attribution loose, fix (name both + roles) still needed. |
| R2-08 | 2 | **STAND** | research.md:39 cites stderr `:348/:352`; spec.md:66 C-005 cites `:348/:352/:365+`. Branch corpus: `:352` is skills-alias.json **stdout**; the six changed stderr lines are `:308/:313` (crosslayer-alias.human/.json), `:348/:353` (skills-alias), `:368/:373` (heartbeat-alias) — all confirmed on branch AND against live PR #217 (hunks `@@ -305,12 / -345,12 / -365,12`, exactly 6 `-`/`+` stderr pairs). Crosslayer-alias stderr carries the `DISCRIMINATION CONTROL PASSED` clause after the notice (branch `:308/:313`; PR `+` lines end `…guide).\nDI…`) — wrong-line edit hazard confirmed. |
| R2-09 | 3 | **STAND** | `tests/repo/run.test.ts:92-109` confirmed: unparseable `"cases: ["` at `:94`, status 2 at `:96`, cts report `{exitCode:2, ok:false, counts all-zero}` at `:102-105` — none pins the changed wording, so P2's file list (plan.md:141: `unit/cli.test.ts` + `binding-static-sources.test.ts` only) would not observe this consumer. `cts-runner.test.ts` `loadErrors` sites `:178/:190/:207/:216/:226` re-read: all validation-only (duplicate id / unknown field / comparison form / required field / YAML-list) — the entry's "safe" claim holds. |
| R2-10 | 3 | **STAND** | PR #217 still draft+OPEN, base `dev`; single src change is one line at `index.ts:1338` inside `warnDeprecatedEndpointAlias` (hunk `@@ -1335,7 +1335,7 @@`). Branch: same function at `:1335` (old wording intact), IC-04 comment block `:1342-1352` confirmed. Genuinely different regions; adjacency note still missing from IC-04's sequencing. (Minor: the hunk's 3-line context reaches `:1341`, not the entry's "~:1344" — see New evidence.) |
| R2-11 | 1 | **STAND** | `skills/cli.test.ts:211` is `toContain(...)` (substring); `:687`/`:718` are `toBe` (byte-exact); unlisted loose pin `:199` `toContain("skills: PASS")` confirmed; control case skipped at `:215` (held 0 → omission rule keeps green). plan.md:107's ":211/:687/:718 byte-exact" label is overstated for `:211`. Relabel fix still needed. |
| R2-12 | 2 | **STAND** | plan.md:134 reads "R2-02/R2-03/R2-05/R2-06 anchor corrections". R3-refuted.md:43 names the corrected entries **R2-02, R2-13, R2-17**; R2-03/R2-05 are substantive with no anchor corrections. grep "N3" in plan.md → 0 hits; N3 bundle at R3-refuted.md:55 confirmed (content spot-matches the plan's own corrected cites). Misattribution + undispositioned N3 confirmed. |
| R2-13 | 2 | **STAND** | spec.md:44 contains "plan finalizes the exact strings" (grep-confirmed). plan.md:8 claims "exact string decisions bound here" and binds exact strings for IC-01 (`:75`)/IC-03 (`:88`); IC-04 (`:93-99`) describes only "an explicit 'no reachable endpoint' reason" / "reworded `allRefuseGuard.reason`" — no exact line. Pin `tests/memory-utilization/cli.test.ts:559-575` confirmed: `toContain("all-refuse-guard:")` at `:574` (label prefix survives a reason reword). |
| R2-16 | 3 | **STAND** | a2a line `a2a: ${statusWord} — ${passed} passed, ${failed} failed, ${skipped} skipped of ${total}` at `cli/index.ts:1952-1954` confirmed byte-exact; `applyControlInversion` `a2a/index.ts:346-361` (`detail.controlInverted`/`graderRawPassed`) confirmed; `ManifestSummary.results: CaseResult[]` with `detail?` `a2a/types.ts:95/:105-111` confirmed. plan.md:107 binds no a2a example string. No-churn claim re-confirmed: both a2a fixtures (matrix rows `:22/:23/:37/:38` use `examples/a2a/manifest.json` / `tests/fixtures/a2a/behavioral-manifests/explicit.yaml`) contain zero `control` cases (grep count 0). |

## Notes per entry

- **R2-01/R2-02**: both IC-01 anchor issues verified independently; the plan's bound read line
  ("cannot read cts manifest") also intentionally rewords the current violation text
  ("cannot read manifest", `manifest.ts:263`) — that is the plan's binding authority, not a defect.
- **R2-09**: adding `cts-runner.test.ts` to P2 is defensive (its sites are validation-only and
  survive IC-01's typed read/parse errors by construction); `tests/repo/run.test.ts` is the real
  unobserved consumer. The entry's fix list is correct as written.
- **R2-10**: the conflict claim is properly hedged ("can textually conflict"); adjacency at the
  :1338/:1342 boundary is real (hunk old-range 1335-1341, edit region starts :1342).
- **R2-11/R2-07**: the two weakest entries per the ledger handoff; both re-verified exact — no
  over-read found. Labels (sev1) and fixes unchanged.

## New evidence (this round)

1. **`dev` has not moved**: `git ls-remote origin dev` → `cbdfb181d102` = the branch cut point
   (`cbdfb18`, merge of #218). Branch corpus line numbers used by R2-08/R2-14 hold. (Handoff item 1.)
2. **PR #217 live state**: draft + OPEN, base `dev`, title "fix(cli): drop the outdated version
   claim from the MUSTER_BASE_URL notice"; corpus hunks and src hunk exactly as the ledger records.
   The unrelated `kitty-specs/changelog-accuracy-01M9E0PQ/**` tree is still present — the P1 probe
   must apply only the corpus hunk (ledger Observation re-confirmed).
3. **R2-10 sub-detail correction** (entry-internal, verdict unaffected): the PR hunk's 3-line
   trailing context reaches old line `:1341` (hunk `@@ -1335,7` = lines 1335-1341), not "~:1344" as
   the ledger entry states. The adjacency conclusion and the one-sentence sequencing fix stand.
4. **R2-09 corroboration**: all five `loadErrors` sites in `tests/unit/cts-runner.test.ts` write
   parseable YAML with validation defects (e.g. `:222-228` "must be a YAML list" test writes
   `"not: a list\n"` — parseable, so a validation violation, not a parse error). They cannot break
   under IC-01's typed read/parse errors; including the file in P2 remains harmless.
5. **Working-tree integrity**: `git status --porcelain` over every file cited by the 14 entries
   returned empty — all line numbers read this round are HEAD lines, unaffected by the 202
   pre-existing migration-noise entries.

No new findings (N-n): the refutation pass surfaced no lens-missed defect in the assigned scope.

## Final counts

- Assigned: **14** (R2-01…R2-13, R2-16).
- STAND **14** · DOWNGRADE **0** · REFUTE **0** · LABEL-CHANGE **0**.
- New findings: **0**. New evidence items: **5** (above).
- Severity mix after refutation: sev1 ×2 (R2-07, R2-11), sev2 ×5 (R2-01, R2-04, R2-08, R2-12,
  R2-13), sev3 ×7 (R2-02, R2-03, R2-05, R2-06, R2-09, R2-10, R2-16) — unchanged.

## Repo state

Read-only round. `git status --porcelain`: 202 entries before and after (md5
`8d00d7a13396f828f4cff8647595fa21` both times); HEAD `008f94d`, branch
`feat/cli-output-accuracy` unchanged; no writes to the clone. Only artifact written: this file.
