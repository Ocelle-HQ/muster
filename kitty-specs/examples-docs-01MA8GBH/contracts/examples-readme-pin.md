# Contract: examples README docs-accuracy pin (FR-004)

**Artifact**: `tests/scripts/examples-readme.test.ts` (new, Vitest, offline).
**Normative basis**: shipped `examples/` tree on disk; spec.md baseline evidence E1–E9; `docs/guides/spec-kitty-conformance.md` §3 for exit-code wording (cross-reference target, NFR-002).
**Why a pin, not prose**: FR-004 is the non-vacuity ratchet for FR-001..FR-003 — the README and `examples/` must not be able to drift silently again (spec Edge Cases).

## Inputs

- `examples/` directory listing at repo root (`node:fs` `readdirSync`, directories only, `README.md` excluded).
- `examples/README.md` raw text (command table between the `## Commands` heading and the next `##` heading).

## Assertions (structural, not full-text — PD-3)

1. **Completeness**: every directory under `examples/` appears in a command-table row; a directory counts as named only when the row contains the separator-delimited path token `examples/<dir>/` somewhere in the row — any cell, command cell included — never a bare-name substring (bare `memory` would match the `memory-utilization` row and bare `skills` the `skills-compare` row; the `examples/<dir>/` token closes that ratchet hole, since `examples/memory/` is not a substring of `examples/memory-utilization/…`). Any-cell scope is deliberate: the four flow-based rows' E3-verified commands carry no token in the command text itself (skills-diff runs from inside `examples/skills-diff/`; rule-pack and baseline-and-waivers are `check …` invocations; repo-run is the `muster init`/`muster run` copy-to-tempdir flow), so those rows name the directory in another cell (description/flow note) — widening the predicate keeps all 20 rows mechanically checked instead of exempting four from the ratchet. Fails on the current file listing exactly: `memory-utilization, skills-compare, skills-diff, repo-run, rule-pack, resolve-field-provenance, baseline-and-waivers, claude-subagent, cursor-rules, skprofile` (E2).
2. **a2a row truth**: the a2a row's live/static classification — assertion 4's column, NOT the retained Mode cell, which still reads "static-only" (PD-4 keeps the Mode column) — is not static-only, and the row mentions both behavioral-yaml paths (`examples/a2a/behavioral-explicit.yaml`, `behavioral-persona.yaml`; E4). Red state: fails via the missing yaml mentions and the Mode cell reading "static-only".
3. **memory-utilization claim** (mechanically decidable predicate; M42 WP4 all-refuse attribution, `src/adapters/memory-utilization/controls.ts:96`; guide:109; E5): split the README into sentences (split at `.`/`!`/`?` or line end) and apply two checks — (a) forbidden: no sentence containing all of 'skip', 'gracefully' and 'exit 0' may exist unless the same sentence also names `memory-utilization` (as the exception); (b) required: the README must contain a statement that names `memory-utilization`, states exit 1 with no graceful skip, and cross-references guide §3.
4. **Live/static classification**: a live/static column exists; classification matches E6 exactly — live-capable: `behave, skills, memory-utilization, a2a, skills-compare` (5); static-only: the remaining 15 directories.
5. **Cassette pointer**: the README contains a pointer to `fixtures/cassettes/` (E7; FR-002).

## Red-first evidence (required at WP01 review)

On the unmodified `examples/README.md`, the test FAILS — on all five assertions at once (assertion 1 names the 10 missing directories; the a2a row is static-only; the blanket graceful-skip sentence exists; the live/static column is missing; the cassette pointer is missing), so the red signature is the co-failure, not assertion 1 alone. The captured failure output names the 10 missing directories — the failure is the evidence, captured in the WP review record. The red interval never lands on `dev` (mission PR squash-merge, PD-1).

## Green condition (WP02)

All five assertions pass on the rewritten README; `pnpm test` full offline suite green (SC-005).

## Failure signature

Vitest assertion error from `tests/scripts/examples-readme.test.ts` listing the missing/misclassified directories (on the unmodified README, assertions 2–5 co-fail alongside assertion 1's missing-directory listing — see Red-first evidence); no network, no endpoint, no flake (deterministic fs + string parsing).

## Out of contract

- No assertion on prose wording beyond the three truth claims (NFR-003 minimal diff).
- No assertion on install lines (they live in #154 / root README, C-001).
- No cassette or manifest assertions (C-002; OQ-8(a) — nothing ships).