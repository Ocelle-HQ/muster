# M20 — Cassette fixture migration and operator guidance

> Migration is opportunistic, not exhaustive.

Issue #103 closes epic #104 after the M16 engine and adapter integrations #100–102. Readers need to know which tests actually exercise recorded requests, which intentionally manufacture a counterfactual, and what a replay proves. The source issue supplies decisions D6–D8 and ten acceptance checks. [Issue #103](https://github.com/Ocelle-HQ/muster/issues/103)

| ID | Requirement |
| --- | --- |
| FR-001 | Publish the plausible-output versus counterfactual migration criterion in docs. Resolve all five independent makeMockClient definitions, makeConstantClient, makeJudgeAwareClient, makeMockClientFactory and the retained scriptedClient by exact current path/symbol and one-line reason. Inspect individual cases of mixed-use factories. |
| FR-002 | Supply a shared test-only cassetteClient(load(...)) helper using the existing M16 reader and replay decorator. Migrate eligible matching uses without changing assertions. Verify SCHEMA_VERSION, exact requested caseId and each stored request’s recomputed M16 digest before constructing the client. A stale request fails visibly; no response-list extraction, permissive fallback or network. Prove a real consumer uses the helper. |
| FR-003 | Document cassette (VCR heritage), record/replay/live, canonical request hash, ordinal, staleness as replay miss vs a matching response failing grading, and replayed:true. |
| FR-004 | Publish an operator guide under docs/guides with working record/replay examples, no-credential replay, staleness triage, selective per-case renewal, corpus location, actual size/time budgets, and both caveats: replay certifies grading of recorded responses; provenance identifies the requested model. |
| FR-005 | Cross-link guide/criterion/glossary from the rubric index and record demonstrably unresolved programme behavior where appropriate in the canonical gap register. Every executable guide command must be run verbatim under independent review. |
| NFR-001 | Replay is offline, repeatable and contains no key, apiKeyEnv value or full endpoint URL in newly added corpus. Existing NI-001, 2 MiB size lint and <2,000 ms invariant timing pass. Compare baseline and candidate full test elapsed times under like conditions. |
| C-001 | Preserve production format, keying, commands, adapters, existing test expectations and discriminator controls. No A2A recording, regrade command, SOP CLI help or no-endpoint changes (#98). No provider calls, credentials or represented-as-live synthetic captures. |
| SC-001 | Independently reconcile the nine named helper occurrences with migrated/retained outcomes, unchanged assertions and actual matching request identities. Confirm no new bespoke plausible-output client. |
| SC-002 | Execute each migrated test twice without credentials/network, compare deterministic replayed evidence, and prove a one-field caller request mutation causes a replay miss. Independently reject a swapped case document, wrong schema version and stored request inconsistent with its digest during preflight. Prove scriptedClient exhaustion and intentionally counterfactual cases retain their original behaviors. |
| SC-003 | Review guide and glossary against actual CLI and M16 schema; run every published command verbatim, including isolated record-mode exercise through a deterministic injected transport, two offline replays, and selective re-record instructions. Identify any missing genuine capture as a limitation. |
| SC-004 | Record before/after full-suite wall times, corpus bytes, invariant duration, focused cases, both typechecks, build, full Vitest and actual hosted Sonar outcome. |
