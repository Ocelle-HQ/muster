---
version: "1.0.0"
date: "2026-07-31"
status: "normative"
---

# Rubric Index

This page is the index over every rubric document muster
publishes under `docs/rubric/`. It exists to satisfy the charter's
cite-a-source rule ("every check cites a normative source, upstream **or
ours**") mechanically rather than aspirationally (FR-002): a rubric a
checker cites but that isn't listed here, or a citation inside a listed
rubric that has drifted off its real target, is a defect this index and its
companion script are built to surface.

`citation-count` below is **informational only** — it counts how many
`` `symbol` (`file:line[-line]`) `` code anchors a rubric file currently
makes. `drift-check-status` is **populated by `scripts/check-rubric-citations.mjs`,
not hand-maintained** — do not hand-edit either column expecting it to stay
accurate; run the script (`node scripts/check-rubric-citations.mjs`) to get
the real, current answer. This index's own text only records which
adapter(s)/check(s) cite each document, which is the one column the script
does not (and cannot) infer on its own.

| rubric-file | cited-by | citation-count (informational) | drift-check-status |
|---|---|---|---|
| [`a2a-card-input.md`](a2a-card-input.md) | `src/adapters/a2a/card.ts` `formatInvalidCardDiagnostic` (the A2A adapter's invalid-card diagnostic, consumed by the suite grader `gradeStaticLintCase` and the single-file `muster check --adapter a2a` guard) | 0 | populated by script |
| [`crosslayer-contradiction-gate.md`](crosslayer-contradiction-gate.md) | `src/crosslayer/contradiction-lint.ts` (the cross-layer contradiction lint's subject-matter gate; findings carry the in-code constant `MUSTER_RUBRIC_CITATION`, not yet a `file:line` anchor to this document) | 0 | populated by script |
| [`memory-utilization-taxonomy.md`](memory-utilization-taxonomy.md) | `src/adapters/memory-utilization/` (the `memory-utilization` adapter's `rubricCitation` field on every emitted finding) | 0 | populated by script |
| [`refusal-grading.md`](refusal-grading.md) | `src/crosslayer/rule-survival.ts` (the shared three-tier refusal grader — rubric citations at the section banner :165 and the DECISION-token docstring :183, both unchanged pre-insertion anchors, and in the `gradeRefusalResponse` docstring, shifted :391 → :448 by mission refusal-grading-boundaries-01MADEEE) and `src/crosslayer/manifest-runner.ts:68` (the manifest `blockTokens` doc comment) | 16 | populated by script |
| [`report-evidence-model.md`](report-evidence-model.md) | Versioned report producers, validators and downstream renderers | 0 | populated by script |
| [`skills-compare.md`](skills-compare.md) | `src/adapters/skills/compare.ts` (competing route selection and scoring) | 0 | populated by script |
| [`skills-trigger-taxonomy.md`](skills-trigger-taxonomy.md) | `src/adapters/skills/trigger.ts`, `src/adapters/skills/types.ts` (the Agent Skills adapter's behavioral trigger-conformance grader, `runTriggerConformance`) | 15 | populated by script |
| [`sop-rule-taxonomy.md`](sop-rule-taxonomy.md) | `src/adapters/openclaw-sop/` (every SOP manifest entry's `source.normative` field cites this document by path, per FR-009 of the SOP adapter's own spec) | 0 | populated by script |
| [`spec-kitty-behavioral-axes.md`](spec-kitty-behavioral-axes.md) | **Not consumed by any muster adapter.** Written to unblock the downstream M4 mission (Spec Kitty issue `MOES-Media/spec-kitty#24`), which pastes this document's `rubricText` blocks verbatim into its own `JudgeAssertion`s — muster's own `spec-kitty-profile` adapter is entirely static and does not use it (see the document's own Introduction). Its Integration Contract section cites muster's own SOP judge (`src/adapters/openclaw-sop/judge.ts`) as prior art for one structural detail, in a comma-separated style the checker doesn't parse (see "Known blind spot" below). | 0 | populated by script |
| [`spec-kitty-profile-taxonomy.md`](spec-kitty-profile-taxonomy.md) | `src/adapters/spec-kitty-profile/` (the Spec Kitty agent-profile static conformance adapter) | 0 | populated by script |
| [`tools-mcp-pinning.md`](tools-mcp-pinning.md) | `src/adapters/tools/mcp.ts` (offline MCP Tool shape and canonical pins) | 0 | populated by script |
| [`tools-selection.md`](tools-selection.md) | `src/adapters/tools/` (behavioral tool-selection probes: capability evidence, wire-shape validity, safe failure reasons) | 0 | populated by script |

## Vendor-documentation citations

These rubrics cite published vendor product documentation for the feature and record the date reviewed. Vendor documentation can change independently of this repository. Local validation policies are labeled separately from vendor behavior.

| rubric-file | cited-by | citation-count (informational) | drift-check-status |
|---|---|---|---|
| [`claude-subagent.md`](claude-subagent.md) | `src/adapters/claude-subagent/` (offline Claude Code subagent definitions) | 0 | populated by script |
| [`cursor-rules.md`](cursor-rules.md) | `src/adapters/cursor-rules/` (offline Agents Window project rules) | 0 | populated by script |

## Known blind spot

`scripts/check-rubric-citations.mjs` only recognizes the canonical
`` `symbolName` (`file:line[-line]`) `` grammar — the symbol and the
`` (`file:line`) `` group must be adjacent, both backtick-quoted. Two
pre-existing citations in `spec-kitty-behavioral-axes.md` predate this index
and are **invisible** to the checker by design, not silently passed as
clean, simply never checked: a fully bare "(lines 62-67 of that file)" at
line 21 (no file path or backticks at all), and a comma-separated
`` `buildJudgeSystemPrompt`, `src/adapters/openclaw-sop/judge.ts:62-67` ``
at line 64 (both halves backtick-quoted, but joined by a comma rather than
the canonical `` symbol (`file:line`) `` adjacency). No FR in the mission
that authored this index licenses editing that document's prose, so both
are left as-is; see `docs/rubric/recorded-gaps.md` if a future change wants
to close this gap.

## Contributor guides

See [Migrate a model-response fixture to replay](../guides/cassette-migration.md) for cassette terminology, recording provenance and unit-test migration criteria.

## Normative sources

This index itself makes no grading claims — it only points at the indexed
documents that do. See each document's own "Normative Citation" (or
equivalent) section for its upstream/`[MUSTER-OWN]` provenance.
