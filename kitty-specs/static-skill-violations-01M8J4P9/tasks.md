---
mission: static-skill-violations-01M8J4P9
model: gpt-6.2-sol
---
# Tasks — Check expected static skills violations

## WP01 — Grade expected static findings

One green code WP, one lane, no dependencies. The implementer is node-norris on gpt-6.2-sol. Independent review routes to reviewer-renata on gpt-6.2-astra. [WP01 prompt](tasks/WP01-grade-static-findings.md)

- [ ] T001 Reproduce the false pass and establish register baselines.
- [ ] T002 Implement same-finding grading and correct the CLI type and schema commentary.
- [ ] T003 Cover the full comparison and malformed-entry matrices through the CLI.
- [ ] T004 Verify offline outputs, repeatability, exits and mixed skip accounting.
- [ ] T005 Record RG-010 resolution and verify the green candidate.

| Requirements | Success criteria | Subtasks |
|---|---|---|
| FR-001, FR-002, FR-003, C-002 | SC-001, SC-002 | T001–T003 |
| FR-004, FR-005 | SC-001, SC-004 | T002–T004 |
| NFR-001, NFR-002, C-001 | SC-003, SC-004 | T003–T005 |

## Shared-file protocol

| Owner | Editor | Allowed edit |
|---|---|---|
| WP01 | WP01 implementer | T002 owns the CLI grader and schema commentary. T001, T003 and T004 share the existing CLI test file. T005 owns the RG-010 notes in both registers and necessary numeric line/range corrections in the canonical register where a moved CLI symbol breaks a checker, including RG-007, RG-010 and RG-011. Preserve historical wording and symbols. |
| Mission | Orchestrator | Integrate compatible upstream changes, refresh anchor lines, materialize lanes and manage mission state. The reviewer reports findings to the orchestrator. |

## Hand-back points

The orchestrator hands off the session toolchain location and activation instructions. Verify Node 22, pnpm 10.27.0 and the heavy wrapper in the lane shell. Report any necessary file outside the ownership list or correction beyond the permitted citation edits before editing or advancing the gate. At green hand-back give the orchestrator the baseline SHA, red evidence, exact changed files, gate results and register comparison. The orchestrator checks scope and keys, stages and commits, advances status and dispatches independent review. The reviewer hands back verified evidence or anchored fixes. The orchestrator owns authorized pushes, PRs, labels and approvals routing.

## Implement-phase orchestration rules

Materialize WP01 from finalized lanes.json and sync coordination into the lane. No dependency or parallel merge order is required. Use the existing heavy wrapper once per heavy command, sequentially. When upstream changes touch an owned file, the orchestrator integrates the upstream changes, refreshes baseline evidence and replays gates. Check scope and key confinement before commit and integration. Regenerate generated mission state from authoritative events. Exclude local scratch, dist and coverage outputs from the commit. Fold planning history and one green WP01 into the mission branch before the ordinary PR to main.

## Rulings and operator steps

Use the approved CTS subset contract and existing manifest schema. Both historical RG-010 entries receive an identical dated resolution note. The canonical register must pass. Run both canonical checker scripts and verify site register diagnostic parity with its known baseline. The additional site corpus checker comparison is optional. No operator settings, credentials or service provisioning are required. Existing PR approval and integration responsibilities apply.
