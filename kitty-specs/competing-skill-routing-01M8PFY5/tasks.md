---
mission: competing-skill-routing-01M8PFY5
model: gpt-6.2-astra
---
# Tasks · Competing skill routing

## WP01 — Validate the comparison manifest

**Dependencies**: none
**Requirement refs**: FR-001, FR-002, FR-005, C-001, SC-001, SC-004
**Model**: node-norris / gpt-6.2-sol; independent reviewer reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP01-manifest.md)

- [x] T001 Pin manifest preflight.
- [x] T002 Load candidates with shared rules.
- [x] T003 Expose stable request inputs.

## WP02 — Classify tool replies and transport failures

**Dependencies**: none
**Requirement refs**: FR-002, FR-003, C-001, NFR-001, SC-003, SC-005
**Model**: node-norris / gpt-6.2-astra; independent reviewer reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP02-outcomes.md)

- [x] T004 Reproduce transport-stage loss.
- [x] T005 Expose additive typed transport failures.
- [x] T006 Classify selection data.

## WP03 — Deliver the comparison command and versioned evidence

**Dependencies**: WP01, WP02
**Requirement refs**: FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, NFR-001, NFR-002, C-001, C-002, SC-001, SC-002, SC-003, SC-004, SC-005
**Model**: node-norris / gpt-6.2-astra; independent reviewer reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP03-compare-cli.md)

- [x] T007 Exercise the public command red first.
- [x] T008 Collect and grade attempts.
- [x] T009 Render public evidence and human output.
- [x] T010 Ship the worked example and rubric.
- [x] T011 Verify packaged and legacy paths.

## Shared-file protocol

| Owner | Editor | Allowed edit |
|---|---|---|
| WP01 | WP01 | Extract narrow reusable name/description validation in validate.ts. Preserve legacy composite checks. |
| WP02 | WP02 | Change generic tool transport internally and add typed comparison access; preserve legacy path in client.ts. |
| WP03 | WP03 | Register comparison only in the skills CLI section of index.ts; README links the versioned comparison contract. Preserve other missions’ command changes. |
| Each WP | Assigned implementer | All other edits constrained to exact owned_files in its prompt. Report new file needs before editing. |

## Hand-back points

Agents hand red/green proof, file inventory, any scope changes and independent-review evidence to the orchestrator. Orchestrator performs scope and staged key checks including private home paths, personal emails and private keys before each commit and integration. Agents never check out, commit, merge, rebase, push, write GitHub or transition state. Reviewer rejection returns to the same implementer.

## Implement-phase orchestration rules

Materialize lanes from finalized lanes.json; integrate coordination into each lane and WP01 plus WP02 into WP03 before its implementation. Merge WP01, WP02, WP03 in that order. Use the heavy wrapper once per heavy build/test, one at a time. Regenerate generated state from authoritative events using Spec Kitty instead of text-merging it. Fold linear history to one planning commit then one green commit per WP. Run integrated pre-merge squad, key check and final regressions. Orchestrator owns status, pushes, PRs and existing authorization boundaries. No branch deletion without specific approval.

## Operator steps and rulings

No new settings, secrets or runner configuration. Live endpoint use is opt-in. Normal PR review/landing follows the operator’s authorization. M22 consumes the documented versioned JSON. The spec and plan R6 rulings apply; no new operator decision is required.

## Lane claim and review record

Use the configured project toolchain in the mission clone. The orchestrator invokes spec-kitty agent action implement WP01 --mission competing-skill-routing-01M8PFY5 --agent codex, substituting the actual WP ID. Use the returned prompt and lane directory, cross-check lane membership against lanes.json, and load agent_profile from that WP prompt. Integrate dependency lanes as required before assigning the implementation workspace. The orchestrator appends handed-back evidence to the main-checkout WP Activity Log before review. During cross-mission integration reconcile both index.ts and README.md by context and exercise skills compare plus resolve --explain when both are present.
