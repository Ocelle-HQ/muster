# Spec squad for #101

R1–R3 findings and disposition

The lenses checked native empty-environment gates, full tool payload fidelity, stale negative-axis behavior and replay provenance. The squad found native replay should identify itself without an extra report flag and that secrets can occur in raw tool member names.

R4–R5 corrections and verification

The author made native behavioral replay markers explicit, including stale playback. It screens names and values, preserves complete clean tool payloads, and distinguishes stale observations from native skip or passing nontrigger behavior.

R6 PASS. No residual blocker.
