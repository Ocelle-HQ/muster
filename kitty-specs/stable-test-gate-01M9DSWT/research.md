# Research — stable-test-gate-01M9DSWT (issue Ocelle-HQ/muster#205)

Phase 0 evidence record, 2026-12-09. All file:line evidence below was re-verified at HEAD by
the post-spec squad (R2 merge-verification + two independent refuter passes, R3-a/R3-b) and by
the orchestrator; full records: `reviews/spec.squad.md`, scratch `/tmp/oc-m37-spec-squad/`
(R1-L1..L4.md, R2-merged.md, R3-a.md, R3-b.md), transcripts `history://R2Merge`,
`history://R3aRefuteHigh`, `history://R3bRefuteLow`.

## Environment under test

| Item | Value | Source |
|---|---|---|
| Product HEAD at mission start | dev@`6ac978a` | spec.md; `git log` |
| Mission branch | `feat/stable-test-gate` (target: `dev`, BD-004) | meta.json `target_branch` |
| Planning HEAD at plan time | `e76e961` (scaffold `0909a6b` + flatten `9726e14` + errata `e76e961`) | `git log` |
| Node (operator machine) | v22.22.2 (engines `>=22.12.0`) | `node --version`; package.json |
| pnpm | 10.27.0 (`packageManager` pin) | `pnpm --version`; package.json |
| TypeScript | 6.0.3, lockfile integrity `sha512-y2TvuxSZPDyQakkFRPZHKFm+KKVqIisdg9/CZwm9ftvKXLP8NRWj38/ODjNbr43SsoXqNuAisEf1GdCxqWcdBw==` | pnpm-lock.yaml |
| vitest | 5.1.2, lockfile integrity `sha512-VIa2wXV208WraXUbzH+dQUrGcFpPuaiRA8HlhXS8R6/sy9cynw6OMqGj8fmAlH1hot7huTCtWUE14+FdXU3eLw==` | pnpm-lock.yaml |
| Test runner config | `vitest run`; no pool/serialization/timeout settings in vitest.config.ts | package.json; vitest.config.ts |
| Suite | 182 `tests/**/*.test.ts` files, offline (no live model calls) | R2-11/R3-b verified; `tests/crosslayer/integration/crosslayer-suite.test.ts:16` |

## Supply chain

**No new dependencies.** The mission changes test staging, two walker/scan error paths, and adds
evidence tests — no runtime or dev package is added, so there is nothing new to pin, digest, or
vet. The existing dependency set (ajv `^8.17.1` specifier, lockfile-resolved **8.20.0** —
plan-squad R2-02: the earlier "8.17.1" was the range floor; commander 15.1.0, yaml 2.9.1;
vitest 5.1.2, typescript 6.0.3) is lockfile-pinned on the mission branch and unchanged from
dev@6ac978a. No
container images and no GitHub Actions are touched (NFR-003/C-002), so no image digests or
action SHAs apply.

## Verified race surfaces (evidence)

1. **Script walker** — `scripts/check-rubric-citations.mjs`: `walk()` `:73-90`, `readdirSync`
   `:75`, recursion `:84`, symlinks skipped `:79`, repo-root enumeration via `resolveCitation`
   `:152`, unguarded candidate `readFileSync` `:163`, `BASE_EXCLUDES` `:42-48` (name-only; no
   temp prefixes), exported `walk` `:73` / `checkRubricCorpus` `:223`, `main()` not exported
   `:259` (isMainModule guard `:273-276`). Fully synchronous — no event-loop mechanism can
   interleave mid-walk (R2-07, R3-b verified).
2. **Invariants walker** — `tests/unit/invariants.test.ts`: `walk()` `:77`, module-private,
   called only with fixed subtrees (`:335`, `:374-375`, `:396-398`, `:414`, `:498`, `:515`) —
   never with the repo root; the staging temp dirs are siblings of those roots (R2-02/R3-a
   verified; corrects BD-005's original premise).
3. **NI-001 git-enumerated read** — `tests/unit/invariants.test.ts`: `git ls-files --cached
   --others --exclude-standard` `:104`, lstat-guarded list `:120`, **unguarded** `readFileSync`
   `:320` in the module-load block `:317-330`; temp prefixes confirmed not gitignored
   (`git check-ignore` exit 1) and absent from `BASE_EXCLUDES`; `vitest.config.ts` has no
   serialization (R2-02/R3-a verified). This is the surface that actually races → FR-005.
4. **Negative sweep** — no other unguarded repo-root recursive walker or readdirSync race
   surface exists (R2-20 REJ as corroboration; R3-a independent broader sweep agrees: write
   surfaces under the repo root = exactly the 11 inventory sites; `pnpm test` = plain
   `vitest run`, no globalSetup).

## Site-inventory reproduction (evidence for FR-002/SC-002)

At HEAD `0909a6b` (orchestrator re-run at R5, 2026-12-09):

- Broadened `rg -n "mkdtemp\(join\((mode|process)" tests/` → **11 sites in 8 files** (the
  authoritative inventory; spec site table rows 1–11).
- Literal `rg -c "mkdtemp\(join\(process\.cwd\(\)" tests/` → **10 sites in 8 files** (site 5's
  staging is mode-conditional and invisible to it).
- The issue's "ten temp dirs / 7 files" is reproduced by no single grep; superseded by the
  inventory (recorded in spec.md).

## Migration constraints verified (evidence for verdicts)

- **Site 7 un-migratable** (OD-002): `prepareRulePackCheck` requires project-relative input
  (`src/cli/rule-pack.ts:26-29`) against `io.repo?.root ?? io.cwd` (`src/cli/index.ts:523`;
  `io.cwd` pinned `process.cwd()` `:3417`); `MUSTER_SOUL_ROOT` moves only `makeSoulInput`'s root
  (`src/cli/soul-input.ts:15`); `RunCliOptions` (`:207-222`) has no cwd seam; injecting
  `NativeRepoContext` (`src/cli/repo-dispatch.ts:23-27`) needs `layer` + `collect` — heavier than
  a test-side stub. Tests 1/2/5 (`rule-pack-cli.test.ts:61-69`, `:112-120`, `:203-210`) stage
  writable custom-byte inputs no repo fixture can replace; test 3 (`:169`) uses a repo fixture and
  survives regardless (R2-01/R3-a verified).
- **Site 5 keep** (squad verdict): `it.each(["local","external"])` (`privacy.test.ts:62-100`)
  proves privacy in both identity namespaces; migrating local collapses the contrast; `behave` is
  not root-confined (`makeSoulInput` only from check `src/cli/index.ts:2866` / resolve `:2895`; qualified per plan-squad R2-04).
- **Site 8 collapse** (OD-004): identical bytes to two subdirs (`static-projections.test.ts:415`,
  `:420-421`); external identity `<layer>:external:<encoded-basename>:<sha256(bytes)>`
  (`writer.ts:95`, documented `:62-70`) → one id, one report; `toHaveLength(2)` `:427` and
  Set-size-2 `:431` fail post-migration as written (R2-03/R3-a verified).
- **Sites 1/2 assertion breaks** (NFR-004): external id embeds the byte digest; site 1's
  byte-edit stability (`binding-cli.test.ts:103-116`) and site 2's per-iteration marker
  substitution (`binding-privacy.test.ts:168-185`, assertions `:178`/`:185`) are structurally
  incompatible with the external form; fingerprint artifact = `identity.inputId` for location-less
  external inputs (`static.ts:126-127`); location lost (`src/cli/index.ts:390-396` — qualified per plan-squad R2-04) (R2-05/R2-06/R3-a
  verified).
- **Output dirs not root-confined**: `--report` targets validated nonempty-only
  (`src/cli/report/options.ts:17-20`), resolve+mkdir without root check (`writer.ts:289-300`) —
  rows 10/11 migrate their output dirs with no stub change (R2-08/R3-b verified).
- **Stub shape**: absolute `resolve(tmpdir(), …)` required; relative stub fails by design
  (`soul-input.ts:10-16`; proof `soul-input-root.test.ts:42-48`); working absolute-stub patterns
  at `soul-input-root.test.ts:52`, `static-projections.test.ts:351` (R2-18/R3-b verified).

## Evidence mechanisms (pinned by spec errata; probes confirm at implementation)

- **FR-003 (script)**: in-process test in `tests/scripts/` calling the exported `walk()`/
  `checkRubricCorpus` with a hoisted-flag-gated `vi.mock("node:fs", importOriginal)` `readdirSync`
  wrapper deleting a fixture subdirectory after the parent listing. Convention precedent:
  `tests/integration/capped-record.test.ts:11-21` (corrected per plan-squad R2-03). CLI-level mid-walk deletion rejected (inter-process
  race; synchronous walker). Optional child-process `NODE_OPTIONS=--import` run for the exit-0
  assertion — precedent `scripts/release-smoke.mjs:253`.
- **FR-004 (invariants walk)**: same-file test calling `walk()` from an `it()` block
  (`:498`/`:515` precedent) with the same mock pattern — no export seam needed (R3-a).
- **FR-005 (NI-001 read)**: **probe task first** — the scan runs at module load (`:317-330`), so
  the plan must pin the testable seam (in-file helper under hoisted-flag-gated `vi.mock`; note
  `:148`'s comment claims module-scope exports the file does not have). Probe evidence required
  in this file before the FR-005 WP lands.
- **C-004 premises** (recorded per R2-15/R3-b): citation corpus static during `pnpm test` + all
  runs succeed (success stdout = constant OK line, `main` `:259-271`); the tree itself is not
  static — staging churn is the mission's premise. Residual `:163` window unreachable today
  (near-miss `manifest.yaml`: staged + cited basename, but cited full-path
  `examples/behave/manifest.yaml:34-45`, so `isPathMatch` never matches a staged copy).

## Decisions ledger (authoritative: `decisions/index.json`)

bd-001..bd-004 (issue-derived, resolved at specify), od-001 (superseded premise → od-003),
od-002 (site 7 keep, DM `01M9E0HBEJ0RM7P42ZAKTB2NCQ`), od-003 (both tolerances, DM
`01M9E0HC5TBWS36ZJSBQFWTKEW`), od-004 (site 8 redesign, DM `01M9E0HCVMXH811J46PT8WT423`) —
all resolved 2026-12-09, operator via omp ask.

## Probe schedule (first technical tasks — Ocelle design rule)

| Probe | Question | Evidence to record here when proven |
|---|---|---|
| P1 | Does the hoisted-flag-gated `vi.mock("node:fs", importOriginal)` wrapper delete a fixture subdirectory after the parent listing, against the exported `walk()`/`checkRubricCorpus`, without disturbing the script's module graph — and does the red test fail with ENOENT mid-walk before FR-001? | test file path + red/green run output (command, exit codes, failure reason), vitest version; **fallback (plan-squad R2-10)**: if in-process interception does not reach the `.mjs` module graph, the child-process `NODE_OPTIONS=--import` preload patch becomes the pinned evidence mechanism and the in-process test is dropped — FR-003/SC-001 wording then amended by spec erratum |
| P2 | What is the testable seam for NI-001's module-load scan (FR-005)? Can an in-file helper under the same mock pattern produce red-first evidence, or must the scan be restructured? | seam decision + red/green run output, or restructure proposal with the constraint that motivates it |
| P3 | What do migrated reports actually carry for the site 1/2/8/9 assertions (external-id forms, fingerprints, file counts; site 9 added per plan-squad R2-01)? | real CLI/report output snippets per site (NFR-004: verified, not assumed) |

Probes P1/P2 are the first technical tasks of the tasks phase; P3 runs inside the site WPs
before assertions are written. Wall-duration of one full `pnpm test` run is measured at probe
time as a **pre-change baseline** feeding the NFR-002 record schema's expectations; the
**official post-change number** for the PR record is produced by run 1 of the ten-run gate
(plan-squad R2-09 reconciles this with plan.md IC-06).

## Probe results

### P1 — proven 2026-12-10 (WP01, lane-a, base `6ac978a`)

- **Mechanism**: in-process interception works — the hoisted-flag-gated
  `vi.mock("node:fs", importOriginal)` `readdirSync` wrapper reaches the `.mjs` module
  graph. **No R2-10 fallback**: the child-process `NODE_OPTIONS=--import` path is not
  activated; FR-003/SC-001 wording stands as pinned (no spec erratum).
- **Test file**: `tests/scripts/walk-enoent.test.ts` (lane-a worktree; committed by the
  orchestrator with the WP01 lane commit).
- **Red run**: `pnpm vitest run tests/scripts/walk-enoent.test.ts` → exit 1,
  `Test Files 1 failed (1)`, `Tests 2 failed | 1 passed (3)` — both deletion tests red
  with the tasks.md pinned signature `Error: ENOENT: no such file or directory, scandir
  '/tmp/muster-walk-enoent-*/staging'` thrown from `readdirSync` at
  `scripts/check-rubric-citations.mjs:75` (recursion `:84`); the `checkRubricCorpus`
  surface races via `resolveCitation :152 → walk :75`. Verbatim capture:
  `/tmp/oc-m37-impl/m37-wp01-red-run.log` + WP01 Activity Log.
- **Green-side guards**: `pnpm typecheck:tests` exit 0; C-004 guard
  `tests/scripts/check-rubric-citations.test.ts` 20 passed (byte-untouched);
  `tests/unit/invariants.test.ts` 21 passed. The whole `tests/scripts/` directory was
  never run as a green check (expected-red window).
- **Versions**: Node v22.22.2, pnpm 10.27.0, vitest v5.1.2.
- **Decision**: WP02 may start from the mission commit containing this red test
  (tasks.md hand-back 4).

### P2 — proven 2026-12-10 (WP03, lane-c, base `6ac978a`)

- **Seam decision**: in-file seam works — **no restructure**. `vi.hoisted` flag state +
  `vi.mock("node:fs", importOriginal)` wrapper hoisted above the module-load execution
  (exact capped-record/memory/skills convention); the FR-005 trigger arms from the
  module body before the enumeration, so the NI-001 scan's module-load read is the
  testable seam (`:317-330` loop, ENOENT-only catch, skip recorded in `secretScanSkipped`).
- **Red (FR-005 arm staged, read tolerance absent)**: `pnpm vitest run tests/unit/invariants.test.ts`
  → exit 1, `Tests no tests` — the module-load scan crashes:
  `Error: ENOENT: no such file or directory, open '<lane>/vanished-fixture-<uuid8>.txt'`
  via the wrapped `readFileSync` ← module-load scan read loop. Capture:
  `/tmp/oc-m37-impl/m37-wp03-r3-red-fr005.txt`.
- **Green (after the read tolerance)**: same command exit 0, `Tests 23 passed (23)`;
  three further consecutive runs all 23/23. Combined interim check with the C-004
  guard: 43/43, guard byte-untouched.
- **Fixture**: `vanished-fixture-<randomUUID-8>.txt` staged at the repo root via
  `writeFileSync` — one-shot and transient (the wrapper deletes on read); its basename
  matches none of the 11 inventoried SC-002 rubric-candidate sites (grep re-verified),
  and the C-004 checker's output is citation-driven, hence insensitive to the transient
  file. The walk-race fixture tree uses the file's own `tmpdir()` `mkdtempSync` pattern
  (`:447`), matching no SC-002 grep site.
- **Versions**: Node v22.22.2, pnpm 10.27.0, vitest v5.1.2.
- **Decision**: FR-005 lands as the in-file read tolerance (OD-003); the scan is not
  restructured. The WP03 diff is the union of four incremental red/green states
  (WP03 Activity Log).

### P3 (site 1) — proven 2026-12-11 (WP04, lane-d, base `6ac978a`)

- **Purpose**: verify the real `check --report` output before writing the redesigned
  assertions (T014 — verified, not assumed): external-id form, digest behaviour, file
  counts, native-output invariant, fingerprint behaviour.
- **Method**: T015 staging migration applied first (`tmpdir()` + absolute
  `MUSTER_SOUL_ROOT` stub), then a temporary in-file probe ran `check --report` three
  times (raw → edited +`\n` → raw again); probe removed before hand-back (final diff
  contains no instrumentation).
- **External-id form** (verbatim, run 1):
  `{"id":"rfc1:external:Soul.md:6b6ae7027fed7a2e4ed1b8658a231a1332142af941301b8ace94fb3b575202cd","role":"checked-file","sha256":"6b6ae702…5202cd"}`
  — top-level `inputId`, binding `inputId`, and artifact `id` all carry it; layer is
  `rfc1` (default check adapter, `src/cli/index.ts:488`), not `check`.
- **Digest behaviour**: edited bytes → new digest → new id → new filename beside the
  retained first report; restoring original bytes recarries the original filename with
  unchanged content — identity purely digest-keyed (NFR-004).
- **File counts**: run 1 → 1 file; run 2 → 2 files; run 3 → 2 files (first overwritten
  in place).
- **Native output invariant**: all 3 runs — stdout sha256 `23e25eb2…c69e`, status 1,
  stderr "" (the `toEqual(firstNative)` property holds post-migration).
- **Fingerprints change with content**: `30c6ff67…ee92` → `fbde298c…a8cb`.
  Interpretation: external input loses its location uri (finding keeps only
  `logicalPath`), so the fingerprint artifact part falls back to the digest-keyed
  `identity.inputId` (`src/cli/report/static.ts:124-127`) — the old stability assertion
  cannot hold for external inputs; the probe proves it.
- **Red-first**: after T015, before T016/T017 — `pnpm vitest run tests/report/binding-cli.test.ts`
  → exit 1, `Tests 1 failed | 27 passed (28)`: the old `:92` assertion failed, expected
  portable path vs received `rfc1:external:Soul.md:6b6ae702…` (capture:
  `/tmp/oc-m37-impl/m37-wp04-red-migration.log`).
- **Verbatim probe dump**: `/tmp/oc-m37-impl/m37-wp04-probe-output.json`.
- **Versions**: Node v22.22.2, pnpm 10.27.0, vitest v5.1.2.
- **Decision**: site-1 redesign lands as digest-keyed external identity; the "portable
  path" stability claim is unsatisfiable for external inputs and was removed with the
  probe evidence above (WP04 Activity Log).

### P3 (site 2) — proven 2026-12-11 (WP05, lane-e, base `8c86024`)

- **Purpose**: capture the real per-iteration report output for the marker-iteration
  cases before redesigning the assertions (T019 — verified, not assumed).
- **Method**: T020 staging migration applied first; post-migration red run failed at the
  `:178` inputId-stability assertion for the right reason (`Tests 1 failed | 6 passed
  (7)`), then a temporary probe captured the real per-iteration output; probe removed
  before hand-back (residue grep clean).
- **Digest-keying confirmed** (both iterations): `inputId` =
  `rfc1:external:Soul.md:<sha256 of written bytes>` — iter 0 `05256a5d…67df`,
  iter 1 `00b6ff0d…1c38`; fingerprint moves with the id (artifact = `identity.inputId`,
  `src/cli/report/static.ts:126-127`). Finding shape: `rfc1/§25` error,
  `logicalPath: "[redacted]"`, no `uri`; report bytes free of the marker, stdout carries
  it (literal redaction holds for external inputs).
- **Design consequence**: the alternative redesign (vary the secret without moving
  identity bytes) is unreachable via CLI — the private member *is* the input bytes that
  key the external identity. Chosen: option (a) — split the single `it` into (1) a CLI
  test (literal redaction + `inputId` = digest of content + fingerprint moves) and
  (2) a boundary test (`withFindingIdentity` + `Projection` directly, two distinct
  private member values at a fixed identity → equal fingerprints — the member is omitted
  from the fingerprint key). PR #218 finding 4 (separate guarantees).
- **Verbatim capture**: `/tmp/oc-m37-impl/m37-wp05-probe-output.jsonl`.
- **Versions**: Node v22.22.2, pnpm 10.27.0, vitest v5.1.2.
- **Decision**: site-2 redesign lands as the CLI/boundary split; the
  stability-across-byte-changing-iterations shape is retired as the task directs; the
  fingerprint-stability guarantee is preserved by the boundary test's equal-fingerprints
  assertion at a fixed input identity (hand-back 4).

### P3 (site 8) — proven 2026-12-11 (WP10, lane-j, base `1404669`)

- **Purpose**: verify the real identity behaviour for the equal-name/equal-byte collapse case
  before the OD-004 redesign (T035 — verified, not assumed).
- **Method**: T036 staging migration applied first; the post-migration red run failed exactly at
  the identity assertion (`Tests 1 failed | 21 passed (22)`, `expected [ Array(1) ] to have a
  length of 2 but got 1`) — the collapse, for the right reason; a probe then captured the real
  report output (capture recorded verbatim in the Activity Log; no instrumentation in the final
  diff).
- **Collapse case** (verbatim): `reportFileCount: 1`, `inputId:
  "rfc1:external:Soul.md:ca76362467369e1be7993cb8374c0a1aeccc505feee60afad04b7320c7395ad9"`,
  `inputIdDigestMatches: true` (digest = sha256 of the written bytes) — equal-name/equal-byte
  inputs collapse to one report; identity is digest-keyed (NFR-004 confirmed).
- **Distinct bytes** (fixture vs fixture + trailing newline): 2 reports; identities `958a83e0…`
  / `ca763624…` = sha256 of each written byte string; `check` exits `[0,0]` (validity preserved —
  the smallest digest-moving edit).
- **Project-path pair** (PR #218 finding 3): `examples/soul/Soul.md` ≡ `examples/behave/Soul.md`
  byte-identical (sha256 `3704f202…`); identities `rfc1:project:examples/soul/Soul.md` +
  `rfc1:project:examples/behave/Soul.md`; exits `[0,0]`. Scope note (WP10 review finding 1): this
  is the only byte-identical same-basename pair **scoped to case-sensitive `Soul.md` files**; a
  repo-wide scan finds 15 same-basename byte-identical groups (README.md ×13, .gitkeep ×58, …).
  The test does not depend on uniqueness — the premise assertion pins byte-identity (plant-
  verified load-bearing).
- **Red-first + probe**: red-first capture under /tmp/oc-m37-impl/ (prefix `m37-wp10-`); probe
  dump `m37-wp10-probe-output.jsonl`; the reviewer's independent re-run was byte-identical
  (diff clean). Plant bonus (review): a cwd-staging revert IS caught by the test — with the stub
  kept, cwd staging lands inside the project root, identities flip to `rfc1:project:…`, and the
  NFR-004 form assertion fails; the grep also catches it. Stronger than predicted.
- **Versions**: Node v22.22.2, pnpm 10.27.0, vitest v5.1.2.
- **Decision**: site-8 redesign lands as the two-case split (WP05 precedent): (a) external
  same-basename distinct-bytes → distinct reports (ruled cardinality assertions + NFR-004 exact
  form); (b) identical same-basename project inputs → distinct reports via distinct project paths
  (premise assertion pins fixture byte-identity). The collision proof survives as "distinct bytes
  → distinct reports" (OD-004).

### P3 (sites 9/10/11) — proven 2026-12-11 (WP11, lane-k, base `90109cb`)

- **Purpose**: capture the real `:65` artifact-id output post-migration before the redesign
  (T039 — verified, not assumed; plan-squad R2-01 external-form premise).
- **Method**: T040 root migration applied first; the red run failed exactly at the artifact-id
  assertion (`1 failed | 6 passed`); a standalone tsx probe captured the real report (scratch
  only — no repo file added).
- **External identity** (verbatim, red-first received):
  `{ "id": "rfc1:external:Soul.md:958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff",
  "role": "checked-file", "sha256": "958a83e0…c81cbff" }` — one digest serves as both the id
  component and the sha256 field.
- **Probe**: exit 0; artifact keys exactly `["id","role","sha256"]` (no `location` for external
  inputs — `locate()` returns undefined out-of-root); report filename `rfc1-check-59e1bc5e….json`.
  Wording note (WP11 review finding 1): the filename digest keys on
  `sha256(canonicalJson([layer, command, inputId]))` (`writer.ts:55`) — a digest, but NOT the
  artifact content digest; no test depends on the filename.
- **Sensitivity** (review): mutations (wrong layer `rfc2:external:…`; wrong `sha256`) each fail
  the redesigned assertion — content-sensitive, not a tautology. Red-first shape reproduced in
  scratch with the same content digest.
- **Confinement proofs**: the relative-stub failure block (base `:42-48` ≡ HEAD `:43-50`) is
  byte-identical and passes in every run; `src/cli/soul-input.ts` untouched — the WP changes only
  where inputs are staged, never what confinement enforces (NFR-001 unchanged).
- **Versions**: Node v22.22.2, pnpm 10.27.0, vitest v5.1.2.
- **Decision**: site-9 staging root → `tmpdir()` (absolute stub follows via `resolve(root)`);
  `:65` assertion redesigned to the verified external form; sites 10/11 output dirs → `tmpdir()`
  with no stub change (output-only dirs are not root-confined).