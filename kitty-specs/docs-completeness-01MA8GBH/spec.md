# Mission Specification: docs completeness

**Mission Branch**: `dev` (single-branch topology, per `--topology single_branch`)  
**Created**: 2026-12-20  
**Status**: Draft  
**Input**: GitHub issue Ocelle-HQ/muster#209 — "docs-completeness" (programme #204, wave 2 — post-release: may start after 2.0.0 publishes; does not gate PR #203). Soft sequencing: #154 WP3 flips the README install lines after the first verified release and will touch the README right after 2.0.0 — recorded as a convention (C-004), not re-asked.

## Source and baseline

Issue premise (with the issue's own correction, BD-3): the README documents only the v1 command set and the trusted-root error never names the remedy. Verified at baseline `dev` @ 6e97eac in the mission clone (`~/ocelle-hq/muster-docs-completeness`):

- **README gap.** `README.md` is 277 lines and ships in the npm tarball via `files` (`package.json:60-71`, `README.md` at :69). Whole-word grep returns **zero** hits for `init`, `attest`, `claude-subagent`, `cursor-rules`, `memory-utilization`, and for the flag tokens `--report`, `--cassette`, `--record`, `--replay`, `--rule-pack`, `--baseline`, `--waivers`, `--as-of`, `--prune-waivers`; `report merge`/`report diff` also zero. The repo-level `muster init` / `muster run` commands (`src/cli/repo-run.ts:193`, `:204`) appear nowhere; the layer table (README L39-49) and quickstart (L90-150) cover only the v1-era surface. (The issue's "zero hits for `run`" reads as the repo-level command; `… run` subcommand hits in the README are v1-era layer commands.)
- **Endpoint table gap.** The README endpoint table (L197-203) has rows for `behave`, `memory`, `heartbeat`, `crosslayer`, `a2a` only. Missing rows: `memory-utilization`, `skills`, `sop`, `tools` — all read `MUSTER_ENDPOINT`/`MUSTER_MODEL` from the environment per the guide's table (`docs/guides/spec-kitty-conformance.md` L145-150: readers are `skills`, `sop`, `crosslayer`, `tools`, `heartbeat`, `memory-utilization run`; "`behave`, `memory` and `a2a` read neither"). `MUSTER_MODEL` defaults per the same table: `gpt-4o-mini` (skills, sop, crosslayer), `gpt-4o` (tools), `default` (heartbeat), `llama3.2` (memory-utilization).
+- **Trusted-root error gap.** `src/cli/soul-input.ts:7` — `FILE_ERROR = "Soul input is not a verified file inside the trusted Soul root."` — never names the root source or any remedy (the sibling `ROOT_ERROR` at :6 names `MUSTER_SOUL_ROOT`). `FILE_ERROR` is what `check` (`src/cli/index.ts:2956`) and `resolve` (`index.ts:2985`) surface through `makeSoulInput`, which resolves `capturedRoot ?? process.env["MUSTER_SOUL_ROOT"] ?? cwd` (`soul-input.ts:15`) and receives the captured repo root from both callers — in repo mode `MUSTER_SOUL_ROOT` is never consulted, so the remedy must name the actual root source (Edge Cases). Premise correction (BD-3): `MUSTER_SOUL_ROOT` is not unknown repo-wide — `SECURITY.md:64-67` and the site docs mention it; the README is silent. No test pins the `FILE_ERROR` string (the only other `src/` "verified file inside" hit is the manifest-directory string in `src/crosslayer/manifest-input.ts:12`, a different message; a historical mission log at `kitty-specs/stable-test-gate-01M9DSWT/tasks/WP06-finding-policy-cli-site-migration.md:75` also contains the phrase and is not code), so the reword needs no fixture churn.
- **Canonical reference exists.** The site CLI reference (`site/src/content/docs/reference/cli.md`, 622 lines) already covers everything missing from the README: `init` (L29), `run` (L33), `report diff` (L152), `report merge` (L162), `memory-utilization run` (L451), `cursor-rules check` (L574), `claude-subagent check` (L586), `attest` (L611). The README's Documentation section already links it (README L220: "CLI reference … every command and flag").

## User Scenarios & Testing *(mandatory)*

### User Story 1 - An operator who trips the trusted-root guard learns the remedy from the error (Priority: P1)

An operator runs `muster check` or `muster resolve` with a soul input outside the trusted root and gets a `FILE_ERROR` line that names where the trusted root actually came from — the captured repo root in repo mode, the working directory otherwise (`makeSoulInput` resolves `capturedRoot ?? MUSTER_SOUL_ROOT ?? cwd`, `src/cli/soul-input.ts:15`) — and, only for non-repo invocations, how to choose another root (`MUSTER_SOUL_ROOT`), instead of a dead-end message.

**Why this priority**: This is the error users actually hit; the fix is one message plus one test (issue WP3).

**Independent Test**: Run `check`/`resolve` with an escaping input against a temp root from a non-repo directory (the only mode where `MUSTER_SOUL_ROOT` is consulted); assert the stderr line names `MUSTER_SOUL_ROOT` and the exit code is unchanged (2). A repo-mode run asserts the line instead names the repo root as the trusted root.

**Acceptance Scenarios**:

1. **Given** a `FILE_ERROR` from `check` or `resolve`, **When** the error is printed, **Then** the line names the actual root source (repo root in repo mode, working directory otherwise) and, for non-repo invocations, `MUSTER_SOUL_ROOT` as the variable that chooses another trusted directory (FR-003).
2. **Given** the reworded message, **When** the full offline suite runs, **Then** it passes with a new test covering the wording (FR-004), and no pre-existing fixture needed churn (C-006).

---

### User Story 2 - A new user discovers the v2 command surface from the README (Priority: P1)

A user who installs the package and reads the README finds every v2 command group (`init`, `run`, `attest`, `claude-subagent`, `cursor-rules`, `memory-utilization`, `report merge`/`diff`) and the v2 flag families (`--report*`, cassette `--cassette`/`--record`/`--replay`, `--rule-pack`, `--baseline`/`--waivers`/`--as-of`/`--prune-waivers`), at the curation depth OQ-3 resolved to — option (b) (BD-1) — with the site CLI reference as the canonical detail.

**Why this priority**: The README is the package's front door and ships in the tarball; today it predates the whole programme (issue premise).

**Independent Test**: Grep the README for each command group; every hit resolves to in-package text or an explicit pointer to the site CLI reference. For the flag families, under the resolved OQ-3 (b) the clause is decidable only as — the v2-highlights section names each flag family once with a single explicit pointer to the site CLI reference for detail; per-flag in-package hits are explicitly not required, and a pointer sentence satisfies the clause. `npm pack --dry-run` still lists `README.md`.

**Acceptance Scenarios**:

1. **Given** the edited README, **When** each v2 command group is grepped, **Then** it is discoverable at the resolved (b) curation depth (FR-001).
2. **Given** the flag families, **When** checked against the README, **Then** each is covered in-package or pointed at the site CLI reference (FR-001).

---

### User Story 3 - A user configuring endpoints sees a complete table (Priority: P2)

A user reading the README endpoint table learns which endpoint/model variables each command reads, including the four missing commands (`memory-utilization`, `skills`, `sop`, `tools`), consistent with the documented per-command split.

**Why this priority**: Completes the table per Robbie's endpoint-source map (issue WP2); no behavior change (OQ-4 = (a), BD-2).

**Independent Test**: Diff the README table rows against `docs/guides/spec-kitty-conformance.md` L145-150; every command in the guide's reader set has a row, and the "read neither" set gains no env-variable rows; existing flag/manifest rows stay.

**Acceptance Scenarios**:

1. **Given** the guide's endpoint reader table, **When** the README table is compared, **Then** `memory-utilization`, `skills`, `sop` and `tools` each have a row whose variables and defaults match the guide (FR-002).

---

### User Story 4 - A maintainer keeps README, tarball and site reference consistent (Priority: P2)

The README keeps shipping in the tarball at the chosen curation level, the site CLI reference stays canonical, the Install-section install lines stay untouched (they are #154's), and the README's `MUSTER_SOUL_ROOT` gap gets a troubleshooting/security note.

**Why this priority**: Guards the scope boundaries and the #154 coordination (C-001, C-003, C-004).

**Independent Test**: `package.json` `files` unchanged for `README.md`; no diff hunks in the README Install section; a new troubleshooting note names `MUSTER_SOUL_ROOT` (FR-005).

**Acceptance Scenarios**:

1. **Given** the mission diff, **When** `package.json` and the README Install section are inspected, **Then** neither changed (FR-005, C-002, C-003).
2. **Given** the README, **When** grepped for `MUSTER_SOUL_ROOT`, **Then** a troubleshooting/security note hits (FR-005).

---

### Edge Cases

- `ROOT_ERROR` (`soul-input.ts:6`) already names `MUSTER_SOUL_ROOT`; only `FILE_ERROR` changes. Exit codes and all other messages stay byte-stable.
+- Repo mode: `check`/`resolve` pass `io.repo?.root` as `capturedRoot` (`src/cli/index.ts:2956`, `:2985`) and `makeSoulInput` resolves `capturedRoot ?? MUSTER_SOUL_ROOT ?? cwd` (`soul-input.ts:15`), so the captured repo root wins and `MUSTER_SOUL_ROOT` is never consulted; the remedy line names the actual root source (repo root in repo mode, working directory otherwise) and mentions `MUSTER_SOUL_ROOT` only for non-repo invocations, and a test run inside a repo must not assert `MUSTER_SOUL_ROOT` in the message.
- The near-duplicate string in `src/crosslayer/manifest-input.ts:12` ("…inside the manifest directory") is a different message and must not be touched.
- OQ-3 resolved to (b) (BD-1, DM-01MA8HN500YB33J9X8XVAKJMQ1); the option-(a) growth path (full quickstart extension) is off the table.
- `--write-baseline` exists alongside the policy flags (`src/cli/report/policy-options.ts:24-30`); FR-001's "flag families" wording covers it via `--baseline`-family documentation; under the resolved (b), individual flags are pointed at the site CLI reference, not documented in-package.
- README edits must not collide with #154 WP3's install-line flip: additive, disjoint sections; rebase if #154 lands first (C-004).

## Requirements *(mandatory)*

### Functional Requirements

| ID | Title | User Story | Priority | Status | Delivery | No-op passable? |
|----|-------|------------|----------|--------|----------|-----------------|
| FR-001 | README v2 surface discoverability | As a package user, I want every v2 command group and flag family discoverable from the README so that I do not have to guess what the tool does. | High | Open | [build] | no — the README must actually gain the coverage; a no-op diff fails the grep assertions; under the resolved OQ-3 (b) a pointer sentence satisfies the flag-family clause and per-flag in-package hits are explicitly not required |
| FR-002 | Complete the README endpoint table | As a user configuring endpoints, I want rows for `memory-utilization`, `skills`, `sop` and `tools` so that the table matches the documented per-command split. | High | Open | [build] | no — missing rows are the defect |
| FR-003 | FILE_ERROR names the root source and remedy | As an operator who trips the trusted-root guard, I want the error to name the actual trusted-root source and — for non-repo invocations — `MUSTER_SOUL_ROOT` as the variable that chooses another trusted directory, so that I know where the root came from and how to choose another. | High | Open | [build] | no — the message text must change |
| FR-004 | Test covers the new error wording | As a maintainer, I want the `check`/`resolve` FILE_ERROR wording covered by a test so that the remedy stays named. | High | Open | [build] | no — the test must fail without FR-003 |
| FR-005 | README troubleshooting note + scope guard | As a maintainer, I want a README troubleshooting/security note naming `MUSTER_SOUL_ROOT`, and the mission to leave `package.json` `files` and the README Install-section install lines untouched. | Medium | Open | [build] | no — the note is additive content |

FR-001 detail (issue WP1, verbatim scope): "quickstart or commands-table coverage of `init`/`run`/`attest`/`claude-subagent`/`cursor-rules`/`memory-utilization`/`report merge`/`report diff` and the `--report*`, cassette, `--rule-pack`, `--baseline`/`--waivers`, `--as-of`, `--prune-waivers`, `--record`, `--replay` families", at the resolved (b) curation depth (BD-1); flag families "covered in-package or pointed at the site CLI reference" — under the resolved OQ-3 (b) the flag-family clause is decidable only as: the v2-highlights section names each flag family once with a single explicit pointer to the site CLI reference for detail; per-flag in-package hits are explicitly not required, and a pointer sentence satisfies the clause.

FR-003 detail (issue WP3, verbatim): extend FILE_ERROR to name `MUSTER_SOUL_ROOT` "(e.g. '…the working directory by default; set MUSTER_SOUL_ROOT to choose another')". Wording is a plan decision; the constant location is `src/cli/soul-input.ts:7`; both `check` and `resolve` must show it (they share `makeSoulInput`). The example is accurate only for non-repo invocations: both commands pass `io.repo?.root` as `capturedRoot` (`src/cli/index.ts:2956`, `:2985`) and `makeSoulInput` resolves `capturedRoot ?? MUSTER_SOUL_ROOT ?? cwd` (`soul-input.ts:15`), so in repo mode the captured repo root wins and `MUSTER_SOUL_ROOT` is never consulted — there the line must name the repo root as the trusted root (squad R1 finding, sev2).

### Non-Functional Requirements

| ID | Title | Requirement | Category | Priority | Status |
|----|-------|-------------|----------|----------|--------|
| NFR-001 | Curation level | At the resolved level (b) (OQ-3, BD-1): README additions are limited to one v2-highlights section, ≤4 endpoint-table rows, and one troubleshooting note; no per-flag duplication of the site CLI reference (which stays canonical, C-001). | Documentation | High | Open |
| NFR-002 | Tarball shipping | `README.md` remains listed in `package.json` `files` (package.json:69); the packaged README grows with the curation-level additions and nothing is removed from `files`. | Packaging | High | Open |
| NFR-003 | Suite green | The full offline test suite passes after the change, including the new FR-004 test (issue acceptance: "the change is covered by a test and the suite passes"). | Reliability | High | Open |

### Constraints

| ID | Title | Constraint | Category | Priority | Status |
|----|-------|------------|----------|--------|--------|
| C-001 | No site reference rewrite | No rewrite of the site CLI reference (`site/src/content/docs/reference/cli.md`); it is canonical and already linked from README L220 (issue Scope). | Technical | High | Open |
| C-002 | No endpoint behavior change | No behavior change to endpoint handling: OQ-4 resolved to (a) docs-only; unification is issue #214 (3.0 horizon) per the round-2 addendum (BD-2, DM-01MA8HN6AXMD2YHEV8RDFY48D3 resolved). | Technical | High | Open |
| C-003 | Other missions' fixes stay put | The #181 action-path fix stays in #181; the #154 install-line flip stays in #154 (issue Scope). This mission edits no install lines. | Technical | High | Open |
| C-004 | #154 WP3 soft sequencing (convention, not re-asked) | #154 WP3 flips the README install lines after the first verified release. This mission's README edits are additive and in disjoint sections (highlights, endpoint table, troubleshooting); if #154 lands first, rebase on it; the two edits must not collide in the Install section. | Process | High | Open |
| C-005 | Legal fields | Evidence fields; legal analysis pending. None apply to this docs-plus-one-error-message scope; make no AI Act role or high-risk claims. | Regulatory | Medium | Open |
| C-006 | No fixture churn | The FILE_ERROR string is unpinned (baseline verified); the reword must not require touching unrelated fixtures, and the crosslayer manifest-directory string (`src/crosslayer/manifest-input.ts:12`) is out of scope (issue WP3: "No fixture churn (the string is unpinned)"). | Technical | High | Open |

### Key Entities *(include if the mission involves data)*

- **README front door**: `README.md`, shipped in the npm tarball; the v1-era surface description that must become v2-discoverable at the resolved (b) curation level.
- **Endpoint-source map**: the per-command endpoint/model variable split documented in `docs/guides/spec-kitty-conformance.md` L145-150 and reflected in the README endpoint table; docs-only source of truth for FR-002.
- **Trusted-root errors**: `ROOT_ERROR` / `FILE_ERROR` in `src/cli/soul-input.ts`, surfaced by `check` and `resolve` through `makeSoulInput`.

## Binding decisions

- **BD-1 (OQ-3 — resolved (b); DM-01MA8HN500YB33J9X8XVAKJMQ1 resolved)**: README depth. Options (Robbie's, issue "Open questions"): (a) full quickstart extension — risks duplicating the site CLI reference; the README grows well past 277 lines. (b) short "v2 highlights" section + endpoint rows, pointing at the site CLI reference for detail — keeps the README at curation level, but individual flags remain undocumented in-package. Operator resolved to **(b)**: README additions stay at curation level (NFR-001) and flag families are pointed at the site CLI reference, which stays canonical (C-001). The issue requires: "The OQ-3 decision is recorded in this issue before the README edit." (SC-001 — orchestrator GitHub write, carried to plan.)
- **BD-2 (issue #209 round-2 addendum, finding 16)**: OQ-4 resolved to (a) docs-only for 2.0.0; the split stays as documented and is deliberate, documented, and tested. Endpoint-lookup unification is deferred to issue #214 (3.0 horizon, standalone, does not gate #203). Source: issue #209, "Open questions" round-2 addendum.
- **BD-3 (issue premise correction)**: `MUSTER_SOUL_ROOT` is mentioned in `SECURITY.md` and the site docs — "nowhere" would be wrong; the README is the silent surface. Source: issue #209, mission brief.
- **BD-4 (issue Dependency field)**: #154 WP3 soft sequencing recorded as a convention (C-004), not re-asked, per the mission contract.

## Success Criteria *(mandatory)*

### Measurable Outcomes

<!-- Issue #209 acceptance bullets, quoted verbatim. -->

- **SC-001**: "The OQ-3 decision is recorded in this issue before the README edit." — [build] · no-op passable: no
- **SC-002**: "Every v2 command group (`init`, `run`, `attest`, `claude-subagent`, `cursor-rules`, `memory-utilization`, `report merge`/`diff`) is discoverable from the README at the depth OQ-3 chooses; the flag families are covered in-package or pointed at the site CLI reference." — [build] · no-op passable: no
- **SC-003**: "The endpoint table lists an endpoint source for every command in Robbie's map, including `memory-utilization`, `skills`, `sop` and `tools`." — [build] · no-op passable: no
- **SC-004**: "The `check`/`resolve` FILE_ERROR output names `MUSTER_SOUL_ROOT`; the change is covered by a test and the suite passes." — [build] · no-op passable: no
- **SC-005**: "The README still ships in the tarball at the curation level OQ-3 chooses; the site CLI reference remains the canonical detail." — [build] · no-op passable: no

## Assumptions

- "Robbie's map" for the endpoint table is the reader table in `docs/guides/spec-kitty-conformance.md` L145-150 plus the research findings referenced by issue #209 finding 8/16.
- The mission is based on `dev` @ 6e97eac; #154 has not landed its install-line flip in this clone at baseline.

## Carried to plan

- Exact README placement and wording of the v2-highlights section and the endpoint rows under (b) (OQ-3 resolved, BD-1); flag families are pointed at the site CLI reference per (b).
+- The FR-003 message wording (issue gives an example, accurate only in non-repo mode; name the actual root source — repo root in repo mode, working directory otherwise — and mention `MUSTER_SOUL_ROOT` only for non-repo invocations; keep `ROOT_ERROR` untouched) and the FR-004 test seam (process-level CLI test vs unit test on `makeSoulInput`; a CLI test must run outside a repo or assert the repo-root source).
- Collision check against #154's lane state before the README WP is claimed (C-004).
- Record the OQ-3 answer in issue #209 as an orchestrator GitHub write (hand-back point; SC-001) before the README WP starts.