# Research: Changelog accuracy

Evidence snapshot taken 2026-12-09 at `<base>` = `6ac978a3389f04af36b7e175a7d5fd227b09cb9d` (`origin/dev` at branch time). Counts below are pinned to `<base>`, not to the moving `origin/dev`. All commands are read-only.

## Evidence

| Fact | Command | Result |
| --- | --- | --- |
| Published versions | `npm view @garrison-hq/muster versions` | 1.0.0, 1.0.1, 1.0.2, 1.0.3, 1.1.0, 1.2.0, 1.2.1, 1.2.2, 1.3.0 (`latest` 1.3.0) |
| New scope | `npm view @ocelle/muster version` | 404 (not published yet) |
| 1.3.0 publish time | `npm view @garrison-hq/muster time` | 2026-08-07T20:42:12.842Z |
| 1.3.0 built from | `npm view @garrison-hq/muster@1.3.0 gitHead` and `git rev-parse v1.3.0` | both `af23d14946efa353b27f6ba67740463a315cf718` |
| GitHub Releases | `gh release list` | v1.0.0 to v1.3.0 exist; none for v1.4.0 |
| v1.4.0 | `git rev-parse v1.4.0` | `ae3b38fc546734abb00c04360375f7f1aa7fac8b`, lightweight tag, commit date 2026-12-01 |
| Commits | `git rev-list --count v1.3.0..v1.4.0`, `v1.4.0..<base>` | 38, 24 |
| Cassette core in published 1.3.0 | `git tag --contains af23d14` | v1.3.0 v1.4.0 |
| Scope rename in a tag? | `git tag --contains 130fdec` | none |
| User-facing commits in `v1.3.0..<base>` | `git log v1.3.0..<base> --format=%s` filtered to feat/fix/perf | 38 |
| Unmapped ones | by closing issue or commit | #173 (`ae3b38f`, closes #145), #200 (`d71c33d`), #202 (`6ac978a`) |
| Unreleased entries | `git show <base>:CHANGELOG.md`, counted bullet by bullet | 38: 21 first in v1.4.0, 4 first in v1.3.0, 13 in no tag |
| Existing entry order | `git log -S` dates of the commits that added each bullet | not strictly newest-first (`### Added` has a same-day inversion, #82 above #146), so new entries go at fixed positions (plan PD-3) |
| Stale wording in Unreleased | grep for `unreleased`, `next release`, `x.y.z`, `upcoming`, `this release` | only "SARIF 2.1.0" (#96) and "Node 22.12.0" (#150): format and engine versions, not stale; no re-wording expected |
| Commit subjects | `git log --format='%h %s' <base>..HEAD` | `2500b8c` (scaffold) and `6a2631b` (plan) fail `^docs\(no-release\):`; folded at the end (plan PD-6) |
| Release pipeline | `.releaserc.json` | no changelog or git plugin; `no-release` scope has `release: false`; `branches` is `["main"]` |
| Release guard | `scripts/release-guard.mjs` | `abandonedTag = "v1.4.0"`; a manual bootstrap needs `expected_version` to equal the computed version; it never reads `CHANGELOG.md` |

## Decisions

- **Placement by first containing tag** (FR-008): reproducible from git alone, independent of anyone's memory of what was released. *Alternative rejected:* placing by the entry's own wording, which is what produced the stale Unreleased section.
- **Partial 1.3.0 section, not a full backfill** (BD-4): only the 4 entries that provably shipped in 1.3.0 and were never recorded. *Alternatives:* annotate them under 2.0.0 (shows 1.3.0 features as 2.0.0 news), drop them (loses curated text), backfill 1.0.1 to 1.2.2 as well (more places to be wrong, against the issue's scope).
- **One BREAKING entry for the rename** (FR-003): install commands, unchanged `muster` binary, report entry points only under the new scope (1.3.0 had no `exports`), and the Node floor `>=22.12.0` (1.3.0 had `>=22`). *Alternative rejected:* a separate Node-floor bullet, which would break the one-entry check in SC-002.
- **CHANGELOG only** (C-002): no `@semantic-release/changelog`; the release pipeline is fragile (#143, #154) and the file is never published or rewritten by it (the 1.3.0 package does not contain it).

## Risks and probes

See the plan's "Risky assumptions and probes". The first implementation task (IC-01) re-runs the classification and fails if the counts differ from 21 / 4 / 13.

## Squad findings carried into the plan

Recorded in `reviews/spec.squad.md` under "Carried to plan"; all six items appear in the plan's concern map, hand-back points or decisions. The post-plan squad's findings and their dispositions are recorded in `reviews/plan.squad.md`.

## Supply chain

No dependency is added, upgraded or removed, so the supply-chain checks do not apply.
