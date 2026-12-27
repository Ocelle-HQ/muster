# Work packages

| WP | Depends on | Owner and handback |
|---|---|---|
| WP01 | None | Candidate packaging, safe command execution, bounded report assertions and safe intermediate evidence. |
| WP02 | WP01 | QA result transformation, carrier verification and privilege-separated release admission. |

## Shared-file protocol

WP01 owns scripts/release-smoke.mjs and its child transport guard. WP02 consumes the published runner interface and owns the Release workflow, existing release guard, QA assets, carrier templates and new gate tests. Test-only simulated fetch remains outside the production child path. The native QA pack compatibility blocker has no executable WP; it needs refreshed independent adoption after an upstream fix. Documentation or generated mission stubs cannot satisfy it.

## Hand-back points

Use controlled scratch copies, exact-path ownership, pinned tools and red-first probes. Implementers hand source and logs to the orchestrator for independent review and Git operations. Keep statuses, lane lineage, generated state, job routing and phase transitions under orchestrator ownership. Implement WP01 then WP02; key check at merge, regenerate generated state, fold history by package. node-norris / gpt-6.2-astra implements and reviewer-renata / gpt-6.2-astra reviews. Actual endpoint enablement/credentials, official QA activation, release reactivation or production execution require separate authorized operator actions and are outside these WPs. No production settings, token inspection, model calls or publishing.

## Scope of current design

The source evidence seed is preparatory QA strategy and case definitions, independently used by the pinned tools. It has no native mission ID. After a successful compatible native creation, reuse the reviewed criteria in the real generated mission, keep both governed artifacts attributable, and verify the applied preset. Preserve the blocked SC-005 and keep the parent issue draft.

## WP01 — Verify the installed release candidate with bounded grading

Dependencies: none. [Work package](tasks/WP01-packaged-smoke.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.

## WP02 — Enforce same-candidate release smoke and retain measured QA evidence

Dependencies: WP01. [Work package](tasks/WP02-release-evidence.md)

- [x] T004 Complete the work defined in the linked prompt.
- [x] T005 Complete the work defined in the linked prompt.
- [x] T006 Complete the work defined in the linked prompt.
- [x] T007 Complete the work defined in the linked prompt.
