# Opt-in Skills competition

```yaml
distractorTools:
  - name: trip-planner
    description: "Suggest itineraries and packing lists for a planned trip."
```

This optional field belongs on a `type: behavioral`, `isControl: false` case in a `skills run` manifest. The list is nonempty. Each item requires exactly `name` (1–64 ASCII letters, digits, underscores or hyphens) and `description` (nonblank string). Preserve spelling, description and list order on the offered request. Reject names colliding case-insensitively with another competitor, the current target name or `rigged-impossible-control`. Reject an opted-in case when its effective target name is `rigged-impossible-control`, even with `isControl: false`, because the grader independently recognizes the slot-zero name. Use the same case-insensitive reserved-name comparison. This check is scoped to opt-in cases. An invalid declared configuration is a manifest execution error (exit 2) before provider selection or cassette loading. AJV and preflight diagnostics use field location and a reason and omit actual inline descriptions. Keep unrelated legacy validations at their current boundary.

The original target from `SKILL.md` is the first tool and the only counted name. Both axes receive the full list. Selecting a competitor on should-trigger is a target miss. On near-miss, a target selection is a false positive; an abstention and a competing selection are both target non-selections. Transport errors and suite/control interpretation keep existing semantics. The original CLI and report shapes remain.

Existing cassettes for unchanged absent-field cases keep request identity. Adding, removing, editing or reordering tools changes the corresponding request identity. Record a compatible illustrative tape for opted-in cases when replay is needed. Keep the existing Skills suite-ID calculation from raw manifest bytes. A valid replay with mismatched recorded requests uses the existing stale failure. No fallback to a live provider. Compare exposes arbitrary routing identities and Diff compares revisions.
