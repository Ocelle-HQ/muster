# Decision Moment `01MA8HN6AXMD2YHEV8RDFY48D3`

- **Mission:** `docs-completeness-01MA8GBH`
- **Origin flow:** `specify`
- **Slot key:** `oq4_endpoint_behavior`
- **Input key:** `oq4_endpoint_behavior`
- **Status:** `resolved`
- **Created:** `2026-12-20T01:39:29.245975+00:00`
- **Resolved:** `2026-12-20T01:39:41.307432+00:00`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

OQ-4 endpoint behavior: (a) docs-only (recommended), (b) fall back to MUSTER_ENDPOINT, (c) emit notice when ignored?

## Options

- (a) docs-only (Recommended)
- (b) MUSTER_ENDPOINT fallback
- (c) notice when ignored

## Final answer

(a) docs-only for 2.0.0; endpoint-lookup unification deferred to issue #214 (3.0 horizon)

## Rationale

Issue #209 round-2 addendum (finding 16): Robbie confirmed the split is deliberate, documented and tested; unification does not fit the frozen pre-2.0.0 surface and became #214. Spec BD-2.

## Change log

- `2026-12-20T01:39:29.245975+00:00` - opened
- `2026-12-20T01:39:41.307432+00:00` - resolved (final_answer="(a) docs-only for 2.0.0; endpoint-lookup unification deferred to issue #214 (3.0 horizon)")
