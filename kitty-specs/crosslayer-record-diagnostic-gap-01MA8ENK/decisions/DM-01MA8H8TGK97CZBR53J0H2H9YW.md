# Decision Moment `01MA8H8TGK97CZBR53J0H2H9YW`

- **Mission:** `crosslayer-record-diagnostic-gap-01MA8ENK`
- **Origin flow:** `plan`
- **Step id:** `plan.approach`
- **Input key:** `approach`
- **Status:** `resolved`
- **Created:** `2026-12-20T01:32:43.923451+00:00`
- **Resolved:** `2026-12-20T02:04:31.235461+00:00`
- **Opened by:** `34285209+MOES-Media@users.noreply.github.com`
- **Other answer:** `false`

## Question

What is the high-level implementation approach?

## Options

_(none)_

## Final answer

Single-WP fix: widen doCrossLayerStaticOnly opts to GlobalOpts & Pick<MemoryCassetteOptions,'record'> (PD-001) and add an unconditional noteNoRecordedExchanges gate after successful execution on the --static-only early-return path; test-level pin + help/behaviour consistency check pinning the full diagnostic string (PD-002).

## Rationale

BD-001 option (a) + squad rulings 1-3 folded into plan.md PD-001/PD-002.

## Change log

- `2026-12-20T01:32:43.923451+00:00` - opened
- `2026-12-20T02:04:31.235461+00:00` - resolved (final_answer="Single-WP fix: widen doCrossLayerStaticOnly opts to GlobalOpts & Pick<MemoryCassetteOptions,'record'> (PD-001) and add an unconditional noteNoRecordedExchanges gate after successful execution on the --static-only early-return path; test-level pin + help/behaviour consistency check pinning the full diagnostic string (PD-002).")
