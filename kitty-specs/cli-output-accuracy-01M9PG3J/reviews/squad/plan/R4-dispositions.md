# R4 — fixer dispositions — M42 post-plan squad

Phase author (orchestrator) applied every surviving FIX from R2-merged.md (16 entries; R3 verdicts: 15 STAND, R2-15 DOWNGRADE sev4→sev3, 0 REFUTE) to `plan.md` + `research.md` on `feat/cli-output-accuracy`. Errata against earlier artifacts: E-1 below.

| Entry | Sev (post-R3) | Disposition | Plan location |
|---|---|---|---|
| R2-01 | 2 | APPLIED — union cite re-anchored to `manifest.ts:63-67,254,259-276` | IC-01 Risks |
| R2-02 | 3 | APPLIED — parse-failure line bound (`cts manifest read/parse error: manifest is not valid YAML: <reason>`, reason verbatim from the typed error; convention precedents cited) | IC-01 Risks |
| R2-03 | 3 | APPLIED — mixed-manifest success string bound (static-count-0 literal kept; mixed variant `all N case(s) passed, all M probe(s) passed`) | IC-03 Relevant reqs + Risks |
| R2-04 | 2 | APPLIED — both revision fields named (`legacy-expected.json:2 productRevision` + `legacy-matrix.json:2 revision`, same new value, both paths) | IC-06 Purpose + surfaces |
| R2-05 | 3 | APPLIED — `static.ts:443-445` + aggregation chain added to surfaces; class captured before flattening; arm scope bound (every run of every probe incl. abstention); guard input additive/optional, `AllRefuseGuardResult` unchanged; `controls.test.ts:66-80` survives (asserts `fired` only) | IC-04 surfaces + Risks |
| R2-06 | 3 | APPLIED — skills held predicate bound: `r.isControl && r.controlDiscriminated && r.passed && r.skipped !== true` (fields `cli/index.ts:2006-2008`) | IC-05 Risks |
| R2-07 | 1 | APPLIED — `capture-legacy.ts` (entry) + `legacy-harness.ts` (`captureLegacy` :102) named separately | IC-06 surfaces |
| R2-08 | 2 | APPLIED — #217 corpus cites corrected to `:308/:313/:348/:353/:368/:373`; P1 note: apply only the corpus hunk (#217 also carries an unrelated kitty-specs tree); spec C-005 left untouched → erratum E-1 | IC-06 sequencing; research.md corpus facts |
| R2-09 | 3 | APPLIED — P2 run list += `tests/repo/run.test.ts`, `tests/cts/cts-runner.test.ts`, `tests/cts/suite.test.ts` | Phase 0 probes P2 |
| R2-10 | 3 | APPLIED — rebase-adjacency sentence added (:1338/:1342 boundary, trivially resolvable, both sides keep) | IC-04 sequencing |
| R2-11 | 1 | APPLIED — pin labels corrected (`:211` substring; `:687/:718` byte-exact; `:199` unlisted loose pin, survives) | IC-05 Risks |
| R2-12 | 2 | APPLIED — carried-to-plan row rewritten (corrections = R2-02/R2-06 entries + R3-N3 bundle, named; R2-03 pin set dispositioned in IC-01; R2-05 target unchanged) | Carried-to-plan table |
| R2-13 | 2 | APPLIED — exact IC-04 strings bound: human detail keeps `all-refuse-guard: ` prefix (pin `mu/cli.test.ts:559-575` toContain), reason = `no reachable endpoint: every run of every probe errored with a connection-class failure — the model was never reached`; JSON `:1247` reason identical; genuine-refusal wording byte-unchanged | IC-04 surfaces + Risks |
| R2-14 | 4 | APPLIED — otherwise branch restated: hand-edit ONLY this mission's rows (`:135-142`, `:347/:357`) + paired revision bump; #217's rows stay as the tree has them; reconciliation when #217 lands (BD-001); never-regenerate warning kept for the merged case | IC-06 sequencing |
| R2-15 | 3 (down) | APPLIED — typed error = `Error` subclass, `.message` exactly `chat request to ${host} failed: ${reason}` (`client.ts:288-291`); `instanceof` classification at the flattening seam before the generic catch; 14 consumers unaffected (single mock pin `tests/unit/cli.test.ts:486`) | IC-04 surfaces |
| R2-16 | 3 (down) | APPLIED — a2a example bound: `a2a: PASS — 3 passed, 0 failed, 0 skipped of 3 (1 control held)`, `(N control held)` appended end-of-line, omitted at zero; a2a corpus rows cannot churn (zero control cases in both fixtures — R2 grep) | IC-05 Risks |

## Errata (against earlier artifacts)

- **E-1** (spec.md C-005): cites #217's corpus edits as "stderr lines :348/:352/:365+". The live PR #217 diff changes six stderr lines — `:308/:313` (crosslayer-alias), `:348/:353` (skills-alias), `:368/:373` (heartbeat-alias); `:352` is inside the skills-alias.json **stdout** block. Spec C-005 is bound text — correction recorded here and applied in plan/research only (do-not-propagate convention, per the spec squad's errata handling).

## Notes for R5 / tasks phase

- The plan's claim "exact string decisions bound here" (Summary) is now true for every user-visible string the plan introduces (R2-02/R2-03/R2-13/R2-16 fixes).
- R3-B's entry-internal correction: #217's hunk context reaches `:1341`, not ~`:1344` — verdict and fix unaffected; the IC-04 adjacency sentence uses the corrected bound.
- R2's observation folded into P1: apply only the corpus hunk of #217, never the whole PR diff.