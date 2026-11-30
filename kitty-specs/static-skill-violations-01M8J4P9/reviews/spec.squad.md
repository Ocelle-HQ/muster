# Specification squad review · muster #74

**Reviewed artifact** [spec.md](../spec.md)

| Round | Seat | Disposition |
|---|---|---|
| R1 | Three Sol review lenses | Raised gaps in how the specification demonstrates paired matching, CLI compatibility, and malformed-entry handling. |
| R2 | Astra synthesis | Deduplicated review findings. The subset contract and existing manifest schema boundary stand. |
| R3 | Two Sol refuters | Confirmed the acceptance-evidence gaps addressed below. |
| R4 | Astra specification author | Applied the four errata listed below. |
| R5 | Independent Astra review | Verified all four dispositions and found no new issues. |
| R6 | Orchestrator | PASS. |

## R4 dispositions

| Erratum | Specification anchor | Applied change |
|---|---|---|
| E-1 | SC-001 | Added a cross-pair negative case that fails when the path and severity exist on separate findings. |
| E-2 | NFR-001 | Scoped repeatability to static-only invocations. |
| E-3 | SC-003 | Added two identical-input runs outside the manifest directory and a mixed-run check for skipped-case aggregation. Existing CLI assertions may supply evidence where sufficient. |
| E-4 | SC-004 | Added representative malformed array entries and required a subsequent valid case to complete successfully. |
