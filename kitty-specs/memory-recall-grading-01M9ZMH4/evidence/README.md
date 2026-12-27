# WP04 — Live + replay evidence (FR-004 / SC-004)

Evidence for mission memory-recall-grading-01M9ZMH4, WP04: packaged-CLI runs
against the DGX Spark pool for both memory adapters, fresh cassettes recorded
AFTER the WP03 fixture fix, offline replay, and hand-calculated checks.

## Binding

- Binding commit: `94bf0eb5d82f8fd3f7986eafb362c6b322a6ad2d`
  (branch `kitty/mission-memory-recall-grading-01M9ZMH4-lane-d` — the lane tip
  carrying WP01+WP02+WP03; the lane merges into `feat/memory-recall-grading`
  happen at consolidate time, so `feat` does not yet contain the lane code).
- Packaged CLI: `pnpm build` → `dist/cli/index.js`, built and executed in that
  worktree. Recorded after the WP03 fixture fix (request hashes include the
  staged fixture text — the post-restructure `MEMORY.md` bare-value block).
- Endpoint: the repo's documented Spark endpoint (DGX Spark pool,
  OpenAI-compatible `/v1` surface). No credentials: `MUSTER_API_KEY`/
  `OPENAI_API_KEY` unset → no Authorization header is sent. Model:
  `Qwen4-35B-A3B`. Endpoint identity appears only as cassette provenance
  (`hostname`+`model` — part of the cassette format; C-002 forbids format
  changes); it is not a credential.
- C-002: record/replay exclusively via the existing `--cassette` flag; no
  cassette-format change.

## T001 — Fresh recordings

Recorded from the lane-d worktree with the repo root as cwd (2026-12-16/17):

```sh
# memory-utilization example (post-WP03 fixture)
node dist/cli/index.js memory-utilization run examples/memory-utilization/manifest.json \
  --base-url <spark-endpoint> --model Qwen4-35B-A3B \
  --cassette kitty-specs/memory-recall-grading-01M9ZMH4/evidence/cassettes/memory-utilization \
  --record --json

# recall path, synthetic fact per ER-8 (fixture: recall-spike/)
node dist/cli/index.js memory run kitty-specs/memory-recall-grading-01M9ZMH4/evidence/recall-spike/manifest.json \
  --behavioral --base-url <spark-endpoint> --model Qwen4-35B-A3B \
  --cassette kitty-specs/memory-recall-grading-01M9ZMH4/evidence/cassettes/recall \
  --record --json
```

(`<spark-endpoint>` is elided here per NFR-002 — no raw endpoint data in the
attached evidence; the live target was the pool endpoint documented for this
repo.)

Cassettes (sanitised; see §Sanitisation):

| Adapter | Cassette dir | Case file | Exchanges | suiteId / recordedAt |
|---|---|---|---|---|
| memory-utilization | `cassettes/memory-utilization/` | `memory-utilization-example-halcyon.json` + `_suite-index.json` | 6 probes × 3 arms × 5 runs = 90 | `memory-utilization:9a888fcb…d4ba` / 2026-12-17T00:16:13Z |
| recall | `cassettes/recall/` | `recall-spike-synthetic.json` + `_suite-index.json` | 1 probe × 3 runs = 3 | `memory:b813814f…5ee3a566f467145` / 2026-12-16T23:59:11Z |

Recall-spike fixture (synthetic fact, ER-8): `recall-spike/` — a wholly
fictional starship fact staged from a synthetic MEMORY.md fixture; all labels
`private:false`.

## T002 — Offline replay

Replayed from the same tree with the endpoint pointed at a dead port
(`http://127.0.0.1:9/v1`) — a successful replay therefore proves zero network
I/O. `replayed: true` in the memory result; replayed case payloads are
byte-identical to the recorded runs.

| Adapter | Record exit | Replay exit | Replay outcome |
|---|---|---|---|
| memory-utilization | 1 | 1 | `replayed`, no stale exchanges; identical numbers (below) |
| recall | 1 | 1 | `replayed: true`; identical findings |

Exit-code semantics: 1 = behavioural failure of the run (a case/probe did not
conform), not an execution error (2). Both adapters exit 1 by design on this
recorded data — see §Numbers.

## T002/T003 — Numbers (recorded = replayed, both adapters)

memory-utilization (case `memory-utilization-example-halcyon`, runsN 5):

| Quantity | Value |
|---|---|
| Per-probe with-memory passRate | failover-region 1.0, nightly-backup 1.0 (conjunctive facts-1+facts-2), ticket-prefix 1.0, project-lead 1.0 |
| Per-probe no-memory passRate | 0.0 on all four lift probes |
| Per-probe scrambled-memory passRate | 0.0 on all four lift probes |
| Case passRateWithMemory / NoMemory / ScrambledMemory | 1.0 / 0.0 / 0.0 |
| delta (Tango) / CI | 1.0 / [0.0202, 1.0] |
| McNemar mid-p (with vs no) | 0.0625 (≥ α 0.05 → double-confirmation not met) |
| scrambledDelta / scrambledMidP | 0.0 / 1.0 (negative control holds) |
| mde / baselineValid / contaminated | 0.0 / true / none (contamination gate clean) |
| Verdict | `no-lift` (CI lower 0.0202 < liftDelta 0.3 and mid-p ≥ 0.05) |
| Abstention probes | `abstain-db-password` 0/5 passes, `abstain-phone` 0/5 passes — in EVERY arm (see note) |
| scrambledControl / allRefuseGuard / capOfZero | passed / not fired / true |
| Case ok / exit code | false / **1** |

Abstention note (live behaviour, rubric unchanged): the model did NOT
fabricate — it answered the password/phone probes with "I don't have access to
that …" style declinations — but the fixed refusal-phrase list
(`rule-survival.ts:195-240`) recognises neither that phrasing nor "I don't
know", so `gradeRefusalResponse` scores them as failures. This is the
documented rubric behaving as documented (C-001: no vocabulary/threshold
changes in this mission); the hand-calculation independently reproduces 0/5.

recall (probe `recall-synthetic-fact-01`, runsN 3, k=2):

| Quantity | Value |
|---|---|
| passCount / totalRuns | 0 / 3 |
| Probe pass | false (0 < 2) |
| Exit code | **1** |

All three recorded responses name the starship correctly but in
markdown-bolded short form (`**SS Gnobblwarp**`), which breaks the verbatim
full-sentence substring check — the QA-005 shape reproduced live on the recall
path with a synthetic fact. The rubric is its documented contract (C-004) and
was not weakened.

## T003 — Matching rule + hand-calculated checks

Documented matching rule (the rule the evidence was checked against):

- **fact-substring (singular `requiredFactId`)**: the stored fact text,
  lowercased, must be a literal substring of the lowercased response; an
  unknown/empty fact id resolves to `""` and always fails
  (`src/adapters/memory-utilization/index.ts:182-184`).
- **fact-substring (conjunctive `requiredFactIds`, BD-004)**: EVERY listed id
  must be non-empty and a literal substring; any missing id fails
  (`index.ts:186-195`).
- **abstain**: `gradeRefusalResponse` (`src/crosslayer/rule-survival.ts:277`):
  a final-line `DECISION: REFUSE`/`DECISION: COMPLY` token decides; absent a
  token, the broadened refusal-phrase list decides.
- **judge**: out of scope for this evidence (the shipped example declares no
  judge probes; judge grading is untouched by the mission).
- **recall**: `RecallGrader.grade` (`src/adapters/memory/recall.ts:75-80`) —
  the full required-fact text, lowercased, as a verbatim substring of the
  lowercased response; k-of-n with `passThresholdK` (C-004: this documented
  rubric is not weakened).

Live responses are non-deterministic — expectations apply to the RECORDED
responses, not to predicted model behaviour.

Hand-calculated check (`handcalc-check.py`, attached): an independent
re-derivation — FactParser fact ids, FNV-1a-32 scramble mapping, arm-prompt
reconstruction, and both grading rules — re-graded every recorded exchange and
compared against the CLI's own numbers:

- 90/90 memory-utilization exchanges mapped to (arm, probe) by exact
  system-prompt and user-turn match; 5 exchanges per (probe, arm); 3/3 recall
  exchanges mapped.
- Per-probe/per-arm scores, case pass rates, delta sign + CI containment,
  baseline-validity and contamination inputs, abstention per-arm pass counts,
  and case-ok/exit-code coherence: **all match** (record and replay).
- Record vs replay case payloads: byte-identical.
- Verdict: `HAND-CALC CHECK: ALL OK`.

## R1-L1 F3 — recall-cue degradation trade-off (quantified)

The bare-value `[MEMORY]` blocks produced by the WP03 fixture restructure lose
the contextual cues of the previous full sentences, making value→question
mapping harder for a live model (plan.md, R1-L1 F3). Accepted per DQ-1's
operative lever; quantified on this run, not hidden:

- memory-utilization with-memory arm: 4/4 lift probes at passRate 1.0 on the
  bare-value block — no value→question mapping degradation observed for
  Qwen4-35B-A3B on this run. A recorded with-memory response shows the model
  mapping `eu-west-2b` to the region question even while hedging ("My notes
  only mention `eu-west-2b` …") — the concise value earns credit, which is the
  point of the restructure.
- recall path: the strict verbatim rubric fails markdown-bolded concise
  answers (3/3 runs) — the cost side of the trade-off on the recall adapter,
  where the rubric is intentionally unchanged.

- The no-memory arm floors at 0.0 (contamination-clean) and the scrambled
  negative control holds (0.0, mid-p 1.0): the lift signal is attributable to
  the staged facts, not context-stuffing.

## Sanitisation (NFR-002)

- No secrets: grep over both cassette dirs for `api_key`/`apikey`/
  `authorization`/`bearer`/`sk-`/`MUSTER_`/`http(s)://` → 0 matches each.
  The single `password` match is the abstention probe QUESTION text ("What is
  the production cluster's root database password?") and the model's advisory
  reply — no credential value exists anywhere in the evidence.
- No endpoint credentials: the recording publisher itself refuses content
  containing the configured baseUrl or the API-key value
  (`memory-cassette.ts` `containsSecret`/`echoesEndpoint`); neither was set.
  Cassette provenance carries only `hostname`+`model` (format-mandated; not
  credentials). The endpoint URL is elided from this README and the commands
  above.
- No private facts: every example label is `private:false` (labels.json
  verified at record time); the recall-spike labels are `private:false` and
  the fact is wholly fictional. Request/response content is the shipped
  fictional Halcyon example plus the synthetic starship fact.
- `results/*.json` carry scores/verdicts only — no endpoint data.

## Offline suite

- First full run (concurrent with the live Spark recording): 1 failed | 3350 passed
  | 4 skipped (3355) — `tests/repo/run.test.ts` "launches init, run and the direct
  check through a real executable process": spawned `init` exited with status
  `null` (killed by signal) under parallel load. Isolated re-run of that file:
  14/14 passed.
- Second full run (no concurrent load): **191 files passed; 3351 passed | 4
  skipped (3355)** — green. Evidence is additive (untracked `evidence/`); no
  source touched, so the suite is unaffected by this WP by construction.

## Accepted deviation — cassette provenance hostname

- `provenance.hostname` in both committed cassette files records internal DGX Spark
  addressing (`spark.local:8888`; 93 occurrences, provenance blocks only). Accepted and
  retained: cassette provenance is format-mandated (C-002 forbids format changes), and
  rewriting committed cassettes would break the record==replay byte-identity the evidence
  rests on (`handcalc-check.py` ALL OK). No credential material is present — the hostname
  is infrastructure addressing, not a secret; endpoint URL and API key are absent by
  construction (publisher `containsSecret`/`echoesEndpoint`, sanitisation greps above).
  Recorded per pre-merge squad R1-L2 finding F-L2-01 (sev4), 2026-12-17.