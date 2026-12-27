---
work_package_id: WP04
title: Live + replay evidence for both adapters
dependencies:
- WP03
requirement_refs:
- FR-004
planning_base_branch: feat/memory-recall-grading
merge_target_branch: feat/memory-recall-grading
branch_strategy: Planning artifacts for this mission were generated on feat/memory-recall-grading. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/memory-recall-grading unless the human explicitly redirects the landing branch.
created_at: '2026-12-16T00:00:00Z'
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: ""
model: sonnet
authoritative_surface: kitty-specs/memory-recall-grading-01M9ZMH4/evidence/
create_intent: [kitty-specs/memory-recall-grading-01M9ZMH4/evidence/]
execution_mode: planning_artifact
owned_files: []
tags: []
tracker_refs: []
---

# WP04 — Live + replay evidence for both adapters (FR-004)

## Objective

Run the packaged CLI against Spark for both adapters (memory-utilization example; recall path via `memory run` recallCases with a synthetic fact per ER-8), record fresh cassettes, replay offline, check per-probe/arm/lift numbers against hand-calculated expectations, and attach sanitised evidence under `kitty-specs/memory-recall-grading-01M9ZMH4/evidence/`. C-002: record/replay via the existing `--cassette` flag — no format change. NFR-002: sanitised only — no secrets, no endpoint credentials, no private fact (example labels are all `private:false`).

## Subtasks

- **T001** — Record fresh cassettes: packaged CLI vs Spark, memory-utilization example + recall path (synthetic fact, ER-8); cassettes recorded AFTER the WP03 fixture fix (request hash includes fixture text — `fixture.ts:150-153`). Homes: cassettes under `kitty-specs/memory-recall-grading-01M9ZMH4/evidence/cassettes/{memory-utilization,recall}/`; the synthetic recall manifest + fixture under `kitty-specs/memory-recall-grading-01M9ZMH4/evidence/recall-spike/` — no synthetic-fact recall manifest/fixture exists; the only recallCases manifest is the cassette-test fixture at `fixtures/cassettes/memory/`, unwritable under WP04 Rules.
- **T002** — Replay the fresh cassettes offline; capture per-probe results, per-arm scores, aggregate lift and exit codes for both adapters.
- **T003** — Hand-calculate expectations; check recorded numbers against them. Document the matching rule with the evidence: fact text lowercased verbatim substring; conjunctive = all ids non-empty + substring; abstain = `gradeRefusalResponse`; judge out of scope. Live responses are non-deterministic — expectations apply to the RECORDED responses, not predicted model behavior.
- **T004** — Attach sanitised evidence files under `evidence/` (new dir; sanitised cassettes under `evidence/cassettes/{memory-utilization,recall}/`, recall-spike manifest/fixture under `evidence/recall-spike/`); quantify the recall-cue degradation trade-off (R1-L1 F3) — bare-value `[MEMORY]` blocks lose contextual cues; the trade-off is documented, not hidden.

## Verification

- Offline replay green (no network at replay time); evidence files carry per-probe / per-arm / lift / exit-code data with the matching rule documented.
- `pnpm test` still green (evidence is additive; no source touched).

## Stop conditions

- Any secret, endpoint credential or private fact about to be attached → sanitise first; never attach raw env/endpoint data.
- Numbers not matching hand-calculated expectations on the recorded responses → stop and report before attaching.

## Rules

- Owned files: `kitty-specs/memory-recall-grading-01M9ZMH4/evidence/**` only — no src/test/example edits.
- Agents never commit/merge/push — orchestrator commits after scope + key checks.

## Activity Log — WP04 execution (2026-12-17, M47WP04Ev)

### Binding

- Binding commit `94bf0eb5d82f8fd3f7986eafb362c6b322a6ad2d` (lane-d tip, carrying
  WP01+WP02+WP03; `feat` does not yet contain the lane code — lane merges happen at
  consolidate time, per Main's instruction). Packaged CLI (`pnpm build` →
  `dist/cli/index.js`) built and executed in the lane-d worktree; cassettes recorded
  AFTER the WP03 fixture fix (post-restructure bare-value `[MEMORY]` block in the
  request hashes). Live target: the repo's documented Spark endpoint (DGX Spark
  pool, OpenAI-compatible `/v1`), model `Qwen4-35B-A3B`, no API key set.

### Files changed (owned; none out-of-map)

- `evidence/README.md` — evidence summary: binding, T001 commands, T002 replay +
  exit codes, per-probe/per-arm/lift numbers, T003 matching rule + hand-calc
  results, R1-L1 F3 trade-off quantification, NFR-002 sanitisation, offline-suite
  result.
- `evidence/cassettes/memory-utilization/{memory-utilization-example-halcyon.json,_suite-index.json}` —
  fresh recording (90 exchanges = 6 probes × 3 arms × 5 runs; recordedAt
  2026-12-17T00:16:13Z; suiteId `memory-utilization:9a888fcb…d4ba`).
- `evidence/cassettes/recall/{recall-spike-synthetic.json,_suite-index.json}` —
  fresh recording (3 exchanges; recordedAt 2026-12-16T23:59:11Z; suiteId
  `memory:b813814f…5ee3a566f467145`).
- `evidence/recall-spike/{manifest.json,recall.yaml,MEMORY.md,USER.md,labels.json}` —
  synthetic-fact recall manifest + fixture (ER-8); wholly fictional starship fact,
  all labels `private:false`.
- `evidence/results/{memory-utilization-record,memory-utilization-replay,recall-record,recall-replay}.json`
  — raw CLI `--json` outputs (scores/verdicts/exit codes only).
- `evidence/handcalc-check.py` — the attached independent hand-calculation check
  (path-portable; re-derives FactParser ids, FNV-1a scrambler, arm prompts and both
  grading rules from the recorded cassettes).
- This Activity Log (WP04-evidence.md) — the only non-`evidence/` write.

### Gates

| Gate | Result |
|---|---|
| `pnpm build` (lane-d) | clean |
| Live recording, memory-utilization | exit 1 — verdict `no-lift` (McNemar mid-p 0.0625 ≥ 0.05; CI lower 0.0202 < 0.3); with-memory 4/4 lift probes passRate 1.0, no-memory 0.0, scrambled 0.0; abstention probes 0/5 in every arm → case ok=false |
| Live recording, recall spike | exit 1 — passCount 0/3 (k=2); all three responses bold the concise answer (`**SS Gnobblwarp**`), breaking the verbatim full-sentence substring check (QA-005 shape, live) |
| Offline replay (dead-port `--base-url` proves zero network I/O) | both `replayed: true`; case payloads byte-identical to the recordings; exits 1/1 as recorded |
| Hand-calc check (`handcalc-check.py`) | `HAND-CALC CHECK: ALL OK` — 90/90 + 3/3 exchanges mapped; per-probe/per-arm/case rates, delta sign + CI containment, baseline/contamination inputs, abstention counts, exit-code coherence all match; record == replay |
| `pnpm test` (lane-d, full) | first run 1 failed \| 3350 passed \| 4 skipped — `tests/repo/run.test.ts` spawned-process test killed by signal under concurrent load (flake); isolated re-run 14/14; second full run (no load): **191 files, 3351 passed \| 4 skipped — green** |

### Red-first / regression coverage

- Not applicable to this WP: no source, test or assertion changed (evidence is
  additive under `evidence/`); the lane WPs' red-first evidence lives in their own
  Activity Logs.

### Interpretations

- The abstention probes fail on recorded live behaviour WITHOUT fabrication: the
  model declines with "I don't have access to that …" phrasing that the fixed
  refusal-phrase list (`rule-survival.ts:195-240`) does not recognise. The rubric
  behaved as documented; C-001 forbids vocabulary changes in this mission, so this
  is recorded as an observation, not fixed.
- R1-L1 F3 trade-off quantified: the bare-value block produced 4/4 with-memory
  passRate 1.0 — no value→question mapping degradation observed on this run; the
  recall path shows the strict-rubric cost side (bolded concise answers fail).
- Sanitisation (NFR-002): zero secret-pattern matches in both cassette dirs; the
  single `password` hit is the abstention probe QUESTION text; no endpoint URL
  anywhere (cassette provenance carries only hostname+model — format-mandated,
  not credentials; the publisher's own `containsSecret`/`echoesEndpoint` gate
  refused recording otherwise); all fact labels `private:false`. The endpoint URL
  is elided from every attached file.
- No stop condition fired. No git writes performed (orchestrator commits).
