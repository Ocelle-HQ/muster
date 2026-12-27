# Issue matrix — recording-policy-consistency-01M9PG3K

Per FR-037 of the spec-kitty-mission-review skill Gate-4. One row per issue referenced in spec.md.

| Issue | Title | Verdict | Evidence ref |
|-------|-------|---------|--------------|
| #212 | [M44] recording-policy-consistency - re-recording a cassette follows one rule everywhere | in-mission | this mission: branch feat/recording-policy-consistency; the mission PR will carry Closes #212; verdict flips to `fixed` at merge |
| #204 | [Programme] muster v2.0.0 release readiness — tracking (M37–M45) | deferred-with-followup | spec.md mission-source paragraph: M44 of wave 2; the programme tracker stays open until all wave missions land |
| #203 | feat!: release muster 2.0.0 under the @ocelle npm scope (draft PR) | deferred-with-followup | spec.md BD-001: wave 2 started before the release gate on operator instruction; the include-in-2.0.0-vs-fast-follow decision is deferred to landing |
| #210 | [M42] cli-output-accuracy (sibling mission) | deferred-with-followup | spec.md C-004: M44 and M42 edit disjoint REGIONS of src/cli/index.ts (M44 ≈ :887-969/:1046/:1397-1399/:2941-2955); tracked in mission #210 |
| #211 | [M43] cassette-integrity (sibling mission) | deferred-with-followup | spec.md C-003 + post-merge follow-ups: M43 WP1's throw site memory-cassette.ts:56 is hunk-adjacent to this mission's optionalFile deletion; coordination only if M43 starts and picks digest/binding options |
| #213 | [M45] examples-docs (sibling mission) | deferred-with-followup | spec.md mission-source paragraph: wave-2 sibling; no file overlap, tracked in mission #213 |
| #206 | [M38] secure-dependencies (wave-1 sibling) | deferred-with-followup | spec.md mission-source paragraph: wave-1 sibling cited for programme sequencing only; no file overlap |
| #218 | feat: [M37] stable-test-gate — deterministic test suite (merged PR) | verified-already-fixed | merged to dev 2026-12-12 (cbdfb18); spec.md baseline-evidence header re-verified every cited site on the mission branch after #218 landed |
| #98 | crosslayer/sop missing-endpoint conventions | deferred-with-followup | spec.md C-004: the conventions stay as they are; referenced as context for the region-disjointness check, no action in this mission |

Valid `Verdict` values: `fixed`, `verified-already-fixed`, `deferred-with-followup`, `in-mission` (being fixed by a later WP in this mission; must reach a terminal verdict before mission `done`).