# Implementation plan — JUnit status projection

**Product base** `9dc65d5` · **State** author draft

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

- **Language and runtime:** TypeScript strict ESM, pinned Node 22 and pnpm, existing frozen offline store.
- **Authority:** `schemas/report-v1.json`, installed semantic validator and `docs/rubric/report-evidence-model.md`. JUnit conventions are measured through parsed XML and fixtures.
- **Existing seams:** layer option registration and v1 publishing in `src/cli/report/options.ts` and `writer.ts`; merge registration and output in `src/cli/report/merge.ts`; package inventory in `tests/report/release-contract.test.ts`.
- **Testing:** existing Vitest offline injection, replay and freeze controls, XML parse on scratch bytes via Python 3 standard library, V8 coverage, no newly declared dependencies. Use heavy serialization and standard Node flags under the mission rules.
- **Constraints:** retain shipped schema/types, JSON and Markdown bytes, CLI stream semantics and release membership. Treat XML text as data. No network, runtime parser, schema change, or new adapter.

## Work sequence

| WP | Objective | Scope |
| --- | --- | --- |
| WP01 | Document the flattening rule before implementing it, then implement and test the pure renderer, escaping and artifact identity. | Standalone guide, projection, core export, typed controls and independent parse proof. |
| WP02 | Wire existing CLI options, protected writer and separate merge publisher. Freeze and ship reproducible fixtures. | Layer/merge seams, focused integration and byte compatibility, generator, fifteen XML siblings, exact pack assertion and public reference. |

Two sequential work packages in one lane. WP01 must author the named flattening decision before the emitter and demonstrate that the documented losses match it. WP02 may consume WP01’s dedicated entry; fixes to WP01 files return through the approved scope. Merge retains its shipped `--output` convention and adds the issue-mandated mutually exclusive `--report <dir>` path for explicit JUnit, with a deterministic basename derived from the merge digest. Reuse established directory and publication guards. XML files use exclusive publication and JSON replacement semantics remain as shipped.

## Test strategy

- Before implementation prove new tests fail for the intended missing behavior. WP01 exercises shared valid k-of-n and error envelopes, direct explicit-counter sentinel, warning/note, mixed native case outcomes, all evidence group kinds, contradictory reserved characters, and suite-level timing attribution. Require a disposable empty-suite mutation to fail AC-2/3/4. Require XML spellings and parsed values as well as exact bytes.
- WP02 invokes all existing layer CLI registrations with real writable scratch directories but deterministic mocks or replay; pin all subsets/orders by option table and representative publication combinations. Use legacy byte controls and compare checked JSON/Markdown artifacts. Exercise flags off/on for timing and transcript in the same native path, including projected synthetic sensitive-sentinel absence. Test merge stdout/default JSON, named XML output, exact JUnit-only `--report <dir>` and no-clobber, no JSON discovery changes, explicit bad extension, deterministic destination faults before and after publication, and native vs operational statuses. Cover a genuine native fatal zero-case result through actual CLI.
- Check existing layer no-clobber behavior with JUnit siblings: same-input rerun; preflight failure leaves siblings’ old bytes; unrelated/tampered/malformed/symlink/hardlink refusal; staged fault after JSON and before JUnit leaves valid earlier artifact per native writer contract. Existing collision and ownership tests continue to exercise lock/temp substitution.
- Regenerate 15 goldens twice with the v1 validator and exact fixture inventory. Parse actual XML bytes using the documented required offline verification command. Pack actual tarball in scratch and assert exact retained fixture paths plus JUnit siblings, unchanged bin, and packed compiled rendering plus manifest/schema discovery in isolated consumer. At integrated handback run strict source/test typechecks, build, full offline Vitest with nonempty V8 lcov, NI/privacy, docs/citations and diff check. Hosted SonarCloud and writes belong to the orchestrator.
