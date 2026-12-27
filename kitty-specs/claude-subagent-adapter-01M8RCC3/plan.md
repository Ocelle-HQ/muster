# Plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Use one lane for WP01 and WP02, with independent review before each hand-back and external dependency gating WP02. The artifact is design authoring input. Orchestrator owns squad, analyze, claims, integration, and publishing.

| Concern | Decision | Location |
| --- | --- | --- |
| IC-01 citation provenance | Use separate named vendor-documentation class while preserving the normative table rules. Cite vendor skip and frontmatter sections with exact excerpts and fetch date. Record drift and own-tree exceptions in the canonical gap page and follow existing mirror conventions. | WP01 rubric and adapter rule table |
| IC-02 filesystem and YAML | Read one explicit real directory and scan regular Markdown files recursively without following symlinks. Use existing yaml package with unique keys, fail closed on invalid UTF-8/invalid YAML or ambiguous mappings and enforce bounded alias conversion. Complete ordered findings only from a successfully read tree. | WP01 adapter and test fixtures |
| IC-03 semantics and ordering | Use only documented name restrictions. Compare raw scalar names exactly and use UTF-16/code-unit ordering for path, rule and discriminator. Preserve the full model ID family as an open contract. | WP01 |
| IC-04 repository control | Run the independent adapter on tracked agents. Keep `roles` external to the vendor allowlist, and assert exact filenames and warning identity in an own-tree test. | WP01 test, WP02 required CI confirmation |
| IC-05 report revision | Read landed #144 layer, stable fingerprints, digests and finding locations. Hold CLI syntax, report schema mapping and derived fixture regeneration until it is known. No report schema ownership here. | WP02 refresh |
| IC-06 release interoperability | Existing CLI/report commands retain their behavior. Add entry at a stable integration point after existing cited branches. Use existing required job; avoid creating a new required check. | WP02 |

Use Node 22 per AGENTS and installed `yaml` from the existing lockfile. No new package, runner, action, or service. Read [research.md](research.md) and [the offline contract](contracts/offline-adapter.md). Before committing, confirm exact staged scope and key confinement. Independent verification repeats the representative reds in scratch, focused suite, both typechecks, and canonical rubric/drift gates. Heavy work uses the shared `heavy` wrapper once per invocation.

WP02 needs the exact landed #144 SHA and may require ownership refresh after inspecting the real integration points. Refresh planning and rerun analyze before the second claim. Do not execute a speculative CLI fallback, introduce a provisional layer, or add a report fixture outside the sanctioned producer. No operator credentials or runner settings required for offline proofs.
