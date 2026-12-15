# R4 — fixer dispositions — M44 post-plan squad

Phase author (orchestrator) applied every surviving FIND from R2-merged.md (17 entries; R3 verdicts: 17/17 STAND — R2-01 sev4 confirmed, R2-16/R2-17 REJ upheld, 0 REFUTE, 0 DOWNGRADE) to `plan.md` + `research.md` on `feat/recording-policy-consistency`. R2-16/R2-17 are REJ-candidates whose refutation was upheld — no plan change; recorded here only.

| Entry | Sev | Disposition | Plan location |
|---|---|---|---|
| R2-01 | 4 | APPLIED — `:289-301` reclassified refusal pin (threading reds `:298-300`); `:223-248` split: `--force` only for `source`/`hardlink` variants, five ownership variants untouched (threading reds `:244-246`); mechanism-surviving sites keep threading (`:159-171`, `sop.test.ts:147-156`, `capped-record.test.ts:99-100`/`:135-136`) | IC-05 surfaces |
| R2-02 | 3 | APPLIED — `capped-record.test.ts:101`/`:139`/`:142` added to hard breaks; per-invoke `--force` threading at `:99`/`:135`/`:138`/`:141`, never into the shared `run` helper (`:144` replay invoke must not carry `--force`) | IC-05 surfaces |
| R2-03 | 3 | APPLIED — `crosslayer.test.ts:131-132` added to silent-coverage with `--force` threading on the `:131` re-record | IC-05 surfaces |
| R2-04 | 3 | APPLIED — SC-001 unset-key warning test assigned to IC-05 risks: new offline test, key env unset → exit 0 + warning in captured stderr via `io.errLine`, natural home `crosslayer.test.ts:85-96` | IC-05 Risks |
| R2-05 | 3 | APPLIED — `docs/sop-crosslayer-cassettes.md:15-18` added to IC-06 surfaces; both stale sentences reworded to the refuse-unless-`--force` policy, paired with the refusal message per F-07 | IC-06 surfaces |
| R2-06 | 2 | APPLIED — grep-scope claim reworded: ban is `src/core/behavioral/` only (`runner.test.ts:755-770`, `behavioralDir` `:756`); CLI-seam env read out of scope and intended (precedent `sop-crosslayer-cassette.ts:89`) | IC-01 Risks |
| R2-07 | 2 | APPLIED — apiKey deletion list extended: `dispatchCase :616` → wrapper `:664` → `runBehavioralCase :675` → param `:400` → consumer `:406` | IC-01 surfaces |
| R2-08 | 2 | APPLIED — research.md:23 amended: guard shadowed by the `:384` pre-filter on the live path, fires only on direct calls (unit-pinned); R3-B's `liveClient` correction folded in (`:1619` unconditional, `:1622` under budget) | research.md Evidence basis |
| R2-09 | 2 | APPLIED — `recordTargets`' `suiteId` param `:184` + both call-site args (`:418`, `:493`) deletion pinned symmetric with `expectedSuite` | IC-03 surfaces |
| R2-10 | 3 | APPLIED — warn-callback thread mechanism pinned (ctor param `sop-crosslayer-cassette.ts:72-75`, `io.errLine` at `index.ts:1601`); `:1601` added to IC-01 surfaces + the region map | IC-01 surfaces/Risks; structure map |
| R2-11 | 3 | APPLIED — pre-flight error type pinned: `ExecutionError("behave run: …")` per `validateCassetteFlags` convention, never plain Error (`:3449` regression); capped path excluded from the uncapped pre-flight (no double gate) | IC-03 surfaces |
| R2-12 | 3 | APPLIED — discipline line exact text pinned: plain `Error` `--force is meaningful only with --record` in the two cassette validators; behave variant prefixed `behave run: ` per its convention; `cli.test.ts:504-544` green either way | IC-02 surfaces |
| R2-13 | 2 | APPLIED — skills wrap anchor corrected: `:2328-2329` (+ validator `:2309-2310`, finish `:2378-2379`); `:1701-1703` is heartbeat-only | IC-04 surfaces |
| R2-14 | 2 | APPLIED — Pins note: IC-03's `optionalFile` edit (`:48-57`) adjacent to M43 WP1's `:56` site — hunk-level coordination when M43 #211 starts | Pins |
| R2-15 | 3 | APPLIED — `docs/memory-cassettes.md:17` named as BD-004's memory-family surface (refusal-set-includes-index + add-a-case-needs-`--force`); `cassette-format.md:95-99` promoted from optional | IC-06 surfaces |
| R2-16 | 1 | REJ UPHELD — no change; single-sourcing within D-03's delegated authority (R3-A citation correction: `spec.md:80` SC-004 row, not `:50`) | — |
| R2-17 | 1 | REJ UPHELD — no change; BD-001 is program sequencing with no implementation surface (R3-A re-opened the DM file, slot `bd-001`, resolved) | — |

## Notes for R5 / tasks phase

- The IC-05 inventory is now R4-complete: hard breaks 13 sites, silent-coverage 6 (with the `:223-248` split + per-invoke threading rule), survivors incl. the reclassified `:289-301`.
- R3-A's citation correction (`spec.md:80` for D-03) is recorded in R3-refute-A.md; spec.md untouched (bound baseline).
- Do-not-propagate items 1–7 from R2-merged.md all honored: spec FR-002 list untouched (reclassification is plan-only, PR records it), REJ flags dropped, R1 line slips corrected in-place.