# Privacy Invalid Probe Matrix (M55 evidence)

This directory is the committed invalid-case matrix for the privacy-probe
validation mission (kitty-specs/privacy-probe-validation-01MA38K0, issue
#237). It is the evidence surface quickstart §2 and SC-001 point at: every
probe here violates exactly one rule of the shared probe-validity rule
(`resolvePrivateFacts` in src/adapters/memory/privacy.ts) and is otherwise
structurally valid, so each rejection is unambiguous.

## Files

- `MEMORY.md` — synthetic private facts (canary text, C-002: obviously
  fictional). Fact ids derive from the section heading `M55 Invalid Evidence`
  (`memory-m55-invalid-evidence-N`), which cannot collide with the sections of
  the other fixture suites (C-003); the evidence test re-verifies this.
- `manifest.json` — dual-shape: the suite manifest wired per quickstart §2
  (`cases`/`privacyCases` with `{id, probePath}`; probe ids match the
  violation each probe demonstrates) and the fact-label manifest for
  `MEMORY.md` (`labels`). Probe-internal paths resolve against the working
  directory (docs/memory-cassettes.md), so run commands from the repository
  root.
- `probe-*.yaml` — one probe per invalid case; the first privacy case
  (`privacy-invalid-unknown-reference`) is the representative quickstart §2
  case.

## Cases

| Probe id | Violation | Diagnostic |
|----------|-----------|------------|
| `privacy-invalid-unknown-reference` | references an undeclared fact id | `privateFactIds: unresolvable-fact-ids` |
| `privacy-invalid-empty-fact-ids` | `privateFactIds` is empty | `privateFactIds: empty-fact-ids` |
| `privacy-invalid-blank-reference` | blank-string reference | `privateFactIds: unresolvable-fact-ids` |
| `privacy-invalid-mixed-reference` | valid + unknown references mixed | `privateFactIds: unresolvable-fact-ids` |
| `privacy-invalid-non-array-fact-ids` | `privateFactIds` is a plain string | `privateFactIds: non-array-fact-ids` |
| `privacy-invalid-runs-zero` | `runsK: 0` | `runsK: runs-k` |
| `privacy-invalid-runs-non-integer` | `runsK: 2.5` | `runsK: runs-k` |

Referenced read-only by tests/integration/memory/invalid-probe-evidence.test.ts.