---
mission: skill-description-comparison-01M8PKP0
model: gpt-6.2-astra
---
# Tasks · Skill description comparison

## WP01 — Validate native routing evidence

**Dependencies**: none
**Requirement refs**: FR-002, FR-003, FR-004, NFR-001, C-001, SC-002, SC-003, SC-004
**Model**: node-norris / gpt-6.2-astra. Independent review by reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP01-evidence.md)

- [x] T001 Probe and pin native v1.
- [x] T002 Validate identities, controls and references.
- [x] T003 Reconstruct native echoes.

## WP02 — Compare observations and aggregate by split

**Dependencies**: WP01
**Requirement refs**: FR-003, FR-004, FR-005, FR-006, NFR-002, SC-001, SC-002, SC-003
**Model**: node-norris / gpt-6.2-astra. Independent review by reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP02-comparison.md)

- [x] T004 Pin symmetric join and controls.
- [x] T005 Compute row distributions and deltas.
- [x] T006 Aggregate scheduled evidence per split.

## WP03 — Expose the offline skills diff command

**Dependencies**: WP02
**Requirement refs**: FR-002, FR-003, FR-004, FR-005, FR-006, C-001, NFR-001, NFR-002, SC-001, SC-002, SC-003, SC-004
**Model**: node-norris / gpt-6.2-astra. Independent review by reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP03-cli.md)

- [x] T007 Pin public CLI and errors.
- [x] T008 Render machine and terminal output.
- [x] T009 Prove CLI isolation and presentation.

## WP04 — Ship and verify the package-direction walkthrough

**Dependencies**: WP03
**Requirement refs**: FR-001, FR-005, FR-006, FR-007, NFR-002, C-001, SC-001, SC-004, SC-005
**Model**: node-norris / gpt-6.2-astra. Independent review by reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP04-walkthrough.md)

- [x] T010 Pin saved-fixture arithmetic.
- [x] T011 Verify capture chronology and payloads.
- [x] T012 Document and package the walkthrough.
- [x] T013 Verify outside the checkout.

## Shared-file protocol

| Owner | Editor | Allowed edit |
| --- | --- | --- |
| WP03 | WP03 | Add the skills diff registration only to src/cli/index.ts. Reconcile #141 by context and preserve existing native collection. |
| WP04 | WP04 | Add the new command to README.md, docs/rubric/skills-compare.md and site/src/content/docs/reference/cli.md. Preserve adjacent commands. |
| Each WP | Assigned implementer | Other edits are limited to exact owned_files in its prompt. Hand new ownership needs to orchestrator. |

## Hand-back points

Implementers hand evidence to orchestrator before commit, push, PR, labeling or approval. Review rejection returns to the same implementer. Orchestrator records evidence on main-checkout WP logs, checks ownership and staged contents for credentials, private paths, emails and private keys, then handles commits, review transitions and integration.

## Implement-phase orchestration rules

Claim via spec-kitty agent action implement WP01 --mission skill-description-comparison-01M8PKP0 --agent codex (substitute each WP). Materialize assigned lanes from finalized lanes.json, integrating each predecessor first. Sequence WP01 → WP02 → WP03 → WP04. Serialize heavy builds/tests. Regenerate derived state from authoritative Spec Kitty events. Fold to one planning commit and one green commit per WP. Run independent pre-merge squad and final integrated regressions. Orchestrator owns Git and GitHub writes.

## Operator steps

No required settings, credentials or runner change. Live BYOM is opt-in. Normal release monitoring follows the authorized squash merge. No pending editorial decision blocks delivery.

## TD-1 · Landing authorization

The operator authorized the orchestrator to squash-merge this mission after the independent Ocelle landing review approves and CI is green. [Decision record](decisions/DM-01M8PMGAJ1DRVA0D867TK64EQY.md)
