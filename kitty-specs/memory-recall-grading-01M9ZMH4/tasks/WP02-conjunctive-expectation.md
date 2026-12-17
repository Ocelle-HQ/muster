---
work_package_id: WP02
title: Opt-in conjunctive expectation schema + grading
dependencies:
- WP01
requirement_refs:
- FR-002
- FR-003
planning_base_branch: feat/memory-recall-grading
merge_target_branch: feat/memory-recall-grading
branch_strategy: Planning artifacts for this mission were generated on feat/memory-recall-grading. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/memory-recall-grading unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-memory-recall-grading-01M9ZMH4
base_commit: b7f1a9a46ec3de942cde7c3ba31d66dffb935419
created_at: '2026-12-16T21:39:43.943734+00:00'
subtasks:
- T001
- T002
- T003
- T004
- T005
- T006
history: []
agent_profile: ''
authoritative_surface: src/adapters/memory-utilization/
create_intent: []
execution_mode: code_change
model: sonnet
owned_files:
- src/adapters/memory-utilization/manifest.ts
- src/adapters/memory-utilization/index.ts
- tests/adapters/memory-utilization/manifest.test.ts
- tests/adapters/memory-utilization/index.test.ts
tags: []
tracker_refs: []
---

# WP02 — Opt-in conjunctive expectation schema + grading (FR-002, FR-003)

## Objective

Add `requiredFactIds: readonly string[]` as a second `fact-substring` union member (BD-004): every listed fact text must be non-empty and a literal substring of the response; missing/unknown/empty id → always fails (the empty-fact guard survives — acceptance bullet 3). The single-fact form and abstain/judge routing are unchanged; the field is opt-in with no default change, so existing single-fact-substring manifests parse and grade byte-identically (BD-003/OQ-9 compatibility — documented in the plan's IC-02 section + Research & risks; the PR body and guide carry restatements).

## Red first

The conjunctive tests fail before the change — on grading results, not on validation: `validateProbeExpectations` (manifest.ts:172-181) validates only the judge criterion, so an unknown `requiredFactIds` passes silently, and `gradeProbeResponse` (index.ts:166-184) reads only `requiredFactId` (:182) — the single-fact form governs and the conjunctive cases fail via the single-fact fallback (wrong pass/fail). The expect-throw validation cases fail on the missing throw. `pnpm build` flags the excess property under tsc but is red until WP03 lands (`suite.test.ts` narrowing) — the scoped vitest verification here accommodates that timing.

## Subtasks

- **T001** — `manifest.ts`: add the union member to `ProbeExpectation` (:44-47).
- **T002** — `manifest.ts`: `validateProbeExpectations` (:172-181) — reject an empty array, blank ids, and the ambiguous both-`requiredFactId`+`requiredFactIds` form; guard `Array.isArray(expected.requiredFactIds)` before any array op (manifests are untrusted JSON — a non-array form, e.g. a bare string, must raise a descriptive Error, not a TypeError); `validateCase` (:218-224) call order unchanged.
- **T003** — `index.ts`: `gradeProbeResponse` (:166-184) conjunctive branch — per id `realFactsById.get(id) ?? ""`, then `text.length > 0 && response.toLowerCase().includes(text.toLowerCase())` for ALL ids; narrow with `"requiredFactId" in probe.expected` (two union members share `kind: "fact-substring"`).
- **T004** — `manifest.test.ts`: conjunctive validation cases — valid form; empty array; blank id; both-form; non-array form → descriptive Error.
- **T005** — `index.test.ts`: conjunctive grading cases — all-ids substring pass; one missing/unknown/empty id → fail; the phantom-fact cap-of-zero control stays green; single-fact path byte-identical.
- **T006** — Compatibility statement (BD-003): opt-in, no default change; consumer enumeration per plan IC-02 risks — `requiredFactId` is read at `index.ts:182` only on this path (recall's `requiredFactId` is a different type — `recall.ts:46/:111`, `memory/index.ts:569`, untouched); `ProbeExpectation` construction sites are manifest.ts/index.ts + 7 test files (tests/adapters/memory-utilization/{contamination.test.ts:17, index.test.ts:76, manifest.test.ts:20}, tests/cassette/memory-utilization.test.ts:22, tests/fixtures/memory-utilization/suite.test.ts:147/:256, tests/memory-utilization/{cli.test.ts:63, endpoint-attribution.test.ts:63}) — of these only the two suite.test.ts sites are compile-breaking (WP03 owns).

## Verification

- `npx vitest run tests/adapters/memory-utilization/manifest.test.ts tests/adapters/memory-utilization/index.test.ts` green.
- `npx vitest run tests/adapters/memory-utilization` (whole adapter dir) green.

## Stop conditions

- `tests/fixtures/memory-utilization/suite.test.ts:146-147`/`:255-256` coupling reads are compile-breaking under the union extension — that fix belongs to WP03 (owned there): do NOT touch suite.test.ts in this WP; expect scoped-only verification until WP03 lands.
- Pin drift outside named sets: `tests/memory-utilization/cli.test.ts:675-751` verdict pin and abstain strings :686-689/:694 must not be touched.

## Rules

- C-001: no automatic judge switch, no fuzzy matching, no threshold changes; judge-kind grading out of scope.
- Agents never commit/merge/push — orchestrator commits after scope + key checks.

## Activity Log

### 2026-12-16 — WP02 implement (lane-b, M47 implementer)

**Files changed**
- Owned (lane worktree `memory-recall-grading-01M9ZMH4-lane-b`):
  - `src/adapters/memory-utilization/manifest.ts` — T001: `ProbeExpectation` gains the conjunctive union member `{ kind: "fact-substring"; requiredFactIds: readonly string[] }` (BD-004, doc comment on the member). T002: `validateProbeExpectations` rejects (in order) the ambiguous both-`requiredFactId`+`requiredFactIds` form, a non-array `requiredFactIds` (`Array.isArray` guard first — descriptive `Error` naming `non-array` + the runtime `typeof`, never a `TypeError`), an empty array, and a blank/non-string id; `validateCase` call order unchanged.
  - `src/adapters/memory-utilization/index.ts` — T003: `gradeProbeResponse` narrows with `"requiredFactId" in probe.expected`; the two single-fact grading lines are moved verbatim (byte-identical); conjunctive branch: per id `realFactsById.get(id) ?? ""`, `text.length > 0 && loweredResponse.includes(text.toLowerCase())` for ALL ids (response lowercased once), missing/unknown id → `""` → always fails.
  - `tests/adapters/memory-utilization/manifest.test.ts` — T004: 5 conjunctive validation cases (valid form; empty array; blank id; both-form; non-array form → descriptive Error) behind a cast-taking `conjunctiveProbe` helper (no tsc friction pre-WP03).
  - `tests/adapters/memory-utilization/index.test.ts` — T005: `conjunctiveLiftProbe` builder + 3 conjunctive grading cases (all-ids substring pass; partial response crediting only the first id fails — discriminates against a first-id-only implementation; unknown id always fails even when every known id is credited).
- Main checkout (this file): Activity Log only. No other repo files touched (lane `git status`: exactly the four owned files). No out-of-map code edits.

**Gates (lane worktree, Node 22.22.2 / pnpm 10.27.0)**
- `npx vitest run tests/adapters/memory-utilization/manifest.test.ts tests/adapters/memory-utilization/index.test.ts` → **41 passed (41)** (33 pre-existing + 8 new).
- `npx vitest run tests/adapters/memory-utilization` → **108 passed (108)** (8 files) — cap-of-zero phantom-fact control green; single-fact/abstain/judge routing untouched.
- `npx tsc --noEmit -p tsconfig.json` (src) → clean. `npx tsc --noEmit -p tsconfig.tests.json` → exactly the two documented WP03-owned errors (`tests/fixtures/memory-utilization/suite.test.ts:147`/`:256` conjunctive-coupling reads; stop condition — do NOT touch, scoped verification as the WP prescribes).

**Red-first evidence** (same two-file vitest run BEFORE any production edit): **5 failed | 36 passed** —
- Grading red on grading results: "conjunctive: the probe passes when every required fact text is a substring" — single-fact fallback reads missing `requiredFactId` → `""` → with-memory arm score 0 vs expected 1 (exactly the WP's "red first" prediction).
- Validation red on the missing throw: all 4 expect-throw cases (empty array / blank id / both-form / non-array) — `validateProbeExpectations` validated only the judge criterion, so an unknown `requiredFactIds` passed silently.
- Not red, as the WP predicted: the valid-form case (passes pre-change — no throw either way) and the two conjunctive-FAIL cases (single-fact fallback coincidentally also fails).

**Regression-coverage evidence**: N/A — no assertion changed or removed (pure addition; the two single-fact grading lines moved verbatim under an `in` narrowing guard). All 33 pre-existing adapter tests re-run green, incl. the cap-of-zero phantom-fact control and every pinned control; `tests/memory-utilization/cli.test.ts:675-751` verdict pin and abstain strings untouched (out of scope per stop conditions).

**T006 compatibility statement (BD-003/OQ-9)**: `requiredFactIds` is opt-in with no default change — manifests without it parse and grade byte-identically; validation fires only on the new form. Consumer enumeration re-verified by grep in the lane: `requiredFactId` on the memory-utilization grading path is read at `index.ts:182` only (now the narrowed single-fact branch at :182-184); recall's `requiredFactId` is a different type (`recall.ts:46`/`:111`, `memory/index.ts:569` — untouched); `ProbeExpectation` construction sites = manifest.ts/index.ts + the 7 test files named in IC-02 — of these only the two `suite.test.ts` sites are compile-breaking (WP03 owns). The pre-WP2 compatibility documentation (plan IC-02 + Research & risks, plan.md:165) already exists per BD-003; PR body/guide restatements are later-WP surfaces.

**Interpretations**: the union extension is type-level breaking only for the two `suite.test.ts` coupling reads, exactly as IC-02/stop conditions predicted — scoped vitest verification is the WP-mandated accommodation until WP03 lands. No git writes, no GitHub writes (Ruling 1); orchestrator to commit the four lane files + this log.
