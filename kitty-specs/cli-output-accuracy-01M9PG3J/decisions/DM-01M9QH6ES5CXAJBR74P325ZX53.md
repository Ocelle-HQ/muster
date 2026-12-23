# Decision Moment `01M9QH6ES5CXAJBR74P325ZX53`

- **Mission:** `cli-output-accuracy-01M9PG3J`
- **Origin flow:** `specify`
- **Slot key:** `bd-004`
- **Input key:** `bd-004`
- **Status:** `resolved`
- **Created:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

DQ-3 (owner element): BD-002 fixed attribution for connection/endpoint-class failures but never said whether a REACHABLE endpoint returning HTTP 401/500 counts. Which failure classes get the new "no reachable endpoint" attribution?

## Options

- (a) connection-class only (unreachable/fetch-throw); HTTP-status failures keep current wording
- (b) include HTTP-status failures in the endpoint-class attribution
- (c) defer to plan phase

## Final answer

(a) connection-class only (unreachable/fetch-throw); HTTP-status failures keep current wording

## Rationale

"No reachable endpoint" would be false for a reachable server; HTTP-status failures are an auth/server-error class, not a missing-endpoint class. Plan adds a typed client error to separate the classes (the shared `chat request to <host> failed:` prefix at `client.ts:288-305` is only fragilely separable by substring); the "every arm errors" quantifier and the verdict-string resolution (measurement.verdict stays baseline-invalid, string-only change per C-002) ride to plan on the ledger recommendation.

## Change log

- `2026-12-13T11:04:20.000000+00:00` — opened
- `2026-12-13T11:04:20.000000+00:00` — resolved (final_answer="(a) connection-class only (unreachable/fetch-throw); HTTP-status failures keep current wording")