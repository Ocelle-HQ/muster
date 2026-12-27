# M42 post-spec squad — brief

Mission: `cli-output-accuracy-01M9PG3J` (issue Ocelle-HQ/muster#210, M42 of release programme #204).
Clone: `~/ocelle-hq/muster-cli-output-accuracy`, branch `feat/cli-output-accuracy` (cut from dev@cbdfb18 + planning commits).
Artifact under review: `kitty-specs/cli-output-accuracy-01M9PG3J/spec.md` (read the whole file).
Issue source: the spec's "Mission source" section quotes issue #210; the full brief is in the issue body.

## Binding decisions (flag wrong statements or gaps, never relitigate a decision)

- **BD-001**: wave 2 starts before the release gate — operator instruction 2026-12-12 ("we don't want to ship with known bugs"). Whether the mission gates the 2.0.0 merge is deferred to landing.
- **BD-002**: OQ-5 = (b) — keep running, fix the attribution for `memory-utilization` without an endpoint. No FR-009 design change (no preflight, no silent skip). Verdict precedence (`src/adapters/memory-utilization/verdict.ts`, codebase FR-004) and controls/rubric wording are in scope.

## Rules

- Read-only on the repo: no edits, no commits, no git state mutation. Reading git history (`git log`, `git show`, `git diff`) is fine.
- Write ONLY your own findings file: `/tmp/ocelle-m42-spec-squad/R1-Ln.md` (Ln = your lens number).
- Findings format: each finding gets a severity sev1 (nit) … sev5 (blocker), `file:line` evidence verified on the branch, and a proposed fix. Mark each FIND / DECISION / REJ-candidate.
- Cite the spec's FR/SC/BD ids you are reviewing against.

## Lenses

- **L1 — feasibility** (profile: reviewer-renata). Question: can FR-001…FR-005 each be implemented as specified at the cited sites? Check the hidden couplings: the `isManifestError` consumer contract (FR-001) and every consumer of it; the `buildSummary` seam and how behavioral-mode counts flow (FR-003); verdict precedence in `src/adapters/memory-utilization/verdict.ts` and what "connection/endpoint-class failures" can be detected from (FR-004); the `graderRawPassed`/`controlDiscriminated` field flow case → JSON → report → markdown → summary (FR-005). Verify each cited file:line exists and says what the spec claims, on the branch.
- **L2 — blast radius** (profile: paula-patterns). Question: which existing tests/fixtures pin the changed strings or shapes? (`legacy-expected.json` L127/L132, cts suite tests, memory summary tests, report-JSON pins, help-text snapshots.) Cross-mission collisions: M40 draft PR #217 (deprecation-notice wording in `src/cli/index.ts`), M44 #212 (cassette recording paths), M43 #211 (not started), #154 WP3 (README install lines, not started). Does any FR step on another mission's files or change a pinned surface the other missions rely on?
- **L3 — traceability** (profile: lexical-larry). Question: spec ↔ issue #210 fidelity. Are all five work packages and all six acceptance lines covered by an FR/SC? Is anything in the spec beyond the issue's scope? Is BD-002 bound correctly (FR-004 vs the OQ-5(b) option text)? Is the baseline-evidence table accurate against the branch (spot-check every file:line)?
- **L4 — design** (profile: designer-dagmar). Question: are the output seams right? Where should summary/attribution logic live (adapter vs CLI layer) given the codebase's existing layering; error-convention consistency (`<adapter> manifest read/parse error:` vs `ExecutionError`); the FR-005 summary format (`X/Y cases passed (1 control held), Z failed`) and its guide/help documentation surface; is FR-003's "probe count or combined count" under-specified in a way that matters at spec level?