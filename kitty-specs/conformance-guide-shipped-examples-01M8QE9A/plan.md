# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Markdown operator guide and Astro/Starlight mirror. Pinned Node 22/pnpm, offline dependency store, existing CLI build, normal public process entry point. No dependency or production changes. Read the repo charter, #87 matrix, CLI reference, example manifests, CLI source and canonical register.

| Concern | Owner | Work and evidence |
| --- | --- | --- |
| IC-01 | WP01 | Inventory runnable snippets on both pages; resolve command count, fixture paths and observed behavior before writing. Run existing public executable and scratch transport preload on untouched example. |
| IC-02 | WP01 | Update the two guide surfaces; split M4 profile/directive status and preserve pending M6/M8. Pin five verified blob links and dates/SHA; historical snapshot labels resolve stale wording. |
| IC-03 | WP01 | Independently replay combined command ledger on built checkout, run canonical scripts and site build with shared flock, 4 GiB Node heap and scratch XDG; inspect rendered guide/navigation. Hand back evidence, actual hosted blockers and external issue status separately. |

No change to the rubric index, gaps register, workflow or other guide pages. This correction owns only the two existing guide pages and introduces no routes. No external writes or live verification runs.
