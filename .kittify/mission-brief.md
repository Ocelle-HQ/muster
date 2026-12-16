<!-- spec-kitty intake: ingested from /tmp/m43-brief.md at 2026-12-15T18:08:26.247571+00:00 -->
<!-- brief_hash: 63839442feaa4bfc9a519354cd98225fb3f28feb5edb517279852311c30be477 -->

# [M43] cassette-integrity — replayed cassettes carry stated, checked integrity semantics

Source: https://github.com/Ocelle-HQ/muster/issues/211 (Ocelle-HQ/muster#211, wave 2 of programme #204)

## Mission brief

| Field | Value |
| --- | --- |
| Slug | `cassette-integrity` |
| Programme | #204, wave 2 — post-release: may start after 2.0.0 publishes; does not gate PR #203 |
| Dependency | None on other missions. OQ-6 gates WP2 onward; #144 (open) is adjacent scope for WP3 option (c) only. |

Give replayed cassettes explicit integrity semantics.

Robbie found that replay keys exchanges by `(kind, requestHash, ordinal)` where the hash covers **the request only** (src/core/cassette/hash.ts:31); no response digest, file checksum, or signature exists anywhere in `src/core/cassette/` (types.ts:109-113: suiteId is informational). The documented model (docs/guides/cassette-format.md §4.3) matches the code. Tamper experiments at the dev SHA: tampering all recall responses flips the case to FAIL via the deterministic grader (detected through grading, not a cassette check); a **1-of-3 tamper silently passes** — the dangerous window; structurally corrupt JSON surfaces as an unpolished `unexpected error: Invalid cassette JSON` (src/cli/memory-cassette.ts:56). `replayed: true` attests provenance (cassette-sourced), not integrity (cassette unmodified). Whether that threat model is acceptable is an owner call. No open issue covers this (#144 is adjacent scope for the report-binding option only).

## Work packages

1. **Clean up the structural-corruption path.** Handle `Invalid cassette JSON` as a proper cassette error (stale/errored case or clean exit-2 message) instead of "unexpected error". Small, orthogonal, no format change; do this regardless of OQ-6.
2. **Integrity-model decision** (OQ-6 below), recorded in this issue.
3. **Implement the chosen model**: (a) document the threat model + `replayed: true` semantics in `docs/guides/cassette-format.md` (zero code risk). (b) per-case response digests verified at load (format + `schemaVersion` change, migration of every recorded suite — fixtures and user recordings). (c) bind cassette digests into reports via #144's binding revision (a report names the cassette bytes behind a verdict — detects post-hoc drift, not at replay time; coordinates with open mission #144).

WP3 depends on WP2's decision; option (c) additionally depends on #144.

## Acceptance

- [ ] Structurally corrupt cassette JSON produces a proper cassette error (clean exit-2 message or stale/errored case), not "unexpected error"; a test covers it — this lands regardless of OQ-6.
- [ ] The OQ-6 decision and its reason are recorded in this issue before the integrity work.
- [ ] The chosen model is implemented as decided: (a) the guide states the threat model and the `replayed: true` provenance-not-integrity semantics, including the demonstrated 1-of-3 tamper window. (b) per-case response digests are verified at load and every recorded suite is migrated. (c) reports name the cassette bytes behind a verdict, coordinated with #144.

## Operator decisions (recorded 2026-12-15, orchestrator ask)

- **OQ-6 = (b)+(c)**: per-case response digests verified at load AND cassette digests bound into reports via the existing binding revision (#144/#176, in dev). Reason: (b) is the only option closing the demonstrated replay-time 1-of-3 silent-pass window; the binding revision is already in dev so (c) is unblocked and additive; release is held, so the format-change migration cost is at its lowest pre-publication.
- **Scope = full mission** in one go (WP1 corruption-path fix + tests, decision recorded, chosen model implemented).
- **Timing departure**: wave-2 issues are marked post-release ("may start after 2.0.0 publishes"); the operator explicitly started this mission with releases on hold. Recorded as an operator-directed departure.

## Scope

No cassette-format change unless OQ-6 picks (b) — it does. The #144 report-binding work stays in #144 (its revision is in dev via #176). No signature or key-management work. No change to the replay keying itself.
