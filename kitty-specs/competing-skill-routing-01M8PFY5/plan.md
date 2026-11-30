# Implementation plan · Competing skill routing

Implement one evidence-producing CLI command for [#134](https://github.com/Ocelle-HQ/muster/issues/134). Match the reviewed [spec](spec.md). The original single-target grader keeps its existing semantics and public shape.

## Technical Context

**Language/Version**: TypeScript 6.0.3 in strict mode, Node.js 22 (probe 22.23.5).
**Primary Dependencies**: Existing yaml 2.9.0 and commander 15.0.0. Use Node crypto, fetch and URL. Vitest 4.1.9 and pnpm 10.27.0 are already locked.
**Storage**: Local manifest and SKILL.md inputs; stdout text or versioned JSON.
**Testing**: Hermetic real-command and client tests plus opt-in BYOM. Use the existing lockfile, build and CI suite.

## Charter and design

No new package, CI action, container or runtime service. Adapter validates semantics and classifies model replies. Only core owns fetch, timeout and authorization. CLI owns environment, outputs and exit codes. Scope shared CLI edits to the skills subgroup, with a separate renderer/command module. The legacy TriggerChatClient is too lossy to reuse because it returns a single nullable string. Use its generic core transport and the existing ToolDefinition shape, which omits function.parameters entirely.

## Implementation concern map

| Concern | Owner, dependency and files | Behavior / proof |
|---|---|---|
| IC-01, manifest and request identity | WP01, independent. src/adapters/skills/{compare-manifest,validate}.ts, tests/unit/skills-compare-manifest.test.ts | Export/reuse narrowly scoped name+description validation from the existing static path. Resolve each skill relative to manifest with parseSkill. Reject invalid late input before network. Hash exact parsed descriptions. Exercise unknown keys, optional metadata, directory/name checks, distinct names/IDs, relative CWD and reserved labels. |
| IC-02, transport and outcome classification | WP02, independent of WP01. src/core/behavioral/client.ts, src/adapters/skills/compare-outcome.ts, tests/unit/skills-compare-outcome.test.ts | First reproduce successful headers followed by a broken body using real client transport. Keep normal tool request composition and legacy caller behavior. Provide additive typed failure handling for comparison: dispatch/status/read failure → endpoint_error, successful read and invalid JSON → malformed_reply. Do not inspect exception strings or expose response excerpts. Classify parsed JSON by FR-003 priority and test ambiguous overlaps. |
| IC-03, evaluation and evidence | WP03 depends on WP01+WP02. src/adapters/skills/compare.ts, src/cli/{index,skills-compare}.ts; tests/unit/skills-compare-cli.test.ts | Validate, then resolve shared endpoint and model configuration. Pass ordered tools and sole user prompt to each repeat. Derive every aggregate from attempt events. Preview missing endpoint as zero attempts; format the human table and global --json output. Keep CLI flags local to compare and alias warnings on stderr. |
| IC-04, example, documentation and regression | WP03. examples/skills-compare/**, docs/rubric/skills-compare.md, README.md | Ship a no-dependency loopback driver, manifest and both real skills in examples. Drive built CLI with same manifest offline and live. Document machine field names, identities, confusion tracing and Muster-owned scoring. Full single-target regression and package contents check. |

WP01 and WP02 can run in disjoint lanes. Integrate in numeric order, then WP03. Existing cli/index.ts is shared across missions; integrate only the new skills command registration and existing environment helpers by context. No M23 resolver edits.

## Carried from the spec squad

21-S1/S2 require origin classification and transport-stage proof. 21-S3/S4 fix reply precedence and narrow input validation. 21-S5/S6 fix human totals, per-attempt indexing, sorting and stderr compatibility. X-S1 requires genuinely shippable offline and live worked inputs. Verify these via the acceptance examples in spec.md. The tested wire schema omits function.parameters (FR-002's “same empty argument schema”). No decision is pending.

## Verification and handoff

Inspect a control request and error sequences inside production runCli with mocked global fetch or loopback. Independently reconstruct report totals, repeated pair counts/IDs and accuracy from scripted observations. Cover all statuses, both errors at body boundaries, same-origin distinct paths, secret-bearing raw URLs, no endpoint, ambiguous-only, and stable reporting of escaped labels. Verify legacy controls. Run pnpm typecheck, pnpm typecheck:tests, pnpm build, pnpm test and baseline built CLI/CTS smoke under Node 22. Inspect npm pack --dry-run --json for the complete example; invoke it from another working directory. No live provider or credentials are required to accept. M22 consumes the public v1 report documented in [data-model.md](data-model.md); fresh evidence collection and revision joins belong to M22.

Count one logical client dispatch per repeat. Ordinary fetch redirects can involve multiple HTTP hops. The scheduler does not retry. WP03 verifies the exact v1 evidence fields independently and applies the conservative raw identity and bounded driver criteria in data-model.md and quickstart.md.
