# Research for issue #74

On 2026-11-28 a scratch manifest exercised the public source CLI at planning HEAD `fac69055e49278c2368e626bb1ddd9e4053721f4` (product base `b5fd4d85e51a3993d4d20e06d1d1c1c36476bff3`). Node 22.23.5, pnpm 10.27.0, TypeScript 6.0.3 and Vitest 4.1.9 were installed. No endpoint or credentials were used. Reproduce from the repository root after frozen-lockfile install:

```sh
probe=$(mktemp -d) || exit 1
trap 'rm -rf -- "$probe"' EXIT
mkdir "$probe/sample"
cat > "$probe/sample/SKILL.md" <<'SKILL'
---
name: sample
description: Sample fixture.
license: ""
---
Read subdir/SKILL.md and references/missing.md.
SKILL
cat > "$probe/manifest.yaml" <<'MANIFEST'
cases:
  - id: cross-pair
    type: static
    skillDir: sample
    profile: base
    expectations:
      ok: false
      violations: [{path: "(layout)", severity: warning}]
MANIFEST
env -u MUSTER_ENDPOINT -u MUSTER_BASE_URL pnpm exec tsx src/cli/index.ts skills run "$probe/manifest.yaml" --json
result=$?
test "$result" -eq 1
```

Baseline CLI exit was 0. The summary reported one pass, zero failed and zero skipped. The actual findings in order were `license/warning`, `(layout)/error`, `(document)/warning`, `(layout)/error` and `(document)/warning`. The final shell assertion therefore fails on the baseline. After the fix it should pass, and the CLI should return the same five findings with one ordinary failed case. Duplicate layout findings are part of the observed input to grading. This mission leaves their production alone.

The runtime schema accepts an optional array without an item schema. `SkillsManifestStaticCase` currently types the property as required. Align the CLI type with the existing schema and narrow unknown entries during comparison. The CTS assertion requires a finding matching both fields on the same element. It is housed in Vitest and is a reference oracle, not a runtime dependency. [Schema](../../src/adapters/skills/schema.ts) · [CTS](../../tests/cts/skills-suite.test.ts#L138-L160)


## Register verification baseline

Run each check from the repository root, before and after the change:

```sh
node scripts/check-register-schema.mjs docs/rubric/recorded-gaps.md
node scripts/check-register-schema.mjs site/src/content/docs/rubric/recorded-gaps.md
```

The canonical register passed with 12 entries. The site copy reported missing title fields on all 12 entries and unresolved evidence on RG-007 (four symbols), RG-010 and RG-011 (one each). Require canonical success and compare the site diagnostic set with its pre-edit output. Preserve unrelated historical entries. Use the same dated resolution note on RG-010 in both copies and preserve the historical status enum. Ensure the canonical evidence citation still resolves against the final source. Verification belongs in a temporary working directory or the implementation log, outside product files.
