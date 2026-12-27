# M44 post-spec squad — brief

Mission: `recording-policy-consistency-01M9PG3K` (issue Ocelle-HQ/muster#212, M44 of release programme #204).
Clone: `~/ocelle-hq/muster-recording-policy-consistency`, branch `feat/recording-policy-consistency` (cut from dev@cbdfb18 + planning commits).
Artifact under review: `kitty-specs/recording-policy-consistency-01M9PG3K/spec.md` (read the whole file).
Issue source: the spec's "Mission source" section quotes issue #212; the full brief is in the issue body.

## Binding decisions (flag wrong statements or gaps, never relitigate a decision)

- **BD-001**: wave 2 starts before the release gate — operator instruction 2026-12-12 ("we don't want to ship with known bugs"). Whether the mission gates the 2.0.0 merge is deferred to landing.
- **BD-002**: OQ-7 = (a) — uniform refusal unless `--force`, same-suite re-record included; the suite-ownership check becomes redundant (subsumed by refusal). Operator rule: same rule everywhere — refuse unless the user passes a flag such as `--force`.

## Rules

- Read-only on the repo: no edits, no commits, no git state mutation. Reading git history (`git log`, `git show`, `git diff`) is fine.
- Write ONLY your own findings file: `/tmp/ocelle-m44-spec-squad/R1-Ln.md` (Ln = your lens number).
- Findings format: each finding gets a severity sev1 (nit) … sev5 (blocker), `file:line` evidence verified on the branch, and a proposed fix. Mark each FIND / DECISION / REJ-candidate.
- Cite the spec's FR/SC/BD ids you are reviewing against.

## Lenses

- **L1 — feasibility** (profile: reviewer-renata). Question: can FR-001…FR-005 be implemented as specified at the cited sites? Check: the guard drops are precise (endpoint check stays at `sop-crosslayer-cassette.ts:89` — only the key condition drops; `manifest-runner.ts:382-385` likewise); the unset-key stderr warning can live in the CLI layer without conflicting with the conformance test that greps `src/core/behavioral/` for `process.env` touches (client.ts doc comment); the live-run guard's return-string contract (it returns a string error vs an endpoint object) and every consumer; whether any other code path reads the key env vars for crosslayer recording.
- **L2 — blast radius / contract** (profile: paula-patterns). Question: which tests pin the changed contract? (`tests/cassette/crosslayer.test.ts:85-88` pinned exit-2-no-key; the same test records twice at L60/L88 and needs `--force` threaded.) What is the `--force` help-text surface — which registration sites exist per recording command (`registerMemoryCassette`, behave's inline options, skills/heartbeat)? After the ownership check is subsumed (BD-002), do `recordedCounts`/`loadExchanges` still have a consumer or become dead? Secret-shape and credential-source tests (NFR-003/NFR-005).
- **L3 — traceability** (profile: lexical-larry). Question: spec ↔ issue #212 fidelity. Are all work packages and all six acceptance lines covered by an FR/SC? Is anything beyond the issue's scope? Is BD-002 bound correctly (FR-004 helper wording vs "ownership check subsumed by refusal")? Is the baseline-evidence table accurate against the branch (spot-check every file:line)?
- **L4 — design** (profile: designer-dagmar). Question: are the seams right? Where should the shared publication-policy helper live (`src/core/cassette/` vs `src/cli/` vs new module) and what is its API (refuse-or-force + the non-ownership safety checks: aliasing, unsafe-directory)? Which error-wrapping convention should FR-005 standardise on (wrapped `manifest run failed:` vs a cassette-specific error), and does that collide with M43's corrupt-JSON cleanup (not started)? `--force` naming/consistency across the recording commands.