# R5 — anchored verification of the R4 pass + fresh sweep

Mission: cli-output-accuracy-01M9PG3J (Ocelle-HQ/muster#210). Clone `~/ocelle-hq/muster-cli-output-accuracy`,
branch `feat/cli-output-accuracy`, HEAD `3e0a1df` (confirmed). READ-ONLY respected: `git status --porcelain`
= 202 pre-existing migration-noise entries before and after; no repo file written. PR #217 re-verified
**live** via `gh pr diff 217` (read-only) — the only anchor class not re-openable from the branch alone.

Method: every `[R4: ...]` tagged line in plan.md (lines 75, 88, 97, 98, 107, 111, 113, 114, 134, 141)
plus the research.md corpus-facts bullet (research.md:39) re-opened at HEAD; every cited anchor re-read;
bound strings cross-checked across ICs; fresh sweep for stale/contradicted claims.

## Per-entry verdicts

| R4 entry | Plan location | Verdict | Evidence (re-opened at 3e0a1df) |
|---|---|---|---|
| R2-01 | plan.md:75 | **VERIFIED** | `src/core/cts/manifest.ts`:63-67 `isManifestError` (union type-guard, no discriminant); :254 `loadManifest(): Promise<CtsCase[] \| Violation[]>`; :259-264 read catch, :267-272 parse catch, :274-276 validation — `:259-276` span exact; :69-71 `violation()` factory exact. |
| R2-02 | plan.md:75 | **VERIFIED** | Parse line bound `cts manifest read/parse error: manifest is not valid YAML: <reason>`; current parse catch (:271) builds `manifest is not valid YAML: ${reason}` — consistent. Convention precedents all re-open: `cli/index.ts:1020` (memory), :1311 (memory-utilization), :2291 (skills), :2665 (tools) — all `<adapter> manifest read/parse error: ${errorMessage(error)}`. |
| R2-03 | plan.md:88 | **VERIFIED** | Mixed variant bound `all N case(s) passed, all M probe(s) passed`; static-count-0 literal `all 2 probe(s) passed` kept. `src/adapters/memory/index.ts`:378-379 success branch `all ${totalCases} case(s) passed`; failure path :381-382; counts :491-493. `legacy-expected.json:127/:132` = `all 1 case(s) passed` rows; `legacy-matrix.json:17` memory row args have no `--behavioral`. No conflict with any other IC's strings. |
| R2-04 | plan.md:111 | **VERIFIED** | `legacy-expected.json:2` `"productRevision": "37782d5c…ee56"` and `legacy-matrix.json:2` `"revision"` — same value, both at line 2. Gate `legacy-compatibility.test.ts:18` `expect(corpus.productRevision).toBe(matrix.revision)`. Both paths named in IC-06 Purpose + Affected surfaces. |
| R2-05 | plan.md:97 | **VERIFIED** | `src/cli/report/static.ts:443-445` all-refuse-guard projection exact. Flattening seam `memory-utilization/index.ts:204-207` (class → string; `RequestBudgetExceededError` rethrow at :205 — precedent claim exact); `RunResult.errorMessage?: string` :139-142; FR-009 counting :217-220. `controls.ts:68-82` `evaluateAllRefuseGuard`; `AllRefuseGuardResult` field set `{fired, reason}` (:58-61) — additive/optional input keeps it stable. Single-arg caller `mu/index.ts:551`; `tests/adapters/memory-utilization/controls.test.ts:66-80` asserts `result.fired` only (:71/:78) — survives. (Nit, not a finding: plan writes `controls.test.ts` / `mu/index.ts` unprefixed; resolvable from the adjacent full cites.) |
| R2-06 | plan.md:107 | **VERIFIED** | Skills held predicate `r.isControl && r.controlDiscriminated && r.passed && r.skipped !== true`; fields at `cli/index.ts:2006-2008` (`isControl`, `graderRawPassed`, `controlDiscriminated`) exact; live predicate :2219-2228; a2a held `detail.controlInverted && passed` — `controlInverted` set at `src/adapters/a2a/index.ts:357` inside :346-361. |
| R2-07 | plan.md:113 | **VERIFIED** | `tests/report/capture-legacy.ts` exists, imports `captureLegacy` (:3) and calls it (:10) — "drives captureLegacy" true; `tests/report/legacy-harness.ts`: `captureLegacy` export :102, `readLegacyMatrix` :36. Both named separately. |
| R2-08 | plan.md:114 + research.md:39 | **VERIFIED** (live PR) | PR #217 corpus hunks `@@ -305,12 / -345,12 / -365,12`: exactly six changed stderr lines — :308/:313 (crosslayer-alias human/json), :348/:353 (skills-alias), :368/:373 (heartbeat-alias). :352 is the skills-alias.json **stdout** row (E-1 correct). Single src line `src/cli/index.ts:1338` inside `warnDeprecatedEndpointAlias` (:1335-1340); hunk context reaches :1341. Unrelated `kitty-specs/changelog-accuracy-01M9E0PQ/**` tree present. Spec C-005 left untouched (bound text). See F3 for an enumeration gap. |
| R2-09 | plan.md:141 | **ISSUE** | `tests/repo/run.test.ts:92-109` ✓ (parse-failure consumer; pins status/counts, not wording) and `tests/cts/suite.test.ts:31-37` ✓ (collection-time guard) exist as cited. **But `tests/cts/cts-runner.test.ts` does not exist** — the file is `tests/unit/cts-runner.test.ts` (only match repo-wide; `loadErrors` helper defined in it at :133, call sites :178/:190/…). → F1. |
| R2-10 | plan.md:98 | **VERIFIED** | #217 src line :1338 (verified live); branch comment block `/**` starts at `cli/index.ts:1342` — disjoint; :1338/:1342 boundary adjacency sentence present and exact; "both sides keep" consistent with the PR's one-line wording swap. |
| R2-11 | plan.md:107 | **VERIFIED** | `tests/skills/cli.test.ts:211` = `toContain("skills: PASS — 15/15 cases passed, 0 failed, 2 skipped")` — substring ✓; :687 `toBe(...)` byte-exact ✓; :718 byte-exact string ✓; :199 `toContain("skills: PASS")` — unlisted loose pin, survives omission rule ✓. Labels now match pin kinds. |
| R2-12 | plan.md:134 | **VERIFIED** | Row rewritten with corrections = R2-02/R2-06 entries + R3-N3 bundle, all six N3 anchors re-open: `config.test.ts:27/:32` ✓, `controls.ts:68-82` ✓, `cli/index.ts:1256` (`buildMemoryUtilizationReport`) ✓, `:1342-1352` ✓, `repo-run.ts:194` (`safeDiagnostic` at :194) ✓, `static.ts:702` (unquoted-path regex variant) ✓. "R2-03's pin set dispositioned in IC-01" is correct **in the spec-squad numbering** the table uses (spec R2-03 = FR-001 pin set `unit/cli.test.ts:392-397` + `binding-static-sources.test.ts:56-68` + `suite.test.ts:31-37` + `doCtsRun:638-643` — all cited in IC-01); not the post-plan ledger's R2-03 (IC-03 mixed string). "R2-05's fix target unchanged" matches spec R2-05. No numbering collision in-plan. |
| R2-13 | plan.md:97 | **VERIFIED** | Human detail prefix `all-refuse-guard: ` survives — pin `tests/memory-utilization/cli.test.ts:559-575` `toContain("all-refuse-guard:")` at :574, prefix printed at `cli/index.ts:1436-1437`. Bound reason `no reachable endpoint: every run of every probe errored with a connection-class failure — the model was never reached` binds BOTH human detail and JSON `:1247` (`allRefuseGuard: caseResult.allRefuseGuard` projection) — internally consistent, single string, no cross-IC conflict. Genuine-refusal wording byte-unchanged: corpus :137/:142 currently carry the FR-010 all-refuse text (re-checked) and churn rides IC-06 as stated. |
| R2-14 | plan.md:114 | **VERIFIED** | Otherwise branch restated exactly per the fix: hand-edit ONLY `:135-142` + `:347/:357` + paired revision bump; #217's rows stay as the tree has them; "never regenerate from a checkout without #217" warning kept; reconciliation at #217 landing (BD-001). Row anchors re-open (see R2-04/R2-08). No "12-line" remnant anywhere (grep: 0 hits in plan/research). |
| R2-15 | plan.md:97 | **VERIFIED** | `src/core/behavioral/client.ts:288-291` connection catch throws `new Error(\`chat request to ${host} failed: ${reason}\`)` — bound `.message` byte-identical; HTTP-status path :294-305 keeps `chat request to ${host} failed: HTTP <status>` wording (separable by `instanceof` before flattening at `mu/index.ts:204-207`). Consumer count: exactly **14** src files import `behavioral/client` (re-grepped). `"chat request to"` in tests/ → single hit, the mock pin `tests/unit/cli.test.ts:486`. |
| R2-16 | plan.md:107 | **VERIFIED** | a2a example `a2a: PASS — 3 passed, 0 failed, 0 skipped of 3 (1 control held)` matches formatter vocabulary at `cli/index.ts:1952-1954` with `(N control held)` appended end-of-line, omitted at zero. Churn sub-claim re-proved: `examples/a2a/manifest.json` and `tests/fixtures/a2a/behavioral-manifests/explicit.yaml` contain zero `control` occurrences (grep count 0 each); corpus a2a rows use exactly those two fixtures (matrix rows a2a-static / a2a-skip / a2a-behavioral / a2a-all-errored). |
| research.md:39 (corpus facts) | — | **VERIFIED** (live PR) | Six stderr lines `:308/:313/:348/:353/:368/:373` ✓; `:352` stdout note ✓; src line `:1338` ✓; reversion hazard ✓. Enumeration gap → F3. |

Fresh-sweep consistency checks that passed: bound strings across IC-01/03/04/05/06 bind distinct,
non-conflicting outputs; IC-04↔IC-05 wording alignment (IC-05 after IC-04) consistent; corpus row sets
(`:135-142`, `:347/:357`) identical between IC-04/IC-05 and IC-06; revision value `37782d5c…` + "38 rows"
(`jq` row count = 38) + "76 cases" (`jq .cases|length` = 76) all re-verified; node v22.22.2 + pnpm
`packageManager` `pnpm@10.27.0` (package.json:76) ✓; `docs/guides/` exists (13 pages — new page
`discrimination-controls.md` does not collide); no stale `:348/:352` or "12-line" claim in plan.md;
research.md:39's `:352` mention is the correction itself.

## Fresh-sweep findings

### F1 — sev3 — FIND: P2 run list cites a nonexistent test path (`tests/cts/cts-runner.test.ts`)

`plan.md:141` (R4-applied R2-09): the P2 spike instruction says to run
`tests/cts/cts-runner.test.ts` + `tests/cts/suite.test.ts`. The first file does not exist at HEAD
(`fd cts-runner` → only `tests/unit/cts-runner.test.ts`; `grep -rn loadErrors src tests` → only that
file). `tests/cts/` contains just `suite.test.ts` and `skills-suite.test.ts`. Impact: the probe's
"confirm exactly the named pins fail and nothing else" step cannot run the cts-runner consumer —
vitest matches no file — so the `loadErrors` validation-only sites (:133 helper; :178/:190/… calls)
go unobserved, which is precisely what R2-09 existed to fix. Minor wording rider: the parenthetical
"validation-only `loadErrors` sites" covers both files, but `suite.test.ts` uses the inline
`isManifestError` guard (:31-37), not `loadErrors`.
Fix: `tests/cts/cts-runner.test.ts` → `tests/unit/cts-runner.test.ts` (and optionally attribute the
`loadErrors` parenthetical to the cts-runner file only).

### F2 — sev3 — FIND: P1's "corpus hunk only" setup can never satisfy its own stop condition

`plan.md:140` (R4-applied R2-08 note): P1 says to apply **only** #217's corpus hunk in a scratch
checkout and run the parity gate. The corpus hunk's new stderr wording ("…see the conformance guide")
is *produced* by #217's src line `cli/index.ts:1338`; a branch checkout with the corpus hunk but
without the src hunk emits the old wording, so the six alias rows are parity-red by construction and
the stop condition ("if `capture-legacy.ts` cannot produce a checkout containing #217's wording, the
hand-edit path is binding") fires unconditionally — even in the scenario where IC-06's merged-case
regenerate branch would apply. The probe therefore cannot demonstrate green parity mechanics, and its
conclusion ("hand-edit binding") is indistinguishable from a mechanics failure. Verified live: PR #217
diff = src hunk `@@ -1335,7` (one line) + corpus hunks + `tests/cassette/heartbeat.test.ts` +
CHANGELOG/docs/unrelated tree.
Fix: in P1, apply #217's **src + corpus** hunks (still not the whole PR diff), or restate the expected
outcome (six alias rows red without the src line) and scope the stop condition to a checkout that
contains #217.

### F3 — sev2 — FIND (note): #217 footprint enumeration incomplete — `tests/cassette/heartbeat.test.ts` omitted

`plan.md:114` ("the PR also carries an unrelated `kitty-specs/changelog-accuracy-01M9E0PQ/**` tree")
and `research.md:39` ("six stderr corpus lines … + one `src/cli/index.ts` line") omit that #217 also
changes `tests/cassette/heartbeat.test.ts:187` — a pin on the *same* deprecation-warning string the
corpus rows carry — plus `CHANGELOG.md`, `docs/guides/spec-kitty-conformance.md` and the site-doc
copy. No procedure breaks (merged case inherits all of #217 on rebase; unmerged case applies nothing),
so this is informational — but the heartbeat pin is not "unrelated" to the corpus mechanics, and any
future partial-application of #217 (e.g. F2's fix) should carry the heartbeat.test.ts pin with the
src+corpus hunks to keep #217's own suite green.
Fix: extend the parenthetical in plan.md:114 / research.md:39 to name the heartbeat pin (and CHANGELOG/
docs) as part of #217's self-consistent set.

## Notes (not findings)

- The two R2 numbering systems (spec-squad ledger in `reviews/squad/` vs post-plan ledger in
  `/tmp/ocelle-m42-plan-squad/`) are distinct; plan.md:134 correctly uses the spec-squad numbering
  under its "(spec squad, explicit)" header, and the R4-dispositions table uses the post-plan
  numbering. Cross-checked both ways; no conflation in the artifacts.
- IC-01's bound read line inserts "cts" into the existing violation text (`cannot read manifest` →
  `cannot read cts manifest`); intentional new wording under the `<adapter> manifest read/parse
  error:` convention, internally consistent with the parse-line binding and the four cited precedents.
- IC-05's skills example places `(1 control held)` mid-line (before ", Z failed") while the R2-16
  end-of-line rule was bound for a2a only — the two adapters have different formatter vocabularies;
  no conflict. The held>0 ∧ skipped>0 composition is derivable from the example + `skippedSuffix`
  (:2436) and no corpus/test row exercises it simultaneously; not flagged.

## Overall

The R4 pass is sound: 15 of 16 entries verify clean against HEAD 3e0a1df and the live PR; the one
ISSUE (R2-09) is a wrong directory in the P2 run list introduced while applying the fix, plus two
sweep findings on the P1 probe setup and #217's enumeration. All three fixes are single-line text
corrections in plan.md.
