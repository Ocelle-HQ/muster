# R3 refutation — Refuter A (M42 post-plan squad, mission cli-output-accuracy-01M9PG3J)

Scope: sev4–5 entries of R2-merged.md = **R2-14, R2-15**. DECISION/REJ rows: **none** — confirmed
against the ledger's Counts line ("FIX 16, DECISION 0, REJ-candidate 0") and §R3 handoff item 3
("none of the 16 entries is marked REJ-candidate"). Method: every cited file:line re-opened on
branch `feat/cli-output-accuracy` @ `008f94d` (or against live PR #217 via `gh`) this round.
Default-refuted posture applied; no new findings raised (see §N).

## Verdict table

| Entry | Sev (ledger) | Verdict | Sev (R3) | Label | Confidence |
|---|---|---|---|---|---|
| R2-14 — IC-06 "otherwise" landing rule self-contradictory when #217 unmerged | 4 | **STAND** | 4 | FIX | 0.9 |
| R2-15 — typed client error's `.message` invariance across 14 consumer files unbound | 4 | **DOWNGRADE** | 3 | FIX | 0.7 |

Counts: STAND 1, DOWNGRADE 1, REFUTE 0, LABEL-CHANGE 0. New findings (N-n): 0.

---

## R2-14 — STAND (sev4, FIX)

Claim: plan.md:114's landing-time rule ("if #217 merged → regenerate; **otherwise** hand-edit the
rows on top of #217's 12-line corpus diff") is self-contradictory in the unmerged case: the
branch tree lacks #217's src line, so embedding #217's corpus wording makes the parity gate red,
while taking #217's src changes is out of scope per C-005.

Re-read evidence (all verified this round on the branch / live PR):

1. **plan.md:114 exact** — the IC-06 `Sequencing/depends-on` line carries the rule verbatim,
   including "**Never** regenerate from a checkout without #217 — it silently reverts M40's
   wording (C-005)". plan.md:113 names the fixture rows `:135-142` / `:347`/`:357` and the matrix
   "revision bump" — as the ledger states.
2. **Branch tree lacks #217** — `origin/dev` = `cbdfb18`; GitHub `dev` head =
   `cbdfb181d10292e42ba4f7afd1db127ed53636f8` (unchanged, handoff item 1 holds); branch has 5
   docs commits on `cbdfb18..HEAD`. Branch corpus stderr lines **:308/:313/:348/:353/:368/:373**
   (grep of `MUSTER_BASE_URL is deprecated`) all still carry the old
   `(MUSTER_BASE_URL remains supported through v1.2.x; see FR-002).` wording, produced by
   `src/cli/index.ts:1337-1338` (old wording, byte-identical to the corpus rows).
3. **#217 live state** — `gh pr view 217`: OPEN, `isDraft: true`, base `dev`, head
   `fix/208-deprecation-window`, title "drop the outdated version claim…". Its diff: one src line
   at `index.ts:1338` (`…see FR-002).` → `(see the conformance guide).`, hunk `@@ -1335,7 +1335,7 @@`)
   and three corpus hunks `@@ -305,12 / -345,12 / -365,12` changing exactly the 6 stderr lines
   (:308/:313 crosslayer-alias, :348/:353 skills-alias, :368/:373 heartbeat-alias) — matching the
   R2-08 correction and handoff item 1 exactly.
4. **Parity gate covers the affected rows** — `legacy-matrix.json` rows `crosslayer-alias` (:35),
   `skills-alias` (:39), `skills-both` (:40), `heartbeat-alias` (:41) are matrix rows, so the 6
   changed lines are inside the 76-case parity set; `legacy-compatibility.test.ts:18`
   (`productRevision === matrix.revision`), `:31` (`expect(expected.size).toBe(76)`), `:33-41`
   (four `assertLegacyParity` calls: human, json, md, both) all re-opened and exact. The gate
   captures live output from the repo root (`captureLegacy(repo, execution)`), so a corpus row
   carrying #217's wording while the branch CLI prints the old wording fails `assertLegacyParity`.
5. **C-005 (spec.md:66)** — "The M40 region of `src/cli/index.ts` … is out of scope; … corpus
   updates … must apply on top of #217's wording … Landing order with M40 is a landing-time
   concern (BD-001)." Confirmed: taking #217's src changes is out of scope, and the spec itself
   defers landing order to BD-001 — the plan's otherwise-branch inherits the collision without
   resolving it.
6. **Mutual exclusivity holds** — the two readings ("corpus contains #217 wording" vs "corpus
   matches what this branch's CLI prints") cannot both satisfy the parity gate when #217 is
   unmerged; no charitable reading of "on top of #217's 12-line corpus diff" avoids it (the
   branch tree demonstrably contains neither side of #217's diff).

Severity: sev4 confirmed — implementing the plan as written deterministically reddens the test
gate in one of its two branches. The proposed fix (hand-edit only this mission's rows in the
unmerged case, paired revision bump per R2-04, reconcile with #217 at landing per BD-001, keep the
never-regenerate warning for the merged case) does not relitigate BD-003 (merged case unchanged)
and is consistent with BD-001. Row-cite sanity: `:347` = skills-alias.human stdout, `:357` =
skills-both.human stdout (both sed-verified); neither overlaps #217's changed lines, so the fix's
"stay as the tree has them" for #217's rows is textually clean.

## R2-15 — DOWNGRADE sev4 → sev3 (FIX, confidence 0.7)

Claim: BD-004 binds the HTTP-status wording but nothing binds the typed connection-class error's
`.message`; a drift would slip silently into error text across many consumer files, with no test
or corpus pin.

Re-read evidence (all confirmed):

1. **client.ts:288-291 exact** — `} catch (error) {` (:288), reason extraction (:289),
   `throw new Error(\`chat request to ${host} failed: ${reason}\`);` (:291). HTTP-status branch
   `:294-305` as cited (`chat request to ${host} failed: HTTP ${response.status}` at :302).
2. **Consumer breadth** — `grep -rl "behavioral/client" src` = **14 files** (heartbeat,
   memory-utilization, memory/privacy, memory/recall, openclaw-sop/runner, skills compare /
   compare-outcome / trigger, cli/index, cli/skill-heartbeat-cassette, cli/skills-compare,
   cli/sop-crosslayer-cassette, core/cassette/client, crosslayer/rule-survival). Caveat noted:
   this counts module importers, not verified `chat()` callers per file — the ledger's phrasing
   "chat() is consumed by 14 src files" is loose, but the breadth claim holds either way.
3. **Zero pins** — `grep -rn "chat request to" tests/` → single hit `tests/unit/cli.test.ts:486`,
   a **mock** throw inside `clientFactory` (test "endpoint unreachable for the ENTIRE run → exit 2");
   `grep -c` in `legacy-expected.json` → 0. Drift would be undetectable by the suite. Confirmed.
4. **Seam** — `mu/index.ts:204-207`: catch (:204), `RequestBudgetExceededError` rethrow (:205,
   imported :36 from `core/behavioral/request-budget.js`), generic string flattening (:206-207).
   The proposed `instanceof` classification point is real and precedented.
5. **Unbound status** — spec.md:10 (BD-004): "connection-class failures only … get the new
   attribution; HTTP-status failures keep current wording. Plan adds the typed client error" —
   no `.message` binding. plan.md IC-04: "typed connection-class error — BD-004: connection =
   unreachable/fetch-throw `:288-291`" — no message binding. plan.md:8 claims "exact string
   decisions bound here" — false for this string (same defect class as R2-13, which is sev2).

Why downgraded, not stood: the failure mode is **conditional on implementer over-reach** — BD-004
and IC-04 direct a *type* change (classification) and locate the new attribution at the MU/controls
layer, not a client-message rewrite; the natural minimal implementation (Error subclass, message
template unchanged, `instanceof` at :204-207) produces no drift. The ledger's own adjudicated
precedent (§C.3: R2-02 sev4→3, R2-03 →3, R2-16 sev4→3) maps "unbound user-visible string,
one-sentence fix" to **sev3**, and R2-15's fix is exactly that one sentence. The counterweight
(zero pins anywhere → silent drift, unlike R2-13's corpus-pinned strings) keeps this at the top
of sev3 rather than lower, and the entry remains a real FIX — not refuted.

## §N — New evidence / new findings

None. Candidates considered and rejected:
- **P1 probe wording** (plan.md P1 runs parity on a scratch checkout with only #217's corpus hunk
  → parity red for the wrong reason): P1's stated goal is observational ("confirm parity +
  revision gate behavior") and its stop condition is about `capture-legacy.ts` capability, not a
  green run; the ledger's Observation already scopes applying the corpus hunk only. Speculative
  about spike execution — not a provable defect.
- **:347/:348 adjacency** (mission held-control stdout row adjacent to #217's stderr row):
  sed-verified distinct lines, no textual overlap, no merge conflict introduced by the R2-14 fix.
- **Typed-error precedent**: `EmptyResponseError` (client.ts ~:308-311) and
  `RequestBudgetExceededError` (rethrown at mu/index.ts:205) confirm the subclass pattern exists —
  implementation detail, no gap.

## Final counts

- Entries refuted: **0** (R2-14 stands whole; R2-15 survives at sev3).
- Downgraded: **1** (R2-15, sev4→sev3). Label changes: **0** (both stay FIX).
- New findings: **0**.
- Post-R3 severity distribution for the 16-entry ledger: sev1 ×2, sev2 ×5, sev3 ×8 (was ×7, +R2-15),
  sev4 ×1 (was ×2, −R2-15), sev5 ×0.
- Handoff item 1 fully re-verified: #217 OPEN+draft on base `dev`; corpus hunks
  `@@ -305,12 / -345,12 / -365,12` with the 6 stderr lines :308/:313/:348/:353/:368/:373;
  `dev` unmoved at `cbdfb18`.

## Repo state

Read-only round. `git status --porcelain`: 202 entries, md5 `8d00d7a13396f828f4cff8647595fa21`
before; identical after (post-check below). HEAD `008f94d`, branch `feat/cli-output-accuracy`
unchanged. Only artifact written: this file.
