# Discovery — a2a-card-parse-validation-01MA38JW (issue #233, QA3-003)

Mission source: Ocelle-HQ/muster issue #233 [M51] a2a-card-parse-validation — reject
unreadable Agent Cards before static lint can pass. Programme #204 wave 1: resolve on
dev before merging PR #203; independent of M52/M55.

Evidence below was verified at `2208901` (origin/dev; the mission branch HEAD
`e13ce28` is that commit plus the mission scaffold only — `src/` is byte-identical,
so all line numbers hold at both).

## Decisions

### D1 — Scope: static Agent Card input handling only
Rationale: per the issue's stated scope. The fix must not change live transport
(`src/adapters/a2a/transport.ts`), the signature policy (`src/adapters/a2a/signature.ts`
/ `lint.ts` JWS step), or control-case semantics (`applyControlInversion`,
`src/adapters/a2a/index.ts:346-361`). Live transport and the request-planner are
consumers of the same non-throwing parser and must keep compiling/behaving (see
caller evidence C3); whatever the parse-result shape becomes, those call sites stay
on the non-throwing path or are explicitly excluded from this mission.

### D2 — OQ-13 preferred direction (issue-stated preference; confirm at specify)
Surface parse failure as an **explicit parse result at the adapter boundary**
(`parseAgentCard` / `lintCard`), with classification **consistent with the existing
CLI contract**. The repo already has both candidate classifications: an error
severity `LintFinding` (lint report → `report.ok=false` → exit 1) and the
`erroredResult` input-error class ("FAILED RUN — never skipped, and never inverted
by a control", `src/adapters/a2a/index.ts:381-391`; counts into `summary.failed` →
exit 1). Which one the CLI contract already mandates for unusable input is an open
question (OQ-2 below). Recorded here as the issue's preference, not a final choice.

### D3 — Governance decisions (binding, recorded as Decision Moments)
- BD-1 `execution.structure`: three parallel missions (M51/M52/M55), one clone each
  off origin/dev, PRs target dev; orchestrator caps concurrent subagents at 4.
  DM ULID `01MA38N0H2VG1P7WKCHH9P5X7J`.
- BD-2 `execution.authoring`: subagents author spec.md, plan.md, tasks.md,
  research.md; orchestrator makes only small edits.
  DM ULID `01MA38N1V1YPP667YCF4WM6EY4`.

## Evidence (verified at 2208901)

### C1 — `parseAgentCard` on JSON.parse failure: minimal card, never throws (issue claim HOLDS)
Issue cites card.ts L172-L190; actual function is `src/adapters/a2a/card.ts:180-211`
(doc comment L169-L179: "Never throws on a structurally-odd card").
- `card.ts:182-188` — `JSON.parse` wrapped in `try/catch`; on failure returns
  `emptyCard(discoveredFrom, null)` (comment: "JSON parse failure: return a minimal
  card with empty arrays").
- `card.ts:190-192` — any non-object top level (`null`, array, scalar) also returns
  `emptyCard(discoveredFrom, parsed)` — no distinct diagnosis for wrong shape.
- `card.ts:124-134` — `emptyCard` survives as: `name:""`, `version:""`,
  `skills:[]`, `securitySchemes:[]`, `discoveredFrom`, `raw` (null on JSON failure;
  the parsed value otherwise). `signatures` absent.
- The only throw path in the function: none. `toStringOrEmpty`/list parsers
  (`card.ts:78-167`) coerce or return `[]`/`undefined` for odd input.

### C2 — Empty card passes static lint with zero findings (issue claim HOLDS — this is QA3-003)
- `checkDiscoveryUri` (`card.ts:235-253`): returns `null` for any non-`.well-known`
  path ("Not a well-known path at all — not applicable for local file linting"), so
  static fixture paths never produce a discovery finding.
- `checkStructure` (`card.ts:273-303`): only iterates `card.skills` /
  `card.securitySchemes` for empty `id`/`type`; empty arrays → **zero findings**. No
  check on `name`, `version`, or parse status.
- `lintCard` (`src/adapters/a2a/lint.ts:134-179`): findings = discovery + structure +
  JWS; `resolveSignature` with no JWKS → `{status:"not-checked", finding:null}`
  (`lint.ts:84-86`); `ok = !hasErrorFinding && !(expectSigned && status!=="verified")`
  (`lint.ts:164-169`). ⇒ truncated JSON + fixture/URI `discoveredFrom` + no
  `expectVerified` ⇒ `ok=true`, `findings=[]`. The only accidental guard is
  `signed.expectVerified` on a signed case (status "unsigned" ≠ "verified" → ok=false).

### C3 — Static runner hands the parsed card straight to the linter (issue claim HOLDS)
Issue cites index.ts L125-L153; actual `gradeStaticLintCase` is
`src/adapters/a2a/index.ts:112-169`.
- `index.ts:117-122` — the ONLY input guard: file-read failure → `erroredResult`.
- `index.ts:126` — `const card = parseAgentCard(cardRaw, discoveredFrom);` — result
  used unconditionally; no parse-status check exists.
- `index.ts:148-151` — `lintCard(card, {jwks, expectSigned})`; `index.ts:158` —
  `passed: report.ok`. An empty-findings `ok=true` report on an unusable card yields
  a passing case.

### C4 — Callers of `parseAgentCard` (grep at 2208901): who depends on non-throwing
- `src/adapters/a2a/index.ts:126` — static grader (C3).
- `src/adapters/a2a/transport.ts:109` — `discoverCard` returns `parseAgentCard(body,
  url)`; live cases then proceed with an empty card (`gradeSkillBehaviorCase`,
  `index.ts:194-195`: `card.skills.find(...)` → undefined → fallback stub). Live
  transport semantics must be preserved (D1).
- `src/cli/index.ts:549` — single-file `--adapter a2a` check: `parseAgentCard(raw,
  abs)` → `a2aLintCard(card)` → `return report.ok ? 0 : 1` (`index.ts:546-554`).
  Same hole as C2: unparseable single file exits 0 today.
- `src/cli/request-plan.ts:255` — planning path calls `parseAgentCard(...)` and
  **discards the result**; since the parser never throws, the call is effectively a
  readability probe only — it provides no validation today.

### C5 — CLI verdict/report/exit-code path for static A2A cases
- Suite: `doA2aRun` (`src/cli/index.ts:1944-1986`) — routes by manifest kind
  (`index.ts:1957-1962`); static path calls `runA2aManifest` (`index.ts:1969`);
  prints JSON summary or human summary (`index.ts:1980-1984`);
  `return summary.failed > 0 ? 1 : 0` (`index.ts:1985`). Documented contract
  (`index.ts:1939-1940`): 0 = all conform; 1 = any case failed; 2 = manifest/IO
  error (`ExecutionError`). Human line: `a2a: PASS|FAIL — n passed, n failed,
  n skipped of N` (`formatA2aSummaryHuman`, `index.ts:1993+`).
- `runManifest` (`src/adapters/a2a/index.ts:580-640`): `failed = results.filter(r =>
  !r.skipped && !r.passed)` (`index.ts:630`) — an `erroredResult` (passed:false,
  errored:true, `index.ts:381-391`) counts as failed → exit 1. Control inversion
  applies after grading (`index.ts:623`, `applyControlInversion` at `index.ts:346-361`:
  skipped/errored results are returned unchanged — "the control can only invert a
  grader result that reached a verdict").
- Single-file path: `index.ts:553` (`report.ok ? 0 : 1`).

### Verdict on issue claims
All issue claims hold at HEAD, with line drift: parseAgentCard is at card.ts:180-211
(not 172-190); the static-lint grade path is index.ts:112-169 (parse call at 126,
within the cited 125-153). Nothing claimed failed to verify.

## Open questions for specify / plan

1. **OQ-13 mechanism**: extend the existing `LintFinding` surface (new rule id,
   severity "error", flows through `lintCard` → `report.ok` → exit 1) or the
   `erroredResult` input-error class (index.ts:381-391)? Both already produce exit 1
   and a failed count; the difference is report shape (`detail.findings` rule strings
   vs `detail.error`), control-case interaction (errored is never inverted; a finding
   on a control case IS inverted), and the single-file CLI path (which only sees
   `report.ok`, never errored results).
2. **Exact invalid-input result shape**: where does parse status live — a field on
   `AgentCard` (e.g. parse status + reason), a discriminated parse result returned by
   a new/changed boundary function, or a synthesized finding? Must keep `raw`
   semantics for JWS verification (`signature.ts:121`) and stay non-throwing for
   transport/request-plan callers (C4).
3. **Classification the CLI contract already has**: the repo's documented contract is
   finding-based for lint (`LintReport.ok`, byte-stable `serializeLintReport`,
   `lint.ts:186+`) and input-error-based for unreadable files (`erroredResult`).
   Decide which bucket "card exists but is unparseable" belongs to, so human output,
   `--json` structured results, and suite exit status agree (acceptance criterion).
4. **Distinct diagnostics**: empty file vs truncated JSON vs wrong top-level shape
   (null/array/scalar) — currently all collapse to one `emptyCard` (C1). Does the
   acceptance ("safe diagnostic") require distinguishing them, and if so where does
   the distinction surface (rule id? message? error string)?
5. **Signed-case interaction**: `signed.expectVerified` already fails unsigned cards
   accidentally (C2). Should the new parse-failure path pre-empt or compose with the
   JWS step (e.g. skip verification for an unparseable card)?
6. **Planner parity**: `request-plan.ts:255` discards the parse result — out of scope
   per D1, but specify should confirm planning is explicitly excluded.
7. **Regression fixtures**: where static fixtures live (offline, no agent endpoint)
   and which manifest(s) the WP-1 pinning cases extend; confirm the packaged-CLI
   aggregation test (standalone + mixed manifests, WP-3) target.

## Plan-phase decisions (plan action, 2026-12-18)

All line citations below re-verified at mission-branch HEAD `a81faf3` (src/tests byte-identical to `2208901`), per the squad's N-1 citation-drift lesson. Squad handoff carried: M-07 option (a) (DM `01MA4K8XSAYR6RP7K87H2S7AWG`), OQ-13 bound per issue preference.

### D4 — Parse mechanism (resolves OQ-2)
New exported boundary function `parseAgentCardResult(rawJson, discoveredFrom)` in `src/adapters/a2a/card.ts` returning a discriminated union `{status:"parsed", card}` | `{status:"invalid-input", reason, discoveredFrom}`. `parseAgentCard` delegates to it and keeps its exact current behavior (non-throwing, `emptyCard` fallback) — C-003 holds for transport/request-plan callers without touching them. Rejected: a parse-status field on `AgentCard` (pollutes the card type and the JWS `card.raw` path, `signature.ts:121`); a synthesized finding alone (cannot pre-empt lint, cannot distinguish input-error from lint class at the boundary).

### D5 — Classification bucket (resolves OQ-3)
Suite path: invalid input → `erroredResult(kase, diagnostic)` (`src/adapters/a2a/index.ts:381-391`) — the input-error class. Rationale: intrinsically never inverted by control (`applyControlInversion`, `index.ts:346-361`, returns errored unchanged); counts into `failed` (`index.ts:630`) → exit 1; `detail.error` is already projected (`src/cli/report/static.ts:608-629`); precedent pinned by `tests/a2a/control-errored.test.ts:113-118`. Single-file path (`src/cli/index.ts:546-554`) sees only `report.ok`, so it gets an explicit invalid-input guard before `lintCard`. Rejected: finding-based error severity — inverts on `control:true` cases without an extra guard (spec edge case / OQ-3 asymmetry) and churns the `lintCard` contract for well-formed cards.

### D6 — Diagnostic subclasses (resolves OQ-4)
Three reason classes, all non-empty and legible (NFR-001): `empty-file` (content empty or whitespace-only), `malformed-json` (`JSON.parse` throws), `non-object-top-level` (parsed value is `null`, an array, or a scalar). The diagnostic names the class and cites the rubric path (PD-8). The distinction is free once the parse result is explicit.

### D7 — Signed-case interaction (resolves OQ-5)
Pre-empt: an invalid-input case fails at the parse boundary and never reaches `lintCard`/JWS. No card exists to verify, so `signed.expectVerified` on an unparseable card yields the input-error result, not a signature finding. The accidental guard at `lint.ts:164-169` is untouched.

### D8 — Planner parity (resolves OQ-6)
`src/cli/request-plan.ts:255` keeps calling `parseAgentCard` and discarding the result — confirmed explicitly out of scope per C-002 (planning behavior preserved byte-for-byte).

### D9 — Regression fixtures (resolves OQ-7)
New offline fixtures under `tests/fixtures/a2a/` (card fixtures + a new manifest carrying the invalid-input cases and, for the mixed case, a valid sibling). Existing `tests/fixtures/a2a/manifest.json` and `manifest.controls.json` are NOT modified: their pins (`tests/a2a/manifest.test.ts:78-86,111-121,133-146` totalCases identity / `failed:0` → exit 0 / skipped-never-failed; `tests/a2a/control-errored.test.ts:113+`) must stay green untouched.

### Supply chain
No dependency added, upgraded, or removed (TypeScript/pnpm/Vitest stack unchanged) — the `DIRECTIVE_051` / `supply-chain-install-safety` checklist is vacuous for this mission; recorded so the silence is a documented pass, not a gap.

### Adversarial evidence
Spec-phase squad record: `kitty-specs/a2a-card-parse-validation-01MA38JW/reviews/spec.squad.md` (R6 PASS, 13/13 verified). No contested finding dropped: all 11 surviving FIX rows applied at spec time; M-02 REJ stands; M-07 resolved by operator decision. No new security-impacting dependency decision arises at plan, so no additional squad pass is owed here (the plan-phase squad runs before tasks per the release programme).
