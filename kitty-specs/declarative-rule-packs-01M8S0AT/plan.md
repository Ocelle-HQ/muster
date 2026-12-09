# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Pinned dev `243471f0eab1812442a65a06ab6c0fa85c7b2a73`. Use the repository Node 22 and package-manager 10.27.0, installed lockfile dependencies only. No service credentials, external inputs, or GitHub settings. Follow the byte and waiver contracts in contracts/.

| Concern | Proof and boundary | Owner |
|---|---|---|
| IC-01 Declarative input | Validate exact keys and local graph before native processing. Prove parsers never import or fetch and that limits bound accepted work. | WP01 |
| IC-02 Match semantics | Use Markdown and YAML as passive data. Closed matcher union, deterministic normalized LF behavior and literal comparisons. | WP02 |
| IC-03 CLI and policy | Strict RFC primary read reuse, keep ordinary adapter and no-pack path, exclude protected errors from baseline-only acceptance, return project gate. | WP03 |
| IC-04 Reporting | Use the #144 raw capture, additive layer and revision metadata and #147 causality. Validate generated and legacy bytes with merge. | WP03 |
| IC-05 Downstream usability | Execute the packaged example; document #155 invocation and #96 consumer evidence. | WP04 |

Keep organization rules separate from the normative built-in checker. Stage pure config and evaluation before integration. Distinguish invalid pack, matcher finding and active suppression in tests. Report writers must know pack origins through invocation-local buffer observations, not through a lookup, a later read or a generated authority table. Audit latest dev for CLI, policy and schema overlap before claim. Native source code and rule implementations remain owned by their current adapters.
