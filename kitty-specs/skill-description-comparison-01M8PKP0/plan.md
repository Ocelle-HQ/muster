# Implementation plan · Skill description comparison

Deliver native v1 evidence comparison for [#135](https://github.com/Ocelle-HQ/muster/issues/135) against the [reviewed specification](spec.md).

## Technical Context

**Language/Version**: Strict TypeScript 6.0.3, ESM, Node 22.23.5 at probe time.
**Primary Dependencies**: Existing Commander 15.0.0, Vitest 4.1.9 and pnpm 10.27.0. JSON, URL and file I/O use Node built-ins. M21 capture retains yaml 2.9.0.
**Storage**: Two local M21 completed evidence files and an optional local split file. The CLI writes human or JSON output to stdout.
**Testing**: Unit and real CLI tests, scripted loopback capture and offline replay of saved files, packed installation smoke. See [research](research.md).
**Target Platform**: Node 22 command line, existing Muster package.
**Project Type**: Additive CLI and adapter code in the existing package.
**Performance Goals**: Validate stored attempts in one pass per query plus sorting by IDs and candidate names. Derive missing counts by subtraction, including for sparsely populated large schedules.
**Constraints**: Offline diff has no transport dependency, credentials or provider configuration. Preserve the core import boundary. Existing lockfile, CI actions and build image are sufficient.
**Scale/Scope**: Two snapshots with integer schedules and union-of-IDs reporting. Retain scheduled totals within the safe integer range on each side.

## Charter and dependencies

Use the existing native reports directly. The adjacent #141 unified report proposal is independent. Merge CLI registration and rubric updates by context, preserving concurrent additions. No runtime package, new CI action or image requires supply-chain onboarding. Verify installed versions against pnpm-lock.yaml and retain existing integrity pins. One maintainer chooses the intended labels and whether to retain an edit.

## Implementation concern map

| Concern | Owner and boundary | Required proof |
| --- | --- | --- |
| IC-01 Native ingestion | WP01 owns src/adapters/skills/diff-evidence.ts and tests/unit/skills-diff-evidence.test.ts | First probe native collector as described in research. Validate both reports against the data contract. Return normalized observations and safe settings. Cover malformed identities, impossible counts, collisions, incomplete synthetic evidence and M21 echo consistency. |
| IC-02 Attribution and counts | WP02 owns src/adapters/skills/diff.ts and tests/unit/skills-diff.test.ts. Depends on WP01 typed normalized inputs. | Compare settings and exact row identity, join both sides deterministically, compute margins, qualify incomplete/error-affected changes, aggregate eligible labeled scheduled counts per split. No renderer logic. |
| IC-03 Operator command and output | WP03 owns src/cli/{skills-diff,index}.ts and tests/unit/skills-diff-cli.test.ts. Depends on WP01 and WP02. | Implement diff operands, splits reader/validation, safe diagnostic exit 2, global JSON behavior, zero network calls, human rendering including split totals and linked error deltas. |
| IC-04 Collection example and instructions | WP04 owns examples/skills-diff/**, README.md, docs/rubric/skills-compare.md and site/src/content/docs/reference/cli.md. Depends on WP03. | Exercise installed command with shipped fixture reports independently of loopback; verify actual request bodies and collection chronology in scripted mode. Install the tarball in an unrelated consumer and exercise the installed binary and example there. Document BYOM in the CLI reference. |

Integrate WP01 → WP02 → WP03 → WP04. Shared CLI index is edited only by WP03, in the skills subgroup. WP04 supplements the existing native rubric without modifying M21 fixtures. Release as a feature in the existing package.

## Carried from spec R6

The [spec review](reviews/spec.squad.md) carried human presentation forward. Lead with per-split totals and eligibility/coverage, then one block per ID with exact query text, label, eligibility reasons, and hit change. Show two compact route-count rows, grouping errors and missing counts immediately below the associated change. Render data-supplied control characters and table delimiters safely. One-sided/changed rows identify both side texts and labels when available. Use an explicit unavailable marker for absent evidence. Other retained review fixes are incorporated in [data model](data-model.md) and [operator flow](quickstart.md).

## Verification

Exercise SC-001 through SC-005 at their public and unit boundaries. Run build, typecheck, typecheck:tests, full tests and the packaged example on Node 22. Verify functional diff with a fetch trap and unset credentials. Test separate command exit codes and pure JSON stdout. Verify shape/order after reversing query and attempt arrays, while preserving the meaning of offered order. Assert the saved fixture counts using independent literal expectations. The walkthrough uses one loopback server across baseline/revision captures so its usable endpoint identity stays identical. No live BYOM accuracy threshold or provider access is required.

## Scoped verification from the plan review

WP01 explicitly checks native candidate names and controls as defined in data-model.md. WP02 adds a simultaneous model/order/text difference fixture and asserts all three reasons. Assert the normalized excluded row retains diagnostic strings and canonical repeat order in JSON even when inputs are reversed. WP02's arithmetic oracles are: scheduled 3, one correct, one endpoint error and one absent slot yields 1/3; replacing both gaps with wrong routes leaves 1/3; replacing the error with a hit increases the result to 2/3 with one fewer error and the absent slot still visible. A wrong named selection moving to abstention with equal hits leaves expected-hit movement unchanged and changes both margins. WP03 checks compiled presentation of the qualifying error decrease, stable-hit route movement and resolvable exclusion reasons. WP04 exercises the built child offline with credentials unset and a network restriction in the child process, independently of loopback capture. Where full network isolation is unavailable, preload a throwing fetch in the child and identify that proof specifically as blocking provider transport. Assert the pinned 3/6–3/6 fixture report and normal exit despite regression.
