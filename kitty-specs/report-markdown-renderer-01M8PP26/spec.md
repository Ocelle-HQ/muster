# Feature specification — Markdown report renderer

**Issue** #93 · **Epic** #91 · **Mission type** software-dev · **Branch** feat/report-markdown-renderer · **Status** Author draft for review

> Render any valid `report-v1` envelope to Markdown.
>
> `muster <layer> run --report <dir> --report-format json,md` writes a `.md` beside the `.json` … muster renders and the action only places (D1).

The rollout uses the merged #141 implementation of M10. It has a portable Draft 7 schema, an installed semantic validator, twelve in-scope command groups, and a side-file writer shared by those commands. The existing JSON side file remains the lossless contract. This mission adds the human-readable rendition of the same envelope. [Issue #93](https://github.com/Ocelle-HQ/muster/issues/93) [Merged M10](https://github.com/Ocelle-HQ/muster/pull/141)

## Requirements

| ID | Requirement |
| --- | --- |
| FR-001 | Expose a pure typed `renderMarkdown(report: ReportV1): string` via the dedicated report Markdown module. Rendering reads only its supplied envelope and uses no filesystem, clock, environment, locale formatting, or network. |
| FR-002 | All twelve existing report-enabled commands accept `json`, `md`, `json,md`, and `md,json`. Default to JSON. Reject an empty selection, empty elements, repeated formats, and unsupported tokens via normal CLI argument diagnostics. A Markdown-only selection writes one `.md`; both selections write both sibling formats under the existing deterministic basename. Resolve remains unsupported. |
| FR-003 | Render every frozen evidence discriminator with compile-time exhaustiveness. Compose common locations, measurements, findings, rule references, trial and group renderers. Reserve custom renderers for the crosslayer survival and contradiction fields that have no shared counterpart. |
| FR-004 | Lead with verdict and the passed, failed, skipped, errored, and total counters. Order cases within their owning suite by errored, failed, passed, skipped, then code-unit case ID; retain native trial, turn, finding, measurement and group order, and retain suite ownership. Trial rows nest below a single case; totals come from the envelope instead of recounting evidence. |
| FR-005 | Group findings by the report-level rule catalog and retain the owning suite, case, group or trial context. Include referenced metadata and its native severity, message, fingerprint, available location and contradiction details. Avoid emitting full finding text twice for the same retained occurrence. |
| FR-006 | Label baseline/composed/adversarial groups separately. Render observed ordered trials and measured rate/threshold when provided. Aggregate-only renders measured axes and query values without invented trials; unavailable means unavailable and has no numeric evidence; absent groups create no heading. Omit a missing optional native number, including a composed threshold after a crosslayer baseline failure. |
| FR-007 | Render every supplied location at its available granularity. Display logical paths separately; preserve file-only locations, optional regions and measured line/column components. Render provided diagnostic text as literal text. Raw envelope values must not form Markdown syntax, links, images, or HTML. |
| FR-008 | Render only supplied transcript turns, in order, within collapsed details. Render timing observations only from the optional root `nondeterministic` object. Consume the privacy-projected envelope from the existing pipeline. No projection rerun, environment redaction in core, or recovery of omitted evidence. |
| FR-009 | Publish renderer-readable Markdown goldens beside all twelve released envelope JSONs. Treat the two `fixtures/report/control/*.json` input recipes as controlled execution inputs and exercise them separately; they are not renderer inputs with sibling Markdown goldens. Supply a deterministic regeneration command and prove Markdown fixtures and the renderer module ship in the real package. |
| FR-010 | Retain the report writer's destination protections. Prepare requested output bytes before writes, claim absent destinations without clobbering, and replace only recognizable same-identity artifacts. Supply an ownership witness for Markdown-only reruns. Publish each artifact atomically and describe multi-format failure behavior. |
| NFR-001 | Same valid, privacy-projected envelope yields identical UTF-8 Markdown across runs and processes. Its filename retains M10's portable input identity. No locale-dependent rendering. |
| NFR-002 | Provide plain GFM plus controlled `<details>`/`<summary>`; ensure report-authored structural syntax is distinct from user-controlled text. No added runtime dependency. |
| C-001 | Preserve all legacy stdout, stderr and exit statuses on successful artifacts and preserve existing stdout and status on an artifact error with a stderr diagnostic. Existing canonical JSON side bytes remain unchanged. |
| C-002 | Preserve the released schema, report envelope types, semantic validator, layer projections, human formatters, and package allowlist. No merge behavior or awareness, action integration, HTML output, JUnit/SARIF, or truncation. |
| C-003 | Preserve existing CI and maintain the repository's secret-confinement invariants over new Markdown goldens. |

## Acceptance

| ID | Required evidence |
| --- | --- |
| SC-001 | On all twelve groups, the established legacy matrix stays byte-identical across unchanged invocations and JSON, Markdown, and both side-file selections. Verify exit 0/1/2, both console streams, absence of unintended files and resolve rejection, including fatal paths. Existing report JSON artifact bytes match JSON-only versus both. |
| SC-002 | Compile-time negative plant declares an unhandled evidence layer in disposable source and fails at the exhaustiveness check. Cover every discriminator and shared evidence shape. Bound layer-specific render functions to two: crosslayer survival and crosslayer contradiction. Record their exact count and explain why each uses a unique shape, with a written reference to the crosslayer row of #92's evidence-model mapping (AC-9). |
| SC-003 | Offline fixtures assert three groups with observed native data, unavailable adversarial, ungraded composed threshold absence, aggregate-only composed evidence, static no groups, all four outcomes including nonzero errored, one case containing multiple trials, and stable case status ordering. |
| SC-004 | Compare two renderings of each exact valid envelope to its tracked Markdown sibling byte-for-byte. Exercise hostile-shaped Markdown syntax, bare URL/email autolinks and diagnostic text as inert content, logical-only/file-only/region locations, and both privacy/time recipes in controlled local fixture runs. Run the four independent timing/transcript flag combinations via actual CLI writes. An empty renderer plant must fail exact golden comparison while remaining type-correct. |
| SC-005 | Test default/individual/both formats, accurate selected extensions and deterministic basename, valid Markdown rerun, prior unrelated/edited/different-identity files, source aliases, symlink destinations, absent-creation races, publication failure cleanup and preservation of legacy statuses. Exercise both token orders. Reject malformed UTF-8 and verify exact persisted Markdown body bytes. Preflight collisions in either format leave both destinations unchanged. A deterministic second-publish fault must preserve exact expected bytes for absent and same-identity prior first targets. |
| SC-006 | Verify all Markdown fixture bytes, new renderer and unchanged package allowlist in the real lifecycle-disabled npm tarball, validate an installed consumer rendering one fixture, run strict production/test typechecks, build, full tests and V8 coverage, existing secret and citation checks, then required hosted checks on the ordinary clean PR. |

## Boundaries

The input for rendering is a dataset accepted by both published validators and produced through the M10 privacy boundary, including toolchain-produced merged envelopes when they arrive. The renderer escapes untrusted Markdown punctuation and HTML. An arbitrary raw string supplied by an external caller is not proof of privacy; the pure format renderer has no credentials or endpoint list to identify one. Structured nonportable locations can degrade to the observed logical/region components.

Rendering no layer-specific aggregate field into a fake trial is deliberate. Absence in the frozen envelope is surfaced as absence. Changes to the schema or missing source evidence belong to #91. [Report evidence model](../../../docs/rubric/report-evidence-model.md)
