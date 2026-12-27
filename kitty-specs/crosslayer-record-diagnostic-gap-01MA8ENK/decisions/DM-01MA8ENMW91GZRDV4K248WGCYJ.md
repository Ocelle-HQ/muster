# Decision Moment `01MA8ENMW91GZRDV4K248WGCYJ`

- **Mission:** `crosslayer-record-diagnostic-gap`
- **Origin flow:** `specify`
- **Step id:** `specify.scope_boundaries`
- **Input key:** `scope_boundaries`
- **Status:** `resolved`
- **Created:** `2026-12-20T00:47:18.409323+00:00`
- **Resolved:** `2026-12-20T00:54:36.848406+00:00`
- **Opened by:** `34285209+MOES-Media@users.noreply.github.com`
- **Other answer:** `false`

## Question

What is explicitly out of scope for this Mission?

## Options

_(none)_

## Final answer

Out of scope: recording-policy or cassette-format changes; new recording surfaces; any command other than crosslayer run (--static-only is registered only there); the --static-only --replay silence (recorded as an observation, not a requirement).

## Rationale

Derived from issue #232 acceptance bullet 2 and the single --static-only registration site (src/cli/index.ts:3123-3126).

## Change log

- `2026-12-20T00:47:18.409323+00:00` - opened
- `2026-12-20T00:54:36.848406+00:00` - resolved (final_answer="Out of scope: recording-policy or cassette-format changes; new recording surfaces; any command other than crosslayer run (--static-only is registered only there); the --static-only --replay silence (recorded as an observation, not a requirement).")
