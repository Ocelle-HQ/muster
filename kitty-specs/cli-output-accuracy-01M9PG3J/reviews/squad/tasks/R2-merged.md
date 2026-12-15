# M42 post-tasks squad — R2 merge round (synthesizer)

Mission `cli-output-accuracy-01M9PG3J` (Ocelle-HQ/muster#210). Branch `feat/cli-output-accuracy`
@ `5b44a0e` (clone `~/ocelle-hq/muster-cli-output-accuracy`). Inputs: R1-L1…R1-L4 (18 findings),
brief. READ-ONLY round: no repo edit, no commit, no git-state mutation — `git status --porcelain`
count 200 before and after (pre-existing migration noise untouched).

Every anchor below was re-opened on the branch this round unless marked ANCHORED-R1.
Labels per acceptance: **FIX** = tasks/artifact text correction; **DECISION** = needs an
owner/binder decision beyond a text fix; **REJ-candidate** = next round should try to refute.

## Ledger

### R2-01 — sev4 · FIX — WP04/WP05 "full gate green" is unsatisfiable until WP06 (parity window)

- Sources: L4-F1. IDs: IC-04/IC-05/IC-06; T019, T024, T025–T028; C-005, BD-003, SC-006/NFR-004.
- Anchors (CONFIRMED): `package.json:89` (`"test": "vitest run"` → parity gate in-suite);
  `tests/report/legacy-compatibility.test.ts:18` (revision pair), `:31` (76 cases), `:33-41`
  (live-capture parity vs pinned rows); `tests/report/fixtures/legacy-expected.json:135-142`
  (memory-utilization.human `:137` pins the old all-refuse reason; `.json` carries the reason
  field), `:345-357` (skills-alias/skills-both.human `:347`/`:357` pin the no-clause summary);
  `tests/report/legacy-harness.ts:40-48` (MUSTER_* scrub) + `src/cli/index.ts:3008` (default
  endpoint `http://localhost:11434/v1`); `src/core/behavioral/client.ts:288-291` (fetch-throw =
  connection class → WP04 quantifier holds on the corpus scenario); `examples/skills/manifest.yaml:46`
  (`isControl: true`); `tasks/WP04-endpoint-attribution.md:104` (T019) +
  `tasks/WP05-control-counts.md:85-86` (T024); `tasks.md:85-87` (corpus edits WP06-only); WP06
  deps `[WP04, WP05]` + `lanes.json` lane-d after lane-a. #217 re-checked via `gh`: OPEN, draft,
  mergedAt null (hand-edit path currently binding).
- Fix: add a recorded allowance to WP04 T019 / WP05 T024 (and the tasks.md merge-order rule) that
  `legacy-compatibility.test.ts` is expected to fail on exactly the rows those WPs reword
  (`:135-142` for WP04; `:347/:357` for WP05) until WP06 refreshes them, with a tasks.md note that
  the branch is intentionally parity-red between those merges and WP06 — no new decision needed
  (BD-003 already binds row ownership).

### R2-02 — sev4 · FIX — red-first enumeration omits WP02; WP06 has no plant (merge: L3-F2 + L4-F6)

- Sources: L3-F2 (sev4) + L4-F6 (sev3; WP06 clause). Merged on content — identical enumeration
  gap; L4's WP06-plant clause carried here (cross-ref R2-01). IDs: tasks.md red-first rule;
  WP02 T006/T007; spec "Testing" paragraph; WP06 T025–T029; SC-001…SC-005 red-first evidence.
- Anchors (CONFIRMED): `tasks.md:91-93` (enumeration lists WP01/WP03/WP04/WP05, omits WP02;
  "each gate has a plant"); `spec.md:33` ("each defect gets red-first evidence"); WP02 red-first
  exists in substance (`tasks/WP02-repo-config-path.md:61-62` T006; `tasks.md:122`); WP06 file has
  no red-first step and its parity gate is red by construction at start (stale rows per R2-01).
- Fix: add "WP02 quoted path" to the `tasks.md:91-93` enumeration and resolve WP06's plant either
  by capturing the expected parity failure as the plant or by explicitly exempting fixture-only WPs
  from the plant rule.

### R2-03 — sev4 · FIX (relabeled from L3's DECISION; see notes) — pre-step intro's blanket escalation vs P1's "no operator needed"

- Sources: L3-F3. IDs: pre-step P1/P2; plan.md P1 stop; IC-06.
- Anchors (CONFIRMED): `tasks.md:7-8` ("stop conditions escalate to the operator, not to an
  implementer" — blanket); `tasks.md:29-31` (P1: "no operator needed"; the plan's P1 stop
  `plan.md:140` binds the hand-edit path deterministically); `tasks.md:33-35` (P2 stop escalates
  with the operator, multiple choice — matches `plan.md:141`'s DQ-1 re-open).
- Fix: qualify `tasks.md:7-8` to "P2's stop condition escalates to the operator; P1's stop binds the
  hand-edit path per plan" — a text alignment with plan.md:140-141, not a relitigation of the
  pre-step structure (which stands).

### R2-04 — sev4 · FIX-optional — C-003/C-004 not carried into any WP requirement_refs or hard rules

- Sources: L3-F5. IDs: C-003/C-004 (spec constraints); IC map (C-001/C-002→IC-04, C-005→IC-06);
  all six WPs.
- Anchors (CONFIRMED): `spec.md:64-65` (C-003 no cassette-format change; C-004 sop/crosslayer
  conventions stay); repo grep: "C-003"/"C-004" appear nowhere in `tasks/` or `tasks.md` (only
  SC-003/SC-004 substring hits); `plan.md:93` (IC-04 title binds C-001/C-002 only), `:109` (IC-06
  binds BD-003/C-005) — the tasks mirror the plan. De facto enforcement: no WP's `owned_files`
  covers any cassette-format or sop/crosslayer surface.
- Fix (optional): add a one-line hard rule to WP03/WP04 ("no cassette-format change; sop/crosslayer
  missing-endpoint conventions untouched") for strict carry; otherwise record the gap as accepted.

### R2-05 — sev2 · FIX — issue-matrix gate names `issue-matrix.md`; the artifact is `issue-matrix.json`

- Sources: L4-F2. IDs: tasks.md orchestration rule (issue-matrix gate); issue #210.
- Anchors (CONFIRMED): `tasks.md:94-95` ("fill `issue-matrix.md` verdicts before the first WP
  `approved` transition — #210 is `in-mission` until merge, then `fixed`"); the coordination
  worktree carries `…-coord/kitty-specs/cli-output-accuracy-01M9PG3J/issue-matrix.json` (10 rows:
  #154 #203 #204 #206 #210 #211 #212 #217 #218 #98; six `unknown` + `<fill at WP-implementation
  time>` placeholders); the feat-branch mission dir has **no** issue-matrix file at all.
- Fix: correct the filename to `issue-matrix.json` in `tasks.md:94` and state that **all**
  placeholder rows get a verdict (not just #210), so the orchestrator does not trip at the first
  `approved` transition.

### R2-06 — sev2 · FIX — "Each WP is one lane" contradicts lanes.json (4 lanes; lane-a holds 3 WPs)

- Sources: L4-F3. IDs: tasks.md orchestration rule (merge order/lanes); `lanes.json`; BD-003.
- Anchors (CONFIRMED): `tasks.md:80-81` ("`claim.sh` merges transitive dependency lanes. Each WP is
  one lane; heavy runs serialise through the flock." — self-contradictory); `lanes.json:9-15`
  (lane-a = {WP01, WP04, WP05}, collapsed by `write_scope_overlap` on `src/cli/index.ts`),
  `:37-48` lane-b={WP02}, `:51-63` lane-c={WP03}, `:66-83` lane-d={WP06} (depends_on lane-a),
  `:104-108` (collapse_report `total_merges: 2`, rule `write_scope_overlap: 2`).
- Fix: reword `tasks.md:80-81` to "lanes are as computed in `lanes.json` (lane-a serially runs
  WP01→WP04→WP05); heavy runs serialise through the flock."

### R2-07 — sev3 · DECISION — tasks add a WP04→WP01 edge the plan's IC map declares nonexistent

- Sources: L3-F4. IDs: IC-01/IC-04; tasks.md merge order; WP04 frontmatter deps.
- Anchors (CONFIRMED): `tasks.md:78-79` + `:138` and `tasks/WP04-endpoint-attribution.md:4-5`
  (WP04 deps [WP01], shared-region merge order); `plan.md:74` (IC-01 "independent of IC-02…IC-06")
  and `plan.md:98` (IC-04 sequencing lists IC-05/IC-06 only, not IC-01); `spec.md:47` (the spec's
  own L4-F6 note asked plan for a sequencing note on the shared `src/cli/index.ts` regions).
- The edge is defensible lane mechanics (strictly safer than the plan's silence; `lanes.json`
  lane-a already encodes the serialization) and breaks nothing. No fix required; the only optional
  action is a one-line note in plan IC-04 sequencing at the next plan touch — whether to touch the
  plan at all is the binder/orchestrator call, hence DECISION. Do **not** "fix" by dropping the edge.

### R2-08 — sev3 · FIX — unqualified path citations (merge: L1-F3 + L2-F1)

- Sources: L1-F3 + L2-F1. Merged on content — same file/lines/fix for `controls.test.ts:66-80`;
  L2-F1 adds plan IC-04 as a second location (verified); L1-F3's `static.ts` sub-item is L1-only
  (no duplicate elsewhere) and rides the same fix. IDs: WP04 hard rules; WP02 hard rules; plan
  IC-04.
- Anchors (CONFIRMED): `tasks/WP04-endpoint-attribution.md:75` cites `controls.test.ts:66-80` bare
  (actual: `tests/adapters/memory-utilization/controls.test.ts:66-80`; `tests/memory-utilization/`
  holds only `cli.test.ts` — an implementer grepping there finds nothing); `plan.md:97` (IC-04
  affected surfaces) cites the same bare form (raw-extracted);
  `tasks/WP02-repo-config-path.md:50` cites `static.ts:700-707` bare (actual:
  `src/cli/report/static.ts:700-707`).
- Fix: qualify both citations with their directories in the WP hard rules (and plan IC-04 at the
  next plan touch).

### R2-09 — sev3 · FIX — WP02 owns `repo-inputs.ts` while its hard rule says the emitter "stays as-is"

- Sources: L4-F5. IDs: WP02 owned_files + hard rules; `lanes.json` lane-b write_scope; FR-002/SC-002.
- Anchors (CONFIRMED): `tasks/WP02-repo-config-path.md:24` (`src/cli/repo-inputs.ts` in
  `owned_files`) vs `:46-48` (emitter `failure()` `repo-inputs.ts:12-14` "stays as-is");
  `lanes.json:43` (lane-b write_scope includes it); `scopecheck.py` is path-based (`tasks.md:82-84`)
  so an errant emitter edit inside WP02 passes scope while violating the hard rule.
- Note: L2 read the same ownership as intentional ("consistent with a possible display-path
  plumbing edit") and R2-10's own fix (thread a display path through `checkRepoPath`/`readRepoFile`/
  `inspect` — all in `repo-inputs.ts`) needs write access there; L4's "drop from owned_files" option
  is therefore NOT adopted (see do-not-propagate). Fix: keep the ownership and sharpen the hard rule
  to bind only the emitter's **message text** ("`failure()` text stays as-is; display-path plumbing
  inside `repo-inputs.ts` is permitted if the fix needs it").

### R2-10 — sev3 · FIX — "drop the basename split" is ambiguous if read literally

- Sources: L1-F2. IDs: WP02 T007; IC-02/FR-002/SC-002.
- Anchors (CONFIRMED): `src/cli/repo-config.ts:58-62` (`:61` `readRepoFile(root, basename(full))`);
  `src/cli/repo-inputs.ts:12-14` (`failure(path, reason)`), `:24-30` (`inspect` = `join(root, path)`),
  `:37-46` (`readRepoFile`); `tasks/WP02-repo-config-path.md:63-64` (T007 "drop the basename split;
  feed the given path to the emitter") + `tasks.md:123`; passing the *given* path literally into
  `readRepoFile` breaks nested-config reads (`tests/repo/config.test.ts:29` pins a successful
  nested load — the gate self-corrects a literal misread, but the instruction invites it).
- Fix: reword T007 to "keep the read keyed on `root` + `basename(full)`; make the error carry the
  given path (display-path argument through `checkRepoPath`/`readRepoFile`/`inspect`, or re-emit at
  the `:61` call site) — emitter `failure()` text unchanged."

### R2-11 — sev3 · FIX — stale `loadManifest` doc comment not listed among WP01's deliberate updates

- Sources: L1-F1. IDs: WP01 T002; IC-01/FR-001.
- Anchors (CONFIRMED): `src/core/cts/manifest.ts:250-253` (documents the Violation-union return +
  `isManifestError` discrimination — becomes misleading once read/parse failures throw);
  `:259-264` read catch / `:267-272` parse catch (what T002 rewrites); WP01 hard rules enumerate the
  pin updates but not the comment; `manifest.ts` is in WP01 `owned_files`
  (`tasks/WP01-cts-manifest-errors.md:26`), so the edit is in-scope and the implementer will be in
  the file anyway.
- Fix: add to WP01 T002's scope note: "refresh the `loadManifest` doc comment (`:250-253`) to state
  read/parse errors throw and the union covers validation violations only."

### R2-12 — sev3 · FIX — WP03 T012 verify list omits the one non-corpus pin on the buildSummary surface

- Sources: L2-F2. IDs: WP03 T012; IC-03/FR-003/NFR-001.
- Anchors (CONFIRMED): `tests/integration/memory/memory-suite.test.ts:390-400` (test 12; `:398`
  `toContain("static case(s) failed")`, `:399` `not.toContain("behavioral probe(s)")`; runs
  `behavioral: false` → stays green under WP03's byte-identical failure-path rule);
  `tasks/WP03-probe-count-summary.md:70-71` (T012 lists `memory.test.ts:100` + fixture pins +
  `legacy-expected.json:127/:132` but not this file).
- Fix: add `tests/integration/memory/memory-suite.test.ts:390-400` (read-only) to T012's verify list.

### R2-13 — sev3 · FIX — BD ids missing from WP requirement_refs; BD-003 never named in WP06

- Sources: L3-F1. IDs: WP04/WP05/WP06 `requirement_refs`; BD-002/BD-003/BD-004/BD-005; C-005.
- Anchors (CONFIRMED): `tasks/WP04-endpoint-attribution.md:6-11` (refs = FR-004/SC-004/NFR-003/
  C-001/C-002) vs `plan.md:96` (IC-04 binds "FR-004 + BD-002/BD-003/BD-004");
  `tasks/WP05-control-counts.md:6-9` (refs omit BD-003/BD-005) vs `plan.md:104` ("FR-005 +
  BD-003/BD-005"); `tasks/WP06-corpus-regeneration.md:7-8` (refs = C-005 only) vs `plan.md:112`
  ("BD-003; C-005"); grep: "BD-003" appears nowhere in the WP06 file (only BD-001 at `:51`;
  substance of BD-003 restated in the goal `:39-40`); tasks.md names BD-003 at `:48` **and `:80`**
  (L3-F1 said "only at tasks.md:48" — minor erratum, no impact).
- Fix: add the BD ids to the three `requirement_refs` lists and one hard-rule line to WP06 citing
  BD-003 ("regenerate rows under BD-002's attribution + revision bump, on top of #217 (C-005)").

### R2-14 — sev3 · FIX — WP05's bound skills example drops the skipped suffix; clause position unbound for skills

- Sources: L4-F4. IDs: WP05 T021/T022; IC-05/FR-005/BD-005; plan IC-05 example formats.
- Anchors (CONFIRMED): `tasks/WP05-control-counts.md:63-65` (bound example
  `skills: PASS — X/Y cases passed (1 control held), Z failed` — no skipped suffix; a2a clause bound
  end-of-line) + `plan.md:107` (same example); live formatter `src/cli/index.ts:2436-2438`
  (`skippedSuffix = ", N skipped"` when skipped>0, appended after "failed"); held>0 ∧ skipped>0 has
  no pinned output anywhere (`tests/skills/cli.test.ts:211` has skipped but held=0; corpus
  `legacy-expected.json:347` has held=1 but 0 skipped) — the implementer must guess placement.
- Fix: bind explicitly — e.g. the skills clause appends end-of-line after `skippedSuffix`
  (consistent with a2a), or state that the example elides the suffix.

### R2-15 — sev3 · FIX — tasks.md P1 drops two elements of plan.md P1

- Sources: L4-F7. IDs: pre-step P1; IC-06 (T027/T028 depend on the revision-gate behavior).
- Anchors (CONFIRMED): `tasks.md:27-31` (P1: "apply only #217's corpus + src hunks; run …
  legacy-compatibility.test.ts; then try capture-legacy.ts regeneration"); `plan.md:140` (P1
  additionally requires applying "the new attribution/held-control wording" and "confirm parity +
  revision gate behavior"); the stop condition is carried verbatim, so the hand-edit-vs-regenerate
  gate decision is intact — only the probe scope shrank.
- Fix: restore the plan's P1 scope in the tasks.md bullet (or cite `plan.md:140` as the operative
  spec).

### R2-16 — sev3 · FIX — WP06 regenerate path: in-lane mechanics for the #217 checkout are unspecified

- Sources: L4-F8. IDs: WP06 T025/T026; IC-06; BD-003/C-005; P1 recipe.
- Anchors (CONFIRMED): `tasks/WP06-corpus-regeneration.md:52-55` + T026 `:76-77` (regenerate "from
  a checkout containing #217" — the lane worktree is the mission branch, no #217; retrieval inside a
  lane touches git-fetch gray zones under the no-GitHub-writes rule); `research.md:41-44` (§ "Phase
  0 probes" exists as a stub — "planned; evidence to be appended", so the recipe is not yet
  recorded there). Mitigation stands: if P1's stop condition fired, hand-edit is binding and the
  path is moot.
- Fix: one line in T026 — "regeneration scratch checkout follows the P1 probe recipe recorded in
  `research.md` § Phase 0 probes; copy resulting rows back into owned_files."

### REJ-candidates

None. No R1 finding was refuted on content this round; no tasks-phase statement contradicts a
binding decision (BD-001…BD-005, plan-resolved decisions, pre-step structure). R2-07/R2-09 carry
label notes below but their fact patterns are confirmed.

## Merge-round notes (verified vs carried)

**Duplicate verdicts (verified on content):**
- L1-F3 ≈ L2-F1 → **merged** (R2-08): identical `controls.test.ts:66-80` cite/fix; L2-F1's plan-IC-04
  location confirmed at `plan.md:97` (raw extract); L1-F3's `static.ts:700-707` sub-item kept inside
  the entry (no duplicate elsewhere).
- L3-F2 ≈ L4-F6 → **merged** (R2-02): identical enumeration gap; L4-F6's WP06-plant clause kept
  inside (cross-refs R2-01). Sev max taken (L3 sev4; L4 rated sev3).
- L3-F3 vs L4-F7 → **kept separate**: both touch the tasks.md P1 area but are different defects
  (escalation wording vs dropped plan scope) with independent fixes.
- L3-F4 → **standalone** (R2-07): no counterpart; L4's clean areas call the dependency edges
  consistent with lane mechanics.
- L3-F5 vs L4-F5 → **kept separate** (R2-04 / R2-09): the brief's compressed phrasing suggested a
  pair, but content shows unrelated topics (C-003/C-004 carry vs `repo-inputs.ts` ownership).
- L4-F1 → **standalone** (R2-01).

**Label/severity adjustments:** R2-03 (L3-F3) and R2-04 (L3-F5) were R1-labeled DECISION; per the
acceptance definitions the remedies are text corrections (qualify `tasks.md:7-8`; optional hard-rule
line), so they are FIX here — noted, not relitigated. R2-07 (L3-F4) stays DECISION (no required fix;
touching the plan at all is the binder's call). All 18 R1 findings map to the 16 entries above.

**Verified on HEAD this round (all CONFIRMED):** tasks.md + WP01–WP06 (full), plan.md IC map +
P1/P2, spec.md (Testing paragraph, C-003/C-004, FR/SC/NFR), research.md:35-48, lanes.json; code/test
anchors for every ledger entry: `manifest.ts:248-276`, `repo-config.ts:55-66`, `repo-inputs.ts:10-46`,
`cli/index.ts` (638-643, 1020, 1247, 1311, 1335-1353, 1425-1447, 1949-1966, 2291, 2434-2447, 2665,
3008, 3444-3452), `controls.ts:50-83`, `controls.test.ts:60-82`, `static.ts:698-708`,
`memory-suite.test.ts:388-402`, `client.ts:286-306`, `mu/index.ts:202-221/:549-553`,
`memory/index.ts:336-346/:372-384/:489-494`, `legacy-compatibility.test.ts:14-42`,
`legacy-expected.json` (rows :2/:125-145/:193-205/:305-315/:344-360/:365-375),
`legacy-matrix.json:1-20/:37-41`, `legacy-harness.ts:36-48/:100-105`, `unit/cli.test.ts:390-398/:482-491`,
`binding-static-sources.test.ts:1-12/:58-68`, `memory-fixtures.test.ts:22-26/:52-56`,
`examples/skills/manifest.yaml:44-48`, `skills/cli.test.ts:197-213/:294-307/:685-689/:716-720`,
`config.test.ts:24-36`, coord `issue-matrix.json`, `package.json:85-92`; all five create_intent
paths absent; #217 state via `gh` (OPEN/draft/unmerged); BD/C-id greps.

**Carried as ANCHORED-R1 (re-opened in R1, not re-opened here; no ledger entry depends on them):**
L2's verified-negative set (`tests/unit/cts-runner.test.ts` loadErrors sites, `tests/repo/run.test.ts:92-109`,
`finding-policy-cli.test.ts:207-209` + `policy-options.ts:46-48`, `static-projections.test.ts`,
`quickstart.test.ts`, `suite.test.ts:31-37`), the 14-consumer list for `behavioral/client`,
`a2a/index.ts:346-361` + `a2a/types.ts`, `repo-run.ts:204-205`, `finding-policy.ts:113-117`,
`cli/index.ts:2006-2008/:2219-2228`, `memory.test.ts:100`, `heartbeat.test.ts:187`, rubric-doc
version lines, `manifest.ts:63-71`. **UNVERIFIED-R3: none** — every ledger entry's anchors were
re-opened this round.

## Do-not-propagate

- The plan's own note corrections (`plan.md:119`: verify-R1-L2 item 5, verify-R1-L1 item 3, L1-F6
  docs count — "recorded — do not propagate").
- Spec C-005's stale stderr-row cite (`:348/:352/:365+`): `:352` is a stdout row; the corrected
  footprint (`:308/:313/:348/:353/:368/:373`, erratum E-1, `research.md:39`) is what WP06/tasks carry.
- R1 "non-findings / clean areas / verified-negative" sections (L2 non-findings, L3 "REJ-candidates:
  None", L4 clean areas): keep as squad record; do not promote to ledger entries.
- Do not relitigate BD-001…BD-005, the plan-resolved decisions, or the pre-step structure; every FIX
  above preserves them.
- Do not adopt L4-F5's "drop `repo-inputs.ts` from owned_files" option (R2-09): it conflicts with
  the display-path plumbing fix in R2-10 and L2's reading of the ownership.
- Do not drop the WP04→WP01 edge (R2-07): the serialization is safer than the plan's silence and is
  already encoded in `lanes.json` lane-a.