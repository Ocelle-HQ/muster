# Mission Specification: Changelog accuracy

**Mission Branch**: `feat/changelog-accuracy`  
**Created**: 2026-12-09  
**Status**: Draft  
**Input**: GitHub issue Ocelle-HQ/muster#207 "[M39] changelog-accuracy — the CHANGELOG tells the true version history, including the scope rename" (programme #204, wave 1, release-blocking: must land on `dev` before PR #203 is marked ready or merged).

## Intent Summary (confirmed by the operator)

- **Actor and trigger:** someone about to install or review muster 2.0.0 under `@ocelle/muster`, and the maintainer cutting that release through PR #203, read `CHANGELOG.md`.
- **Outcome:** a `2.0.0` section holds everything since the published 1.3.0, including the content of the never-published v1.4.0 tag and the changes after it, with the `@garrison-hq/muster` → `@ocelle/muster` rename as a BREAKING entry. A minimal, visibly partial `1.3.0 - 2026-08-07` section holds the 4 entries that already shipped in 1.3.0, with a pointer to GitHub Releases for 1.0.1–1.2.2 (BD-4). Three user-facing changes that never had an entry (#145 via #173, #200, #202) get one (BD-5). The file states that 1.0.1–1.3.0 were published and that only v1.4.0 was tagged and never published (#143). Unreleased keeps no entry; an empty Unreleased heading stays so mission M40 can add its entry.
- **Rules:** every statement matches git tags, the npm registry and GitHub Releases (checked, not assumed). Each Unreleased entry is placed by the first tag that contains it (FR-008).
- **Boundary:** only `CHANGELOG.md` plus mission files change. No release-pipeline change, no GitHub Release backfill, no change to the curated voice or format, no README edit.

## Domain Language

| Term | Meaning | Avoid |
| --- | --- | --- |
| published | present on the npm registry for `@garrison-hq/muster` (and a GitHub Release exists) | "released" when only a git tag exists |
| tagged | a git tag `vX.Y.Z` exists; says nothing about the registry | "shipped" |
| first containing tag | the earliest tag whose history includes the change's commit; "no tag" if none does | "added in" without a tag |

## Verified facts (evidence at 2026-12-09)

- npm `@garrison-hq/muster` versions: 1.0.0, 1.0.1, 1.0.2, 1.0.3, 1.1.0, 1.2.0, 1.2.1, 1.2.2, 1.3.0; `latest` = 1.3.0, published 2026-08-07. `@ocelle/muster` does not exist yet (404).
- GitHub Releases exist for v1.0.0 through v1.3.0 (newest, 2026-08-07). None for v1.4.0.
- Git tags v1.0.0 through v1.4.0 exist. v1.4.0 is a lightweight tag on commit ae3b38f (commit date 2026-12-01), 38 commits after v1.3.0; `origin/dev` is 24 commits past v1.4.0.
- `CHANGELOG.md` has only `Unreleased` and `1.0.0` sections. Unreleased holds 38 entries: 21 first contained in v1.4.0, 4 first contained in the published v1.3.0, and 13 of the 38 entries whose commits are in no tag (added after v1.4.0). The scope rename (commit 130fdec, also after v1.4.0 and in no tag) has no entry at all; FR-003 adds one.
- Three user-facing commits since v1.3.0 have no entry: #173 (bounded behavioral model requests, closes #145, in v1.4.0), #200 and #202 (both after v1.4.0).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See the true version history (Priority: P1)

A reader opens `CHANGELOG.md` before adopting 2.0.0 and wants to know which versions they could ever have installed and what 2.0.0 contains.

**Why this priority**: the first public release under the new scope is blocked on this; a wrong history misleads every reader of the release.

**Independent Test**: compare each version statement in the file to `npm view @garrison-hq/muster versions`, `gh release list` and `git tag`; all must agree.

**Acceptance Scenarios**:

1. **Given** the CHANGELOG after this mission, **When** a reader looks for 1.0.1–1.3.0, **Then** the file says they were published, and says only v1.4.0 was tagged without being published (#143).
2. **Given** the CHANGELOG, **When** a reader looks for what changed since 1.3.0, **Then** one `2.0.0` section lists it, including the changes inside the v1.4.0 tag and those after it.
3. **Given** the CHANGELOG, **When** a reader opens the `1.3.0` section, **Then** it is labelled partial and points to GitHub Releases for the full 1.3.0 notes and for 1.0.1–1.2.2.

---

### User Story 2 - Find the breaking scope rename (Priority: P1)

A consumer of `@garrison-hq/muster` upgrades and needs to know the package name changed.

**Why this priority**: the rename is a breaking change that touched 46 files (commit 130fdec, after v1.4.0, in no tag) and was never recorded.

**Independent Test**: search the CHANGELOG for `@garrison-hq/muster` and `@ocelle/muster` inside the 2.0.0 breaking-changes entry.

**Acceptance Scenarios**:

1. **Given** the 2.0.0 section, **When** the reader reads its breaking changes, **Then** they find the old and new install commands (`npm install -g @garrison-hq/muster` → `npm install -g @ocelle/muster`), that the binary name `muster` is unchanged, and that the report entry points exist only under `@ocelle/muster`.

---

### User Story 3 - Unreleased holds nothing assigned to a version (Priority: P2)

A contributor adding a changelog entry (mission M40) needs an Unreleased section that contains only unreleased work.

**Why this priority**: M40 adds an entry in the same wave; a stale Unreleased section would hide it among shipped features.

**Independent Test**: for each of the 38 entries present at branch time, check that it sits in the section FR-008 assigns; none remains under `Unreleased`.

**Acceptance Scenarios**:

1. **Given** the CHANGELOG, **When** its `Unreleased` section is read, **Then** it is an empty `## Unreleased` heading with no subheadings, and each of its 38 former entries is in the `2.0.0` or `1.3.0` section as FR-008 assigns.

### Edge Cases

- An Unreleased entry cites an issue number, not a PR number, so no commit subject matches: classify it through the closing PR or commit before moving it.
- An entry shipped in a published 1.x release: 4 do (cassette record/replay for `behave run`, the `replayed: true` marker, the distinct stale-cassette failure, and `sop run` no longer stamping `model: "mock"` (#90)), all first contained in v1.3.0. BD-4 places them in the partial 1.3.0 section.
- The `1.0.0` section is already correct history and must stay unchanged.
- PR #203 or M40 edit `CHANGELOG.md` at the same time: record the `origin/dev` SHA at branch time as `<base>` in the evidence file, and before opening the PR rebase on `origin/dev` and check `git log <base>..origin/dev -- CHANGELOG.md`; any entry another change added meanwhile is not one of the 38 and stays where its author put it.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Title | User Story | Priority | Status |
|----|-------|------------|----------|--------|
| FR-001 | Version-history statement | As a reader, I want the intro paragraph of the 2.0.0 section to state that 1.0.1–1.3.0 were published and that only v1.4.0 was tagged and never published (#143), so that I know which versions ever existed on the registry. | High | Open |
| FR-002 | 2.0.0 section | As a reader, I want a section headed exactly `2.0.0` covering all changes from the published 1.3.0 up to the `origin/dev` tip at branch time, including those inside the v1.4.0 tag, so that I see one complete account of what 2.0.0 contains. The heading equals the release-guard forecast (previous tag v1.4.0 plus breaking commit 130fdec) and the bootstrap `expected_version`. | High | Open |
| FR-003 | Scope rename as breaking change | As a consumer of `@garrison-hq/muster`, I want the rename to `@ocelle/muster` recorded as a breaking change in the 2.0.0 section, worded as true from 2.0.0, with the old and new install commands, the unchanged binary name `muster`, and the report entry points that exist only under `@ocelle/muster`. It is one entry under a `### Breaking changes` heading in the 2.0.0 section, and it also names the Node >=22.12.0 floor (already stated in the #150 entry), so that I can upgrade. | High | Open |
| FR-004 | Clean Unreleased section | As a contributor, I want none of the 38 entries present at branch time left under Unreleased, so that Unreleased lists only unreleased work. | High | Open |
| FR-005 | Entry classification record | As a reviewer, I want one evidence file, `kitty-specs/changelog-accuracy-01M9E0PQ/research/classification.md`, with a table (entry, ref, commit, first tag, target section) and the registry and tag command output it rests on, so that I can check each placement. | Medium | Open |
| FR-006 | Empty Unreleased heading | As the author of mission M40, I want an empty `## Unreleased` heading with no subheadings to remain, so that I can add my entry without restructuring the file. | Medium | Open |
| FR-007 | Correction comment draft | As the operator, I want a ready-to-post comment at `kitty-specs/changelog-accuracy-01M9E0PQ/decisions/issue-207-correction.md` that corrects the wrong "v1.0.1–v1.4.0 never published" premise of the 18:06Z OQ-1 comment on #207 and reports BD-4 and BD-5, so that the issue record is true. The operator (or the orchestrator on the operator's explicit instruction) posts it; it is a hand-off item before the PR is marked ready. Box 1 of #207 is already met by the 18:06Z comment. | High | Open |
| FR-008 | Classification rule | As a reviewer, I want each former Unreleased entry placed by its first containing tag: v1.3.0 or earlier → the `1.3.0` section (BD-4); v1.4.0 or no tag → the `2.0.0` section. The new entries of FR-009 also go in the `2.0.0` section. Every placement is then reproducible. | High | Open |
| FR-009 | Commit coverage | As a reader, I want every user-facing feat/fix/perf commit in v1.3.0..`origin/dev` to have an entry, mapped by closing issue or commit (never by grepping PR numbers; entries cite issue numbers where one exists); the unmapped ones at branch time, #173 (closes #145), #200 and #202, get entries in the curated voice in the `2.0.0` section (BD-5); chore/ci/docs/test commits are excluded and listed as excluded in the evidence file. | High | Open |

### Non-Functional Requirements

| ID | Title | Requirement | Category | Priority | Status |
|----|-------|-------------|----------|----------|--------|
| NFR-001 | Factual accuracy | 100% of version and publication statements in the changed sections match `git tag`, `npm view` and `gh release list` output captured in the FR-005 evidence file. | Reliability | High | Open |
| NFR-002 | Entry preservation | All 38 former Unreleased entries appear exactly once, in the section FR-008 assigns (34 moved to 2.0.0, 4 to 1.3.0); the only added items are the FR-001 note, the partial label and pointer line of the 1.3.0 section (BD-4), the FR-003 rename entry and the FR-009 entries; any re-wording of a moved entry is listed with its reason in the evidence file. | Reliability | High | Open |
| NFR-003 | Voice and format | The changed sections keep the existing curated voice (bold lead sentence naming user impact with its reference) and Keep a Changelog headings; the preamble and the `1.0.0` section are unchanged; the `1.3.0` section carries the partial label. | Maintainability | Medium | Open |
| NFR-004 | Review size | `git diff --name-only origin/dev...HEAD` lists only `CHANGELOG.md` and `kitty-specs/changelog-accuracy-01M9E0PQ/**` (plus `.kittify/` paths only if spec-kitty writes them); zero lines change in `package.json`, `.releaserc.json`, workflows or `README.md`. | Maintainability | High | Open |

### Constraints

| ID | Title | Constraint | Category | Priority | Status |
|----|-------|------------|----------|----------|--------|
| C-001 | No-release scope | Every mission commit and the PR title (the squash subject) use `docs(no-release):` (AGENTS.md). This is hygiene: `dev` never releases, and the real release decision is PR #203. | Business | High | Open |
| C-002 | No pipeline change | No change to the release pipeline or to `@semantic-release/changelog`; option (d) of OQ-1 is out. | Technical | High | Open |
| C-003 | No release-note backfill | GitHub Release notes are not edited or backfilled. | Technical | Medium | Open |
| C-004 | Landing order | The operator merges this PR to `dev` before marking PR #203 ready or merging it. | Business | High | Open |
| C-005 | PR #215 untouched | PR #215 was closed unmerged by the operator on 2026-12-09T18:20:28Z; the mission does not reopen it or push to or delete its branch `docs/207-changelog-accuracy` (BD-2). | Business | High | Open |
| C-006 | Line endings | Edits keep LF line endings, as `.gitattributes` enforces (`* text=auto eol=lf`). | Technical | Medium | Open |
| C-007 | Wording on legal topics | No AI Act role or high-risk claims and no use of the former working name in new text (checked against the private ground rules, which hold the name, so this spec does not repeat it); a grep for the AI-Act role terms (`provider`, `deployer`, `high-risk`) over the `CHANGELOG.md` diff finds 0 hits (this spec names the terms only to forbid them). | Regulatory | Medium | Open |

### Key Entities

- **Version section**: a heading in the CHANGELOG (`Unreleased`, `2.0.0`, `1.3.0`, `1.0.0`) with entries under it.
- **Entry**: one bold-led changelog bullet with a reference (#issue, or #PR where no issue exists).
- **Publication state**: whether a version is tagged only, or also published on the registry and GitHub Releases.

## Binding decisions

- **BD-1** (DM `01M9E0REN6CAKP9N92CMYM0Q8P`): state the true range. 1.0.1–1.3.0 were published; only v1.4.0 was tagged and never published (#143); 2.0.0 covers all changes since 1.3.0, including the v1.4.0 tag content, with the scope rename as BREAKING. This keeps OQ-1 option (b) and corrects its premise. A correction comment on #207 is drafted for the operator (FR-007).
- **BD-2** (DM `01M9E0XNZ4AM6WPVZ65ZN4T745`): this mission supersedes PR #215 and builds its own branch and PR from `dev`. The operator closed #215 unmerged on 2026-12-09T18:20:28Z; the mission does not reopen it or push to or delete its branch.
- **BD-3**: if the classification finds an Unreleased entry first contained in a published tag (≤ v1.3.0), the operator decides where it goes before the file is edited. Triggered by 4 entries; resolved by BD-4.
- **BD-4** (DM `01M9E1JVY5Y82674Y6SXA5H41B`): the 4 entries first shipped in the published 1.3.0 go in a minimal `1.3.0 - 2026-08-07` section (date from `npm view @garrison-hq/muster time`), labelled partial (the entries that were under Unreleased at the tag; full notes on GitHub Releases), with a pointer line for 1.0.1–1.2.2. 2.0.0 holds everything since 1.3.0. This is a one-section backfill and a small deviation from OQ-1 option (b) "fold everything into 2.0.0"; BD-1's true range stands.
- **BD-5** (DM `01M9E1JZQVCZN5JTN85FHJACEB`): add entries in the curated voice for #173 (bounded behavioral model requests, closes #145, in v1.4.0), #200 and #202.

## Errata

- **E-1**: the issue text (WP2 and the third acceptance box) and this mission's frozen `meta.json` field `purpose_context` say v1.0.1–v1.4.0 were tagged but never published. Registry evidence shows only v1.4.0 was unpublished. BD-1 governs; `meta.json` is not rewritten because it mirrors the lifecycle event.
- **E-2**: the first draft of this spec said no Unreleased entry had shipped in a published tag and that 2.0.0 started from the v1.4.0 content. The R1 squad found 4 entries in the published 1.3.0 and 13 in no tag; corrected in Verified facts, FR-008 and BD-4.
- **E-3**: the corrected Verified facts line of E-2 still counted the scope rename among the 13 entries in no tag. The post-tasks squad found that the rename (commit 130fdec) has no entry at all: the 13 are other entries whose commits are in no tag, and FR-003 adds the rename entry. The 38 feat/fix/perf commits in `v1.3.0..<base>` are the 34 commits behind the moved entries, 130fdec, and the three BD-5 commits. Corrected in Verified facts; no FR, SC or BD changes.

## Assumptions

- The first tag containing a change is determined from its commit on `dev`; entries citing issue numbers are mapped through the PR or commit that closed them.
- The `## 2.0.0` heading carries no date. Nothing in the release pipeline edits `CHANGELOG.md`, so dating the heading after publication is an operator follow-up listed in the hand-off.
- Known divergence: the 2.0.0 GitHub Release notes will list only commits after v1.4.0, while this section covers everything since 1.3.0; C-003 forbids fixing the release notes.
- README.md, `site/` and `blog/` still cite `@garrison-hq/muster`; they are out of scope for this mission and handled elsewhere.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A reader finds the answer to "which versions could I ever install, and what is in 2.0.0?" in the CHANGELOG alone, with 0 statements that contradict the registry or GitHub Releases (NFR-001).
- **SC-002**: The scope rename is findable in the 2.0.0 breaking-changes entry by searching either package name (1 entry), and that entry contains both literal commands `npm install -g @garrison-hq/muster` and `npm install -g @ocelle/muster`.
- **SC-003**: Every one of the 38 entries present at branch time sits in the section FR-008 assigns, and no entry of those 38 remains under `Unreleased`.
- **SC-004**: Pre-merge manual check, run after the history fold (the spec-kitty scaffold commit does not match the pattern until folded): the PR title and every line of `git log origin/dev..HEAD --format=%s` match `^docs\(no-release\):`, and `.releaserc.json` is unchanged (C-001, NFR-004).
- **SC-005**: The correction comment draft (FR-007) exists and is handed to the operator before the PR is marked ready.
