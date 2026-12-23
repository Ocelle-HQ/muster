# M42 post-tasks squad — R3 refutation lens A: R2-01…R2-08 re-verified

Mission `cli-output-accuracy-01M9PG3J` (Ocelle-HQ/muster#210). Branch `feat/cli-output-accuracy`
@ `5b44a0ebaba025bf3922665a03cac3fc29f70b4d` (confirmed by `git log -1`). Inputs: R2-merged.md
(entries R2-01…R2-08), R1-L1…L4, brief. Every anchor below was re-opened on the branch this round;
#217 re-checked via read-only `gh pr view` (no writes). READ-ONLY respected: `git status --porcelain`
count **200 before and after**; HEAD unchanged; no repo mutation.

**Legend**: verdict per entry = STAND / REFUTED / DOWNGRADED / LABEL-CHANGE. Anchors marked
✓ re-opened at the cited lines. New evidence items: NE-1…NE-7 (register at the end).

## Summary

| Entry | R2 verdict | R3 verdict | Sev | Label |
|---|---|---|---|---|
| R2-01 | sev4 · FIX | **STAND** | sev4 | FIX |
| R2-02 | sev4 · FIX | **DOWNGRADED** | sev4→**sev3** | FIX |
| R2-03 | sev4 · FIX | **STAND** | sev4 | FIX |
| R2-04 | sev4 · FIX-optional | **DOWNGRADED** | sev4→**sev3** | FIX-optional |
| R2-05 | sev2 · FIX | **STAND** | sev2 | FIX |
| R2-06 | sev2 · FIX | **STAND** | sev2 | FIX |
| R2-07 | sev3 · DECISION | **STAND** | sev3 | DECISION |
| R2-08 | sev3 · FIX | **STAND** | sev3 | FIX |

0 REFUTED, 0 LABEL-CHANGE, 2 DOWNGRADED (both severity-only; fact patterns and labels intact).
All eight fact patterns confirmed on HEAD; the two downgrades are proportionality corrections
(R2-02's sev4 rides on a cosmetic half; R2-04's sev4 is inconsistent with R2-13's sev3 for the
same gap class).

---

## R2-01 — WP04/WP05 "full gate green" unsatisfiable until WP06 — **STAND** (sev4 · FIX)

Full evidence chain re-verified independently, link by link:

1. **`pnpm test` is the gate and the parity test is in-suite** ✓ — `package.json:89`
   `"test": "vitest run"`; `package.json:95` `"prepublishOnly": "pnpm build && pnpm test"` (NE-1);
   `vitest.config.ts` `include: ["tests/**/*.test.ts"]`, no exclude → `tests/report/legacy-compatibility.test.ts`
   runs under `pnpm test` (NE-2).
2. **Parity gate compares live captures to pinned rows** ✓ — `legacy-compatibility.test.ts:14`
   plain `it(...)` (no skip); `:18` `expect(corpus.productRevision).toBe(matrix.revision)`; `:31`
   `expect(expected.size).toBe(76)`; `:33/:35/:37/:41` four `assertLegacyParity(expected, await
   captureLegacy(repo, …))` modes against pinned rows.
3. **WP04's reword reddens the mu rows** ✓ — corpus `legacy-expected.json:135-139`
   `memory-utilization.human` pins at `:137` the old reason `all-refuse: every arm scored zero
   passes — indeterminate (the model may have refused …). FR-010.`; `:140-144`
   `memory-utilization.json` stdout `:142` carries the `allRefuseGuard` reason field (grep
   `all-refuse|allRefuseGuard` matches `:137` and `:142`). WP04's bound reason
   (`WP04-endpoint-attribution.md:78-79` `no reachable endpoint: every run of every probe errored
   with a connection-class failure — the model was never reached`) is byte-different → both rows
   stale once WP04's code lands.
4. **The corpus scenario actually fires the connection class** ✓ — matrix row
   `legacy-matrix.json:18` `memory-utilization` driver `cli`; harness
   `legacy-harness.ts:68-70` runs `driver === "cli"` rows as live `src/cli/index.ts` children
   (NE-3); `legacy-harness.ts:40-48` `cleanEnvironment` scrubs `^MUSTER_*` (plus
   `OPENAI_API_KEY`, proxies, `NODE_OPTIONS`) → default endpoint `http://localhost:11434/v1`
   (`src/cli/index.ts:3008` help text) → fetch-throw = connection class at
   `src/core/behavioral/client.ts:288-291` (`chat request to ${host} failed: ${reason}`); HTTP-status
   branch `:294-305` untouched. The pinned rows themselves prove the scenario fires (all-refuse
   reason + `verdict=baseline-invalid`, probeCount 4, passRates 0).
5. **WP05's clause reddens the skills rows** ✓ — `legacy-expected.json:345-349`
   `skills-alias.human` `:347` and `:355-359` `skills-both.human` `:357` pin
   `skills: FAIL — 2/3 cases passed, 1 failed` with `[PASS] example-behavioral-control` and no
   held clause; `examples/skills/manifest.yaml:46` `isControl: true`; alias/both drivers run via
   `injected-client.mts` (`legacy-harness.ts:70`, NE-3) → control passes deterministically →
   held=1 post-WP05 → bound clause `(1 control held)` (`WP05-control-counts.md:63-65`) appends →
   rows stale.
6. **No allowance exists anywhere** ✓ — `tasks.md:85-87` corpus hand-edited/regenerated **in WP06
   only**; `WP05-control-counts.md:71` "do not touch corpus files"; WP04 `owned_files` (`:30-36`)
   excludes corpus; WP04 T019 `:104-105` and WP05 T024 `:85-86` both require
   `pnpm typecheck && pnpm test` green; no parity-window note in any WP or tasks.md.
7. **WP06 is last and owns the fix** ✓ — `WP06-corpus-regeneration.md:4-6` deps `[WP04, WP05]`;
   `tasks.md:79` "WP06 last (after WP04+WP05 code lands; BD-003)"; `lanes.json:79-81` lane-d
   `depends_on_lanes: ["lane-a"]`; WP06 T028 `:79-80` is the first step that verifies parity green.
8. **#217 state** ✓ — `gh pr view 217` (read-only): `state: OPEN, isDraft: true, mergedAt: null`
   → hand-edit path currently binding, as R2-01 states. (The parity-red window is #217-independent
   either way: #217's corpus hunks touch only the six stderr rows, not this mission's stdout rows.)

Attack angles tried and closed: (a) parity test excluded/skipped from `pnpm test` — no (links 1-2);
(b) bound reason equals pinned reason — no (link 3); (c) WPs could edit corpus — no (link 6);
(d) corpus scenario doesn't fire the guard — no, pinned rows + harness chain prove it (links 4-5);
(e) #217 merge would resolve it — no (link 8). **sev4 correct**: the contradiction makes T019/T024
literally unsatisfiable as written; the remedy is a recorded allowance (no new decision — BD-003
binds row ownership), so not sev5. FIX label correct (text correction).

## R2-02 — red-first enumeration omits WP02; WP06 has no plant — **DOWNGRADED** sev4→sev3 (label FIX unchanged)

Anchors all re-opened ✓: `tasks.md:91-93` enumeration lists WP01/WP03/WP04/WP05 only + "each gate
has a plant"; `spec.md:33` "each defect gets red-first evidence"; WP02 red-first in substance at
`tasks/WP02-repo-config-path.md:61-62` (T006) and `tasks.md:122`; WP06 file (`T025-T029`,
`tasks/WP06-corpus-regeneration.md:70-82`) has no red-first step and T028 `:79-80` only verifies
green; WP06's parity gate is red by construction at start (stale rows per R2-01's confirmed chain).

Attack result: **content confirmed, severity overstated.** The WP02-enumeration half is cosmetic:
the rule's own main clause ("every check/fix", `tasks.md:91`) still binds WP02, and WP02's red-first
is carried in three other places (WP02 T006, `tasks.md:122`, the rule itself) — the parenthetical
is illustrative, so the omission has near-zero implementer impact. The genuine half is the WP06-plant
contradiction ("each gate has a plant" vs a gate red at start with no plant step) — L4's own rating
of that clause was sev3 (R1-L4 F6), and R2's "sev max taken" rule propagated L3's sev4 from the
weaker half. Merged sev4 is therefore inflated; **sev3** is proportionate (discrete text fix: add
WP02 to the enumeration; capture the expected parity failure as WP06's plant or exempt fixture-only
WPs). FIX label stands. Not refuted on content.

## R2-03 — blanket escalation vs P1 "no operator needed" — **STAND** (sev4 · FIX)

Anchors ✓: `tasks.md:7-8` "(its stop conditions escalate to the operator, not to an implementer)"
(blanket, both probes); `tasks.md:29-31` P1 stop "the IC-06 hand-edit path is binding (recorded as
probe evidence; **no operator needed**)"; `tasks.md:33-35` P2 stop "re-opens with the operator
(multiple choice)"; `plan.md:140` P1 stop binds the hand-edit path deterministically; `plan.md:141`
P2 stop re-opens DQ-1. The intra-document tension is real: P1's stop resolves at orchestrator level
with no operator round-trip, contradicting the blanket line.

Attack angles tried and closed: (a) "escalate to the operator" in the brief's binding note makes
tasks.md:7-8 faithful — the brief's binding content is the pre-step **structure** (not-WP); the
escalation phrase is its compressed characterisation, and the plan (R6-PASS, binding) is the
operative text for the P1 stop; R2-03's fix aligns tasks.md with plan.md:140-141 without touching
the structure, so it is not relitigation. (b) "operator vs orchestrator" ambiguity — tasks.md uses
"operator" for the human seat (P2's multiple-choice re-open) and "orchestrator" for the pre-step
runner, so P1's "no operator needed" genuinely contradicts the blanket line. sev4 defensible:
orchestration instructions + a binding-record phrase; impact conditional on P1's stop firing, which
is empirically open (P1 exists to find out). FIX label correct per acceptance definitions (text
correction, no owner decision).

## R2-04 — C-003/C-004 not carried into any WP — **DOWNGRADED** sev4→sev3 (label FIX-optional unchanged)

Anchors ✓: `spec.md:64` C-003 (no cassette-format change), `spec.md:65` C-004 (sop/crosslayer
conventions stay); grep for `C-003|C-004` over `tasks.md` + `tasks/` returns **only** SC-003
(`WP03-probe-count-summary.md:7`) and SC-004 (`WP04-endpoint-attribution.md:8`) substring hits —
no standalone carry (NE-5); `plan.md:93` IC-04 title binds C-001/C-002 only; `plan.md:109` IC-06
binds BD-003/C-005 — the tasks mirror the plan's IC map, which assigns C-003/C-004 to no IC.
De facto enforcement confirmed: no WP `owned_files` touches a cassette-format or sop/crosslayer
surface.

Attack result: **content and label confirmed, severity overstated.** This is the same gap class as
R2-13 (requirement ids absent from `requirement_refs`, substance carried in prose) which R2 rated
sev3 with a mandatory fix; R2-04 is rated sev4 with an **optional** fix and de facto enforcement —
internally inconsistent (an optional-fix metadata gap should not outrank a mandatory-fix one).
**sev3** for consistency. FIX-optional label correct (text correction or recorded acceptance; no
owner decision needed). Not refuted.

## R2-05 — gate names `issue-matrix.md`; artifact is `issue-matrix.json` — **STAND** (sev2 · FIX)

Anchors ✓: `tasks.md:94-95` "fill `issue-matrix.md` verdicts before the first WP `approved`
transition — #210 is `in-mission` until merge, then `fixed`"; the mission's artifact is
`.worktrees/cli-output-accuracy-01M9PG3J-coord/kitty-specs/cli-output-accuracy-01M9PG3J/issue-matrix.json`
— 10 rows (#154 #203 #204 #206 #210 #211 #212 #217 #218 #98), six `unknown` +
`<fill at WP-implementation time>` placeholders (#154 #210 #211 #212 #217 #98), four
auto-classified `not-applicable` (#203 #204 #206 #218) (NE-4); the feat-branch mission dir
(`kitty-specs/cli-output-accuracy-01M9PG3J/`) has **no** issue-matrix file at all. New corroboration:
repo-wide `find` shows `issue-matrix.md` exists only for older missions (attest-statement,
baseline-and-waivers, cassette-*, control-exit-semantics, crosslayer-* …); this mission and the
newest (`conformance-programme-docs-01KYV5H0`) use `.json` — the gate text names the stale format.
Attack angles closed: no `issue-matrix.md` exists for this mission in either location; the gate
singles out #210 while six rows need verdicts. sev2 (orchestrator trips at the first `approved`
transition / fills nothing) and FIX label both correct.

## R2-06 — "Each WP is one lane" contradicts lanes.json — **STAND** (sev2 · FIX)

Anchors ✓: `tasks.md:80-81` "`claim.sh` merges transitive dependency lanes. Each WP is one lane;
heavy runs serialise through the flock."; `lanes.json:9-15` lane-a = {WP01, WP04, WP05}; `:37-48`
lane-b = {WP02}; `:51-63` lane-c = {WP03}; `:66-83` lane-d = {WP06} with `depends_on_lanes:
["lane-a"]` (`:79-81`); `:104-108` collapse_report `total_merges: 2`, `write_scope_overlap: 2`
(events `:90-103`). 4 computed lanes vs "each WP is one lane" — direct contradiction; lane-a's
internal serial order WP01→WP04→WP05 matches the deps (WP04 deps WP01 `:4-5`, WP05 deps WP04
`:4-5`). Attack angle closed: lanes.json is current (computed_at 2026-12-13,
planning_commit_sha `efa62e1` = the R6-PASS plan commit), not stale. sev2 (orchestrator mis-models
claim order) and FIX label correct.

## R2-07 — tasks add a WP04→WP01 edge the plan declares nonexistent — **STAND** (sev3 · DECISION)

Anchors ✓: `tasks.md:78-79` ("WP04 after WP01 (shared `src/cli/index.ts` regions must not race:
doCtsRun region merged before WP04's claim)") and `:138` ("Dependencies: WP01 …");
`tasks/WP04-endpoint-attribution.md:4-5` (`dependencies: - WP01`); `plan.md:74` IC-01
"Sequencing/depends-on: none (independent of IC-02…IC-06)" — IC-04 is inside IC-02…IC-06, so the
plan explicitly declares the edge nonexistent; `plan.md:98` IC-04 sequencing lists IC-05/IC-06
(+ #217 rebase adjacency) only, not IC-01; `spec.md:47` carries the L4-F6 note asking plan for a
sequencing note on the shared `src/cli/index.ts` regions. The edge is a tasks-phase deviation, and
a defensible one: `lanes.json:95` collapse evidence itself records "WP04 depends on WP01" (NE-4),
i.e. the lane computation already encodes the serialization. Attack angles closed: no plan location
declares the edge; the edge breaks nothing; dropping it would race the shared regions. DECISION
label correct (the only optional action — a plan IC-04 sequencing note — is a binder call; the
brief forbids relitigating and R2 correctly says do-not-drop). sev3 correct (traceability, no
behavioral impact).

## R2-08 — unqualified path citations — **STAND** (sev3 · FIX)

Anchors ✓: `tasks/WP04-endpoint-attribution.md:75` cites `controls.test.ts:66-80` bare — the real
file is `tests/adapters/memory-utilization/controls.test.ts` (describe block `:66-80`, both its
assert `result.fired` only), and `tests/memory-utilization/` holds **only** `cli.test.ts`, so the
bare cite points the implementer at a directory that cannot contain the file; `plan.md:97` cites
the same bare form (raw-extracted `controls.test.ts:66-80`); `tasks/WP02-repo-config-path.md:50`
cites `static.ts:700-707` bare — the real file is `src/cli/report/static.ts`
(`portableDiagnosticText`, quoted-absolute-path regex → `"[absolute path]"`). Note the same WP04
file qualifies its other citations (`:77` `tests/memory-utilization/cli.test.ts:559-575`; `:86-88`
five pin groups) — the bare cite is an outlier (NE-6). Attack angle closed: both anchors resolve
uniquely in-repo, so impact is implementer time / wrong-directory search, not a wrong pin — sev3
and FIX (qualify both citations; plan IC-04 at next plan touch) correct.

---

## New evidence register (NE)

- **NE-1** (R2-01): `package.json:95` `"prepublishOnly": "pnpm build && pnpm test"` — the full
  gate is also the publish gate; R2-01's chain holds via `:89` regardless.
- **NE-2** (R2-01): `vitest.config.ts` `include: ["tests/**/*.test.ts"]`, no exclude — the parity
  test runs under `pnpm test`.
- **NE-3** (R2-01): `legacy-harness.ts:68-70` — `driver === "cli"` rows spawn live
  `src/cli/index.ts`; the mu row (`legacy-matrix.json:18`) is driver `cli` → real fetch under the
  scrubbed env → connection class; alias/both drivers go through `injected-client.mts` →
  deterministic → held=1 post-WP05. Closes the live-vs-mock link.
- **NE-4** (R2-05/R2-07): issue-matrix format migration — `issue-matrix.md` exists only for older
  missions; this mission + `conformance-programme-docs-01KYV5H0` use `issue-matrix.json`. And
  `lanes.json:95` collapse evidence "WP04 depends on WP01" — the lane computation encodes the edge
  plan.md:74/:98 do not declare.
- **NE-5** (R2-04): grep `C-003|C-004` over tasks/ + tasks.md → only SC-003/SC-004 substring hits;
  severity-consistency note vs R2-13 (sev3, same gap class, mandatory fix).
- **NE-6** (R2-08): WP04 hard rules qualify all other citations; `:75` is the bare outlier.
- **NE-7** (R2-02): WP02 red-first carried in three places besides the enumeration (WP02:61-62,
  tasks.md:122, the rule's main clause); WP06 has no red-first step (T025-T029) and T028 only
  verifies green.

## Repo attestation

`git status --porcelain | wc -l` = **200** before and after this round; HEAD
`5b44a0ebaba025bf3922665a03cac3fc29f70b4d` unchanged; only read-only operations (file reads,
`git log/status`, `gh pr view`). Pre-existing migration-noise working-tree entries untouched.
