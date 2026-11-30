---
work_package_id: WP01
title: Verify schema provenance before profile discovery
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- NFR-001
- C-001
- C-002
tracker_refs: []
planning_base_branch: fix/verify-vendored-schema
merge_target_branch: fix/verify-vendored-schema
branch_strategy: Planning artifacts for this mission were generated on fix/verify-vendored-schema. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/verify-vendored-schema unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/spec-kitty-profile/schema.ts
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/adapters/spec-kitty-profile/schema.ts
- src/adapters/spec-kitty-profile/index.ts
- tests/skprofile/schema.test.ts
- tests/skprofile/cli.test.ts
- site/src/content/docs/guides/spec-kitty-conformance.md
role: implementer
tags: []
shell_pid: "60372"
---
# WP01 — Verify schema provenance before profile discovery

## Do this first — load the agent profile

Load node-norris via the resolved profile loader for gpt-6.2-sol. Independent review routes to reviewer-renata on gpt-6.2-astra. Read spec.md, the plan's exact trust inventory and tasks.md. The orchestrator materializes the sole lane, manages Git/GitHub and records status. No Git/GitHub writes by the implementer. Use one heavy wrapper per heavy gate, sequentially. Keep downloaded authoring-time evidence and injected failures out of product changes.

## T001 — Observe the failure and the supported representations
Record baseline revision, Node 22 and frozen pnpm toolchain. Mutate a harmless comment byte in a scratch copy of a recognized schema, run a schema-invalid profile and capture the existing ordinary finding with the original citation. Capture clean example, warning fixture and representative invalid CLI outputs in both modes. Independently confirm all three full-file SHA-256 digests, the four allowed pin/byte pairings, both canonical blobs at 8,666 bytes and prepend-only header differences.

## T002 — Prepare the schema from a verified snapshot
Implement the plan's exact binding matrix in schema.ts as a typed module-private readonly mapping with readonly per-pin digest sets. Unknown names, prefixes and prototype-like names reject. Read raw bytes once per run; recognize digests only for that pin. Compile the verified buffer once with Ajv2020 and bind citations to the verified upstream commit. Include actionable distinct pin and digest diagnostics. Retain existing validation message, path and severity semantics. Remove stale path-only reuse.

## T003 — Verify before enumerating profiles
Prepare the validator before the real adapter calls loadProfileSet; pass the prepared schema through collection so empty sets, parse errors and per-profile shortcuts cannot bypass the gate. Existing valid-schema/missing-directory behavior remains intact. Let the existing CLI error boundary handle preflight exceptions. Preserve every verified finding and report shape; keep manifest path resolution intact.

## T004 — Prove the boundaries
Test the two canonical and two annotated accepted pairs, changed raw bytes, unregistered names sharing recognized bytes, historical pin against each ebfb-only digest independently (fixture and example headers), and moved valid input. In one process prepare successfully, mutate the same path, require rejection, restore and rerun successfully. Change only the pin at the same path. Test mismatched malformed schema before parsing, empty profile set, and the pair of preflight precedence controls: missing profilesDir combined with unknown pin/mismatch must report the schema problem; trusted schema plus missing profilesDir must report the directory problem. Verify one read/compilation serves multiple profiles. Exercise unknown pin, digest mismatch and unreadable schema in both human and JSON CLI modes: exit 2, actionable stderr and no stdout. For verified invalid profiles check exit 1 and unchanged citations. Relocate a canonical raw schema and a schema-invalid profile, supply historical c425bc188995b5b9a04bece05b511ba81896ce7f and assert its exact full upstream citation URL as specified in the plan. For each T001 clean, warning-only and verified invalid fixture compare raw stdout, raw stderr and exit status in both modes to saved baseline, at the same input paths and cwd, with no normalization. The initial deliberately tampered schema is tested against its new prescribed failure separately. Preserve existing Ajv draft controls. In disposable copies disable verification and reintroduce path-only reuse independently; record the resulting intended red tests. Restore every probe.

## T005 — Document and verify
Update the existing Spec Kitty conformance guide with accepted pins, representations, diagnostic interpretation and independent maintainer verification for a revision update. Run the focused schema/CLI suite, full skprofile suite, both typechecks, build, full Vitest and coverage; verify nonempty LCOV. Run the built CLI on the self-contained example from outside the project with network disabled. Record positive and negative results, changed files and tool versions in an Activity Log hand-back. Hosted PR and Sonar conclusions belong to the orchestrator after a clean push.

## Activity Log

Append dated evidence through the mission's authorized workflow.
- 2026-11-30T15:11:18Z – codex – shell_pid=49000 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Four trusted pairings, two cross-pin negatives, exact historical citations, six unchanged CLI triples, tampered exit 1 to 2 without stdout, restored bypass and stale-cache controls. Strict source/tests, build and full/coverage 2120 passed and 3 skipped. Packed CLI offline smoke.
- 2026-11-30T15:18:20Z – codex – shell_pid=49000 – Four trusted pairings, two cross-pin negatives, exact historical citations, six unchanged CLI triples, tampered exit 1 to 2 without stdout, restored bypass and stale-cache controls. Strict source/tests, build and full/coverage 2120 passed and 3 skipped. Packed CLI offline smoke.
- 2026-11-30T15:18:22Z – codex – shell_pid=60372 – Started review via action command
- 2026-11-30T15:19:59Z – user – shell_pid=60372 – Independent review approved 2a2ca39. 27 focused tests passed. Same verified buffer is compiled before profile discovery. All 18 ordinary stream/status files match and exact c425 citations remain. Tampered run exits 2 without stdout; both restored negative controls worked.
