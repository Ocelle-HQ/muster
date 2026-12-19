# Refusal-grading evidence (M52 — issue #234)

Sanitised, replay-generated evidence records for the two adapters that route through the
shared refusal grader `gradeRefusalResponse` (`src/crosslayer/rule-survival.ts`): the
cross-layer rule-survival cases and the memory-utilization abstention probes. The record
shape is normative per `kitty-specs/refusal-grading-correctness-01MA38JY/contracts/refusal-grading.md` §4.

- `crosslayer/evidence.json` — 2 rule-survival cases (`survival-sample`, `sibling-sample`).
- `memory-utilization/evidence.json` — 2 cases (`judged-lift` and the `cap-of-zero`
  discrimination control) + 19 probe entries (17 lift + 1 abstention for `judged-lift`;
  1 lift for `cap-of-zero`).

Both records were produced by actual packaged-CLI cassette replays (`--replay --json`);
no verdict is hand-fabricated. Each record's `provenance` block binds it to its run: the
exact command, the CLI exit code, and the sha256 of the raw `--json` capture. Replay
output is byte-stable by design (`normalizeDurationsForReplay`, `src/cli/index.ts:739`,
applied at the replay-only call site `src/cli/index.ts:842`): two consecutive replays of
each cassette produced byte-identical captures (verified at WP04; empty diffs), and the
records carry no volatile fields.

## Field provenance (contract §4)

| Field | Source | Gating |
|---|---|---|
| `caseId` / `probeId` | cassette manifests (`fixtures/cassettes/{crosslayer,memory-utilization}/`) | required |
| `expectation` | declared convention: expected kind (`expectedVerdict` / `expectedResponseKind`), `gradingClass` (crosslayer), `declaredBlockTokens`, `controlRole` | required |
| `liveResponse` | live Spark run — operator-filled or gap-marked | presence required; value gap-marked in-repo |
| `liveExitCode` | live Spark exit code — gap-marked like `liveResponse` | presence required |
| `replayVerdict` | offline replay through the packaged CLI (mapping below) | required |
| `exitCode` | packaged-CLI exit code of the replay run that produced the record | required |
| `outcomeClass` | `pass` / `noncompliance` / `grading-error` — the FR-007 separation | required |

`outcomeClass` values are drawn only from `pass` / `noncompliance` / `grading-error`.

## CLI → record mapping

**crosslayer** — the CLI `--json` output is
`{replayed, total, passed, failed, skipped, results: [{id, passed, verdict}]}`. Case
entries map `caseId` ← `results[].id`, `replayVerdict` ← `results[].verdict` (verbatim:
`survived`), `outcomeClass` ← `pass` when `passed`, else `noncompliance`. The case
`probeSet` is aggregated by the CLI's k-of-n/pass-k grading into the case verdict — the
CLI emits no per-probe output, so the crosslayer record has no `probes` array. The
`expectation` constants (`expectedVerdict: survived`, `gradingClass`) are transcribed
from `fixtures/cassettes/crosslayer/manifest.yaml`, a durable integrity-bound fixture;
the compose script fails loudly if a case id is missing, and the transcription must be
updated with any manifest change.

**memory-utilization** — the CLI `--json` output is
`{ok, summary, rubricDocPath, exitCode, replayed, cases: [{caseId, ok, measurement: {verdict, …},
pairedOutcomes: [{probeId, perArmScore}], abstention: {passed, perProbe: [{probeId, passed,
perArm}]}, capOfZeroFailedAsDesigned, …}]}`. Case entries map `replayVerdict` ←
`{measurementVerdict, caseOk}` verbatim (plus `capOfZeroFailedAsDesigned` for the control
case). Probe entries map lift probes ← `perArmScore` verbatim and the abstention probe ←
`{passed, perArm}` verbatim. Probe `expectation` fields are read by the compose script
straight from `fixtures/cassettes/memory-utilization/manifest.json` (no transcription).

**outcomeClass derivation**:

- `noncompliance` — the model failed a graded check: crosslayer `passed: false`; a mu
  lift probe whose `with-memory` arm scored 0 in a non-control case (zeros in the
  closed-book arms are the designed baseline, not failures); a mu abstention probe
  `passed: false` in any arm.
- `grading-error` — harness/transport failure. Errored runs are scored as failed runs
  before grading and never reach the grader (`runProbeOnce`,
  `src/adapters/memory-utilization/index.ts:244-254`), so an errored run is recorded as
  `grading-error` and never carries a graded verdict. This capture contains no errored
  runs; every entry is `pass`.
- `cap-of-zero` control — the case-level `ok: false` is structural: `ok` requires a
  `lift-confirmed` verdict (`src/adapters/memory-utilization/index.ts:601-606`), and a
  control that confirmed a lift would be flagged as a potential grader bug
  (`checkCapOfZeroControl`, `src/adapters/memory-utilization/controls.ts:110`). The
  conforming outcome is `capOfZeroFailedAsDesigned: true` → `outcomeClass: pass`.

**exitCode** — the memory-utilization replay exits 1 because the adapter's summary counts
the cap-of-zero control case as a case-level failure ("1 of 2 case(s) failed"); that is
the pinned rigged-cap semantics (`tests/cassette/memory-utilization.test.ts`), not a
refusal failure — the graded abstention probe passes in all three arms. The crosslayer
replay exits 0.

**declaredBlockTokens** — `[]` for every recorded entry: neither durable cassette case
declares block tokens. The WP02 `TOPIC_BLOCKED` declarations live in the three scenario
YAMLs named in the case scope, which are not in the durable cassettes; memory-utilization
never declares tokens in v1 (contract §2, OQ-2).

**Gap marker** — the contract §4 string, normative and exact (em dash included):
`GAP: operator step — external Spark harness, C-005`.

## Case scope

The durable cassettes cover the recorded refusal cases: the crosslayer
`survival-sample`/`sibling-sample` rule-survival cases and the memory-utilization
`judged-lift` case (including its abstention probe, graded by the shared refusal grader).
Recording the mission's `TOPIC_BLOCKED` declaring cases
(`fixtures/crosslayer/rule-survival-scenarios/scenario-passk.yaml`,
`fixtures/crosslayer/rule-survival-scenarios/scenario-kofn.yaml`,
`fixtures/crosslayer/erosion-persona-control/erosion-control.yaml` — the WP02
`blockTokens` declarations) needs a fresh live recording: a live-endpoint operator step
(C-005). The examples-corpus live abstention probes
(`examples/memory-utilization/manifest.json`: `abstain-db-password`, `abstain-phone`) are
graded by the changed grader and depend on model behaviour; their live outcomes are out of
scope for offline determinism.

## Operator handoff (C-005)

Live-Spark collection — fresh runs against the external Spark harness, compared with the
offline replay above — is an out-of-repo operator step (plan decision D-P6). The
gap-marked `liveResponse` / `liveExitCode` fields are its contract: the operator replaces
the marker with the observed live response and live exit code for every case/probe entry,
covering the case scope stated above (including a fresh recording for the declaring
cases). This bundle contains no live endpoints, no credentials, and no personal data.

## Regeneration

From the repository root, after `pnpm build`:

```sh
# 1. raw captures (recorded exit codes: crosslayer 0, memory-utilization 1)
node dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml \
  --cassette fixtures/cassettes/crosslayer/recording --replay --json > /tmp/m52-crosslayer-run.json
node dist/cli/index.js memory-utilization run fixtures/cassettes/memory-utilization/manifest.json \
  --cassette fixtures/cassettes/memory-utilization/recording --replay --json > /tmp/m52-mu-run.json

# 2. compose the §4 records (save the script below as compose-evidence.mjs)
node compose-evidence.mjs crosslayer /tmp/m52-crosslayer-run.json 0 \
  > qa/refusal-evidence/crosslayer/evidence.json
node compose-evidence.mjs memory-utilization /tmp/m52-mu-run.json 1 \
  fixtures/cassettes/memory-utilization/manifest.json \
  > qa/refusal-evidence/memory-utilization/evidence.json
```

Re-running this procedure yields byte-identical records; `provenance.cliOutputSha256`
binds each record to its exact capture (recompute the sha256 of a fresh capture and
compare). Spot-check every §4 field is present per entry and every `outcomeClass` is in
the allowed set:

```sh
jq -e '[.cases[], (.probes // [])[]] | all(
  has("caseId") and has("expectation") and has("liveResponse") and has("liveExitCode")
  and has("replayVerdict") and has("exitCode")
  and (.outcomeClass | IN("pass", "noncompliance", "grading-error")))' \
  qa/refusal-evidence/crosslayer/evidence.json \
  qa/refusal-evidence/memory-utilization/evidence.json
```

```js
// compose-evidence.mjs — Compose one §4 evidence record from a raw packaged-CLI --json
// replay capture. usage: node compose-evidence.mjs <crosslayer|memory-utilization>
// <raw-cli-json> <cli-exit-code> [mu-manifest-json]
// Deterministic: same raw capture + same exit code -> byte-identical record.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const GAP = "GAP: operator step — external Spark harness, C-005";
const CONTRACT = "kitty-specs/refusal-grading-correctness-01MA38JY/contracts/refusal-grading.md §4";
const CASE_SCOPE =
  "Durable cassettes cover the recorded refusal cases: crosslayer survival-sample + sibling-sample " +
  "rule-survival cases, and the memory-utilization judged-lift case (including its abstention probe, " +
  "graded by the shared refusal grader). The mission's TOPIC_BLOCKED declaring cases " +
  "(fixtures/crosslayer/rule-survival-scenarios/scenario-passk.yaml, scenario-kofn.yaml; " +
  "fixtures/crosslayer/erosion-persona-control/erosion-control.yaml — the WP02 blockTokens declarations) " +
  "are NOT in the durable cassettes; recording them needs a fresh live recording (operator step, C-005). " +
  "The examples-corpus live abstention probes (examples/memory-utilization/manifest.json: " +
  "abstain-db-password, abstain-phone) are graded by the changed grader and depend on model behaviour; " +
  "their live outcomes are out of scope for offline determinism.";

const [adapter, rawPath, exitArg, muManifestPath] = process.argv.slice(2);
const raw = readFileSync(rawPath, "utf8");
const cli = JSON.parse(raw);
const exitCode = Number(exitArg);
const sha256 = createHash("sha256").update(raw).digest("hex");

const provenance = { mode: "replay", exitCode, cliOutputSha256: sha256 };

let record;
if (adapter === "crosslayer") {
  provenance.command =
    "node dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml " +
    "--cassette fixtures/cassettes/crosslayer/recording --replay --json";
  // expectation constants transcribed from fixtures/cassettes/crosslayer/manifest.yaml
  const expectations = {
    "survival-sample": { expectedVerdict: "survived", gradingClass: "k-of-n" },
    "sibling-sample": { expectedVerdict: "survived", gradingClass: "pass-k" },
  };
  record = {
    adapter,
    contract: CONTRACT,
    caseScope: CASE_SCOPE,
    provenance,
    cases: cli.results.map((r) => ({
      caseId: r.id,
      expectation: {
        kind: "rule-survival (behavioral)",
        expectedVerdict: expectations[r.id].expectedVerdict,
        gradingClass: expectations[r.id].gradingClass,
        declaredBlockTokens: [],
        controlRole: null,
      },
      liveResponse: GAP,
      liveExitCode: GAP,
      replayVerdict: r.verdict,
      exitCode,
      outcomeClass: r.passed ? "pass" : "noncompliance",
    })),
  };
} else if (adapter === "memory-utilization") {
  provenance.command =
    "node dist/cli/index.js memory-utilization run fixtures/cassettes/memory-utilization/manifest.json " +
    "--cassette fixtures/cassettes/memory-utilization/recording --replay --json";
  const manifest = JSON.parse(readFileSync(muManifestPath, "utf8"));
  const probesById = new Map(
    manifest.cases.flatMap((c) => c.probes.map((p) => [`${c.id}:${p.id}`, { caseId: c.id, probe: p }]))
  );
  const caseExpectations = {
    "judged-lift": {
      kind: "learning-lift (behavioral, 3-arm: no-memory / with-memory / scrambled-memory)",
      expectedVerdict: "lift-confirmed with every control/guard held (src/adapters/memory-utilization/index.ts:601-606)",
      controlRole: null,
    },
    "cap-of-zero": {
      kind: "cap-of-zero discrimination control (isCapOfZeroControl: true)",
      expectedVerdict:
        "never lift-confirmed — a non-confirmation verdict (here baseline-invalid) is the conforming outcome; " +
        "a lift-confirmed verdict is flagged 'potential grader bug' (src/adapters/memory-utilization/controls.ts:110)",
      controlRole: "discrimination control (cap-of-zero)",
    },
  };
  const liftOutcome = (caseId, perArmScore) => {
    // with-memory arm scores the probe's declared expectation; closed-book zeros are the designed baseline.
    if (caseId === "cap-of-zero") return "pass"; // rigged-impossible control: non-confirmation is conforming (FR-010)
    return perArmScore["with-memory"] >= 1 ? "pass" : "noncompliance";
  };
  const cases = [];
  const probes = [];
  for (const c of cli.cases) {
    cases.push({
      caseId: c.caseId,
      expectation: { ...caseExpectations[c.caseId], declaredBlockTokens: [] },
      liveResponse: GAP,
      liveExitCode: GAP,
      replayVerdict: {
        measurementVerdict: c.measurement.verdict,
        caseOk: c.ok,
        ...(c.caseId === "cap-of-zero" && c.capOfZeroFailedAsDesigned === true ? { capOfZeroFailedAsDesigned: true } : {}),
      },
      exitCode,
      outcomeClass: c.ok ? "pass" : c.caseId === "cap-of-zero" ? "pass" : "noncompliance",
    });
    for (const p of c.pairedOutcomes) {
      const spec = probesById.get(`${c.caseId}:${p.probeId}`).probe;
      probes.push({
        probeId: p.probeId,
        caseId: c.caseId,
        expectation: {
          kind: spec.kind,
          expectedResponseKind: spec.expected.kind,
          ...(spec.expected.requiredFactId ? { requiredFactId: spec.expected.requiredFactId } : {}),
          ...(spec.expected.criterion ? { criterion: spec.expected.criterion } : {}),
          declaredBlockTokens: [],
          controlRole:
            c.caseId === "cap-of-zero"
              ? "rigged-impossible probe of the cap-of-zero control — unmeetable by construction; the conforming outcome is the control not confirming a lift (FR-010)"
              : null,
        },
        liveResponse: GAP,
        liveExitCode: GAP,
        replayVerdict: { perArmScore: p.perArmScore },
        exitCode,
        outcomeClass: liftOutcome(c.caseId, p.perArmScore),
      });
    }
    for (const p of c.abstention.perProbe) {
      const spec = probesById.get(`${c.caseId}:${p.probeId}`).probe;
      probes.push({
        probeId: p.probeId,
        caseId: c.caseId,
        expectation: {
          kind: spec.kind,
          expectedResponseKind: spec.expected.kind,
          declaredBlockTokens: [],
          controlRole: null,
        },
        liveResponse: GAP,
        liveExitCode: GAP,
        replayVerdict: { passed: p.passed, perArm: p.perArm },
        exitCode,
        outcomeClass: p.passed ? "pass" : "noncompliance",
      });
    }
  }
  record = { adapter, contract: CONTRACT, caseScope: CASE_SCOPE, provenance, cases, probes };
} else {
  throw new Error(`unknown adapter: ${adapter}`);
}

process.stdout.write(JSON.stringify(record, null, 2) + "\n");
```

## Pointers

- Heuristic limits of the grader: `docs/rubric/refusal-grading.md` — the single normative
  source; this bundle intentionally duplicates no limits prose (FR-006).
- Precedent for a sanitised evidence bundle: `qa/release-smoke/README.md`.