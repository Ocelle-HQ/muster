# R2-merged — M42 post-plan squad merge round (synthesizer)

Mission `cli-output-accuracy-01M9PG3J` (Ocelle-HQ/muster#210), plan @ `008f94d`, branch
`feat/cli-output-accuracy`. Inputs: brief.md + R1-L1.md, R1-L2.md, R1-L3.md, R1-L4.md
(16 R1 findings). Every anchor cited below was re-opened by me on the branch (or against
live PR #217) this round unless marked ANCHORED-R1 (verified in an R1 lens, not re-opened
by me) or UNVERIFIED-R3 (re-anchor at R3). Repo left untouched (git status identical
before/after: 202 pre-existing entries, md5 `8d00d7a1…`).

**Legend**: sev1 nit … sev5 blocker. Label FIX = plan-text/artifact correction; DECISION =
needs an owner/binder decision beyond a text fix; REJ-candidate = lens finding the next round
should try to refute. Anchor status per entry: CONFIRMED (re-read this round) /
ANCHORED-R1 (carried from R1 lens files) / UNVERIFIED-R3.

## Consolidated ledger

| ID | Sev | Label | Sources (R1) | IC / reqs | Title | Anchors |
|---|---|---|---|---|---|---|
| R2-01 | 2 | FIX | L1-F4 + L4-F7 | IC-01 / FR-001, DQ-1 | "union has no discriminant" cite `manifest.ts:69-71` points at `violation()`, not the union | CONFIRMED |
| R2-02 | 3 | FIX | L1-F5 + L4-F6 | IC-01 / FR-001, SC-001 | parse-failure convention line unbound (only read line bound) | CONFIRMED |
| R2-03 | 3 | FIX | L1-F2 + L4-F2 | IC-03 / FR-003, DQ-2 | mixed-manifest success summary string unbound | CONFIRMED |
| R2-04 | 2 | FIX | L1-F1 | IC-06 / BD-003 | IC-06 names the matrix revision bump but not the fixture's paired `productRevision` | CONFIRMED |
| R2-05 | 3 | FIX | L1-F3 + L4-F1 | IC-04 / FR-004, BD-002/4, R2-15 | guard-signal: surfaces miss `static.ts:443-445` + `controls.test.ts:66-80`; plumbing (class retention, arm scope, guard param) unbound | CONFIRMED (chain partly ANCHORED-R1) |
| R2-06 | 3 | FIX | L1-F6 | IC-05 / FR-005, R2-11 | skills held predicate derivable but unbound | CONFIRMED |
| R2-07 | 1 | FIX | L1-F7 | IC-06 / BD-003 | capture-legacy file attribution loose (`legacy-harness.ts` vs `capture-legacy.ts`) | CONFIRMED |
| R2-08 | 2 | FIX | L2-F1 | IC-06 / BD-003, C-005 | #217 corpus-row citations off (`:352` is a stdout row); crosslayer-alias rows uncited | CONFIRMED (live PR + branch) |
| R2-09 | 3 | FIX | L2-F2 | IC-01 / FR-001, P2 | P2 probe run list omits the repo-run cts parse-failure consumer | CONFIRMED (path links ANCHORED-R1) |
| R2-10 | 3 | FIX | L2-F3 | IC-04 / C-005, BD-001 | rebase adjacency at `index.ts` :1338/:1342 boundary against #217 unremarked | CONFIRMED (live PR) |
| R2-11 | 1 | FIX | L2-F4 | IC-05 / R2-10 | `skills/cli.test.ts:211` is a substring pin, not "byte-exact" | CONFIRMED |
| R2-12 | 2 | FIX | L3-F1 | traceability | Carried-to-plan table misattributes anchor corrections (R2-03/R2-05 listed; R2-13/R2-17 omitted); N3 undispositioned | CONFIRMED |
| R2-13 | 2 | FIX | L3-F2 | IC-04 / FR-004, SC-004 | plan claims "exact string decisions bound here" but IC-04 binds no attribution strings (spec delegates them to plan) | CONFIRMED |
| R2-14 | 4 | FIX | L4-F3 | IC-06 / BD-003, BD-001, NFR-004 | "otherwise" landing-time rule self-contradictory when #217 unmerged (parity gate red) | CONFIRMED |
| R2-15 | 4 | FIX | L4-F4 | IC-04 / BD-004 | typed client error's `.message` invariance across 14 consumer files unbound | CONFIRMED |
| R2-16 | 3 | FIX | L4-F5 | IC-05 / FR-005, BD-005 | a2a held-count example string unbound (churn sub-claim disproved — a2a rows cannot churn) | CONFIRMED |

**Counts**: 16 entries — FIX 16, DECISION 0, REJ-candidate 0. Severity: sev1 ×2 (R2-07, R2-11),
sev2 ×5 (R2-01, R2-04, R2-08, R2-12, R2-13), sev3 ×7 (R2-02, R2-03, R2-05, R2-06, R2-09, R2-10,
R2-16), sev4 ×2 (R2-14, R2-15), sev5 ×0. No blockers; no bound-decision contradictions (see §C).

---

## Per-entry detail

### R2-01 — IC-01 union-anchor cite off (L1-F4 sev2 + L4-F7 sev1 → sev2)
`manifest.ts:69-71` is the `violation()` factory; the union `CtsCase[] | Violation[]` is the
`loadManifest` return type at `:254`, duck-typed by `isManifestError` at `:63-67`. Plan.md:75
cites `:69-71,259-276` for "the union has no discriminant". Claim holds, anchor wrong (the spec's
`:62-63` cite was correct). Severity adjudicated to L1's sev2: the brief requires exact plan
anchors, and this is the plan's own DQ-1 rationale cite. **Fix**: re-anchor to
`manifest.ts:63-67,254` (optionally keep `:69-71` labeled as the violation-construction cite).
Anchors: all CONFIRMED (manifest.ts re-read :60-75, :250-280).

### R2-02 — parse-failure line unbound (L1-F5 sev3 + L4-F6 sev4 → sev3)
IC-01 binds only `cts manifest read/parse error: cannot read cts manifest "<path>": <reason>`
(read catch `manifest.ts:259-264`). The parse catch `:267-272` (current violation
`manifest is not valid YAML: ${reason}` at `:271`) also becomes typed, and FR-001 covers "any
manifest read/parse failure" — the convention line for the parse variant is unbound. Convention
precedents verified: `cli/index.ts:1020` (memory), `:1311` (memory-utilization), `:2291` (skills),
`:2665` (tools), all `<adapter> manifest read/parse error: ${errorMessage(error)}`. Severity
adjudicated to sev3 (single-line wording choice; tasks phase trips but resolution is trivial).
**Fix**: bind the parse line alongside the read line (e.g.
`cts manifest read/parse error: manifest is not valid YAML: <reason>`), or state the reason is
carried verbatim from the typed error. Anchors: CONFIRMED.

### R2-03 — mixed-manifest success string unbound (L1-F2 sev2 + L4-F2 sev3 → sev3)
DQ-2 binds `all 2 probe(s) passed` — correct for the pure-probe repro (0 static cases; success
branch `memory/index.ts:378-379`, counts `:491-493`). The repo's cassette fixture is a **mixed**
manifest (`cassette/memory.test.ts:104` "counts the single memory case"); no test pins the exact
mixed success string (grep: no `.ts` test contains "case(s) passed" — the only pin is the corpus
`legacy-expected.json:127/:132`, which the memory row never touches because the matrix `memory`
row runs without `--behavioral`, `legacy-matrix.json:17`). Reading option (a) literally on a mixed
manifest would print "all N probe(s) passed" and silently drop the static count. Severity
adjudicated to sev3 (user-visible unbound string, same class as R2-02/R2-06/R2-16).
**Fix**: bind the mixed-success string in IC-03, or scope the literal to static-count 0 and bind
the mixed variant explicitly. Anchors: CONFIRMED (memory/index.ts, cassette/memory.test.ts:98-106,
memory-suite.test.ts:395-401, matrix row, grep all re-run this round).

### R2-04 — IC-06 misses the paired `productRevision` bump (L1-F1 sev2; L4 contradiction)
Gate `legacy-compatibility.test.ts:18` is `expect(corpus.productRevision).toBe(matrix.revision)` —
two fields in two files (`legacy-expected.json:2`, `legacy-matrix.json:2`, both
`37782d5c…`). `productRevision` appears only in the fixture and the gate (grep re-run: no
generator script). Plan.md:113 names the fixture for ROWS only and the matrix for "revision bump";
IC-06's purpose says "bump the matrix revision" (singular). Bumping only the matrix turns the gate
red. **Fix**: IC-06 must state both fields receive the same new value on both the regenerate and
hand-edit paths. Anchors: CONFIRMED. See §C for the L4 contradiction this resolves.

### R2-05 — IC-04 guard-signal surfaces + plumbing under-bound (L1-F3 sev3 + L4-F1 sev3 → sev3)
Two halves of one gap, merged: (a) the reworded `allRefuseGuard.reason` also flows into the report
projection at `report/static.ts:443-445` (`message: item.allRefuseGuard.reason`) — absent from
IC-04's surfaces (plan.md:97 names only `cli/index.ts:1436-1437` + `:1247`); and `evaluateAllRefuseGuard`
is called single-arg from `mu/index.ts:551` and from `controls.test.ts:66-80` (a test file outside
the plan's pin groups — asserts `fired` only, survives an additive/optional param). (b) The plan
never says where the per-run error **class** is retained (`RunResult.errorMessage?` `:139-142` is
a string; flattening `:204-207`), how the case-level "every run of every probe" signal aggregates
(lift vs abstention probes split at `:527-528`, abstention run separately at `:555`), or whether the
guard gains a parameter or the reword happens at the call site. **Fix**: extend IC-04's surfaces to
`static.ts:443-445` and the aggregation chain (`:139-142,204-207,325-342,394-400,519-575`); bind
(1) class captured at `:204-207` before generic flattening, (2) the quantifier's arm scope, (3)
guard input shape with `AllRefuseGuardResult` unchanged so JSON `:1247` keeps its field set;
specify the new signal as additive/optional (or list `controls.test.ts:66-80` as a deliberate pin
update). Anchors: CONFIRMED for controls.ts:50-85, mu/index.ts:137-143/200-222/545-560,
static.ts:440-448, controls.test.ts:60-85, plan.md:97; ANCHORED-R1 for the exact
`:325-342/:394-400/:519-528` sub-ranges (spot-read this round, consistent).

### R2-06 — skills held predicate unbound (L1-F6 sev3)
IC-05 binds the a2a held count (`detail.controlInverted && passed`, `a2a/index.ts:346-361` —
CONFIRMED) but for skills only says predicates "differ per adapter (R2-11)". The skills predicate
is derivable from `SkillsCaseResult` fields (`isControl`/`graderRawPassed`/`controlDiscriminated`
at `cli/index.ts:2006-2008`; live predicate `(control?.controlDiscriminated ?? verdict.passed) &&
!hasStale` at `:2219-2228` — CONFIRMED). **Fix**: bind the skills held predicate explicitly in
IC-05 (e.g. `r.isControl && r.controlDiscriminated && r.passed && r.skipped !== true`).
Anchors: CONFIRMED.

### R2-07 — capture-legacy attribution loose (L1-F7 sev1)
Plan.md:113 lists `tests/report/legacy-harness.ts (capture-legacy.ts regeneration path)`; the entry
point is the sibling `tests/report/capture-legacy.ts`, which drives `captureLegacy` (exported at
`legacy-harness.ts:102`). Both files exist — CONFIRMED. **Fix**: name both files and their roles
separately. Anchors: CONFIRMED.

### R2-08 — #217 corpus-row citations off; crosslayer rows uncited (L2-F1 sev2)
research.md:39 ("stderr `:348/:352` + crosslayer-alias/heartbeat-alias") and spec.md:66 C-005
("stderr lines :348/:352/:365+") cite `:352`. Verified this round against the live PR #217 diff
(corpus hunks `@@ -305,12`, `@@ -345,12`, `@@ -365,12`; exactly 6 changed stderr lines) and the
branch corpus: the changed lines are **:308/:313 (crosslayer-alias.human/.json), :348/:353
(skills-alias), :368/:373 (heartbeat-alias)**. `:352` is inside the skills-alias.json **stdout**
block — hand-editing it per the citation corrupts a pinned JSON artifact. The crosslayer-alias
stderr also carries a `DISCRIMINATION CONTROL PASSED` clause after the deprecation notice
(grep-confirmed :308/:313/:318/:323), raising the cost of a wrong-line edit. "12-line corpus diff"
is right as 6 lines × (-/+). **Fix**: correct research.md and the plan's IC-06/P1 citations
(`:308/:313/:348/:353/:368/:373`); spec C-005 is bound text — record the correction in the plan's
errata per the do-not-propagate convention. Anchors: CONFIRMED (live PR + branch grep).

### R2-09 — P2 probe run list omits a real consumer (L2-F2 sev3)
`tests/repo/run.test.ts:92-109` writes an unparseable cts layer (`"cases: ["` at :94), runs
`run --config`, pins status 2 (:96) and the cts report `{exitCode:2, ok:false, counts all-zero}`
(:102-105). None of those assertions pin the changed wording, so the test should stay green — but
P2 (plan.md:141) runs only `tests/unit/cli.test.ts` + `binding-static-sources.test.ts` and its stop
condition ("exactly the named pins fail") would not observe this consumer. `cts-runner.test.ts`
`loadErrors` sites (:178/:190/:207/:216/:226 — CONFIRMED) feed validation failures only: safe.
**Fix**: add `tests/repo/run.test.ts` (and `cts-runner.test.ts`, `cts/suite.test.ts` for the guard)
to the P2 run list; no plan text change beyond the probe's file list. Anchors: CONFIRMED for
run.test.ts:90-110, plan.md:141, cts-runner call sites; ANCHORED-R1 for the path links
(`repo-config.ts:9`, `repo-run.ts:80`).

### R2-10 — rebase adjacency against #217 unremarked (L2-F3 sev3)
#217's single src change is one line at `index.ts:1338` inside `warnDeprecatedEndpointAlias`
(hunk `@@ -1335,7 +1335,7 @@` — CONFIRMED live); IC-04's comment-block surface starts at
`:1342-1352` (`resolveMemoryUtilizationEndpoint` doc comment — CONFIRMED on branch). Genuinely
different regions (C-005 holds), but the hunk's 3-line context reaches ~:1344, so a rebase of the
second branch onto the first can textually conflict at the :1338/:1342 boundary. **Fix**: one
sentence in IC-04's sequencing note — expected, trivially resolvable (both sides keep). No scope
change. Anchors: CONFIRMED.

### R2-11 — ":211 byte-exact" label overstated (L2-F4 sev1)
`skills/cli.test.ts:211` is `toContain("skills: PASS — 15/15 cases passed, 0 failed, 2 skipped")`
(substring; its manifest skips the control case at :215 → held 0 → omission rule keeps it green);
`:687`/`:718` are `toBe` (byte-exact); an additional unlisted loose pin exists at `:199`
(`toContain("skills: PASS")`) — also survives. All CONFIRMED this round. **Fix**: relabel in IC-05
(":211 substring; :687/:718 byte-exact"). Substance (zero-control omission keeps all green) is
correct. Anchors: CONFIRMED.

### R2-12 — Carried-to-plan table misattributes corrections; N3 undispositioned (L3-F1 sev2)
plan.md:134 reads "R2-02/R2-03/R2-05/R2-06 anchor corrections". R3-refuted.md:43: the corrected
entries are **R2-02, R2-13, R2-17** (plus R2-06, itself an anchor-correction entry — R2-merged.md:35
CONFIRMED). R2-03 (pin set) and R2-05 (convention overstatement) are substantive with no anchor
corrections (R2-merged.md:32/:34 — CONFIRMED). And plan.md nowhere names N3 (grep "N3" → 0 hits —
CONFIRMED) although the brief requires the table complete against "all 20 entries + note
corrections + N1/N2/N3"; the N3 bundle (R3-refuted.md:55: `config.test.ts:27/:32`,
`controls.ts:68-82`, `cli/index.ts:1256`, `1342-1352`, `repo-run.ts:194`, `static.ts:702`) is
substantively carried (the plan's own cites use the corrected anchors — spot-verified) but not
traceable. **Fix**: rewrite the row per L3's proposed text (R2-02/R2-06 + R3-N3 corrections;
R2-03 pin set dispositioned in IC-01; R2-05 fix target unchanged). Anchors: CONFIRMED.

### R2-13 — IC-04 exact attribution strings unbound (L3-F2 sev2)
spec.md:44 (FR-004): "…per the ledger recommendation — **plan finalizes the exact strings**"
(grep-confirmed). plan.md:8 claims "exact string decisions bound here" and binds exact strings for
IC-01 and IC-03 (plan.md:75/:88/:125), but IC-04 (plan.md:93-99) only describes "an explicit 'no
reachable endpoint' reason" / "reworded `allRefuseGuard.reason`" — no exact human-detail line
(`cli/index.ts:1436-1437`) or JSON reason (`:1247`) wording. The plan's own claim is false for the
one FR whose strings the spec explicitly delegates. **Fix**: add the exact strings to IC-04 (keeping
the FR-010 genuine-refusal wording byte-unchanged — pinned at `tests/memory-utilization/cli.test.ts:559-575`
via `toContain("all-refuse-guard:")`, prefix survives reword — CONFIRMED), or state the delegation
explicitly with corpus regeneration as the pin. Anchors: CONFIRMED.

### R2-14 — IC-06 "otherwise" rule self-contradictory (L4-F3 sev4)
Plan.md:114: if #217 merged → regenerate from a checkout containing #217; **otherwise** → "hand-edit
the rows on top of #217's 12-line corpus diff". If #217 is NOT merged, the branch tree contains
neither #217's src line nor its corpus lines (branch cut from `dev@cbdfb18`; corpus stderr
`:348/:353/:368` still carries the old wording — CONFIRMED). Hand-editing "on top of #217's diff"
embeds wording the branch's CLI cannot reproduce → parity gate `legacy-compatibility.test.ts:33-41`
red (76 cases × human/json/md/both, `:31`); taking #217's src changes is out of scope per C-005.
The two readings give opposite, mutually exclusive corpora. **Fix**: restate the otherwise branch —
hand-edit **only this mission's rows** (`:135-142` attribution, `:347/:357` held-control) + the
paired revision bump (R2-04); #217's rows stay as the tree has them; reconciliation with #217
happens when it lands (BD-001). Keep the "never regenerate from a checkout without #217" warning
for the merged case. Compatible with BD-003 (the merged case is unchanged). Anchors: CONFIRMED.

### R2-15 — typed client error message invariance unbound (L4-F4 sev4)
The connection catch that would throw the typed error is `client.ts:288-291`
(`chat request to ${host} failed: ${reason}` — CONFIRMED byte-exact); `chat()` is consumed by
**14** src files (grep `behavioral/client` — more than L4's "≥8"; includes heartbeat, memory
recall/privacy, openclaw-sop, skills compare/compare-outcome/trigger, crosslayer rule-survival,
cli cassette helpers, core/cassette). No corpus line and no test pins the message (grep
"chat request to" in tests/ → single mock throw at `tests/unit/cli.test.ts:486` — CONFIRMED), so a
message drift would slip silently into other adapters' error text. BD-004 binds the HTTP-status
wording ("keeps current wording") but nothing binds the typed error's `.message`. **Fix**: one
sentence in IC-04 — the typed error is an `Error` subclass whose `.message` is exactly the current
string; classification is `instanceof` at the flattening seam (`mu/index.ts:204-207`) before the
generic catch. Anchors: CONFIRMED.

### R2-16 — a2a held-count string unbound (L4-F5 sev4 → sev3, churn sub-claim disproved)
Skills gets an exact example; a2a gets only "follows its own formatter's shape" (plan.md:107) — the
actual line is `a2a: ${statusWord} — ${passed} passed, ${failed} failed, ${skipped} skipped of
${total}` (`cli/index.ts:1952-1954` — CONFIRMED) and where "(N control held)" inserts is unbound.
The held data is sound and reachable (`detail.controlInverted`/`graderRawPassed`,
`a2a/index.ts:346-361`; `ManifestSummary.results: CaseResult[]` with `detail?`,
`a2a/types.ts:95/:105-111` — CONFIRMED). L4's second concern (IC-06 row set possibly incomplete for
a2a) is **disproved this round**: `examples/a2a/manifest.json` and
`tests/fixtures/a2a/behavioral-manifests/explicit.yaml` contain zero `control` cases (grep count 0
— CONFIRMED), so a2a corpus rows have held-count 0 → omission rule → byte-stable; no a2a row churns.
Remaining gap is the unbound user-visible string only → severity adjudicated to sev3 (same class as
R2-03/R2-06). **Fix**: bind the a2a example string in IC-05 with the same omission-at-zero rule.
Anchors: CONFIRMED.

---

## §C — Contradictions (between lenses; and against bound decisions)

1. **L4 coherence-check vs L1-F1 (R2-04)** — L4's coherence list says "Corpus revision bump: the
   revision string is pinned in exactly two files … **both named in IC-06**"; L1-F1 says IC-06 names
   the matrix file only for the bump. Adjudicated **for L1**: plan.md:113 names `legacy-expected.json`
   for ROWS (`:135-142`, `:347/:357`) and `legacy-matrix.json` for "revision bump"; the fixture's
   `:2 productRevision` is nowhere named as receiving the bump, and `productRevision` exists only in
   fixture + gate (grep re-run). (L4's own R2-14 fix even states the two fields "must move together" —
   internally inconsistent with its coherence line.) R2-04 stands as a real gap.
2. **L1 verdict vs L2-F1 (R2-08)** — L1 claims "all file:line anchors in plan.md **and research.md**
   were re-opened … and hold, with the exceptions noted in F4 and F7"; L2-F1 shows research.md:39 and
   spec.md:66 (C-005) cite corpus line `:352`, which is a stdout row, not one of #217's six changed
   stderr lines. Adjudicated **for L2** (verified against the live PR diff + branch grep this round).
   L1's exhaustive-anchor claim is false for those two citations; the plan's own IC-06 cite
   (`:347`/`:357`, `:135-142`) is unaffected.
3. **Severity disagreements (adjudicated, not blocking)**: R2-01 L1 sev2 vs L4 sev1 → sev2 (plan-anchor
   exactness is a brief requirement); R2-02 L1 sev3 vs L4 sev4 → sev3; R2-03 L1 sev2 vs L4 sev3 → sev3;
   R2-16 L4 sev4 → sev3 (churn sub-claim disproved by grep).
4. **Against bound decisions BD-001…BD-005 and the plan-resolved decisions**: none. IC-04 matches
   BD-004 scoping verbatim (client.ts split CONFIRMED); IC-05 drops `[CONTROL-HELD]` with no mechanism
   (BD-005); exit 1 + `baseline-invalid` + FR-009 counting unchanged (BD-002/NFR-003); IC-06 implements
   BD-003 + BD-001 landing order (R2-14 fixes the rule's mechanics without relitigating BD-003); the
   declined exit-2 convention (N1) is consistent (corpus `:105-109`/`:335-344` re-verified). No lens
   finding proposes reopening a bound decision; R2-13/R2-16 exercise the plan's own string-binding
   delegation, which the spec grants.

**Observation (not a finding)**: live PR #217 also carries a large unrelated
`kitty-specs/changelog-accuracy-01M9E0PQ/**` artifact tree plus CHANGELOG + 2 conformance docs +
`tests/cassette/heartbeat.test.ts` — none of it touches M42 surfaces, but the P1 probe should apply
only the corpus hunk, not the whole PR diff.

---

## §R3 handoff — what R3 must re-anchor / re-check

1. **Live-state items** (re-verify at R3 time): PR #217 still draft+open, base `dev`, corpus hunks
   at `@@ -305,12 / -345,12 / -365,12` with the 6 stderr lines `:308/:313/:348/:353/:368/:373`
   (R2-08/R2-10/R2-14 all key off this); `dev` has not moved such that branch corpus line numbers
   shift.
2. **ANCHORED-R1 carry-overs not re-opened by me**: `mu/index.ts` exact sub-ranges `:191-208/:211-222/
   :325-342/:394-400/:519-528` (spot-consistent), `repo-config.ts:9` layer command map,
   `repo-run.ts:80` `dispatchRepoLayer`, `controls.ts:46-49` scrambled-fail reason, the full
   `mu/cli.test.ts:447-456/:464-531/:504/:527` and `mu/index.test.ts:348-363/:371-397` pin-group
   contents (anchors spot-verified; group extents carried from L1/L2), `cassette/memory-fixtures.test.ts`
   pins beyond `:53-54`, `a2a/behavioral-cli.test.ts:347`.
3. **Claims to stress at R3 (REJ-candidate framing)**: none of the 16 entries is marked
   REJ-candidate — every fix is a plan-text correction with verified evidence. R3's job is anchor
   re-verification of the corrected citations (R2-01/R2-08 line numbers, R2-04 field pairing) and a
   look for any lens finding that over-reads the plan (R2-11 and R2-07 are the two weakest, both
   sev1 label nits).
4. **Do-not-propagate**: the spec's C-005 `:352` cite and research.md:39's `:348/:352` cite stay
   corrected-in-plan-only (errata line), per the spec-squad convention.

## Repo state

Read-only round. `git status --porcelain`: 202 entries before and after (md5 `8d00d7a13396f828f4cff8647595fa21`
both times — pre-existing spec-kitty migration noise); HEAD `008f94d`, branch `feat/cli-output-accuracy`
unchanged; no writes to the clone. Only artifact written: this file.