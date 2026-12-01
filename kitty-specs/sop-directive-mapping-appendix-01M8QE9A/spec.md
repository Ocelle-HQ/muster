# Restore the SOP directive-mapping appendix

Issue #58 · M2 requirement 010 and acceptance check AC-5 · Product base `715ec67`

The issue requires “sop-rule-taxonomy v1.1 appendix (D5 table)” and three normative documents. All three documents exist. The SOP rubric ends at the generic citation format. Restore the author guidance approved on the M2 lane without changing the shipped grading contract.

| ID | Requirement |
| --- | --- |
| FR-001 | Append the substantive five-part directive mapping from approved muster commit `71d371b9a4eee99f74f2d1289cc19a132171c83f`. Preserve the existing rubric prefix byte-for-byte, including normative front matter, date, version and citation examples. |
| FR-002 | Explain verbatim integrity-rule candidates for ruleText, validation criteria for judge rubricText, and the per-rule decidability and subject-matter tests across all five binary and two judge classes. Include one class per mapped rule, ambiguity resolution and documented exclusions. |
| FR-003 | Restore enforcement-tier guidance, the no-fields exception, and a pinned directive file URL for source.supporting (coded and uncoded filenames). Preserve the SOP rubric as source.normative. Distinguish upstream schema facts, conventions and muster judgments. |
| C-001 | One additive document edit. Preserve runtime rubric pins, grading semantics, manifest formats, existing normative documents and historical mission records. |
| NFR-001 | Attribute upstream facts to the immutable Spec Kitty commit pinned by the shipped example, including the scope of any corpus counts. Validate the author guidance against the actual manifest and grader contracts. |

## Success criteria

- **SC-001** Baseline lacks the mapping. A reviewer can locate each of the five restored topics and trace its substance to the approved lane.
- **SC-002** Current pinned upstream schema and corpus support every schema, exception and filename claim. The author can follow a resolvable full-SHA supporting link. Enforcement advice is explicitly author guidance subject to the actual adapter contract.
- **SC-003** Prefix-byte comparison and one-file scope check pass; all three M2 docs retain normative headers. Citation and register checks pass. Existing runtime citations remain valid.
