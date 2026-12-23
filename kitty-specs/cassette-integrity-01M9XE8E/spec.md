# Mission Specification: Cassette Integrity (M43, Ocelle-HQ/muster#211)

**Mission Branch**: `kitty/mission-cassette-integrity-01M9XE8E` (contract branch: `feat/cassette-integrity`)
**Created**: 2026-12-15
**Status**: Draft (R4-revised)
**Input**: GitHub issue Ocelle-HQ/muster#211 (programme #204, wave 2), ingested via `spec-kitty intake` (`.kittify/mission-brief.md`).

## Binding decisions

- **BD-1 (OQ-6)**: integrity model = **(b)+(c)** — per-case exchange digests verified at load **and** cassette digests bound into reports via the existing binding revision (#144, in dev via #176). Decision Moment `DM-01M9XEACTA2GK41TSMYE34MHSS`. Reason: (b) is the only option closing the demonstrated replay-time 1-of-3 silent-pass window; the binding revision is already in dev so (c) is unblocked and additive; the release is held, so the format-change migration cost is at its lowest pre-publication.
- **BD-2 (scope)**: full mission in one go — corruption-path fix, decision recording, chosen-model implementation. Decision Moment `DM-01M9XEAE6485KXJVGDVS0AXZ9H`.
- **BD-3 (timing)**: wave-2 issues are marked post-release; the operator explicitly started this mission with releases on hold. Decision Moment `DM-01M9XEAFHZWSXBKPF7J86C2JYE`.
- **BD-4 (R2-1, squad)**: integrity covers **all three seam families** — core `store.ts`, `memory-cassette.ts` (memory/memory-utilization/crosslayer/sop; `SopCassette` wraps `MemoryCassette`), and `skill-heartbeat-cassette.ts` (heartbeat/skills) — all record writers stamp digests, all load paths verify, one consistent v2. Decision Moment `DM-01M9XJBPGPYWHXRV3H3843850M`.
- **BD-5 (R2-8, squad)**: the digest covers the **whole exchange minus `durationMs` and `exchangeDigest`** (`canonicalJson(exchange \ {durationMs, exchangeDigest})`), not the response alone — detects any recorded-exchange edit (response, request content, provenance) at the same cost; excluding the digest's own field is forced by verify-time well-definedness (stamp and verify see the same key set). Decision Moment `DM-01M9XJBQW9S2KH0SPZ0HQ8X09K`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Replay detects a tampered cassette (Priority: P1)

A contributor runs a cassette-backed suite whose recorded exchanges were edited after recording, without recomputing the digests (all of them, or a single exchange inside a k-of-n case). Today the 1-of-3 tamper passes silently: grading may catch blatant tampering, but a single edited response is indistinguishable from a genuine recording. After this mission, replay verifies each exchange's recorded digest at load and the tampered suite fails with a typed integrity error naming the case — the demonstrated silent-pass window closes.

**Why this priority**: this is the mission's headline finding — the demonstrated dangerous window.

**Independent Test**: record a small suite, tamper with exactly one exchange in a multi-exchange case, replay: the run fails with the typed integrity error; restore the exchange, replay passes again.

**Acceptance Scenarios**:

1. **Given** a recorded v2 suite, **When** one exchange in a multi-exchange case is altered (digest not recomputed) and the suite replays, **Then** the load raises the typed integrity error naming case and exchange, and the run exits 2 with a clean message — no "unexpected error", no silent pass. (Fail-fast: verification happens at case load, before any case executes; see Edge Cases.)
2. **Given** a recorded v2 suite, **When** every exchange is altered, **Then** every affected suite fails the same typed way (strictly stronger than today's grading-only detection).
3. **Given** an untouched v2 suite, **When** it replays, **Then** behavior is byte-identical to today's replay (no false positives).
4. **Given** a v2 suite whose `chatWithTools` exchange was altered, **When** it replays, **Then** the same typed integrity error fires (digest covers both exchange kinds).

---

### User Story 2 - A corrupt cassette fails cleanly (Priority: P2)

A user points a cassette command at a directory whose case file or suite index is structurally invalid JSON (truncated write, hand edit). Today two seams leak differently: `src/core/cassette/store.ts:63/83` lets the raw `SyntaxError` escape, and `src/cli/memory-cassette.ts:57` rethrows a plain `Error("Invalid cassette JSON")`; both surface as `unexpected error: ...` + exit 2 (`src/cli/index.ts:~3508-3510`). After this mission, every cassette load/validation failure in the seven cassette surfaces is a typed cassette error with a clean exit-2 message, never "unexpected error".

**Why this priority**: lands regardless of the integrity model (issue WP1); cheap and orthogonal.

**Independent Test**: write a case file containing `{`, replay: exit code 2 with a message naming the cassette error, no stack-trace-shaped "unexpected error".

**Acceptance Scenarios**:

1. **Given** a cassette directory with a structurally corrupt case file, **When** replay runs (behave run or a cassette CLI surface), **Then** the run exits 2 with a typed cassette-error message naming the case file.
2. **Given** a structurally corrupt suite index, **When** replay validates, **Then** the same typed error path fires.
3. **Given** a cassette file that is valid JSON but fails the strict v2 shape check (missing/extra/ill-typed fields, duplicate ordinals, bad provenance — the full enumerated family, see FR-001), **When** it loads, **Then** a typed cassette error fires, never a plain-Error leak.
4. **Given** a well-formed cassette, **When** replay runs, **Then** no behavior change.

---

### User Story 3 - The report names the cassette bytes behind a verdict (Priority: P3)

An operator reads a report produced by a cassette replay and wants to know exactly which cassette bytes produced the verdict (post-hoc drift detection). The binding revision (#144/#176, in dev) already observes every cassette read with role `cassette` (`readReportInputSync`, defined at `src/core/report/binding.ts:47`, called from `src/core/cassette/store.ts:59/79` and the two CLI seams); this story verifies the observation actually lands in the published report inputs for cassette replays, pins it with a test, and documents it.

**Why this priority**: mostly verification + documentation of machinery that already exists; additive to US1/US2.

**Independent Test**: run a cassette replay that writes a report; assert the report's observed inputs include a `cassette`-role entry whose sha256 equals the on-disk case file's sha256.

**Acceptance Scenarios**:

1. **Given** a cassette replay run that writes a report, **When** the report is inspected, **Then** each cassette file read during the run appears as a `cassette`-role input observation with the file's sha256.
2. **Given** the report from scenario 1, **When** the cassette file is altered afterwards, **Then** a data assertion shows the recorded observation sha256 no longer equals the on-disk file's sha256 (drift is detectable from the report data; any user-facing re-check surface is #144's, not this mission's — C-004).

---

### User Story 4 - The guide states the integrity semantics (Priority: P2)

A reader of `docs/guides/cassette-format.md` learns what a cassette does and does not attest: `replayed: true` proves provenance; exchange digests prove the recorded exchanges were unmodified without the digest being recomputed; the report binding names the cassette bytes behind a verdict; and the historically demonstrated 1-of-3 tamper window is closed by the digests. A forger with repository write access who recomputes digests is explicitly out of scope (C-002: no signatures).

**Why this priority**: the issue's acceptance requires the documented model to match the code; zero code risk.

**Independent Test**: read the guide; every claim is grep-verifiable against the code at the cited lines.

**Acceptance Scenarios**:

1. **Given** the updated guide, **When** a reader checks each cited mechanism, **Then** each exists at the cited file:line (schemaVersion `"2"`, digest computation, load verification on all three seams, binding role, v1-rejection message).

---

### Edge Cases

- **v1 cassettes after the bump**: `SCHEMA_VERSION` becomes `"2"`; a v1 suite index/case file is rejected with a typed message naming the re-record command (no silent upgrade, no dual-version support). Out-of-repo user recordings are not migrated — their v1 presentation gets the same typed rejection (C-006, R2-10/R2-12).
- **`chatWithTools` responses**: the digest covers `canonicalJson(exchange minus durationMs and exchangeDigest)` for both exchange kinds; `durationMs` is wall-clock noise and is never part of the digest (NFR-001 byte-stability exclusion already applies).
- **Strict v2 shape**: a case file stamped `"2"` missing `exchangeDigest`, carrying unknown fields, duplicate ordinals, or ill-typed provenance is corruption (typed error). Strict rejection matches the existing strict-key validators (`memory-cassette.ts:118`, `skill-heartbeat-cassette.ts:118`).
- **Suite index**: carries no exchanges; only case files gain digests. The index's own shape check stays, as a typed error.
- **Digest verification point**: verified where case files are loaded, before any case executes — fail-fast at suite load (the preflight `src/cli/index.ts:3376` and `buildCaseClient` at `:958` both sit outside per-case containment, and `describeRunError` (`src/core/behavioral/runner.ts:497-501`) stale-labels only `CassetteMissError`; routing integrity errors through per-case labeling would require new routing machinery the issue does not ask for). A mismatch aborts the run with the typed message; the tampered case never passes silently.
- **The catch-all trap**: `readCassetteCase`'s read try/catch (`store.ts:58-62`) and `readCassetteSuiteIndex`'s identical swallow-catch (`store.ts:78-82`, `JSON.parse` at `:83`) swallow all read errors into `undefined`; the typed corruption/version/digest errors must be raised **outside** those catches (or rethrown from them), never swallowed into a silent whole-case miss.
- **Record path**: recording stamps digests natively (v2 out) at the four writer choke points (data-model "Writer seams" — choke points, not callers); re-recording an existing directory overwrites only the files it writes (existing store semantics, unchanged).
- **`rigged-case.json`**: the discrimination-control fixture is deliberately rigged (graders must fail its replay). Migration adds a valid digest without changing its content semantics — its replay still fails the graders; the non-vacuity stub test stays green.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every cassette load/validation failure on the seven cassette surfaces (behave, memory, memory-utilization, crosslayer, sop, heartbeat, skills) raises a typed cassette error (new class family beside `CassetteMissError` in `src/core/cassette/errors.ts`) instead of an uncaught `SyntaxError` or plain-Error leak, and the CLI maps it to a clean exit-2 message naming the cassette error. Enumerated plain-Error families to convert: `memory-cassette.ts:54/57/67/76/80/114/118/120/448`; `skill-heartbeat-cassette.ts:58/70/79/82/113/118/120`; `store.ts:63/83` raw `SyntaxError`. Tests cover corrupt case file and corrupt suite index on both the store seam and the CLI validation seam.
- **FR-002**: Every recorded exchange gains `exchangeDigest`: hex sha256 of `canonicalJson(exchange minus durationMs and exchangeDigest)` (C-003: reuses the existing canonicalization, no second implementation; normative definition in `contracts/cassette-v2.md` §exchangeDigest). `SCHEMA_VERSION` bumps to `"2"`; all four record writer choke points (`store.ts` `writeCassetteCase` internal, `:44-48`; `MemoryCassette.finish()`, `memory-cassette.ts:~531-532`; `publishEntry`, `memory-cassette.ts:275-283`; heartbeat stamp site, `skill-heartbeat-cassette.ts:~338-345`) stamp digests natively.
- **FR-003**: Replay load verifies every exchange's `exchangeDigest` at case-load time on all three seams (`store.ts` `readCassetteCase`; `memory-cassette.ts` and `skill-heartbeat-cassette.ts` loaders), before any case executes; a mismatch raises the typed integrity error (FR-001 family) with case + exchange identification. A 1-of-3 exchange tamper fails; an untouched suite replays byte-identically.
- **FR-004**: Every recorded cassette suite in the repo is migrated to schemaVersion `"2"` with digests by a **migration script** (in-place digest add + version bump + `canonicalJson` re-serialization) — not by re-recording (11 of 16 case files carry `fixture.invalid` provenance and 5 carry `127.0.0.1`; the original endpoint states are not reproducible, and `rigged-case.json` must keep its exact rigged content). Surface: **23 cassette files** (16 case files + 7 `_suite-index.json`); the 7 non-cassette JSONs under `fixtures/cassettes/` (behavioral manifests, tick-state) are untouched.
- **FR-005**: A v1 cassette presented to v2 code is rejected with a typed message stating the cassette predates digest support and naming the re-record command. The store.ts seam gains a typed version check (it has none today — `store.ts:55-64/75-84` load v1 without complaint); the plain-Error version guards at `memory-cassette.ts:75-76/113-114` and `skill-heartbeat-cassette.ts:77/112-113` become the typed error.
- **FR-006**: Report binding verification: a cassette replay that writes a report includes a `cassette`-role input observation (sha256 of each cassette file read) in the report's observed inputs; a test pins this end-to-end. (Machinery exists: `readReportInputSync` defined at `src/core/report/binding.ts:47`, called from `store.ts:59/79` and the CLI seams; role `"cassette"` in `src/core/report/types.ts:119`; capture wiring `src/cli/index.ts:391/493/414`.)
- **FR-007**: `docs/guides/cassette-format.md` gains an integrity section: threat model stated precisely — digests detect modification **without digest recomputation**; the binding names the cassette bytes behind a verdict and detects **post-hoc drift**; a forger with repo write access who recomputes digests is out of scope (C-002, no signatures); `replayed: true` = provenance not integrity; v1 rejection is by design; the demonstrated 1-of-3 tamper window is closed. All claims cite file:line verifiable at the merged SHA.

### Non-Functional Requirements

- **NFR-001**: Recordings stay byte-stable under the existing rules (canonicalJson serialization; `durationMs` and `exchangeDigest` excluded from the digest and from byte-stability comparison; the digest is a pure function of the recorded exchange).
- **NFR-002**: Load-time verification adds only O(exchange size) sha256 per exchange — no measurable replay slowdown (no I/O added).
- **NFR-003**: No behavior change for well-formed v2 cassettes: replay semantics, keying, and error containment are unchanged.

### Constraints

- **C-001**: No change to the replay keying itself (`(kind, requestHash, ordinal)`, `src/core/cassette/hash.ts`) — issue scope.
- **C-002**: No signature or key-management work — issue scope. Consequence, stated in the guide: an attacker who can rewrite cassette files and recompute digests is not detected at replay time; (c)'s binding detects post-hoc file drift relative to verdict bytes.
- **C-003**: Reuse `canonicalJson` (`src/core/canonical-json.ts`) for digest computation — no second canonicalization (mirrors the cassette module's existing C-003).
- **C-004**: The #144 report-binding work stays in #144; this mission only consumes the in-dev binding revision.
- **C-005**: No `src/core/` file imports from `src/adapters/` (repo hard rule; guarded by test).
- **C-006**: Schema change is one-way: `"2"` is the only accepted `schemaVersion`; no v1 fallback path.

### Key Entities

- `CassetteCaseFile` (v2): `{schemaVersion: "2", caseId, exchanges[]}` — each exchange gains `exchangeDigest`.
- `CassetteSuiteIndex` (v2): unchanged shape, bumped `schemaVersion`.
- Typed cassette errors: existing `CassetteMissError`; new corruption/version/integrity error classes in `src/core/cassette/errors.ts`.
- `ReportInputObservation` role `cassette` (existing): binds cassette file sha256 into reports.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A test suite covers: 1-of-3 exchange tamper fails (was: silently passes), all-tamper fails, `chatWithTools`-exchange tamper fails, corrupt case file → exit-2 typed error, corrupt suite index → typed error, v2 file missing `exchangeDigest` → typed error, v1 cassette → typed re-record message naming the command, untouched v2 replay byte-identical, report contains cassette-role observations. All red-first where they pin a behavior change.
- **SC-002**: The 23 cassette files under `fixtures/cassettes/` are fully migrated (every case file `schemaVersion: "2"` with `exchangeDigest` on every exchange; every suite index `schemaVersion: "2"`); the 7 non-cassette JSONs are untouched; `pnpm test` green.
- **SC-003**: The guide's integrity section cites mechanisms that exist at the merged SHA (grep-verifiable).
- **SC-004**: Issue #211 acceptance checkboxes all satisfied. The OQ-6 decision was recorded in the issue **before** integrity work (done: comment posted 2026-12-15, `#issuecomment-7746525937`); the final-state check confirms every acceptance box at merge.

## Out of scope

- Signature/key management; replay-keying changes; #144's own binding scope (including any user-facing cassette re-check command); live-endpoint behavior; cassette format changes beyond digests + version bump; per-case integrity-error routing inside `behave run` (fail-fast typed abort is the chosen mechanism); migration of out-of-repo user recordings (v1 rejection message covers them).