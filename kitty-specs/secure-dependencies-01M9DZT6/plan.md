# Implementation Plan: Secure dependencies

**Branch**: `feat/secure-dependencies` | **Date**: 2026-12-10 | **Spec**: `kitty-specs/secure-dependencies-01M9DZT6/spec.md` (revised after the R1–R6 post-spec squad, commit `2c93ec5`)
**Input**: Feature specification from `kitty-specs/secure-dependencies-01M9DZT6/spec.md`; mission source Issue Ocelle-HQ/muster#206.

## Summary

Primary requirement: make the security pins live in the settings file that the pinned pnpm
10.27.0 honours and pnpm ≥11 reads, clear the prod dependency advisories before the first
public release under the `@ocelle` scope, and add the CI audit guard that keeps the
regression class out (M38 of release programme #204, wave 1; release-blocking — must land
on `dev` before PR #203 is marked ready/merged).

Technical approach (spec as revised by the post-spec squad errata): (1) migrate the
overrides block to a settings-only `pnpm-workspace.yaml` (no `packages:` key) and remove
the dead-in-11.x `pnpm` field from `package.json` (FR-001/FR-002, SC-001/SC-002); (2)
refresh the lockfile by a surgical three-hunk `pnpm-lock.yaml` edit (the probe-verified minimal mechanism — `pnpm update` drifts the dev tree; `research.md` surface 4) —
capturing lockfile **and** package.json diffs and reverting any package.json change
(FR-003/FR-004, NFR-004), strictly after the migration (BD-005); (3) add `pnpm audit
--prod` (default audit-level low, fail-closed) to CI in a job that runs on fork PRs
(FR-005, BD-002, SC-004/SC-005) with red-first evidence captured as probe output; (4)
apply the FR-006 release-gate script edits — drop `--ignore-workspace` at
`scripts/release-smoke.mjs:74`, and in `scripts/prepare-image.mjs` drop the flag and copy
`pnpm-workspace.yaml` into the closure — without which the migration turns the mission PR's
own rehearsal gate red (FR-006, SC-006; forced consequence of WP1 per the squad's Scope
ruling). Evidence is red-first throughout (audit table + exit codes; A/B frozen-install
probes), with the suite proven green offline after the refresh (FR-004).

Carried from the spec squad (items 1–4: `reviews/spec.squad.md`, "Carried to next phase"; item 5:
the FR-005 red-first evidence wording added by the spec-squad erratum `2c93ec5`; full evidence in `research.md`):

1. FR-005 placement must run on fork PRs — the sonarcloud job's `if:` (ci.yml:58-60)
   restricts it to same-repo PRs; build-test has no `if:` and runs on every `pull_request`.
2. The consumer manifest's `pnpm:{overrides:lock.overrides}` (release-smoke.mjs:94-95) is
   load-bearing while BD-006 pins 10.27 — do not "clean it up"; reconcile on any pnpm 11 move.
3. dependabot-core's handling of a packages-less workspace yaml is unverified read-only —
   the first post-merge dependabot PR is the canary (C-006).
4. The controlled release smoke is env-gated (`MUSTER_SMOKE_ENABLED`, release.yml); the
   rehearsal gate is unconditional on PRs to dev.
5. Red-first evidence captures the audit **table**, not just the exit code (FR-005).

## Technical Context

**Language/Version**: TypeScript 6.0.3 (pnpm-lock integrity `sha512-y2TvuxSZPDyQakkFRPZHKFm+KKVqIisdg9/CZwm9ftvKXLP8NRWj38/ODjNbr43SsoXqNuAisEf1GdCxqWcdBw==`) on Node `>=22.12.0` (operator machine: v22.22.2), pnpm 10.27.0 (`packageManager` pin). The mission changes no TypeScript code — the edited surfaces are JSON, YAML, a lockfile and two `.mjs` scripts.
**Primary Dependencies**: runtime `ajv` `^8.17.1` specifier, lockfile-resolved **8.20.0** (integrity `sha512-Thbli+OlOj+iMPYFBVBfJ3OmCAnaSyNn4M1vz9T6Gka5Jt9ba/HIR56joy65tY6kx/FCF5VXNB819Y7/GUrBGA==`), `commander` 15.1.0, `yaml` 2.9.1; test runner `vitest` 5.1.2 (integrity `sha512-VIa2wXV208WraXUbzH+dQUrGcFpPuaiRA8HlhXS8R6/sy9cynw6OMqGj8fmAlH1hot7huTCtWUE14+FdXU3eLw==`). **No new dependencies**: the only resolution change is `fast-uri` 3.1.2 → 3.1.9 inside ajv's existing `^3.0.1` range (FR-003; `research.md` surface 4).
**Storage**: N/A — no data model; the lockfile is the dependency record.
**Testing**: `vitest run` (offline suite, 182 test files) must pass unchanged after the refresh (FR-004); CI gates typecheck:tests / build / test / CLI smoke plus the new audit step (FR-005); red-first evidence via probes on the pinned pnpm (`research.md` surfaces 4-6), re-derived in-lane.
**Target Platform**: Linux (Fedora developer machine; ubuntu-latest CI); Node 22.
**Project Type**: single — pnpm single package `@ocelle/muster` (CLI + library).
**Performance Goals**: charter benchmarks unaffected (no `src/` code path changes); CI gains one networked audit step (seconds; the registry advisory endpoint is public, no credentials).
**Constraints**: NFR-001..NFR-004 and C-001..C-006 (spec); the suite runs offline; actions stay SHA-pinned — FR-005 adds a `run:` step, not a new `uses:`; no secrets in the repo (charter Branch Strategy); the published tarball is unchanged (NFR-001, `files` whitelist).
**Scale/Scope**: 6 files — `package.json`, new `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `.github/workflows/ci.yml`, `scripts/release-smoke.mjs`, `scripts/prepare-image.mjs`. No `src/` or test-file changes expected (FR-004: the suite passes unchanged); `tests/scripts/release-smoke.test.ts` has no `prepare(` pinning that blocks the FR-006 edits (`research.md` surface 10).

## Charter Check

*Gates from `.kittify/charter/charter.md` (generated 2026-06-13), re-checked after design:*

1. **Strict TypeScript type-check passes** — `pnpm typecheck` and `pnpm typecheck:tests`
   remain binding even though the mission changes no TS code (the lockfile refresh must not
   break the type surface).
2. **Full Vitest suite green including all fixture suites** — `pnpm test`, offline, after
   the refresh (FR-004/SC-004).
3. **SonarCloud quality gate passes as a blocking PR check** (incl. ≥80% new-code coverage)
   — the diff is config + scripts + lockfile; the coverage condition applies to the PR diff.
   The `.mjs` script edits are verified by the rehearsal gate itself (the red/green A/B
   probes, SC-006), not by new unit tests — no test pins the install array today (`research.md` surface 10).
4. **No implementation code lands before spec, plan, and tasks are locked** — honored: spec
   committed (`ef2ac4a`), squad errata + decisions + record committed (`2c93ec5`), plan and
   tasks commits before any implementation WP.
5. **Every check cites a normative source** (charter Testing Standards, charter.md:7-9) —
   the evidence cites probe results on the pinned pnpm and the issue's own acceptance lines,
   never opinion; `research.md` transcribes every load-bearing result.

**Violations: none.** Branch-strategy note: the charter says all changes land on `main`
through a PR; BD-004 (issue-derived, binding) routes wave-1 missions through `dev` first —
mission PR `feat/secure-dependencies` → `dev`, then `dev`→`main` via PR #203 with the
build+test and SonarCloud checks still gating. Recorded as the release-programme mechanism,
not a violation (same note as M37's plan).

## Project Structure

### Documentation (this mission)

```
kitty-specs/secure-dependencies-01M9DZT6/
├── plan.md              # This file
├── research.md          # Phase 0 output (probe evidence, transcribed)
├── tasks.md             # Phase 2 output (/spec-kitty.tasks — not created yet)
├── reviews/             # spec.squad.md (committed with 2c93ec5); plan.squad.md follows
├── checklists/          # requirements.md (generated in the errata pass)
└── decisions/           # DM ledger (bd-001..bd-003, committed with 2c93ec5)
```

No `data-model.md` / `quickstart.md` / `contracts/`: the mission has no data model and no
new public API surface (optional artifacts, `blocking: false`; same call as M37).

### Source Code (repository root) — files this mission touches

```
package.json                  # remove the pnpm field (FR-001); nothing else (NFR-001)
pnpm-workspace.yaml           # NEW: settings-only overrides block (FR-001, C-005)
pnpm-lock.yaml                # refresh: fast-uri 3.1.2→3.1.9 + overrides-source match (FR-002/003, NFR-004)
.github/workflows/ci.yml      # audit step in the build-test job (FR-005)
scripts/release-smoke.mjs     # drop --ignore-workspace at :74 (FR-006a)
scripts/prepare-image.mjs     # drop the flag + copy the workspace yaml into the closure (FR-006b)
```

**Structure Decision**: single-package repo, no new directories; no `src/` or `tests/`
changes. The two release-gate scripts are edited in place (FR-006); everything else is
config, the lockfile and one new settings file.

## Complexity Tracking

No Charter Check violations — section intentionally empty.

## Implementation Concern Map

> Concerns, not work packages: `/spec-kitty.tasks` translates these into executable WPs.

### IC-01 — Overrides migration to the settings file

- **Purpose**: move the esbuild/undici pins into a settings-only `pnpm-workspace.yaml` and remove the `pnpm` field, so the pins live where pnpm 10.27.0 honours and pnpm ≥11 reads (11.x readiness; dev-machine warning gone).
- **Relevant requirements**: FR-001, FR-002, SC-001, SC-002; C-001, C-005; NFR-001, NFR-003.
- **Affected surfaces**: `pnpm-workspace.yaml` (new), `package.json`.
- **Sequencing/depends-on**: first — BD-005 orders the lockfile refresh (IC-02) after this; IC-04 must land together with it (the migration breaks the release-gate installs without the script edits).
- **Risks**: the overrides block must be identical in selectors and targets (C-005); the frozen check machine-enforces the recorded match (`research.md` surface 3) — a malformed migration fails `--frozen-lockfile` loudly, not silently.

### IC-02 — Lockfile refresh (advisory remediation)

- **Purpose**: bring the transitive `fast-uri` to ≥3.1.9 inside ajv's existing `^3.0.1` range so `pnpm audit --prod` exits 0 — a lockfile-only change, made by a surgical three-hunk `pnpm-lock.yaml` edit (anchors `:949-950`/`:2671`/`:2984`; the lockfile's complete fast-uri surface), not by `pnpm update` (`research.md` surface 4).
- **Relevant requirements**: FR-003, FR-004, SC-003, SC-004; NFR-002, NFR-004; C-002, C-004.
- **Affected surfaces**: `pnpm-lock.yaml`.
- **Sequencing/depends-on**: after IC-01 (BD-005).
- **Risks**: `pnpm update` is disqualified by probe for both targets (`research.md` surface 4) — `pnpm update ajv` silently re-ranges `package.json` (NFR-001), `pnpm update fast-uri` re-resolves the whole graph and drifts 264 lockfile lines (NFR-004/NFR-002); the surgical three-hunk edit is minimal by construction. Capture lockfile **and** package.json diffs and revert any package.json change before proceeding; verify the edited tree with `pnpm install --frozen-lockfile` + `pnpm audit --prod` (minimality proven by the diff, NFR-004).

### IC-03 — CI audit guard

- **Purpose**: add `pnpm audit --prod` (fail-closed, default audit-level low) to CI so a prod-advisory regression fails the PR.
- **Relevant requirements**: FR-005, SC-004, SC-005; BD-002.
- **Affected surfaces**: `.github/workflows/ci.yml` (build-test job — runs on every `pull_request` incl. forks; **not** the sonarcloud job, whose `if:` skips fork PRs).
- **Sequencing/depends-on**: independent of IC-01/IC-02 for authoring, but the branch tip must carry the refreshed lockfile for the step to be green — the red-first evidence is captured by probe before the refresh, not by committing a red CI state.
- **Risks**: legacy-endpoint dependency under the 10.27 pin (pnpm/pnpm#11265) — failure mode `ERR_PNPM_AUDIT_BAD_RESPONSE` is distinguishable from advisory findings; operational response documented in FR-005, residual risk in the PR body.

### IC-04 — Release-gate script edits

- **Purpose**: keep the release rehearsal gate, controlled smoke and container build green across the migration.
- **Relevant requirements**: FR-006, SC-006; NFR-001 (scoped exception); C-003, C-006.
- **Affected surfaces**: `scripts/release-smoke.mjs` (install array `:74`), `scripts/prepare-image.mjs` (closure copy `:42-43`, install flags `:45-46`). Closure-yaml source: `dirname(resolve(lockfile))` — the directory the manifest is read from (`prepare-image.mjs:37`); the release-source checkout (container-release.yml:112) carries the migrated yaml, so the path is unambiguous. `:50`'s removal list already includes `node_modules/.pnpm-workspace-state-v1.json` — no extra cleanup edit for the post-fix state file.
- **Sequencing/depends-on**: lands with IC-01 (the post-migration tree breaks both scripts' frozen installs under `--ignore-workspace`).
- **Risks**: the consumer manifest's `pnpm:{overrides:lock.overrides}` (release-smoke.mjs:94-95) is load-bearing on 10.27 — must not be "cleaned up"; dropping the lockfile `overrides:` section is not viable (contradicts FR-002); the fix shape is probe-verified (A/B, `research.md` surface 6).