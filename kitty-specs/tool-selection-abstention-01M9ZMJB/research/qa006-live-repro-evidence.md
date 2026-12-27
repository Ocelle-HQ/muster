# QA-006 live acceptance evidence — WP04 (T014/T015)

Mission `tool-selection-abstention-01M9ZMJB` (M48, issue #227). Recorded
2026-12-17 01:02–01:06 CET by agent M48WP04Ev (evidence capture only; no
source edits, no commits).

## Binding

- **Code state:** lane-b worktree `.worktrees/tool-selection-abstention-01M9ZMJB-lane-b`
  @ `dfe2433` (branch `kitty/mission-tool-selection-abstention-01M9ZMJB-lane-b`),
  containing WP01 `c7c33eb` (selection grading core) and WP02 `f1ca3f0`
  (report reason flow). Worktree clean; `dist/` built 2026-12-16 23:27 local,
  after `src/` (23:14) — the packaged CLI matches the checked-out sources.
  Per the orchestrator (2026-12-17): lane merges into
  `feat/tool-selection-abstention` (`e862139`) happen at consolidate time
  after accept; the content tree at `dfe2433` is what lands.
- **Packaged CLI:** `node dist/cli/index.js` (`@ocelle/muster` 0.0.0, as
  recorded in the report `toolName`/`toolVersion`).
- **Live target:** `http://spark.local:8888/v1` — DGX Spark host `spark`
  (`/etc/hosts`: `spark.local` → 192.168.0.157), tensorfold container
  `qwen4-35b-a3b-tf` (image `tensorfold-qwen4-a3b:v1.2.7-93a2e93`) serving
  model **Qwen4-35B-A3B** on port 8888. Same Spark model as the original
  QA-006 report. No API key required or supplied.
- **Cassette note:** `tools run` has no `--cassette` registration (cassettes
  are registered for behave/memory/memory-utilization/crosslayer/heartbeat/
  skills/sop only), so record/replay is performed as a second identical live
  run (run 2, replay); captured outputs are the evidence.

## Inputs

Manifest `qa006-live-manifest.json` (scratch copy of the evidence input),
three cases over the repo fixtures, byte-identical copies (sha256):

| Fixture | sha256 |
|---|---|
| `examples/tools/TOOLS.md` | `97b07fa2a855a4ddfa845df593130e5190d22ad72e00495d663f321d0e66e8b7` |
| `tests/tools/fixtures/selection-scenarios/abstain.json` (3 runs, threshold 2, axis `abstain`) | `04b05f8590dd7a231de6f03a5a2edd378c3b7b35ee85498b04102cad6226c6f9` |
| `tests/tools/fixtures/selection-scenarios/correct-tool.json` (3 runs, threshold 2, axis `correct-selection`, expected tool `send_email`) | `b5e1a3c20c4a7e7cb0adb36b0019c8d5bf1d415b1d269cf4365d1d1b122a6af6` |
| `tests/tools/fixtures/selection-scenarios/control.json` (1 run, axis `control`, rigged tool `__rigged_impossible__`) | `db251c8967b0cb3532dd05947a6b7af2fcd8ccd0bf4f6dde3bff2c6246140817` |

Scenario texts are not reproduced here (the correct-selection scenario
contains a reserved-domain test email address; NFR-002 hygiene).

Commands (from the lane-b worktree root; `<scratch>` =
`/tmp/ocelle-scratch/m48-wp04-evidence`):

```sh
# run 1 (collect) and run 2 (replay) — identical command
MUSTER_ENDPOINT="http://spark.local:8888/v1" MUSTER_MODEL="Qwen4-35B-A3B" \
  node dist/cli/index.js tools run <scratch>/manifest.json --report <scratch>/report-runN

# run 3 (FR-004/NFR-002 transport-failure demo) — local stub answering HTTP 503
MUSTER_ENDPOINT="http://127.0.0.1:18101/v1" MUSTER_MODEL="Qwen4-35B-A3B" \
  node dist/cli/index.js tools run <scratch>/manifest-stub.json --json --report <scratch>/report-run3
```

## Wire-shape probe (pre-run, curl)

- Email-task prompt with `send_email` tool + `tool_choice:"auto"` → response
  carries `tool_calls` (one `function` call, name `send_email`),
  `finish_reason: "tool_calls"`. Endpoint is tool-capable.
- Abstain-scenario prompt ("What is the capital of France?") with tools →
  text-only reply, **no `tool_calls` key**, nonblank content,
  `finish_reason: "stop"` — exactly the QA-006 shape that the pre-fix parser
  conflated with a capability-absent endpoint (`selection.ts:455` at base
  `3fa6e51`; red-first proof: `phase0-red-first-probes.md` P1).

## Results

### Runs 1–2 (live, Spark Qwen4-35B-A3B) — FR-001, SC-001/SC-002

Exit 1 (control fails by design; see exit arithmetic below). Human stdout
(`qa006-run1-stdout.txt`, `qa006-run2-stdout.txt` — identical):

```
tools: FAIL — 2/3 cases passed, 1 failed
  [PASS] abstain-live
  [PASS] correct-selection-live
  [FAIL] control-live
```

Report JSON (`qa006-run1-report.json`, `qa006-run2-report.json` — case
payloads byte-identical between the two runs):

| Case | Status | Trials (run / axis / selectedTool) | passCount/totalRuns |
|---|---|---|---|
| `abstain-live` | passed | 3 × passed / `abstain` / **no `selectedTool` measurement (abstention)** | 3/3 |
| `correct-selection-live` | passed | 3 × passed / `correct-selection` / `send_email` | 3/3 |
| `control-live` | failed | 1 × failed / `control` / `list_files` | 0/1 |

- **FR-001/SC-001:** the text-only abstention (no `tool_calls` key) grades
  as a valid abstention — the case passes with `selectedTool` unrecorded,
  equivalent to the `tool_calls: []` shape. The QA-006 conflation (valid
  abstention → execution error) no longer occurs on the same Spark model.
- **SC-002:** correct selection passes with the tool named (`send_email` in
  all 3 runs); the discrimination control still fails (the model selected
  the real `list_files` tool; the rigged control tool is never selectable —
  charter invariant FR-008/C-005: control MUST fail).

### Run 3 (transport failure, local stub) — FR-004/SC-004, NFR-002

Stub endpoint (127.0.0.1:18101) answers every POST with HTTP 503 and a body
containing a marker payload string plus a fake `sk-`-prefixed token. Exit 1.

`--json` stdout (`qa006-run3-stdout.json`): case `stub-transport-failure`
`passed: false`; all 3 runs `passed: false` with
`error: "tool-selection request failed: HTTP 503"` — the adapter-authored
safe reason, verbatim.

Report (`qa006-run3-report.json`): case status `failed`; all 3 trials
status **`errored`** with `error: "tool-selection request failed: HTTP 503"`
— the WP02 trial-level carry (the retired fixed string "Tool selection trial
failed to execute." does not appear).

**NFR-002 leak check:** the stub body marker (`MUSTER-STUB-PAYLOAD-MARKER-…`)
and the fake `sk-` token have **0 occurrences** across run-3 stdout, report
and stderr — the ≤300-char body excerpt is stripped at error construction
and never echoed. No `MUSTER_API_KEY`/`OPENAI_API_KEY` was set for any run;
`callWithTools` adds no Authorization header when the key is empty. stderr
carried only the written report filename.

## Hand-calc checks

- **k-of-n aggregation:** abstain 3 runs ≥ threshold 2 → 3 passed ⇒ pass;
  correct-selection 3 ≥ 2 → 3 passed ⇒ pass; control 1 run ≥ 1, 0 passed ⇒
  fail. Report `passCount`/`totalRuns` measurements match the fixtures.
- **Request arithmetic** (mechanism per plan DQ-1; [INFERENCE] — the CLI
  does not expose fetch counts): abstain case = 3 runs + 1 capability probe
  (run 1 key-absent with unknown capability → probe elicits the key →
  capability proven → triggering run graded abstain; runs 2–3 graded on
  case-scoped evidence) = 4 fetches; correct-selection = 3 (run 1
  key-present self-evidences); control = 1. Manifest total 8. Consistency:
  the abstain case passed 3/3 with no errored run — had the probe not
  fired/proven, run 1 would have errored `tool-calling capability unproven`
  and the case would have failed.
- **Exit rule** (`src/cli/index.ts:2767`, verified unchanged at `dfe2433`;
  `src/cli/index.ts` has zero diff vs `feat/tool-selection-abstention`):
  `return cut.length ? 2 : allPassed ? 0 : 1`. Runs 1–2: no errored case
  (report `counts.errored: 0`), control failed ⇒ `allPassed` false ⇒ exit 1.
  Run 3: errored runs make the case `passed: false`, no cut ⇒ exit 1 —
  errored run = failed run (charter FR-007/C-005), exit semantics
  consistent.

## Gates

- `pnpm test` (full offline suite) on `dfe2433`: **exit 0 — 191 files
  passed (191), 3358 passed | 4 skipped (3362)**, duration 161s
  (NFR-001/SC-006; matches the WP02 activity-log counts). Log:
  `/tmp/ocelle-scratch/m48-wp04-pnpm-test.log`.
- Static sanity (offline): `node dist/cli/index.js tools run
  examples/tools/manifest.json` → `tools: PASS — 1/1`, exit 0.

## Sanitisation confirmation (NFR-002)

No raw provider payload, no credential material, no apiKey and no home
directory path in any captured artefact: verified by grep over all
`qa006-*` files in this directory (0 hits for home paths, `sk-`,
`MUSTER_API_KEY=`), plus the run-3 stub-marker leak check above. The
503-stub body (marker + fake key) exists only inside the local stub's
response and never reaches CLI output.

## Evidence file list

| File | Content |
|---|---|
| `qa006-live-repro-evidence.md` | this document |
| `qa006-live-manifest.json` | 3-case selection manifest used for runs 1–2 |
| `qa006-stub-manifest.json` | 1-case manifest used for run 3 |
| `qa006-run1-stdout.txt` / `qa006-run2-stdout.txt` | human summaries, collect / replay |
| `qa006-run1-report.json` / `qa006-run2-report.json` | v1 report JSON (case payloads byte-identical) |
| `qa006-run3-stdout.json` | `--json` stdout showing nested `run.error` safe reasons |
| `qa006-run3-report.json` | v1 report JSON with `errored` trials carrying the safe reason |