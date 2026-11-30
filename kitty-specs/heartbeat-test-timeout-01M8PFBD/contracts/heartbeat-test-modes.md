# Heartbeat fixture test modes

| Mode | Endpoint handling | Expected behavior | Budget |
| --- | --- | --- | --- |
| Ordinary full-manifest fixtures | Temporarily remove MUSTER_ENDPOINT and MUSTER_BASE_URL while awaiting the runner. | Execute the static/interval cases and original sort/count/determinism assertions. The three behavioral entries skip. Zero makeClient constructions and zero chat calls. | Existing Vitest default |
| Stubbed behavioral fixtures | Use their scoped synthetic configuration and explicit client stubs. | Exercise the existing graders, failures and controls; restore spies and both environment values. | Existing Vitest default |
| Dedicated configured case | Resolve the caller’s effective endpoint before ordinary fixture overrides. | Skip without a target. Otherwise verify hb-behavioral-001/002/003 exist, are unskipped, have boolean verdicts and lack a skip reason. | 600,000 ms for this case alone |

### Selection and isolation

| Canonical | Alias | Dedicated target |
| --- | --- | --- |
| absent | absent | skipped |
| A | absent | A |
| absent | B | B |
| A | B | A |
| empty | B | B |
| empty | empty | skipped |

A and B denote distinct synthetic targets during verification. Check the actual destination and number of completed successful responses. Preserve both environment keys’ original own-property presence and exact value after normal completion and thrown failure. Serialize tests that change worker-global state.

### Timeout control

Use an in-process, default-deny transport with a real 600 ms delay per request and no socket fallback. Run the same dedicated case and trials twice, changing only its per-test budget. At 5,000 ms require the timeout diagnostic; at 600,000 ms require successful completion and all three original case assertions. Capture started and completed calls separately. Keep the artificial delay in scratch. The implementation and independent review logs supply measured results.
