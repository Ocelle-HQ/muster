# Verify and pin offline MCP tool descriptors

Issue #146 · Product base `0a224abb7d6d61912a01d916cd6e81285120e40e`

A maintainer has a local tool descriptor and wants reviewable evidence when a tool is added, removed, or changes its description or input schema. The issue requests one finding for a description-only edit and stable pins under tool/key reordering. Adopt its recommended separate description and input-schema digests, file-only inputs and no heuristic checks.

| ID | Requirement |
| --- | --- |
| FR-001 | Validate the name and input/output schema shapes from an explicitly selected local MCP descriptor against the 2025-06-18 Tool contract. Cite the exact versioned source for shape findings. Distinguish specification requirements from Muster pin policy. |
| FR-002 | Add `tools pin <descriptor.json> --out <pin.json>` to write a deterministic versioned pin from a valid local descriptor. Pin the description and full input schema separately. Detect duplicate tool identifiers, malformed pins and destination conflicts explicitly. |
| FR-003 | Allow an explicit manifest-case opt-in on `tools run` that uses the existing descriptor path. Shape validation is available without a pin. Given a pin, report added/removed tools and per-field changes without changing legacy drift comparison or output for cases without the opt-in. |
| FR-004 | Project new findings into the established `tools` report layer with stable rules, locations, fingerprints and counts. Keep legacy JSON unchanged. Regenerate the tools report fixture and direct derived render/merge artifacts through existing production paths. |
| FR-005 | Provide versioned normative citations, a runnable offline example and a short guide for reviewing and replacing a pin. Document limits of descriptor-shape validation and of pinned fields. |
| C-001 | File input only. Read no live tool list, resolve no remote schema reference and execute no tool. No new runtime dependency, report schema or report-layer changes, hidden-instruction heuristic or alteration of existing drift/selection behavior for an unmodified manifest. |
| C-002 | Source work may be prepared offline. The programme’s #143 release dependency remains a merge/publish gate. Keep any PR draft until authorized. Coordinate with #144 so the later-integrating mission regenerates the affected fixtures through the integrated producer. |
| NFR-001 | Pin bytes and named finding identities are deterministic across tools/object-key reordering, cwd, and machine-local paths. Tests use synthetic descriptors, deny network fallback, and preserve author data on errors. |

## Success criteria

- **SC-001** A one-character description edit yields exactly one description finding. An independent input-schema edit yields a schema finding for the same tool. Added and removed names are reported once each. Repeat after reordering tools and object keys. Pins are byte-identical and unchanged tools produce no finding.
- **SC-002** Positive and negative MCP shape fixtures prove required string name, unique tool identity, required object-level input schema and optional object-level output schema. Each normative failure names its field/entry and cites the actual Tool contract. Invalid JSON, incompatible descriptor shape and malformed pin take the documented execution path.
- **SC-003** Real opt-in CLI tests deny outbound fetch, exit according to the agreed contract, prove report validation and stable finding fingerprints, and compare untouched legacy human/JSON/status triples from a frozen base. Pin writer fails without modifying existing source or pin files.
- **SC-004** The example exercises the public commands. The canonical rubric/register gates, typechecks, tools tests, report producers, renderers and stack regeneration pass. Record exact regenerated outputs and confirm every unrelated fixture is byte-identical.
