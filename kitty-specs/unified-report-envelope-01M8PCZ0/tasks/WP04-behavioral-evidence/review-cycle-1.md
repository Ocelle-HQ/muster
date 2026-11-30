---
cycle_number: 1
wp_id: WP04
mission_slug: unified-report-envelope-01M8PCZ0
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-11-30T15:26:01.661959+00:00'
affected_files:
  - path: src/cli/index.ts
  - path: src/cli/report/privacy.ts
  - path: src/cli/report/behavioral.ts
---

# WP04 independent review, cycle 1

Request changes on `63f09ea`.

1. Privacy redaction can collapse distinct catalog identifiers. A projection containing rules `rfc1/§1` and `rfc1/§2` is valid before enrolling short synthetic model and credential values and loses uniqueness after literal redaction. Ensure every emitted ID and reference remains consistent and unique. Preserve catalog strings where appropriate and redact sensitive user-controlled IDs without a many-to-one rewrite. Add a negative control.
2. The report capture scrubs a projection before inserting the raw input identifier and top-level source location. A source basename containing a configured synthetic host or credential therefore bypasses redaction. Keep report identity and writer checks consistent. Obscure the identity and omit location when needed. Test local and external paths, including repeat writes and all privacy switches, without changing legacy streams.
3. The composed-context adversarial observations have no native numerical threshold. Omit the fabricated threshold of 1 in that specific group and update the shape test. Preserve native adversarial attribution and observed counts.

Independently confirmed all 76 legacy triples in both candidate modes and the existing six-group behavior, tests and timing evidence.
