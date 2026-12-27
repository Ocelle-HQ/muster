---
work_package_id: WP02
title: Emit unsigned local statements and publish the predicate documentation
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/wave-2-148
merge_target_branch: feat/wave-2-148
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-148. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-148 unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
- T009
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/attest.ts
create_intent:
- src/cli/report/attest.ts
- tests/report/attest-cli.test.ts
- site/src/content/docs/attestation/report/v1.md
- site/src/pages/attestation/report/v1/schema.json.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/index.ts
- src/cli/report/attest.ts
- tests/report/attest-cli.test.ts
- site/src/content/docs/attestation/report/v1.md
- site/src/pages/attestation/report/v1/schema.json.ts
- site/src/content/docs/reference/cli.md
tags: []
agent: "codex"
shell_pid: "531387"
---
# Emit unsigned local statements and publish the predicate documentation

- T005. Capture unknown-command red and confirm reference page path. Test missing/malformed subjects, malformed bytes, wrong report structures, bad counters/dangling references and existing destination preservation before adding CLI.
- T006. Implement --report, repeatable --subject, --output and unsigned help, validate report and hash the one original Buffer, publish no partial results, return emission status. Assert stdout/file equality, error output, on-disk input integrity under collision, no overwrite race, and ordinary sibling commands. Success includes valid reports describing failures or exit 2.
- T007. Publish permanent definition page and JSON endpoint from the one source schema. Provide verification instructions (expected artifact identity, raw report bytes, report schema and counts, trusted signer identity) and external-only pinned Cosign attest-blob / GitHub custom predicate recipes. Explicitly document one-subject limitation of illustrated action invocation vs repeatable statement subjects. Confirm site build actual dist paths and compare parsed public schema to shipped source.
- T008. Real packed offline install, use unrelated cwd with misleading local schema and golden; infer nothing from cwd. Deny network and omit credentials; independently check output subject digests, raw report hash and validation. Run focused/full repository gates, formatting/anchors where applicable and verify existing workflows/locks untouched.
- T009. Hand back exact changed paths and controls. Root handles PR/review, not ingestion, signing or external publication.

## Activity Log

- 2026-12-01T12:57:10Z – codex – shell_pid=511694 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Thirty focused tests, both typechecks, build, canonical docs checks, Astro 22 pages and sealed offline package passed. Unknown command and parsed-byte hash controls fail before the candidate. CLI emits unsigned output only.
- 2026-12-01T13:04:35Z – codex – shell_pid=511694 – Thirty focused tests, both typechecks, build, canonical docs checks, Astro 22 pages and sealed offline package passed. Unknown command and parsed-byte hash controls fail before the candidate. CLI emits unsigned output only.
- 2026-12-01T13:04:38Z – codex – shell_pid=531387 – Started review via action command
