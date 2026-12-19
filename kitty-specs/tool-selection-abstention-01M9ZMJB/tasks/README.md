# Tasks Directory

This directory contains work package (WP) prompt files.

## Directory Structure (v0.9.0+)

```
tasks/
├── WP01-setup-infrastructure.md
├── WP02-user-authentication.md
├── WP03-api-endpoints.md
└── README.md
```

All WP files are stored flat in `tasks/`. Status is tracked in `status.events.jsonl`, not in WP frontmatter.

## Work Package File Format

Each WP file **MUST** use YAML frontmatter:

```yaml
---
work_package_id: "WP01"
title: "Work Package Title"
dependencies: []
requirement_refs: []
planning_base_branch: "feat/tool-selection-abstention"
merge_target_branch: "feat/tool-selection-abstention"
branch_strategy: "Planning artifacts were generated on feat/tool-selection-abstention; completed changes must merge back into feat/tool-selection-abstention."
created_at: "2026-12-16T00:00:00Z"
subtasks:
  - "T001"
  - "T002"
history: []
agent_profile: ""
model: "sonnet"
authoritative_surface: "src/"
create_intent: []
execution_mode: "code_change"
owned_files:
  - "src/example.ts"
tags: []
tracker_refs: []
---

# Work Package Prompt: WP01 – Work Package Title

[Content follows...]
```

## Status Tracking

Status is tracked via the canonical event log (`status.events.jsonl`), not in WP frontmatter.
Use `spec-kitty agent tasks move-task` to change WP status:

```bash
spec-kitty agent tasks move-task <WPID> --to <lane>
```

Example:
```bash
spec-kitty agent tasks move-task WP01 --to doing
```

## File Naming

- Format: `WP01-kebab-case-slug.md`
- Examples: `WP01-setup-infrastructure.md`, `WP02-user-auth.md`
