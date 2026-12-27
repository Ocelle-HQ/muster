# M42 post-tasks squad — R3 refutation, lens B

Target: entries R2-09…R2-16 of `/tmp/ocelle-m42-tasks-squad/R2-merged.md`.
Repo: `~/ocelle-hq/muster-cli-output-accuracy` @ `5b44a0e` (verified before and after;
`git status --porcelain` count 200 both times — untouched). Every anchor below was re-opened
on the branch this round. Mission dir = `kitty-specs/cli-output-accuracy-01M9PG3J/`.

## Verdict summary

| Entry | R2 sev/label | R3 verdict |
|---|---|---|
| R2-09 | sev3 FIX | **REFUTED** (anchors true; mechanism already handled by the rule's own scoping + plan IC-02) |
| R2-10 | sev3 FIX | **STAND** |
| R2-11 | sev3 FIX | **DOWNGRADED** sev3→sev2 |
| R2-12 | sev3 FIX | **DOWNGRADED** sev3→sev2 |
| R2-13 | sev3 FIX | **DOWNGRADED** sev3→sev2 |
| R2-14 | sev3 FIX | **DOWNGRADED** sev3→sev2, scope narrowed (position IS bound; only the held∧skipped combo is unbound) |
| R2-15 | sev3 FIX | **STAND** |
| R2-16 | sev3 FIX | **DOWNGRADED** sev3→sev2 (gray-zone mechanism wrong; anchor overshoots EOF) |

No label changes: all eight remain FIX-category remedies where they stand; R2-09's remedy is
not required.

## Per-entry evidence

### R2-09 — REFUTED (WP02 ownership of `repo-inputs.ts` vs "stays as-is")

Anchors re-verified (all CONFIRMED): `tasks/WP02-repo-config-path.md:24` (`src/cli/repo-inputs.ts`
in `owned_files`); `:46-48` (hard rule: emitter `failure()` `repo-inputs.ts:12-14` "stays as-is —
the fix is the path form fed into it, not the emitter"); `lanes.json:43` (lane-b write_scope
includes it); `tasks.md:82-84` (scopecheck.py path-based); `src/cli/repo-inputs.ts:12-14`
(`failure()` exact text matches the rule's quote).

Attack — the claimed contradiction is already resolved by text the entry itself quotes:

1. The hard rule's subject is the `failure()` **function/text**, not the file, and its second
   clause ("the fix is the path form fed into it, not the emitter") states exactly the
   distinction the entry's proposed fix asks for ("`failure()` text stays as-is; display-path
   plumbing permitted"). The proposed sharpening is already the rule's content.
2. `plan.md:81` (IC-02 Affected surfaces) explicitly lists `src/cli/repo-inputs.ts:12-28` as an
   edit surface — the ownership is plan-blessed, and the emitter text can stay byte-identical
   while a display-path argument threads through `inspect`/`checkRepoPath`/`readRepoFile`
   (`:24-48`). No tension between owning the file and keeping `failure()`'s message.
3. The scopecheck mechanism argument ("an errant emitter edit inside WP02 passes scope while
   violating the hard rule") is a generic property of any path-based scope check — hard rules are
   enforced by the independent review/key-check layer (`tasks.md:50-56` hand-back), by design.
   It is not a task-specific defect and applies equally to every WP.

The entry's own notes already conceded ownership must stay (R2-10's fix needs write access) and
that L2 read it as intentional. What remains is at most a sev1 wording preference; the sev3 FIX
does not meet the bar. (Side observation, NE-1: the plan's range `:12-28` overlaps `failure()`'s
lines, so a hyper-literal reader could see plan-vs-rule tension — but that is not the entry's
claimed mechanism, and the rule's "text stays as-is" reading plus the plan's rough range resolve
it; not worth a ledger entry.)

### R2-10 — STAND (T007 "drop the basename split" invites a literal misread)

Anchors re-verified (all CONFIRMED): `src/cli/repo-config.ts:58-62` with `:61`
`readRepoFile(root, basename(full))`; `src/cli/repo-inputs.ts:12-14` (`failure(path, reason)`),
`:24-30` (`inspect` = `join(root, path)`), `:37-46` (`readRepoFile`); `tasks/WP02-repo-config-path.md:63-64`
(T007 "drop the basename split; feed the given path to the emitter"); `tasks.md:123` (T007,
shorter form — NE-8); `tests/repo/config.test.ts:29` (pins a **successful** nested load via an
absolute given path).

Attack attempted and failed:

- Literal misread is provable: `join(root, <absolute given path>)` does not reset on the second
  absolute component, so `readRepoFile(root, full)` at `:61` misses the file and throws a
  different `failure()` reason; `config.test.ts:29` goes red. The entry already concedes the gate
  self-corrects — the defect is the instruction inviting the misread in a `model: task:low` WP
  (`WP02:21`), where the hard rules (`:49-53`) bind the path *form* but never the read key.
- "Already handled elsewhere" fails: neither the WP hard rules nor `tasks.md:123` state that the
  read stays keyed on `root` + `basename(full)`; only the plan's affected-surface list hints at
  plumbing (`plan.md:81`). The entry's rewording fix (keep read key; make the error carry the
  given path; emitter text unchanged) is the correct, minimal remedy.

sev3 stands: an implementer following T007 literally produces a red gate and must improvise.

### R2-11 — DOWNGRADED sev3→sev2 (stale `loadManifest` doc comment)

Anchors re-verified (all CONFIRMED): `src/core/cts/manifest.ts:247-253` (doc comment — the cited
`:250-253` carries "or the full list of manifest errors as Violations. Use `isManifestError` to
discriminate", which becomes false for read/parse failures once T002 throws); `:259-264` read
catch; `:267-272` parse catch; `tasks/WP01-cts-manifest-errors.md:72-74` (T002 rewrites the
catches, silent on the comment); `:26` (`manifest.ts` in `owned_files`); hard rules `:51-64`
enumerate pin updates only.

The factual claim stands (the comment goes stale; the WP does not direct the refresh). Downgrade
rationale: impact is doc-only, the comment sits directly above the function T002 rewrites (the
implementer is in the file and the function by construction), and the return type itself is
unchanged (`CtsCase[] | Violation[]` at `:254`) so nothing breaks. That is a sev2 scope-note
addition, not a sev3 implementation-risk item. Fix as proposed: one scope-note line in T002.

### R2-12 — DOWNGRADED sev3→sev2 (T012 verify list omits `memory-suite.test.ts:390-400`)

Anchors re-verified (all CONFIRMED): `tests/integration/memory/memory-suite.test.ts:390-400`
(test 12; `:395` runs `adapter.run(staleManifest, { behavioral: false })`; `:398`
`toContain("static case(s) failed")`; `:399` `not.toContain("behavioral probe(s)")`);
`tasks/WP03-probe-count-summary.md:70-71` (T012 lists `memory.test.ts:100` + fixture pins +
`legacy-expected.json:127/:132`, not this file). NE-6: repo grep confirms the summary-surface pin
set — only `memory-suite.test.ts:398/:399` beyond the listed pins, so "the one non-corpus pin on
the buildSummary surface" is accurate.

Attack — severity overstated: the pin runs `behavioral: false` through the failure path, which
WP03's hard rule (`:50-51`) binds byte-identical, and T013 (`:72`) runs the full gate
(`pnpm test`), which includes this file. Omission cannot produce a wrong implementation or an
undetected regression; it is a curated-list completeness nit. sev2; fix as proposed (add the
file, read-only, to T012's list).

### R2-13 — DOWNGRADED sev3→sev2 (BD ids missing from `requirement_refs`; BD-003 unnamed in WP06)

Anchors re-verified (all CONFIRMED): `tasks/WP04-endpoint-attribution.md:6-11` (refs = FR-004/
SC-004/NFR-003/C-001/C-002, no BD ids) vs `plan.md:96` ("FR-004 + BD-002/BD-003/BD-004");
`tasks/WP05-control-counts.md:6-9` (refs omit BD-003/BD-005) vs `plan.md:104`;
`tasks/WP06-corpus-regeneration.md:7-8` (refs = C-005 only) vs `plan.md:112` ("BD-003; C-005");
grep: "BD-003" appears nowhere in the WP06 file (only BD-001 at `:51`); `tasks.md:48` **and
`:80`** name BD-003 (the entry's erratum correction of L3-F1 is right); WP06 goal `:39-40` +
hard rule `:51-60` carry BD-003's substance (regenerate on top of #217 + paired revision bump).

New narrowing evidence (NE-2): the BD ids **are** named in the WP bodies — WP04 `:48` (BD-004),
`:54` (read-first: BD-002/BD-003/BD-004), `:82` (BD-002); WP05 `:42`/`:48` (BD-005). So the only
true id gap is BD-003's absence from WP06's text; everything else is frontmatter metadata.
Impact is grep-traceability only: an implementer following WP06's hard rules complies with BD-003
in substance without ever seeing the id. sev2 bookkeeping fix (add the ids to the three refs
lists; one BD-003-citing hard-rule line in WP06), not sev3.

### R2-14 — DOWNGRADED sev3→sev2, scope narrowed (skills example / clause position)

Anchors re-verified (all CONFIRMED): `tasks/WP05-control-counts.md:63-65` (bound example
`skills: PASS — X/Y cases passed (1 control held), Z failed`; a2a clause "appends end-of-line");
`plan.md:107` verbatim (same skills example; a2a "appends end-of-line, omitted at zero" — NE-7);
live formatter `src/cli/index.ts:2436-2438` (`skippedSuffix = ", N skipped"` when skipped>0,
appended after "failed"); `tests/skills/cli.test.ts:211` ("15/15 cases passed, 0 failed, 2
skipped" — skipped controls, held=0); corpus `tests/report/fixtures/legacy-expected.json:347`/
`:357` (exact lines re-verified: "skills: FAIL — 2/3 cases passed, 1 failed" with
`[PASS] example-behavioral-control` — held=1, skipped=0). So held>0 ∧ skipped>0 is indeed pinned
nowhere (NE-4).

Attack — "clause position unbound for skills" is overstated: WP05:63 labels the example "(bound)"
and the example itself places the skills clause mid-line, between the passed count and the failed
count; the skipped suffix stays end-of-line per the untouched formatter tail. Composition for
held∧skipped is therefore near-forced: `X/Y cases passed (1 control held), Z failed, N skipped`.
Note also that the entry's own suggested fix ("appends end-of-line after `skippedSuffix`,
consistent with a2a") **contradicts** the bound example's mid-line position — do not adopt that
wording; if anything is bound, it should be the composition, not a new position. Residual real
gap: the held∧skipped combination is unbound and untested (T020 at `:76-78` covers held-present/
held-absent only). sev2 clarification, not sev3.

### R2-15 — STAND (tasks.md P1 drops two elements of plan.md P1)

Anchors re-verified (all CONFIRMED): `tasks.md:27-31` (P1 bullet: "apply only #217's corpus + src
hunks; run `pnpm vitest tests/report/legacy-compatibility.test.ts`; then try `capture-legacy.ts`
regeneration" + stop condition); `plan.md:140` (P1 additionally requires "+ the new
attribution/held-control wording" and "confirm parity + revision gate behavior"). Text comparison
confirms exactly the two dropped elements; the stop condition is carried (tasks.md adds
"recorded as probe evidence; no operator needed", consistent with R2-03's reading).

Attack attempted and failed: the divergence is between the two operative documents for the
pre-step — tasks.md carries the orchestrator-facing recipe (`tasks.md:22-25`), while WP06's
"Read first" points at the plan. A P1 run from tasks.md as written never applies the new wording,
so it cannot confirm the parity/revision-gate behavior under the wording WP06 will actually
produce — a materially weaker probe than the plan binds, for the step that gates WP06's path.
sev3 stands; fix as proposed (restore the two elements, or cite `plan.md:140` as operative).

### R2-16 — DOWNGRADED sev3→sev2 (WP06 regenerate path: #217 checkout mechanics)

Anchors re-verified (mostly CONFIRMED, one imprecision): `tasks/WP06-corpus-regeneration.md:52-55`
(regenerate "from a checkout containing #217", corpus+src hunks only) and T026 `:76-77` — the
mechanics of producing such a checkout inside the lane are indeed unspecified. `research.md`
§ "Phase 0 probes" exists as a stub — **but the file is 43 lines**; the entry's cite `:41-44`
overshoots EOF (header `:41`, P1 bullet `:43`; NE-3).

Attack — two of the entry's support claims fail:

1. The "git-fetch gray zones under the no-GitHub-writes rule" mechanism is wrong: the rule
   (`tasks.md:50`, WP hard rules) prohibits "commit, merge, push, or write to GitHub"; `git
   fetch` is a read and is not in the prohibited set. No gray zone.
2. Partial coverage already exists: the scratch-checkout-under-`/tmp` pattern is established for
   the pre-step (`tasks.md:22-24`), WP06 owns `capture-legacy.ts`/`legacy-harness.ts` (`:28-29`,
   so the regeneration tooling is in-lane editable), T025 already has the implementer checking
   `git log origin/dev`, and when the regenerate path is live the P1 evidence (recipe + command +
   output) is recorded in `research.md` before WP06 dispatches. The residual gap is only that
   T026 does not point at that recipe.

The one-line fix (T026 cites the P1 recipe recorded in `research.md` § Phase 0 probes; copy rows
back into owned_files) remains worth making, but at sev2 the severity was inflated by the wrong
gray-zone claim and the EOF-overshooting anchor.

## New evidence (NE)

- **NE-1** `plan.md:81`: IC-02 affected surfaces list `src/cli/repo-inputs.ts:12-28` — WP02's
  ownership is plan-blessed; supports the R2-09 refutation. (Range overlaps `failure()`'s lines;
  the rule's "text stays as-is" reading resolves any literal tension.)
- **NE-2** WP bodies name the BD ids: `tasks/WP04-endpoint-attribution.md:48` (BD-004), `:54`
  (read-first: BD-002/BD-003/BD-004), `:82` (BD-002); `tasks/WP05-control-counts.md:42`, `:48`
  (BD-005). Narrows R2-13 to frontmatter refs + WP06's missing BD-003 id.
- **NE-3** `research.md` is 43 lines total; § "Phase 0 probes" header at `:41`, P1 bullet at
  `:43` — R2-16's `:41-44` cite overshoots EOF.
- **NE-4** `tests/report/fixtures/legacy-expected.json:347`/`:357` exact stdout re-verified
  ("skills: FAIL — 2/3 cases passed, 1 failed" + `[PASS] example-behavioral-control`; no skipped
  suffix) — held=1/skipped=0 as R2-14 claims; no fixture pins held∧skipped.
- **NE-5** `tasks.md:50`: hand-back rule text — "agents never commit, merge, push, or write to
  GitHub"; fetch is not in the prohibited set (refutes R2-16's gray-zone mechanism).
- **NE-6** Grep of the summary surface (`tests/` + `src/adapters/memory/index.ts:379-382`): the
  only pins beyond T012's listed set are `tests/integration/memory/memory-suite.test.ts:398/:399`
  — confirms R2-12's "one non-corpus pin" claim and that T013's full gate covers it.
- **NE-7** `plan.md:107` verbatim: skills example mid-line (`... cases passed (1 control held),
  Z failed`); a2a clause "appends end-of-line, omitted at zero" — the skills position IS bound by
  the example (contradicts R2-14's "position unbound"; also contradicts the entry's suggested
  end-of-line fix).
- **NE-8** `tasks.md:123` carries only "Drop the basename split in `src/cli/repo-config.ts:58-62`"
  (no "feed the given path to the emitter"); the full phrase lives at `tasks/WP02-repo-config-path.md:63-64`.
  R2-10's fix should touch both.

## Repo-untouched confirmation

`git status --porcelain | wc -l` = 200 before and after this round; HEAD `5b44a0e` unchanged; no
edits, commits, or git-state mutation performed (read-only tools + this findings file only).
