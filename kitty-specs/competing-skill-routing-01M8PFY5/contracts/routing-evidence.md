# Single-run routing evidence

The comparison command emits one versioned result for the offered skills and labeled queries. The [data model](../data-model.md) defines its fields. The shipped [grading rubric](../../../docs/rubric/skills-compare.md) describes how to interpret counts and compare compatible settings across runs.

A downstream consumer should join queries by their IDs, retain the candidate order and description fingerprints, and check the model and endpoint identity before interpreting changes. An indeterminate deployment identity leaves comparability unresolved.
