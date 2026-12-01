# Research — migration boundaries

Product base observed at 715ec67. Issue line references for recall/privacy point to tests/unit/memory/recall.test.ts and privacy.test.ts. The five makeMockClient definitions are independent. In addition the SOP runner defines makeConstantClient and makeJudgeAwareClient, the utilization CLI defines makeMockClientFactory, and tests/behavioral/runner.test.ts defines scriptedClient.

| Existing surface | Decision evidence to collect before edits |
| --- | --- |
| tests/unit/memory/recall.test.ts, privacy.test.ts | Inspect positive cases separately from threshold, leak, error, and rigged-control responses. Compare exact prompt, per-case count/ordinal and original expectation against memory recordings. |
| tests/adapters/openclaw-sop/runner.test.ts | Separate plausible output from fixed refusals, controlled model/judge routing, timing and intentional failures. Inspect all three named helpers; a literal response alone does not determine eligibility. |
| tests/adapters/openclaw-sop/judge.test.ts | Preserve disagreement, swap order, thrown errors, blank response and deterministic judge-parsing controls. Any matching representative case needs unchanged prompts and assertions. |
| tests/adapters/memory-utilization/index.test.ts; tests/memory-utilization/cli.test.ts | Marker/arm/sequence routing and injected error cases construct counterfactuals. Check eligible call sites against actual judged-lift/cap-of-zero evidence before changing any client. |
| tests/behavioral/runner.test.ts | Retain scriptedClient: its advancing cursor and explicit exhausted-script error are the tested control. |

Existing memory and SOP guides explicitly identify fictional inputs and scripted providers. Existing exchanges are actual output of the recorder; those provenance fields do not establish a real model produced the replies. Use verified existing recordings only for tests whose claim they can support. Never author a new recording by self-replaying guessed plausible text. Document absence of a matching genuine recording when applicable; if an eligible test cannot migrate, record concrete mismatch and hand back rather than inventing a counterfactual rationale. Measure baseline before changes. No credentials or external endpoint required.

M16 already exports readCassetteCase and makeCassetteClient. The established corpus contains memory, memory-utilization, SOP, skills, heartbeat and crosslayer recording directories. The current enforcement surface is tests/unit/invariants.test.ts. Existing docs/guides/cassette-format.md describes index, key and collision mechanics; reuse that contract. Inspect each adapter's actual filter/count support before promising selective updates. Verify copy/replace policy preserves untouched case bytes and a consistent index. Never advise editing a response or ordinal to suppress a miss.

At 715ec67 the M16 reader only parses and casts; the decorator uses recorded hash/ordinal keys. The CLI memory/skills loaders verify metadata and request hashes internally. There is no exported cassette validateEntry at this revision (the CTS manifest helper of that name is unrelated). Reuse the production validation path if compatible with the fixture, and use exported SCHEMA_VERSION and computeRequestHash for the test helper preflight. No production API change.
