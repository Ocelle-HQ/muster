# Research — Markdown report renderer

## Shipped baseline

Product merge `0e1b89b` (#141), Node 22.23.5, pnpm 10.27.0, Ajv 8.20.0, Commander 15.0.0, Vitest 4.1.9 and TypeScript 6.0.3. The mission clone later gained only its planning metadata before this inventory.

A read-only local Node probe compiled `schemas/report-v1.json` with installed stock draft-07 Ajv and examined all JSONs under `fixtures/report`. Twelve top-level JSONs passed structural validation. `control/privacy-transcript.json` and `control/sop-time.json` failed because they are input recipes with no envelope root. The current `behave.json` has two observed composed groups. The released crosslayer is static and the skills golden has no behavior group. Goldens alone cannot prove coverage for aggregate or three-way observed/unavailable groups. Dedicated valid envelope fixtures are needed in the test suite.

The shipped writer's JSON validation is in `src/cli/report/writer.ts` and Commander option registration in `src/cli/report/options.ts`. Only the capture request at `src/cli/index.ts` needs a format-forwarding line. The npm whitelist already includes `fixtures/report` and `dist`. The release test pins every shipped fixture path, so it must be extended with the exact new Markdown siblings.

## First implementation experiments

1. Compile the frozen evidence switch, then plant a temporary extra evidence variant. Require the completeness error at the never check. Remove the plant.
2. Under local fixture control, inspect literal output against CommonMark/GFM table, heading, inline link and raw-HTML syntax tests. Verify that only the renderer-controlled Markdown and details delimiters remain active. Do not add a parser runtime dependency.
3. Capture protected writer behavior of the unmodified JSON writer. Challenge the new Markdown branch before integration with existing arbitrary, same-key edited, and different-identity Markdown and with a noncooperating creator for an absent destination. Use fault injection as a local deterministic filesystem seam in tests, never a hosted probe.
4. Run offline exact-byte parity before and after format registration with the original fixed matrix, same physical root and known pinned toolchain. Outputs must keep expected verdict status even when publication intentionally fails.

The user contract is the frozen report-v1 structure and semantic validator. A structurally valid free-text string alone cannot certify credential hygiene; the existing projection/redaction stage stays the authority for emitted reports. [#141 merge](https://github.com/Ocelle-HQ/muster/pull/141) [GFM specification](https://github.github.com/gfm/)
