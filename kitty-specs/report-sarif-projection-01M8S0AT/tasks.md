# SARIF projection work packages

| WP | Needs | Scope | Routing |
|---|---|---|---|
| WP01 | — | Publish viability, behavioral exclusion and lossiness contract | node-norris / GPT-6.2 Sol |
| WP02 | WP01 | Pure SARIF emitter, projection identity and controls | node-norris / GPT-6.2 Sol |
| WP03 | WP02 | Local CLI, offline official validator, goldens and release note | node-norris / GPT-6.2 Sol |

## Shared-file protocol

WP01 owns docs/guides/report-sarif.md. WP02 owns the new projection and core barrel. WP03 owns CLI writer/options/merge, package metadata for test-only dependency, deterministic fixture generator and generated SARIF files. Keep CLI edits in report modules. Other branches own their CLI integrations independently. Rebase and reconcile by preserving both behavior sets. No shared fixture JSON edits or report schema changes.

## Hand-back points and implement-phase orchestration

Every WP supplies scoped diff, red/green discrimination evidence and exact revision to independent Renata/Astra review before its dependent work. The orchestrator owns lane materialization, Git, hosted checks and final fold. Regenerate fixtures from the reviewed emitter after merge; do not resolve generated output by hand. Separate local proof from hosted CI and Sonar. No operator credentials, uploads or release steps.

## Rulings

Use explicit invocation exclusions so mixed merges can retain actual static findings. Exclude crosslayer and preserve its absence visibly. Location ceiling is existing evidence; future source locations remain separate. Behavior-only commands with existing report options can produce an exclusion-only projection; no conversion of trials or benchmark outcomes into findings. SARIF upload belongs to the action follow-up.

## WP01 — Publish static viability and projection loss contract

Dependencies: none. [Work package](tasks/WP01-viability.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.

## WP02 — Render deterministic local SARIF from shared report evidence

Dependencies: WP01. [Work package](tasks/WP02-projection.md)

- [x] T004 Complete the work defined in the linked prompt.
- [x] T005 Complete the work defined in the linked prompt.
- [x] T006 Complete the work defined in the linked prompt.
- [x] T007 Complete the work defined in the linked prompt.

## WP03 — Integrate CLI output and validate packaged SARIF goldens

Dependencies: WP02. [Work package](tasks/WP03-integration.md)

- [ ] T008 Complete the work defined in the linked prompt.
- [ ] T009 Complete the work defined in the linked prompt.
- [ ] T010 Complete the work defined in the linked prompt.
- [ ] T011 Complete the work defined in the linked prompt.
- [ ] T012 Complete the work defined in the linked prompt.
