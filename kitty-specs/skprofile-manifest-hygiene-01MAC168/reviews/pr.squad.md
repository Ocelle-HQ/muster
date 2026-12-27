# Pre-merge squad — skprofile-manifest-hygiene

Target: the integrated diff against 415bda9. Report-only R1–R3; fixes applied outside the squad, then re-verified. Severity: 5 = most severe.

| Lens | Profile | Result |
|---|---|---|
| L1 hostile inputs | paula-patterns (Sonnet) | 1 sev2, 1 sev1 |
| L2 compatibility, release | architect-alphonso (Sonnet) | 2 sev3 (process), 3 sev2, 1 sev1 |
| L3 fidelity, test strength | reviewer-renata (Sonnet) | 1 sev2, 3 sev1; no FR gap |

- R2 (Opus): 3 FIX, 4 release items, 4 REJ. R3 (Sonnet): all three fixes survive; the CHANGELOG sentence corrected.
- F1: a graded `--report` run no longer records the manifest as `missing` (Windows-only regression test; CI does not run it). F2: CHANGELOG sentence. F3: test for the CLI path display.
- Re-verification (Opus): all three verified, nothing above sev1.

## Release items (operator)

- Merge only after 2.0.0 is published on npm and squash merges are re-enabled, not merely after #203 merges.
- The CHANGELOG `Unreleased` section mixes 2.0.0 entries with this one; sort out when rebasing onto main.
