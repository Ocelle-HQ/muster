---
model: task:high
---

# Tasks
Four reviewable WPs from the plan's Implementation Concern map (IC-01..IC-06; IC-04 rides with
IC-03 per the D-05 rider, IC-05's churn rides its behavior WPs). The Phase 0 probe pair runs as
an **orchestrator pre-step** before the first lane dispatch (its stop conditions escalate to the
operator, not to an implementer). Disjoint `owned_files` per WP; the two multi-editor files are
`src/cli/index.ts` and `tests/cassette/crosslayer.test.ts`, split by region (table below) and
strictly ordered (WP02 merges before WP03 edits them).

| WP | Steps | Owner | Model |
| --- | --- | --- | --- |
| [WP01](tasks/WP01-cassette-publication-helper.md) | T001–T002, publication-policy helper module: `assertCassetteTargets` + shared `--force` constant + discipline line + `fileName`/`indexName` canonical | node-norris | task:low |
| [WP02](tasks/WP02-crosslayer-credential-policy.md) | T003–T007, crosslayer credential policy: three guards drop in lockstep, keyless record + record-mode-gated warn | node-norris | task:high |
| [WP03](tasks/WP03-refuse-or-force-wiring.md) | T008–T012, refuse-or-force wiring on all four recording paths + `ExecutionError` wrapping + WP03's share of test churn (IC-05 minus WP02's crosslayer flip) | node-norris | task:high |
| [WP04](tasks/WP04-recording-policy-docs.md) | T013–T014, user-facing docs rewritten to the refusal + `--force` policy (IC-06) | node-norris | task:low |

## Orchestrator pre-step — Phase 0 probes (plan P1/P2)

Run by the orchestrator in the coordination worktree (scratch checkouts under `/tmp`, uniquely
named `m44-pre-*`) **before any lane dispatch**; evidence recorded in `research.md`
§ "Phase 0 probes":

- **P1 (gate order, gates WP01+WP03)**: scratch checkout; spike `assertCassetteTargets` +
  the gate at the **top** of `recordTargets` (after `inspectDirectory` `:185`, before the
  folding/aliasing checks `:187-200` and the `:201` early return — R5-1); run
  `tests/cassette/skills.test.ts` (pin `:272` green) and `tests/cassette/memory.test.ts`; confirm
  the memory-family hard breaks appear as listed and the `:272` pin stays green; remaining
  inventories are mechanism-derived. **Stop condition:** a plain Error cannot
  propagate through the `filesystemOperation`/constructor rewrites → re-open the D-03 API shape
  with the operator (multiple choice) before WP01/WP03 dispatch.
- **P2 (keyless record, gates WP02's mechanism)**: scratch checkout; spike the guard drop; run the
  crosslayer recording tests under the env-scrubbed harness; confirm exit 0 + the warning lands in
  captured stderr via the io callback. **Stop condition:** warning invisible to the harness →
  re-open F-05 channel choice (io-callback threading is the only capturable channel) before WP02
  dispatch.

## Shared-file protocol and hand-back

| File | Owner WP | Editor WP | Allowed edit |
| --- | --- | --- | --- |
| `src/cli/index.ts` ctor region `:1601` | WP02 | — | `new CrossLayerCassette` call only: warn-thread param (`io.errLine`, record-mode gated) |
| `src/cli/index.ts` regions `:741-751`, `:887-889`, `:1046`, `:1396-1399`, `:2941-2955`, `doBehaveRun` pre-flight | WP03 | — | validator discipline line, `--force` flags, uncapped pre-flight, bare-site wraps |
| `tests/cassette/crosslayer.test.ts` `:85-96` + the keyless-warning it block (wherever placed — content-keyed per the drift note) | WP02 | — | contract flip (`:88`) + keyless-warning test; `:93` stays untouched by WP02 (refusal does not exist yet) |
| `tests/cassette/crosslayer.test.ts` `:93-94`, `:131-132` | WP03 | — | refusal flip (split: `:93` refusal-without-`--force` + threaded-`--force` re-record, keeping the `:94` `coordinates` assertion green) + `--force` threading (only after WP02 merged) |
| everything else each WP lists | same WP | — | per `owned_files` |

Line anchors in this table are pre-WP02 line numbers — WP02's T003/T005 edits shift them; locate
regions by content/it-block name after the WP02 merge. Region enforcement is reviewer-level:
`scopecheck.py` is file-level only (no mechanical region support); the reviewer brief diffs the
two shared files against this table — any edit outside the declared region = reject. Strict
WP02-before-WP03 ordering remains the clobbering guard.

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
| WP01 | Sonnet (well-specified) | task:low | exact pinned API + one constant + exact discipline-line text |
| WP02 | Opus (reasoning-heavy) | task:high | lockstep guard drop + `apiKey` thread removal through the dispatch chain + warn threading |
| WP03 | Opus (largest surface) | task:high | four recording paths + dead-code deletion + 10-file churn inventory |
| WP04 | Sonnet (byte-exactness) | task:low | four doc surfaces, exact sentences paired with the refusal message (F-07) |
| all reviews | Opus | task:high (reviewer seat) | every WP gets an independent reviewer that re-runs the proofs |

## Implement-phase orchestration rules

- **Merge order / lanes:** pre-step probes first. Then WP01 ∥ WP02 (independent lanes — the
  credential policy consumes no helper). WP03 after WP01+WP02 (consumes the helper; the
  `crosslayer.test.ts` region merges after WP02's). WP04 last (wording alignment). `claim.sh`
  merges transitive dependency lanes. Each WP is one lane; heavy runs serialise through the flock.
- **Key check at merge:** `scopecheck.py` refuses any staged path outside the WP's `owned_files`
  (plus recorded allowances); `keycheck.sh` rejects `/home/<user>` paths, personal emails and
  private-key material in the staged diff.
- **Byte-unchanged surface:** `src/core/cassette/` must not appear in any WP's diff (NFR-001) —
  reject at scope check. Credential source unchanged (NFR-003): the warning names the unset env
  var, never its value; the repo's secret-shape test stays green.
- **Regenerate-not-merge:** no generated files in this mission; if spec-kitty derived views need
  rebuilding, `spec-kitty materialize`.
- **History fold:** one planning commit first, then one commit per WP; orchestrator-only commits
  (allowance edits) fold into the WP they belong to. The rebuilt tree must be byte-identical
  (`git diff <old> <new>` empty). Keep a local backup ref of the pre-fold head. Force-push of the
  folded branch needs the operator's go-ahead (ocelle-implement SKILL.md / ground rules) unless
  already authorized.
- **Red-first throughout:** WP02's contract flip + warning test and WP03's refusal tests show
  failing for the right reason first; WP01 is a pure new module (build-green only — no behavior
  change until WP03 wires it); WP04 is docs-only.
- **One logical change per commit:** credential policy (WP02) and overwrite policy (WP03) are
  separate commits; contract-test updates ride their behavior commit and the PR records the
  contract change (FR-002).
- **Issue-matrix gate:** fill `issue-matrix.md` verdicts before the first WP `approved`
  transition — #212 is `in-mission` until merge, then `fixed`.

## Operator steps

None required for this mission's PR (no secrets/settings/approvals). Documented **post-merge follow-ups** (not WPs — the accept
gate needs every WP done; these can only happen after the squash merge):

- When M43 #211 starts: its WP1 throw site `memory-cassette.ts:56` is hunk-adjacent to this
  mission's `optionalFile` edit (`:48-57`) in the same function — coordination note (R2-14).
- #154 WP3 sweeps guides later (coordination note only).

## WP01 — publication-policy helper (IC-02)

Dependencies: none (P1 pre-step gates WP01+WP03). [Work package](tasks/WP01-cassette-publication-helper.md)

- [ ] T001 Create `src/cli/cassette-publication.ts` per IC-02/D-03: `assertCassetteTargets(directory, names, force)` (plain `Error` containing "already exists"), the single `--force` description constant, the discipline-line constant, `fileName`/`indexName` canonical definitions.
- [ ] T002 `pnpm typecheck && pnpm test` green (module unwired — suite unchanged); record.

## WP02 — crosslayer credential policy (IC-01)

Dependencies: none (P2 pre-step gates the mechanism). [Work package](tasks/WP02-crosslayer-credential-policy.md)

- [ ] T003 Red-first: `crosslayer.test.ts:85-96` contract flip (factory stays `forbidden`, exit stays 2 — only the `:88` forbidden assertion inverts) + keyless-warning test (R2-04), recording into a fresh target directory (or a separate `it` block — fresh root per beforeEach, churn-free).
- [ ] T004 Three guards drop in lockstep + endpoint-only wording + `resolveApiKey` thread deletion (F-08).
- [ ] T005 Warn-callback threading (ctor param, `io.errLine` at `index.ts:1601`), gated to record mode.
- [ ] T006 `rule-survival.test.ts:833-861` deliberate update (BD-003).
- [ ] T007 Full gate green; `crosslayer.test.ts:85` `!config` pin survives; record.

## WP03 — refuse-or-force wiring + wrapping + churn (IC-03/IC-04/IC-05)

Dependencies: WP01, WP02. [Work package](tasks/WP03-refuse-or-force-wiring.md)

- [ ] T008 Red-first refusal tests (memory family + uncapped behave; offline, NFR-004).
- [ ] T009 Helper wiring: gate at top of `recordTargets`, `checkTargets` → helper, dead ownership block deleted, validator discipline line, `--force` on all three surfaces, `--help` containment assertions.
- [ ] T010 Uncapped-behave pre-flight (`doBehaveRun`, `ExecutionError("behave run: …")`) + `ExecutionError` wraps at the three bare sites. Gated to record mode (BD-005: fires on the record path only, never under `--replay` — the target exists by definition on replay).
- [ ] T011 Test churn per IC-05: hard breaks, `--force` threading (incl. capped-record per-invoke; WP02-added crosslayer record sites), survivors untouched.
- [ ] T012 Full gate green; record before/after.

## WP04 — user-facing docs (IC-06)

Dependencies: WP03 (message wording). [Work package](tasks/WP04-recording-policy-docs.md)

- [ ] T013 Four doc surfaces rewritten per F-07 pairing (refusal message written together with the doc sentences).
- [ ] T014 Full gate green; record.