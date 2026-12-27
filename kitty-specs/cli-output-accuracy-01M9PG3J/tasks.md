---
model: task:high
---

# Tasks
Six reviewable WPs from the plan's Implementation Concern map (IC-01..IC-06). The Phase 0 probe
pair runs as an **orchestrator pre-step** before the first lane dispatch (P2's stop condition
escalates to the operator, not to an implementer; P1's stop binds the hand-edit path per
`plan.md:140-141`). Disjoint `owned_files` per WP; the only
multi-editor file is `src/cli/index.ts`, split by region (table below). Corpus files have a
single owner (WP06).

| WP | Steps | Owner | Model |
| --- | --- | --- | --- |
| [WP01](tasks/WP01-cts-manifest-errors.md) | T001–T005, typed ManifestReadError/ManifestParseError + CLI wrap + deliberate pin updates | node-norris | task:low |
| [WP02](tasks/WP02-repo-config-path.md) | T006–T008, name the given config path quoted; emitter untouched | node-norris | task:low |
| [WP03](tasks/WP03-probe-count-summary.md) | T009–T013, behavioral replay success summary counts probes; static-only byte-identical | node-norris | task:high |
| [WP04](tasks/WP04-endpoint-attribution.md) | T014–T019, typed connection-class error + guard reason reword + rubric wording | node-norris | task:high |
| [WP05](tasks/WP05-control-counts.md) | T020–T024, skills/a2a held-control counts + new guide page | node-norris | task:high |
| [WP06](tasks/WP06-corpus-regeneration.md) | T025–T029, corpus regeneration/hand-edit + paired revision bump (LAST) | node-norris | task:high |

## Orchestrator pre-step — Phase 0 probes (plan P1/P2)

Run by the orchestrator in the coordination worktree (scratch checkouts under `/tmp`, uniquely
named `m42-pre-*`) **before any lane dispatch**; evidence recorded in `research.md`
§ "Phase 0 probes":

- **P1 (corpus mechanics, gates WP06's path)**: scratch checkout; apply only #217's corpus + src
  hunks **and the new attribution/held-control wording**; run
  `pnpm vitest tests/report/legacy-compatibility.test.ts`, confirming parity + revision-gate
  behavior; then try `tests/report/capture-legacy.ts` regeneration. **Stop condition:** if
  `capture-legacy.ts` cannot produce a checkout containing #217's wording, the IC-06 hand-edit
  path is binding (recorded as probe evidence; no operator needed).
- **P2 (typed cts error, gates WP01's mechanism)**: spike the typed throw + `doCtsRun` wrap in a
  scratch copy; run the five pin files. **Stop condition:** any pin break beyond
  `unit/cli.test.ts:392-397` + `binding-static-sources.test.ts:64-66` → stop, DQ-1 mechanism
  re-opens with the operator (multiple choice) before WP01 dispatch.

## Shared-file protocol and hand-back

| File | Owner WP | Editor WP | Allowed edit |
| --- | --- | --- | --- |
| `src/cli/index.ts` doCtsRun region `:638-643` | WP01 | — | catch → `ExecutionError` wrap only |
| `src/cli/index.ts` comment block `:1342-1352` + detail lines `:1427-1446` | WP04 | — | attribution comment + detail wording only |
| `src/cli/index.ts` formatters `:1949-1965` (a2a) + `:2434-2446` (skills) + skills/a2a help texts | WP05 | — | held-control clause + help additions only |
| `tests/unit/cli.test.ts` | WP01 | — | deliberate pin updates `:392-397`/`:396` only |
| `tests/report/fixtures/legacy-expected.json` + `tests/report/legacy-matrix.json` | WP06 | — | sole owner (rows `:135-142`, `:347/:357`, `:2` revision fields) |
| everything else each WP lists | same WP | — | per `owned_files` |

WP04/WP05 **read** corpus rows but never edit them — corpus churn is WP06's alone (BD-003).

Hand-back points (agents never commit, merge, push, or write to GitHub — orchestrator only):

- Each implementer stops after finishing its subtasks and capturing evidence **in its lane**; it
  reports and waits. The orchestrator runs the scope check + key check, commits, dispatches the
  independent reviewer, and merges lanes.
- Any point needing a `gh` write (PR, label, workflow dispatch), a setting, an approval or a
  secret: the agent stops and reports what is needed; the orchestrator or operator acts.
- This mission's PR needs **no** operator secret or setting.

## Model routing

This harness has no Sonnet/Opus dispatch; the standing ground-rule routing maps to task agents at
the recorded effort tier. **Never Fable.** Every WP review is independent and runs at the heavy
tier (the Opus-equivalent seat); a rejected WP returns to the same implementer.

| WP | Ground-rule tier | Harness dispatch | Why |
| --- | --- | --- | --- |
| WP01 | Sonnet (well-specified) | task:low | exact strings + deliberate pin set enumerated in IC-01 |
| WP02 | Sonnet (well-specified) | task:low | two-file basename fix; emitter untouched |
| WP03 | Opus (return-contract extension) | task:high | `runBehavioralCases` return shape + summary branch surgery |
| WP04 | Opus (reasoning-heavy) | task:high | typed error seam + guard input shape + quantifier scoping |
| WP05 | Opus (byte-exactness) | task:high | two formatters + mandatory zero-control omission + docs page |
| WP06 | Opus (re-pin) | task:high | corpus re-pin with landing-time decision rule |
| all reviews | Opus | task:high (reviewer seat) | every WP gets an independent reviewer that re-runs the proofs |

## Implement-phase orchestration rules

- **Merge order / lanes:** pre-step probes first. Then WP01/WP02/WP03 in parallel (independent
  lanes). WP04 after WP01 (shared `src/cli/index.ts` regions must not race: doCtsRun region
  merged before WP04's claim), WP05 after WP04 (wording alignment, R2-16), WP06 last (after
  WP04+WP05 code lands; BD-003). `claim.sh` merges transitive dependency lanes. Lanes are as
  computed in `lanes.json` (lane-a serially runs WP01→WP04→WP05); heavy runs serialise through
  the flock. Between the WP04/WP05 merges and WP06's, the branch is intentionally parity-red:
  `legacy-compatibility.test.ts` fails on exactly the rows those WPs reword (`:135-142` WP04;
  `:347/:357` WP05) until WP06 refreshes them — recorded allowance (BD-003 binds row ownership).
- **Key check at merge:** `scopecheck.py` refuses any staged path outside the WP's `owned_files`
  (plus recorded allowances); `keycheck.sh` rejects `/home/<user>` paths, personal emails and
  private-key material in the staged diff.
- **Regenerate-not-merge for generated files:** the legacy corpus is **hand-edited or
  regenerated in WP06 only** — no other WP touches corpus files; if spec-kitty derived views
  need rebuilding, `spec-kitty materialize`.
- **History fold:** one planning commit first, then one commit per WP; orchestrator-only commits
  (allowance edits) fold into the WP they belong to. The rebuilt tree must be byte-identical
  (`git diff <old> <new>` empty). Keep a local backup ref of the pre-fold head.
- **Red-first throughout:** every check/fix shows it failing for the right reason first
  (WP01 read/parse lines, WP02 quoted path, WP03 probe-count summary, WP04 attribution reason,
  WP05 held clause); each gate has a plant — WP06's plant is the expected parity failure captured
  at T025 (stale rows until regeneration; R2-01 allowance).
- **Issue-matrix gate:** fill `issue-matrix.json` verdicts (coordination worktree) before the
  first WP `approved` transition — **all** placeholder rows get a verdict, not just #210
  (#210 is `in-mission` until merge, then `fixed`).

## Operator steps

None required for this mission's PR. Documented **post-merge follow-ups** (not WPs — the accept
gate needs every WP done; these can only happen after the squash merge):

- If draft PR #217 (M40) merges to `dev` **after** this mission: reconcile the corpus rows per
  BD-001 (WP06's landing-time rule decides the mission-PR-time path; the follow-up is the
  post-merge re-check that #217's wording and this mission's rows coexist in the parity gate).
- IC-02's portability limitation (quoted absolute path rewritten to `"[absolute path]"`) is
  documented in the PR body by the orchestrator — not a WP step.

## WP01 — cts manifest read/parse error (IC-01)

Dependencies: none (P2 pre-step gates the mechanism; stop condition above). [Work package](tasks/WP01-cts-manifest-errors.md)

- [ ] T001 Red-first test: read/parse lines + F.1 wrapper preserved.
- [ ] T002 Typed core errors in `src/core/cts/manifest.ts`.
- [ ] T003 `doCtsRun` catch → `ExecutionError` with the bound lines.
- [ ] T004 Deliberate pin updates (union pin, snapshot, `unit/cli.test.ts:396`).
- [ ] T005 Full gate green; record.

## WP02 — repo config path naming (IC-02)

Dependencies: none. [Work package](tasks/WP02-repo-config-path.md)

- [ ] T006 Red-first: given path quoted, not basename.
- [ ] T007 Keep the read keyed on `root` + `basename(full)`; the error carries the given quoted path (R2-10).
- [ ] T008 Green: emitter pins stay green; full gate.

## WP03 — behavioral probe count (IC-03)

Dependencies: none. [Work package](tasks/WP03-probe-count-summary.md)

- [ ] T009 Red-first test: probe-count summary; mixed + static-only shapes.
- [ ] T010 `runBehavioralCases` return extension.
- [ ] T011 `buildSummary` + counts branch on the probe count.
- [ ] T012 Untouched pin set verified green.
- [ ] T013 Full gate green; record before/after.

## WP04 — endpoint attribution (IC-04)

Dependencies: WP01 (shared `src/cli/index.ts` regions merge in order). [Work package](tasks/WP04-endpoint-attribution.md)

- [ ] T014 Red-first test: bound reason (human + JSON); HTTP-status unchanged.
- [ ] T015 Typed connection-class error in `src/core/behavioral/client.ts`.
- [ ] T016 Capture-before-flattening + guard input + reason reword.
- [ ] T017 CLI comment block + detail lines; prefix + JSON identity.
- [ ] T018 Rubric attribution wording, no bump; rationale for the PR.
- [ ] T019 Full gate green; five pin groups green; record before/after.

## WP05 — control counts in the human summary (IC-05)

Dependencies: WP04 (wording alignment). [Work package](tasks/WP05-control-counts.md)

- [ ] T020 Red-first test: held clause present/absent per adapter; JSON unchanged.
- [ ] T021 `formatSkillsResultHuman` held clause.
- [ ] T022 `formatA2aSummaryHuman` appended clause.
- [ ] T023 New guide page + help-text additions.
- [ ] T024 Full gate green; skills pins green; record before/after.

## WP06 — legacy corpus regeneration (IC-06)

Dependencies: WP04, WP05 (code lands first; LAST). [Work package](tasks/WP06-corpus-regeneration.md)

- [ ] T025 Landing-time decision recorded (regenerate vs hand-edit).
- [ ] T026 Rows applied per the chosen path.
- [ ] T027 Both revision fields bumped to the same new value.
- [ ] T028 Parity gate + full suite green.
- [ ] T029 Final corpus diff recorded; heartbeat-pin consistency confirmed.