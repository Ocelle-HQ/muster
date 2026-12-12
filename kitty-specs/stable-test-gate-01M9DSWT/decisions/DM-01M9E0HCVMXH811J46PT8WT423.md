# Decision Moment `01M9E0HCVMXH811J46PT8WT423`

- **Mission:** `stable-test-gate-01M9DSWT`
- **Origin flow:** `specify`
- **Slot key:** `od-004`
- **Input key:** `od-004`
- **Status:** `resolved`
- **Created:** `2026-12-09T18:20:03.828438+00:00`
- **Resolved:** `2026-12-09T18:20:06.015667+00:00`
- **Resolved by:** `MOES-Media`
- **Opened by:** `omp-orchestrator`
- **Other answer:** `false`

## Question

Site 8 (static-projections.test.ts:413) migration inverts the tested property: it writes identical bytes to two subdirs and asserts two distinct reports/inputIds, but outside the repo root equal basename+bytes share one external identity (layer:external:basename:sha256), collapsing both reports; toHaveLength(2) and Set-size-2 fail. Squad R2-03 (SEV4), refutation-verified R3-a.

## Options

- a: migrate site 8 and redesign assertions with distinct bytes (proof becomes distinct-bytes distinct-reports)
- b: keep site 8 under cwd + amend acceptance wording
- c: drop site 8 from scope with documented rationale

## Final answer

a: migrate site 8 and redesign assertions with distinct bytes

## Rationale

Preserves the collision proof under the external identity (distinct bytes -> distinct reports); keeping under cwd would leave a race surface unprotected at source.

## Change log

- `2026-12-09T18:20:03.828438+00:00` — opened
- `2026-12-09T18:20:06.015667+00:00` — resolved (final_answer="a: migrate site 8 and redesign assertions with distinct bytes")
