# Declarative rule packs

Use a YAML rule pack to enforce your organization's written policies on
Markdown files such as `AGENTS.md`. A rule names the source policy, selects
a file and a built-in matcher, and assigns a level. Run with `--rule-pack` to
apply a pack explicitly. The check reads local files and uses literal text
matching. Citations are displayed in findings and reports.

## Run the example offline

Run from the checkout root with Node.js 22 and `muster` on your PATH. The
example intentionally lacks an Escalation section. Both runs write a JSON
side report. The temporary source is removed after the script ends.

```bash
(
  set -eu
  work=$(mktemp -d ./.rule-pack-example.XXXXXX)
  trap 'rm -rf -- "$work"' EXIT
  cp examples/rule-pack/AGENTS.md examples/rule-pack/rules.yaml "$work/"

  status=0
  muster check "$work/AGENTS.md" --adapter markdown --rule-pack "$work/rules.yaml" \
    --report "$work/failing" || status=$?
  [ "$status" -eq 1 ]

  printf '\n## Escalation\n\nAsk a maintainer to review unresolved decisions.\n' >> "$work/AGENTS.md"
  muster check "$work/AGENTS.md" --adapter markdown --rule-pack "$work/rules.yaml" \
    --report "$work/passing"
)
```

The first run names `org.example/escalation` and cites §1 of the example
engineering policy. The second exits 0 after the heading is added.
[Example policy](../../examples/rule-pack/policy.md)

## Write a pack

Use `schemaVersion: "1"` and give the pack a lowercase `id`. Each rule ID
starts with `org.<declaring-pack-id>/`. The layer `markdown` runs with
`--adapter markdown`. Use layer `rfc1` for rules that run alongside the default
RFC-1 check. Set `target.kind` to `markdown` and `target.path` to a
project-relative glob such as `**/AGENTS.md`. Error findings fail the gate.
Warnings and notes remain visible.

| Matcher kind | Value to supply | Selection |
| --- | --- | --- |
| `required-section` | `heading` | Looks for an exact Markdown ATX heading outside front matter and fenced code. |
| `required-text` | `text` | Finds a case-sensitive literal substring in the body or a unique `target.section`. |
| `forbidden-text` | `text` | Fails when the literal substring appears in the body or selected section. |
| `front-matter-schema` | `schema` | Checks front matter, optionally under a `target.frontMatterPath` array of property names. |
| `max-length` | `length` | Allows up to this many Unicode code points in the body or selected section after line ending normalization. |

The front-matter schema supports object, array, string, number, integer,
boolean and null types. Use `properties` and optional `required` for objects,
and `items` for arrays. The pack accepts these keywords and validates ordinary
YAML data. Use `extends` to list YAML files beneath the same pack directory
tree. Extended rules retain their declaring namespace. Missing or unknown
keys, invalid rule IDs, missing citations, and nonlocal or aliased extensions
exit 2.

Packs allow at most 64 local files, 16 extends levels and 1,000 combined rules
and overrides. Each pack file and the checked Markdown file are limited to
1 MiB. The matcher also bounds front-matter depth, node count and total work.
The package includes the versioned schema under `schemas/rule-pack-v1.json`.
[Pack schema](../../schemas/rule-pack-v1.json)

## Override an RFC rule

Use the exact built-in rule ID from a strict RFC report. For example, an
override can request level `warning` for an emitted `rfc1/§20.3.7` finding.

```yaml
schemaVersion: "1"
id: example
overrides:
  - ruleId: rfc1/§20.3.7
    level: warning
```

Each affected native error still fails the gate until an active waiver
covers that occurrence. Supply the waiver with `--waivers <file>` and use
`--as-of YYYY-MM-DD` for a repeatable expiry check. A baseline can accept
ordinary applicable findings. A protected error requires a waiver even if
its fingerprint is already in a baseline. An override targeting a rule
absent from the selected strict RFC check exits 2. Packs intended for
Markdown-only checks can omit `overrides`. [Baselines and waivers](baseline-and-waivers.md)

## Consume report evidence

The process exit represents the effective gate. A JSON report preserves the
native or combined unwaived verdict and finding level, with suppression
metadata for an active waiver. Separate error findings still affect the
gate. Report bindings identify all loaded pack files with role `rule-pack`.
Each custom rule's `rulePackSha256` hashes the exact bytes of its declaring
file, including inherited rules. Report merging retains that binding.

Consumers can reuse the stable organization rule ID, citation, fingerprint
and waiver fields. A repository runner should pass the same explicit pack
path to the selected static check and keep the process exit alongside its
report. [Report evidence model](../rubric/report-evidence-model.md)
