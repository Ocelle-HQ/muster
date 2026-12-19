# Research — secure-dependencies-01M9DZT6 (issue Ocelle-HQ/muster#206)

Plan-phase research record. Provenance: the post-spec squad's probes (R1 lenses L1–L4),
the orchestrator's adjudication probes (`/tmp/m38-spec-squad/adjudication.md`), and the
R2/R3 re-verification at HEAD `ef2ac4a`. All pnpm probes ran on the **pinned pnpm
10.27.0** in synthetic trees under `/tmp`; no probe wrote to the repo. Scratch artifacts
are ephemeral — every load-bearing result is transcribed below, and the implementation
re-derives the red-first evidence in-lane (Ocelle design rule).

## Environment under test

- Dev machine has **two pnpm runtimes**: the system default **pnpm 11.18.0** (the `pnpm`
  on PATH) and the repo-pinned **10.27.0**. In-repo, bare `pnpm <cmd>` is handled by an
  11.x manage-package-manager shim that reads `package.json`, warns under 11.x semantics
  about the `pnpm` field, then auto-switches to the pinned 10.27.0. This is the origin of
  the issue's misattributed premise ("pnpm 10.27.0 warns on every command").
- Stock 10.27.0 was extracted from the npm tarball and run directly for adjudication
  probes (`--version` → `10.27.0`, stderr empty, no warning in the repo).
- node v22.22.2; CI installs stock 10.27.0 via `pnpm/action-setup` from the
  `packageManager` pin (ci.yml:23-24) — no 11.x wrapper in CI.

## Supply chain (baseline, reproduced 2026-12-09 on dev@6ac978a + meta)

- Overrides block: `package.json:80-86` (`esbuild@>=0.17.0 <0.28.1` → `0.28.1`;
  `undici@>=7.0.0 <7.28.0` → `7.28.0`; `undici@>=6.0.0 <6.27.0` → `6.27.0`);
  `packageManager: pnpm@10.27.0` at `:76`.
- Lockfile: `pnpm-lock.yaml:7-10` records the same `overrides:` section; resolutions
  esbuild@0.28.1 (`:914`, `:2914`), undici@6.27.0 (`:1910`), undici@7.28.0 (`:1914`).
- Prod advisories: `pnpm audit --prod` → 11 vulnerabilities (7 high, 2 moderate, 2 low),
  all `fast-uri@3.1.2` via `.>ajv>fast-uri`, exit 1. Prod path: ajv@8.20.0 (specifier
  `^8.17.1`) declares `fast-uri: ^3.0.1`, which admits 3.1.9; the fast-uri 3.x line ends
  at 3.1.9 (4.x exists but is outside the range; 3.1.9 declares no engines field).
- Dev-side: 71 total / 3 critical advisories — deferred per BD-001.

## Verified surfaces (evidence)

1. **Settings-only workspace yaml is accepted by 10.27.0** — a `pnpm-workspace.yaml`
   with an `overrides:` block and no `packages:` key installs cleanly; a workspace-
   generated lockfile records the `overrides:` section byte-identically. In-repo
   precedent: `site/pnpm-workspace.yaml` already runs this exact shape under the same
   pin (`allowBuilds:` + `overrides:` with the same esbuild selector), and `site.yml`
   builds site/ green with it.
2. **The warning is a ≥11 wrapper behaviour** — the string "no longer read" exists in
   the 11.18.0 dist bundle (grep: 1 hit) and **not** in stock 10.27.0's `dist/pnpm.cjs`
   (grep: 0 hits). Stock 10.27.0 run directly in the repo: no warning, and it **honours**
   the `pnpm.overrides` field (a fresh resolution reproduces the overrides section and
   the pinned resolutions).
3. **The frozen-lockfile check machine-enforces the match on 10.27.0** — wrong override
   target (esbuild → 0.28.2) fails `pnpm install --frozen-lockfile` with
   `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`; the check is real code in the stock bundle
   (`pnpm.cjs:158883-158889` compare, `:159066-159082` throw). pnpm 11.18.0 **fails the
   repo's current state** (field ignored → effective none ≠ recorded three): the
   migration is genuine 11.x readiness.
4. **Refresh mechanism (probes s4 + full-tree; corrected by the post-plan squad)** — the s4
   probe (`pnpm update fast-uri`: exit 0, three fast-uri hunks, audit clean) ran on an **ajv-only
   miniature tree** (one dependency + the settings yaml) and cannot transfer to the real graph.
   Full-tree probes on the real lockfile (stock 10.27.0, no node_modules): `pnpm update fast-uri`
   re-resolves the whole graph and drifts **264 lockfile lines** — the intended fast-uri move plus
   dev-side toolchain transitives (rollup 4.61.1→4.70.2 + 26 `@rollup/rollup-*` platform pkgs,
   nanoid 3.3.12→3.3.20, picomatch 4.0.4→4.0.7, postcss 8.5.15→8.5.34, source-map-js@1.2.1 entry
   dropped, @types/estree 1.0.9→1.0.11), deterministic (two runs byte-identical) — violating
   NFR-004/NFR-002; the versioned variant `pnpm update fast-uri@3.1.9` drifts 256 lines; plain
   `pnpm install` leaves the lockfile unchanged; `package.json` stays clean in the drift trees
   (the capture-both-diffs guardrail does not trip). `pnpm update ajv` is **disqualified**: it
   does not re-resolve the transitive fast-uri and silently re-ranges `package.json`
   (`^8.17.1`→`^8.20.0`), violating NFR-001. The probe-verified mechanism is a **surgical
   three-hunk `pnpm-lock.yaml` edit** — `:949` entry key + `:950` integrity, `:2671` ajv snapshot
   dep, `:2984` snapshots (the lockfile's complete fast-uri surface; grep: exactly three
   references) — integrity registry-verified (`pnpm view fast-uri@3.1.9 dist.integrity`
   byte-match), audit clean (`manual-audit.log`), frozen install green (`m2-install.log`), plain
   install stable (`m3-install.log`); diff = 3 hunks / 8 changed lines. The drifted tree stays
   functionally fine (`pf-install.log` / `pf-audit.log` — the post-e drift-tree probe, not the
   manual tree).
5. **Audit behaviour on the pinned pnpm** — live stock-10.27 run in the repo: exit 1 with
   the full advisory table (Package / Paths / severity rows / GHSA links / summary
   "11 vulnerabilities found"). Stock 10.27.0 queries the **legacy** registry audit
   endpoint (`pnpm.cjs:127528`); npm retired those endpoints once (2026-04-15, HTTP 410,
   intermittent; pnpm/pnpm#11265, closed 2026-04-20 after a revert "for now"); the pnpm
   bulk-endpoint fix shipped only in v11 (PR #11268). Registry errors exit non-zero;
   the 10.27 audit flag family: `--audit-level` (default low), `--ignore <vulnerability>`,
   `--ignore-unfixable`, `--ignore-registry-errors`.
6. **`--ignore-workspace` breaks the release-gate installs post-migration (probes)** —
   post-migration tree + flag → `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH` (the flag suppresses
   the new settings source while the lockfile records the overrides); post-migration tree
   **without** the flag → exit 0, lockfile byte-identical; pre-migration shape + flag →
   passes (the `pnpm` field was the source); consumer install (synthesized manifest with
   `pnpm:{overrides:lock.overrides}`) → passes with or without the flag on 10.27 (the
   field is the source there; the consumer tree has no workspace file).
7. **Lockfile consumers (C-006)** — `scripts/release-smoke.mjs:86-95` parses the root
   lockfile, maps `lock.importers["."].dependencies` into a synthesized smoke consumer and
   propagates `pnpm:{overrides:lock.overrides}` into the consumer manifest (`:94-95`) —
   load-bearing on 10.27; `scripts/prepare-image.mjs:37-43` compares only
   name/dependencies/optionalDependencies/peerDependencies/peerDependenciesMeta (the
   `pnpm` field is not compared — its removal is safe), `:45-46` installs with
   `--ignore-workspace` (breaks post-migration); `.github/dependabot.yml:4-5` root npm job
   will see a packages-less workspace yaml — dependabot-core handling unverified
   read-only, first post-merge dependabot PR is the canary. Published surface: the `files`
   whitelist excludes both yaml and lockfile; the pack tarball is unchanged (verified).
8. **site/ is insulated** — pnpm stops at the nearest workspace file: a root settings-only
   yaml does not reach into site/ (synthetic probe). The root settings-only file wins for
   the root package in no members (single-project repo).
9. **No parallel-mission interaction** — M37's citation walker and NI-001's secret scan
   are unaffected: `grep -rl pnpm docs/rubric/` → 0 files; the new yaml holds three
   override entries and nothing else (secret-shaped-string scan passes); file sets are
   disjoint in either merge order.
10. **No test pins the install array (test-surface audit)** — `grep -c "prepare("
    tests/scripts/release-smoke.test.ts` → 0; `prepare` is private (not exported,
    `release-smoke.mjs:57`). The test exercises the `settings`, `graded`, `emitEvidence` and
    `executeCandidateScenarios` exports (`executeCandidateScenarios` via `cucumberControl`,
    `release-smoke.test.ts:150-172`; exported at `release-smoke.mjs:181`) and never
    `prepare()`/install: the spawn-based test exits 2 before `prepare()` (release-smoke.mjs:309
    `mkdirSync` EEXIST → :344 catch → exit code 2; `prepare()` runs at :326, after). Repo-wide
    `grep -rn "ignore-workspace\|frozen-lockfile" tests/` → 0 matches. The FR-006 install-array
    edits are not blocked by any test pinning.
11. **In-lane re-derivation store mechanics** — the default store path is cwd-dependent: stock
    10.27.0 `store path` → `/tmp/.pnpm-store/v10` (cold) from `/tmp`, but
    `~/.local/share/pnpm/store/v10` (warm) from anywhere under `/home` incl. the lane worktree —
    `/tmp` probes must pass `--store-dir` or they hit the cold store. The warm store carries the
    buffer-from@1.1.2 index entry but lacks its content file; an rsync-copy makes
    `buffer-from@1.1.2` the first missing package in the exact release-smoke `--offline`
    invocation (an empty store fails first on `ajv@8.20.0`). Remedy: a one-time non-offline
    `pnpm install --frozen-lockfile` registry fill before the offline A/B leg — and the fill must
    target the **same store** the offline leg reads (same `--store-dir`, or both run from `/home`
    against the warm store), or a synthetic store for both fill and probe. After a completed fill
    the exact offline invocation exits 0 (probe-verified): do not trust `--offline` against the
    machine default store *before* the fill. No CI/release impact (runners start clean; the
    rehearsal store wiring reuses its own filled store). The exact probe invocation is the
    release-smoke install array (`scripts/release-smoke.mjs:74`: `["install","--offline",
    "--frozen-lockfile","--ignore-scripts","--ignore-workspace","--store-dir",store]`).

## Probe artifacts (scratch, ephemeral — transcribed above)

`/tmp/m38-spec-squad/` (adjudication.md, repo-ver/s10-ver stderr logs, stock1027-audit.log,
l2-* probe logs, l1-probe/s4-* refresh artifacts, l3 synthetic dirs under
`/tmp/tmp.uHCnPUOyzK/`, 12-probe*/l3-* migration-layout probes). Plan-round probe artifacts
(post-plan squad): `/tmp/r1l1/` (full-tree drift trees, the manual-edit tree, m2-install.log /
m3-install.log / manual-audit.log / pf-install.log / pf-audit.log — referenced in surface 4),
`/tmp/l1-probe/s4/` (the ajv-only miniature tree); squad reports in `/tmp/m38-plan-squad/`.
The implementation WP re-derives its own red-first evidence in the lane worktree; these paths
are provenance, not dependencies.

## Decisions ledger (authoritative: `decisions/index.json`)

BD-001 (OQ-A defer) `01M9DZTNZZB7G58QH1E1DGTBE8`; BD-002 (OQ-B add audit guard)
`01M9DZTYW9JJMGE4XX2QF904N1`; BD-003 (skip fast-uri floor) `01M9DZVB2WPNKYSPSZHP6RPMBX`
— operator decisions 2026-12-09 via orchestrator ask, recorded in issue #206 (comment
7561043703) before specify. BD-004..BD-006 issue-derived. No operator decision arose from
the squad (R2: DECISION=0).

## Carried to plan (items 1–4 from `reviews/spec.squad.md`, "Carried to next phase"; item 5 from the FR-005 red-first wording added by the spec-squad erratum `2c93ec5`)

1. FR-005 placement must run on fork PRs: the sonarcloud job's `if:` (ci.yml:58-60)
   restricts it to same-repo PRs; build-test has no `if:`.
2. The consumer manifest's `pnpm:{overrides:lock.overrides}` (release-smoke.mjs:94-95) is
   load-bearing while BD-006 pins 10.27 — do not "clean it up"; reconcile on any pnpm 11 move.
3. dependabot-core's handling of a packages-less workspace yaml is unverified — the first
   post-merge dependabot PR is the canary.
4. The controlled release smoke is env-gated (`MUSTER_SMOKE_ENABLED`, release.yml); the
   rehearsal gate is unconditional on PRs to dev.
5. Red-first evidence captures the audit **table**, not just the exit code (FR-005).