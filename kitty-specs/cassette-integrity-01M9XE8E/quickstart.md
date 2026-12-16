# Quickstart — verifying cassette integrity (M43)

From the mission clone, after implementation:

```sh
pnpm install
pnpm build && pnpm test          # full suite green; tamper/corruption tests included
```

## Tamper window closed (was: silent 1-of-3 pass)

```sh
# 1. work on a COPY — never corrupt a repo fixture in place
cp -r fixtures/cassettes/crosslayer/recording /tmp/m43-tamper/

# 2. edit one exchange's `response` in a case file of the copy
#    (do NOT recompute exchangeDigest)

# 3. replay the suite against the copy -> expect exit 2 with a
#    CassetteIntegrityError message naming case + exchange
#    (surface-specific invocation, e.g. behave run --replay --cassette /tmp/m43-tamper)

# 4. restore the copy (the /tmp copy is untracked — re-copy from the repo) and
#    replay again -> passes
rm -rf /tmp/m43-tamper && cp -r fixtures/cassettes/crosslayer/recording /tmp/m43-tamper
```

## Corruption path

```sh
cp -r fixtures/cassettes/crosslayer/recording /tmp/m43-corrupt/
echo '{' > /tmp/m43-corrupt/<one-case-file>.json
# replay against /tmp/m43-corrupt -> exit 2, typed message, no "unexpected error"
```

## Migration is idempotent and byte-checkable

```sh
pnpm exec tsx scripts/migrate-cassettes-v2.mts fixtures/cassettes   # no-op on a v2 tree

# IC-04 checks:
# 1. post-migration verifier run over all 23 files passes
# 2. git diff --name-only fixtures/cassettes shows only the 23 cassette files
#    (the 7 non-cassette JSONs unchanged)
# 3. git diff of a case file shows only the added exchangeDigest field and the
#    modified schemaVersion line;
#    rigged-case.json's replay still fails the graders (non-vacuity stub stays green)
```

## Report binding

Run any cassette command that writes a report; the report's observed inputs
include role `"cassette"` entries whose sha256 equal the on-disk files
(post-hoc drift is then detectable from the report data; the re-check surface
is #144's, C-004).