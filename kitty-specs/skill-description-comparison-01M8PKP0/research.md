# Research and probe evidence

Researcher Robbie traced [M21 collection](../../src/cli/skills-compare.ts), [manifest loading](../../src/adapters/skills/compare-manifest.ts), [grading](../../src/adapters/skills/compare.ts) and the [published rubric](../../docs/rubric/skills-compare.md). The v1 manifest rejects extra query keys. The native grading denominator counts attempted labeled observations. Split metadata belongs in a separate ID list. Offline attribution needs a second, scheduled denominator. Same-origin root and /v1 identify distinct transport paths. Equal indeterminate identities establish no comparable deployment. A serial repeat index is not a paired random seed.

Planner reproduced the built collector with Node v22.23.5. From a built checkout run:

```sh
node examples/skills-compare/scripted.mjs
```

The driver exited 0 after checking the collector child exited 1. Output schemaVersion 1, completed, track-order then manage-return, one repeat, model scripted-example, auto and empty sampling. All four attempts ran. Outbound selected tracking, returned selected tracking, address abstained and unresolved recorded endpoint_error. Echoed totals were 2 correct of 3 scored on 4 scheduled. The endpoint used loopback with a dynamic port, path /v1. Re-running the driver separately may change the port. Use a shared listener for the M22 pair. WP01 first repeats this probe and feeds its stdout into the new parser. A partial completed row, reordered records and variant sampling/tool choice are synthetic tests because today's collector emits all repeats and fixed controls.

The existing scripted runner exercises the installed dist binary; package.json includes examples, dist and src and excludes docs and tests. Place the entire runnable walkthrough under examples and verify it from the tarball. The existing collector lacks cassette replay. Use fresh revised requests. BYOM credentials come only from existing environment configuration.
