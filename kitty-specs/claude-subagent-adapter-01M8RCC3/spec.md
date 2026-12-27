# Claude Code subagent static validation

[Issue #149](https://github.com/Ocelle-HQ/muster/issues/149) asks to “Tell an author, before merge, that a file under `.claude/agents/` will not load the way they expect.” A project directory author receives field and duplicate-name findings with independently reviewable provenance. A normal project checkout supplies an offline acceptance run.

| ID | Requirement |
| --- | --- |
| FR-001 | Parse top-of-file YAML frontmatter on regular Markdown definitions under one supplied directory. Each requested field is checked, and missing `name` or `description` is an error. Bad YAML is a separate error. |
| FR-002 | Report documented hard name constraints separately. Warn about unsupported finite enum values and unknown top-level field spellings; include the field name. Preserve the documented full model ID alternative. |
| FR-003 | Report one error per exact duplicate name across the requested tree, including every participating relative path. |
| FR-004 | Link each emitted finding to one rule in the canonical rubric. Each rubric rule quotes the relevant vendor text with the fetch date, separates project policy, and has passing and failing examples in executable fixtures. Index vendor-documentation citations separately from normative citations and record source drift as a gap. |
| FR-005 | Use the checker in the existing CI workflow over the project's own tree. Document the 17 existing project `roles` warning exceptions and preserve agent source files. |
| FR-006 | After [#144](https://github.com/Ocelle-HQ/muster/issues/144), expose the checker through the approved directory CLI and report contract, with a checked-in example report. |
| NFR-001 | Repeated offline runs over identical input yield identical sorted results. No credentials, remote providers, Claude process, tool execution, or user configuration. |
| C-001 | Plain adapter module. No runtime dependency additions and no new imports from `src/core/`. |
| C-002 | Select only the requested project directory and regular Markdown files below it. Behavior of hooks, tool selection, unrelated Claude file formats and cross-scope precedence is outside scope. |
| C-003 | The #144 report layer and contract must be available before WP02 claim. CLI spelling is proposed during WP02 design refresh and does not become an interface in WP01. |
| SC-001 | The focused fixture matrix fails first for the intended missing/incorrect behavior and passes with complete citation coverage. |
| SC-002 | The real own-tree run has zero errors and exactly 17 documented `roles` warnings on the audited baseline. |
| SC-003 | After #144, repeated CLI reports match byte-for-byte, validate against the published layer/schema and the existing required CI job catches a planted invalid agent. |

Design decisions for independent review: use the file-level vendor rules as documented on 2026-12-01; treat missing-name Markdown as a project error under the requested path; use warning severities for unsupported optional settings; keep the own-tree warning exceptions auditable without filtering general adapter results.
