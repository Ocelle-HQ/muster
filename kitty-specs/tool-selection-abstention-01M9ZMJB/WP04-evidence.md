---
work_package_id: WP04
title: Live acceptance evidence — QA-006 repro with the packaged CLI on Spark Qwen4-35B-A3B
dependencies:
- WP01
- WP02
requirement_refs:
- FR-001
- FR-004
planning_base_branch: feat/tool-selection-abstention
merge_target_branch: feat/tool-selection-abstention
branch_strategy: Planning artifacts for this mission were generated on feat/tool-selection-abstention. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/tool-selection-abstention unless the human explicitly redirects the landing branch.
created_at: '2026-12-16T00:00:00Z'
subtasks:
- T014
- T015
history: []
agent_profile: ""
model: sonnet
authoritative_surface: kitty-specs/tool-selection-abstention-01M9ZMJB/research/
create_intent: []
execution_mode: code_change
owned_files: []
tags: []
tracker_refs: []
---

# WP04 — Live acceptance evidence (FR-001, FR-004 acceptance)

## Objective

Acceptance evidence for QA-006 (V5, issue #227): reproduce the fixed behavior with the packaged CLI against the same Spark model (Qwen4-35B-A3B) used in the original report. Sanitised evidence lands under `kitty-specs/tool-selection-abstention-01M9ZMJB/research/`. This is evidence capture only — never a CI dependency (C-003, NFR-001); no code edits.

## Subtasks

- **T014** — Run the packaged CLI on a tools manifest with selection scenarios against the Spark endpoint on the mission branch (post-WP01+WP02): text-only abstention grades as abstention (FR-001), a correct-selection case passes, and a failure case carries the safe reason in the report (FR-004, SC-004).
- **T015** — Record sanitised evidence (commands + redacted outputs) under `research/`: no raw provider payload, no credential material, no apiKey (NFR-002).

## Verification

Evidence files exist and show verdict, failure reason where applicable, and the selected tool/abstention; exit semantics consistent (errored run = failed run; exit rule `cli/index.ts:2767` unchanged).

## Stop conditions

- No source edits outside `research/`; no live dependency added to the offline suite.
- If the live run leaks any provider payload into captured output, stop and sanitise before recording.

## Rules

- Agents never commit, merge, or push; the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` (plus the frontmatter-listed `authoritative_surface` / `create_intent` surfaces).
- No network access in the offline suite.
- Any pin drift outside the named deliberate-update sets is a stop, not a re-pin.

## Activity Log — evidence capture (M48WP04Ev, 2026-12-17)

- **Files changed (owned surface `research/` per R-2, plus this WP file's log):** `research/qa006-live-repro-evidence.md` (new — the evidence document), `research/qa006-live-manifest.json`, `research/qa006-stub-manifest.json`, `research/qa006-run1-stdout.txt`, `research/qa006-run2-stdout.txt`, `research/qa006-run3-stdout.json`, `research/qa006-run1-report.json`, `research/qa006-run2-report.json`, `research/qa006-run3-report.json`. No source edits; no files outside `research/` except this log.
- **Binding:** lane-b worktree @ `dfe2433` (= WP01 `c7c33eb` + WP02 `f1ca3f0`; worktree clean; `dist/` built after `src/`). Orchestrator decision (Main, 2026-12-17): `feat/tool-selection-abstention` (`e862139`) does not yet carry the lane merges — they happen at consolidate time after accept — so evidence is bound to `dfe2433`, whose content tree is what lands. Live target: `http://spark.local:8888/v1` (DGX Spark host `spark`; tensorfold container `qwen4-35b-a3b-tf` serving **Qwen4-35B-A3B** — the same Spark model as QA-006). `tools run` has no `--cassette` registration, so replay = a second identical live run.
- **Gates / counts:** `pnpm test` on `dfe2433`: exit 0 — 191 files passed (191), 3358 passed | 4 skipped (3362), 161s. Live runs: run 1 (collect) exit 1 — `abstain-live` PASS 3/3 (text-only abstention graded as abstention, no `selectedTool` measurement; FR-001/SC-001 — the QA-006 conflation is gone), `correct-selection-live` PASS 3/3 (`selectedTool: send_email` ×3; SC-002), `control-live` FAIL 0/1 (`list_files` selected; rigged tool never selectable — charter FR-008/C-005); run 2 (replay) exit 1 — case payloads byte-identical to run 1; run 3 (local 503 stub) exit 1 — all 3 runs `error: "tool-selection request failed: HTTP 503"` in `--json` stdout and `errored` trials in the report (WP02 carry; retired fixed string absent); FR-004/SC-004. Exit rule `cli/index.ts:2767` verified unchanged (zero `src/cli/index.ts` diff vs the feat branch); errored run = failed run in runs 1–3.
- **Hand-calc checks:** k-of-n (3≥2 pass, 3≥2 pass, 0<1 fail — matches report `passCount`/`totalRuns`); request arithmetic 4+3+1=8 fetches [INFERENCE — CLI exposes no fetch count; the 3/3 no-error abstain pass is consistent only with the DQ-1 probe proving capability on run 1]; exit arithmetic per `cut.length ? 2 : allPassed ? 0 : 1` (no cuts; control/errored failure ⇒ 1).
- **Red-first / regression coverage:** N/A — evidence-capture-only WP (no checks or assertions added or changed; the red-first defect proof stands in `research/phase0-red-first-probes.md` P1/P2 from WP01).
- **Sanitisation (NFR-002):** no apiKey set for any run (no Authorization header); grep over all `qa006-*` artefacts: 0 hits for home paths / `sk-` / key env; the 503 stub's marker payload + fake token have 0 occurrences in run-3 stdout/report/stderr (excerpt stripped at error construction); scenario texts (one contains a reserved-domain test email) are not reproduced — fixtures referenced by sha256.
- **Interpretations:** the control case's `list_files` selection shows the model answers the control scenario correctly while the rigged tool remains unselectable — the discrimination control fails exactly as the charter requires. Runs 1–2 byte-identical case payloads give replay determinism at the verdict level (live sampling still varies per run; verdicts stable across all graded runs).
- **Blockers:** none. One coordination fact recorded above (lane merges pending at consolidate time) — no rebind needed per Main.