# Implementation Plan: Explain one resolved Soul field

**Branch**: `feat/resolve-field-provenance` | **Spec**: [M23](spec.md) | **Source**: [#136](https://github.com/Ocelle-HQ/muster/issues/136)

## Technical Context

**Language/Version**: TypeScript 6.0.3, Node 22 (local probe 22.23.5).
**Primary Dependencies**: Existing Commander 15.0.0, yaml 2.9.0, Ajv 8.20.0, Vitest 4.1.9, pnpm 10.27.0. Frozen lockfile and existing integrity hashes. No dependency, action, image or schema changes.
**Storage**: In-memory per invocation. Soul documents use the existing filesystem reference loader.
**Testing**: Hermetic Vitest, built CLI, CTS expected bytes. [Probes](research.md) and [acceptance commands](quickstart.md).

## Charter Check

Preserve core/adapter import direction, request-scoped execution, strict TypeScript and ordinary output. The CLI still uses checkSoul for parsing, root validation, resolution and report gating. No adapter I/O. The feature has one CLI option and a deliberately small [rendering contract](contracts/explain.md).

## Design and data flow

Provide an adapter-local factory in the RFC-1 adapter module returning an object delegating to rfc1Adapter (Object.create with its own method override) with a request-scoped resolveDetailed method bound to the parsed field and an explanation sink. Its closure forwards the existing document, options and injected loadRef to resolveCompositionDetailed with an optional final trace argument. Delegation preserves the lazy thresholds getter; spreading the adapter would invoke it during static setup. No module-global mutable state, second resolver, core interface changes or alternate file loading. Unflagged calls use the original singleton with its present signature. checkSoulFile chooses the request-scoped adapter only for an explanation. The CLI reads the captured result only after the ordinary report passes. Return applied labels from the report.

Within composeDocument maintain a parallel optional branch summary while leaving Standard Merge responsible for actual values. At each existing merge, inspect own keys along the target path in both operands, and prefix-match the actual output. When an authored overlay reaches the leaf, append its occurrence even if the value is identical. A missing member in an incoming map does nothing on a map/map merge. Type replacements along the path determine whether an extant leaf disappears or is restored. On child return, strip declaration tracks at the same boundary as the actual resolver. A completed child exporting a leaf transfers eligible assignments since its last internal erasure. A blocking child exports the authored ancestor and route even if it never held the leaf itself. A child ending with an open map missing the leaf exports no effect when merged into a compatible parent map. Preserve root-visible removal/restoration history. Terminal mapping transitions require tracking node type even for unsupported final mappings. See [branch examples](spec.md).

Alongside ordinary path tracking, keep extracted origins for the requested suffix and possible blocking prefixes within each candidate state overlay. Include profile-origin nested state edits at the ordinary profile merge. Use segment arrays, key-presence tests and source occurrence routes. When a later overlay replaces a candidate states container, state entry or target prefix, discard stale descendant origins; when two maps deep-merge, preserve untouched origins. At state application use the selector's actual name and filtered delta; observe only the applied edits. Each selected state projects its effective requested assignment or blocking ancestor with its original authored origin. Do not emit internal assembly rows as applied state changes. Skip repeated scanning of completed effective configs for candidate names when an incoming overlay contains no state edits. Unflagged mode allocates no trackers. The [data model](data-model.md) records event and absence semantics.

Carry from spec R6: a reserved root and **every descendant** (including state.base) are unsupported after successful resolution; an invalid report wins first. For explicit format conflicts use Command.getOptionValueSource after parsing; use a per-command parser to reject duplicate explain, also for identical values. Do not inspect argv by string matching. Render the independently tracked winner only if consistent with effective own-path lookup.

## Implementation Concern Map

| Concern | Owned files / WP | Dependency and validation |
|---|---|---|
| IC-01. Trace algebra, source attribution, optional adapter capture | WP01: src/adapters/rfc1/{resolve,state,index,field-trace}.ts; tests/unit/field-trace.test.ts | First run the branch/format probes and red-first tests. Own resolver and additive adapter factory. Hand-check branch, restoration, profile-state origins, fallback and diamond order/call counts. |
| IC-02. Command and diagnostic/rendering contract | WP02: src/cli/{index,explain}.ts; tests/unit/resolve-explain-cli.test.ts | After WP01. Scope registration to resolve and its local file-check integration. Verify conflicts, unsupported descendants, stdout/stderr, errors, path escaping and restrictions. |
| IC-03. Worked example and CTS compatibility | WP03: examples/resolve-field-provenance/**; README.md; tests/unit/resolve-explain-acceptance.test.ts | After WP02. Check shipped invocation, hand-computed winning edit and inherited state, ordinary output fixture bytes and existing CTS across §§7.5/8/9/20. |

## Gates and hand-off

Execute serially WP01 → WP02 → WP03 to test through each preceding real interface. Each package keeps its tests and implementation together and red-first evidence in its hand-back. Plant a duplicate loader call, swapped owner or policy bypass in the appropriate local gate during verification, then remove the plant and confirm green. The orchestrator reconciles adjacent M21 CLI registration during integration. No operator provisioning or provider credentials. Review independent of implementation. Run baseline CI after integration (quickstart).

### Plan review erratum E-001 to spec FR-002/004

The parser accepts nonfinite YAML numbers under extensions. Keep raw values in trace data. Before formatting, inspect every value to be displayed, including nested lists/maps, superseded assignments and replacing ancestors. If any number is nonfinite, return the documented unsupported-value diagnostic on stderr, exit 1, empty stdout, with the authored source path and no winner. This avoids rendering Infinity or NaN as JSON null. Validate the regular report first. Independently test positive and negative infinity, NaN inside a list, a superseded value, an ancestor-removal value, and genuine null. Unflagged serialization stays unchanged.
