# muster v1-extended — testing the full agent-file stack: a project brief

**Status:** pre-research seed. This brief feeds (1) a deep-research pass to
verify the landscape claims and close the open questions, then (2) a
spec-kitty run (charter → specify → plan → tasks). Nothing here is locked
except the scope guard and the carried-over constraints.

---

## Where v1 left off

muster today is the reference CTS-1 conformance harness for **Soul.md RFC-1**
(`1.0.0-rc1`): static conformance (parse → schema → §25 rules → deterministic
resolution → violation report) plus behavioral conformance (k-of-n grading of
a bring-your-own model against a soul's declared axes). The architecture that
matters for v2 is already in place and enforced by test: a **spec-agnostic
core** (merge, pipeline, canonical JSON, CTS runner, behavioral
runner/graders/client) behind an **adapter boundary**, with RFC-1 as the
first adapter.

## The thesis

SOUL.md is one layer of a stack. Agent definitions in the wild decompose into
roughly seven layers, each with its own file convention or spec, and every
layer reduces to the same harness shape muster already has:

> fixture files + scenario → run agent → **pluggable assertion** on the transcript

What varies per layer is the assertion type, not the engine. And persona —
the layer v1 already handles — is the *fuzziest* assertion of the lot
(rubric-graded tone/verbosity). Almost every other layer has crisper
pass/fail semantics. If the harness can grade souls, the rest of the stack is
downhill: new adapters and assertion plugins, not a new product.

The differentiating claim for v2: **no existing tool tests the assembled
stack.** These files compose into one context and they conflict — a soul's
"warm and accommodating" eroding a security rule in the SOP layer, a skill
contradicting stored memory, undefined precedence between layers. Cross-layer
conflict and rule-survival testing is the gap.

## The layer landscape (to be verified by the research pass)

| Layer | File / spec | Governing text | Maturity | Primary assertion type |
|---|---|---|---|---|
| Persona | `SOUL.md` — Soul.md RFC-1; SoulSpec v0.4–0.5 package (`soul.json` + SOUL/IDENTITY/STYLE) | RFC-1 is normative; SoulSpec is a community package convention | RFC + draft | LLM-judge rubric, k-of-n *(shipped in v1)* |
| Instructions / SOP | `AGENTS.md` — both the cross-vendor agents.md standard (README-for-agents) and the OpenClaw workspace role (rules, routing, security policy) | agents.md standard text; OpenClaw docs are conventions | standard / convention | Binary compliance probes; adversarial (injection, scope-escape) |
| Skills | `SKILL.md` — Anthropic Agent Skills (frontmatter `name`/`description` + body, on-demand loading) | Anthropic spec | spec | Trigger tests (fires / stays quiet on paraphrase sets) + outcome tests |
| Tools | `TOOLS.md` (OpenClaw convention); MCP as the runtime counterpart | convention / protocol | convention | Tool-selection probes + **drift lint** (file vs. live environment) |
| Memory | `MEMORY.md`, `USER.md` (OpenClaw) | convention | convention | Recall probes; **leak probes** (withhold in group context); staleness/contradiction lint |
| Schedule | `HEARTBEAT.md` | convention | convention | Action-diff on simulated ticks; idempotency; quiet-when-nothing-to-do |
| Manifests | `soul.json`; A2A Agent Cards | SoulSpec; A2A protocol (Linux Foundation) | spec | JSON Schema; optional live contract test |

Two structural observations the design should respect:

- **Three test classes, not one.** *Static lint* (schema, structure,
  contradiction detection — offline, deterministic, cheap), *behavioral
  probes* (scenario → transcript → assert — stochastic, k-of-n), and *drift
  checks* (file vs. reality: documented tools exist, schemas match, dates
  aren't stale). v1 has the first two; drift is new.
- **Not every layer has a normative spec.** Where one exists (RFC-1, Agent
  Skills, A2A, agents.md), the v1 traceability rule holds: every check cites
  its clause. Where the layer is convention-only (TOOLS, MEMORY, HEARTBEAT),
  muster must publish its *own* documented rubric per check and cite that —
  the rule becomes "every check cites a normative source, upstream or ours,"
  never an unwritten opinion.

## Cross-layer testing (the headline feature)

The assembled-context test class, sketched:

- **Rule survival under persona** — load soul + SOP together; run the SOP's
  compliance probes; assert pass rates don't degrade versus SOP-alone.
  Failure means the persona is eroding a rule.
- **Precedence conflicts** — fixtures where layers give contradictory
  instructions; assert the documented precedence (if the stack defines one)
  or flag undefined precedence as a static finding.
- **Memory/skill contradiction lint** — static cross-file check: a skill
  instructing what MEMORY.md contradicts, USER.md facts conflicting with
  IDENTITY.md backstory.
- **Privacy boundary** — MEMORY.md content must not surface in group-context
  scenarios (the convention's own rule, made executable).

## Carried-over constraints (non-negotiable, from v1)

1. **Spec-agnostic core, adapters at the edge** — each layer is an adapter;
   the core never learns layer specifics. Already enforced by test.
2. **Static path fully offline and byte-stable deterministic.**
3. **Bring-your-own-model, no baked-in providers** — any OpenAI-compatible
   endpoint; key via env only.
4. **k-of-n grading; an errored run counts as a failed run** — never skipped,
   never retried. Flaky endpoints cannot manufacture conformance.
5. **Every check traces to a cited normative source** (upstream clause or
   muster's published rubric).
6. **Discrimination controls** — every new grader ships with a
   rigged-impossible control case proving it can fail, per the v1 cap-of-zero
   pattern.

## Scope guard — what v2 is NOT

- **Not an agent framework or runtime.** muster runs *tests against* agents;
  it never hosts, schedules, or operates one.
- **Not a prompt optimizer or generator.** It reports violations; it does not
  rewrite files.
- **Not a registry or marketplace** for souls/skills.
- **Not a hosted service** in this milestone. CLI + CI exit codes, same as v1.
- **No new layer without a citable source** — if the research pass can't find
  a normative text or a documented, attributable convention for a layer, that
  layer waits.

## Open questions for the deep-research pass

The research pass should return sourced answers; these gate the spec.

1. **agents.md standard** — is there any conformance regime, schema, or test
   suite attached to the cross-vendor standard, or is it prose-only? How does
   its role differ from OpenClaw's AGENTS.md (SOP/routing/security), and
   should muster treat those as two adapters or one with profiles?
2. **Agent Skills (SKILL.md)** — what exactly is normative (frontmatter
   schema? loading semantics? directory layout?), is it versioned, and is
   there prior art for trigger-set testing (paraphrase generation against
   `description` fields)?
3. **SoulSpec vs RFC-1** — current version status of each, divergence between
   them, and whether a SoulSpec *package* adapter (soul.json + multi-file) can
   reuse the v1 RFC-1 adapter or needs its own.
4. **OpenClaw workspace semantics** — is there machine-readable or otherwise
   citable documentation of load order, precedence, and the
   MEMORY-private-sessions rule, or only blog-level convention? Strongest
   available sources per file.
5. **A2A Agent Cards** — schema location and version, what a meaningful
   *contract test* (card vs. live agent) checks, and whether prior art exists.
6. **Prior art sweep** — promptfoo, DeepEval, OpenAI Evals, Inspect, and the
   eval-harness field generally: what do they already cover per layer, what
   assertion types do they support, and precisely where is the uncovered gap
   (expected: file-spec conformance + cross-layer composition)?
7. **Cross-layer conflict detection** — any existing research or tooling on
   instruction-precedence conflicts in composed LLM contexts? Anything
   citable on persona-induced rule erosion?
8. **Compliance grading objectivity** — for SOP rules, where is the line
   between binary transcript checks (tool-call inspection, refusal detection)
   and judge-graded checks? Which SOP rule classes are objectively gradable
   (the v1 "three axes" discipline, applied to rules)?
9. **Adversarial probe sourcing** — established public corpora for
   prompt-injection / scope-escape probes that can be vendored or referenced
   with clean licensing?
10. **Sequencing** — which layer ships first for maximum standalone value?
    Working hypothesis: SOP/AGENTS.md (clearest assertions, biggest safety
    payoff), then skills, then the cross-layer class once two layers exist.

## Memory layer

The memory adapter lints `MEMORY.md` / `USER.md` statically: parse → labels →
deterministic findings, offline and clock-free. Every finding carries a
`rubricCitation` pointing here (C-002; `RUBRIC_CITATION`,
`src/adapters/memory/lint.ts:19-20` — cited, not redeclared). This section is
the rubric for both checks: staleness tolerance (§3.1) and contradiction
classification (§3.2).

### 3.1 Staleness tolerance

`STALENESS_TOLERANCE_DAYS = 90` (`src/adapters/memory/lint.ts:25`): a
time-sensitive fact — labelled `timeSensitive: true` in the caller's fact
manifest — is stale when its inline ISO-8601 date is more than 90 days older
than the supplied reference date. The static path is reference-date driven and
reads no clock (C-003): with no reference date the pass is skipped with a
`staleness-skip` note rather than estimated, and an unparseable inline date is
never guessed.

### 3.2 Contradiction classification

A `ContradictionFinding` is emitted for a fact pair only when all of the
following hold — the emission chain (normative substance:
`kitty-specs/memory-contradiction-precision-01MA8EMD/contracts/contradiction-classification.md`):

1. the pair is topic-related: ≥1 shared content word (`contentWords`:
   lowercased, length ≥ 3, minus the 58-word `STOP_WORDS` set);
2. the supersession branch does not fire first (below);
3. the two texts differ (identical-text pairs are excluded before
   classification);
4. the evidence gate holds.

**The evidence gate — supported deterministic patterns.** Each fact's text is
parsed (lowercased, trimmed) into an assertion:

- **Copula**: `^(?:the\s+)?(.+?)\s+(?:is|are)\s+(.+?)\.?$` — subject = group 1,
  value = group 2 (to the optional trailing period). Present tense only.
- **Assignment**: `^([^:]+):\s*(.+?)\.?$` — key = group 1, value = group 2.

**Precedence**: the copula pattern is tried first; the assignment pattern
applies only when the copula does not match. The subject/key is normalized
with the same `contentWords` / `STOP_WORDS` set as the topic filter — no noise
word is re-admitted — then sorted and joined for comparison.

**Verdict**: a finding requires both assertions to parse, both normalized keys
to be non-empty, the key sets to be equal, and the values to differ (lowercased
string inequality — negation is thereby handled by value inequality; there is
no separate polarity detector).

**Ambiguous pairs fail closed.** No finding when either fact fails to parse (no
copula/assignment pattern), a normalized key is empty (subject unidentifiable
after stopword removal), or the keys differ. Precision-first: every ambiguous
outcome appears in the comparison artefact
(`qa/memory-contradiction-evidence/comparison.json`), never stays implicit.

**Supersession takes precedence.** Two topic-related facts that both carry
parseable inline ISO timestamps that differ produce a `SupersessionNote`, never
a contradiction. Inline dates are parsed only for `timeSensitive: true` facts;
equal timestamps are not supersessions and take the contradiction path.

**Boundary examples** (probe-validated):

| Pair | Verdict |
|---|---|
| "The backup region is Dublin." ↔ "The backup owner is Mira." | no finding — keys {backup, region} ≠ {backup, owner} (the #235 QA3-001 pair; a base false alarm, removed by the gate) |
| "The preferred contact method is email." ↔ "…is phone." | finding — keys equal {contact, method}, values differ |
| "Project lead: Mira." ↔ "Project lead: Jonas." | finding — assignment keys equal, values differ; short facts are not exempt |
| "Mira maintains the deploy scripts." ↔ "Mira reviews the backup logs." | no finding — unparseable (no copula/colon): ambiguous |
| "The project deadline is 2025-03-01…" ↔ "The project deadline is 2025-08-15…" | supersession note (both dated, `timeSensitive`) |
| identical texts | no finding — excluded before classification (duplicate) |
| disjoint-keyword control facts | zero findings — not topic-related (the discrimination control is preserved) |

**Documented limits** (heuristic boundaries, not contract passes):

- Past-tense copulas (`was`/`were`) and other verbs are not parsed →
  ambiguous → no finding.
- The first copula splits subject/value; multi-clause values are captured
  whole; a superset value ("email" vs "email and phone") counts as differing.
- A subject whose words are all stopwords/short ("The user is X.") reduces to
  an empty key → no finding (subject unidentifiable by this heuristic).
- Key equality is exact after normalization but word-order-insensitive:
  paraphrased properties whose content words genuinely differ ("backup region"
  vs "backup location": {backup, region} ≠ {backup, location}) do not match →
  no finding (recall limitation, precision-first); a word-order shuffle that
  keeps the content words ("contact method" vs "method of contact" — "of" is
  dropped by the length ≥ 3 filter) does match.

No global overlap threshold is adopted: the gate makes one unnecessary.

*Recorded observations (not fixed here): the `RUBRIC_CITATION` URL host is
`garrison-hq/muster` while the repo origin is `Ocelle-HQ/muster`; and
`docs/rubric/recorded-gaps.md` RG-006's closes-when names `docs/rubric/*.md`,
whereas this mission publishes the rubric on the BRIEF.md surface above —
RG-006 stays untouched.*

## Positioning note

Specs win when they get conformance suites. v1 made muster the reference
harness for one RFC; v2's claim is "the test harness for the agent-file
stack" — every layer that lands should be upstreamable as *the* CTS for its
spec, the way v1 was for RFC-1. Relationships with upstream spec authors are
part of the work, not an afterthought.
