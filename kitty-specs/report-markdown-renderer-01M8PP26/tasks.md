---
model: gpt-6.2-astra
---

# Tasks — Markdown report renderer

One lane, sequential: WP01 → WP02 → WP03. Model routing uses node-norris as implementer and reviewer-renata with independent high-reasoning review for each WP. The source of authorization and hand-back stays the assigned mission and lane.

| WP | Subtasks | Depends on | Profile and reasoning |
| --- | --- | --- | --- |
| [WP01](tasks/WP01-markdown-parts.md) | T001–T004, shared render primitives | none | node-norris, gpt-6.2-astra |
| [WP02](tasks/WP02-markdown-envelope.md) | T005–T008, pure public rendering | WP01 | node-norris, gpt-6.2-sol |
| [WP03](tasks/WP03-markdown-output.md) | T009–T014, writer, packaging and compatibility | WP02 | node-norris, gpt-6.2-astra |

## Shared-file protocol

| Owner | Editor | Allowed edit |
| --- | --- | --- |
| WP01 | WP02 | Import shared parts; if refinement is necessary, return to WP01 owner and reviewer or record a scoped allowance before editing its file. |
| WP02 | WP03 | Import the renderer and ownership check from the dedicated module, preserving the public output format. |
| WP03 / #93 | #94 owns its own CLI block | #93 forwards formats at the existing capture request only. #94 adds a separate report merge command group. Keep the CLI block edits disjoint and preserve both on a rebase. |
| WP03 / #93 and #94 | Each in its named assertion position | In `tests/report/release-contract.test.ts` #93 inserts one separate `groups.map` line for Markdown siblings beside the root JSON map. #94 appends its exact merged fixture paths after the existing control entries. Keep the base JSON and control paths, both additions and the original exact sorted assertion on integration. Avoid changing the legacy corpus, package whitelist or frozen contract files. |
| Orchestrator | Orchestrator only | Status, generated planning artifacts, staged scope/key checks, history fold and outbound operations. |

## Hand-back points

After each WP send exact paths, controls, logs, limitations and restored results. Only the orchestrator stages, commits and moves status. Any required frozen-contract change, in-flight overlap that cannot preserve both behaviors, or out-of-map edit is a hand-back before editing. Reviewer repeats focused controls independently on disposable working copies. Report pack and installed-consumer evidence only after the actual artifact passes.

## Implement-phase orchestration rules

Materialize the lane after all design gates and approve each dependent WP before the next claim. Implement only in the lane. One top-level heavy command at a time. Keep negative-control and raw logs outside the repository. Run staged scope and key checks at each hand-back and integration; regenerate generated files from authoritative state. Fold one planning commit and one green commit for each WP. No planted code or red push. The clean ordinary PR verifies hosted checks; normal owner review/merge follows.

## Rulings

Markdown receives the frozen M10 report rather than reconstructing verdicts. Metadata recipe JSONs are exercised through offline tests and are not goldens. Existing package whitelist is sufficient. Renderer and merge are independent at source and runtime. No operator credential, runner or service configuration is needed.

## WP01 — Render shared evidence parts as literal Markdown

Dependencies: none. [Work package](tasks/WP01-markdown-parts.md)

- [x] T001 Establish evidence controls.
- [x] T002 Define inert literal encoding and locations.
- [x] T003 Compose common evidence.
- [x] T004 Verify shared parts and communicate seam.

## WP02 — Assemble the complete stable report Markdown

Dependencies: WP01. [Work package](tasks/WP02-markdown-envelope.md)

- [x] T005 Pin leading block, nested layout and statuses.
- [x] T006 Render every frozen variant through the shared parts.
- [x] T007 Group findings by rule and add artifact identity.
- [x] T008 Verify the renderer and hand off public entry.

## WP03 — Publish Markdown side files and packaged goldens

Dependencies: WP02. [Work package](tasks/WP03-markdown-output.md)

- [ ] T009 Verify untouched behavior and add report formats.
- [ ] T010 Preserve writer integrity across formats.
- [ ] T011 Add twelve deterministic packaged goldens.
- [ ] T012 Prove CLI, privacy and legacy parity.
- [ ] T013 Prove independent protective controls.
- [ ] T014 Verify and hand back.
