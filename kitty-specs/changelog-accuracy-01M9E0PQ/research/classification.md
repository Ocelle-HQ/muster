# WP01 classification evidence

Mission changelog-accuracy-01M9E0PQ (Ocelle-HQ/muster#207). Evidence for the CHANGELOG restructure; nothing here edits the CHANGELOG.

## 1. Base and method

- `<base>` = `6ac978a3389f04af36b7e175a7d5fd227b09cb9d` (the `origin/dev` tip at branch time). Every count below uses `<base>`, never the moving `origin/dev`.
- Date of the run: 2026-12-09.
- Method, in five lines:
  1. Read `CHANGELOG.md` at `<base>` with `git show`, decode as UTF-8, collect the bullets under `## Unreleased` (38 expected).
  2. Per bullet, search key = first 40 characters after `- `; `git log --reverse --format=%H -S<key> <base> -- CHANGELOG.md` must give exactly one hit: the commit that added the bullet.
  3. `git tag --contains <sha>`, filtered to `vX.Y.Z`, lowest version = first tag; none = "none".
  4. FR-008 mapping: first tag `v1.3.0` or earlier -> `1.3.0`; `v1.4.0` or none -> `2.0.0`.
  5. Map `git log v1.3.0..<base> --no-merges` feat/fix/perf commits to bullets by the section 3 commit SHA.
- Re-run: copy the Appendix script out of the repository and run it with `python` from a checkout that has the tags and `<base>` (`python script.py`); it prints the table rows and the two counters. Coverage: `git log v1.3.0..6ac978a3389f04af36b7e175a7d5fd227b09cb9d --no-merges --format='%h %s'`.
- Key uniqueness: all 38 keys (40 characters) are distinct, and every key gave exactly one first-hit commit with no lengthening needed. Every first-hit commit is the change commit itself (no docs follow-up needed resolving).
- No identity or path data is quoted below; commit author lines are omitted on purpose.

## 2. Facts (T002)

All outputs are trimmed to the relevant lines. Every expectation held.

### npm registry, old scope

`npm view @garrison-hq/muster versions time --json`:

```
versions: 1.0.0 1.0.1 1.0.2 1.0.3 1.1.0 1.2.0 1.2.1 1.2.2 1.3.0
time: created 2026-06-14T14:26:26.400Z; modified 2026-08-07T20:42:12.991Z
  1.0.0 2026-06-14T14:26:26.793Z   1.0.1 2026-06-16T18:42:35.734Z
  1.0.2 2026-06-16T19:04:13.374Z   1.0.3 2026-06-18T15:19:45.147Z
  1.1.0 2026-06-20T14:46:38.603Z   1.2.0 2026-07-31T01:14:48.976Z
  1.2.1 2026-07-31T03:17:36.235Z   1.2.2 2026-08-01T23:33:19.325Z
  1.3.0 2026-08-07T20:42:12.842Z
```

`npm view @garrison-hq/muster@1.3.0 gitHead` -> `af23d14946efa353b27f6ba67740463a315cf718`
`git rev-parse v1.3.0` -> `af23d14946efa353b27f6ba67740463a315cf718` (same commit).

### npm registry, new scope

`npm view @ocelle/muster version` -> exit 1:

```
npm error code E404
npm error 404 Not Found - GET https://registry.npmjs.org/@ocelle%2fmuster - Not found
npm error 404  '@ocelle/muster@*' is not in this registry.
```

### GitHub releases

`gh release list --limit 20` (9 rows; there is no v1.4.0 release):

```
v1.3.0  Latest  2026-08-07T20:42:13Z
v1.2.2          2026-08-01T23:33:20Z
v1.2.1          2026-07-31T03:17:37Z
v1.2.0          2026-07-31T01:14:49Z
v1.1.0          2026-06-20T14:46:39Z
v1.0.3          2026-06-18T15:19:46Z
v1.0.2          2026-06-16T19:04:14Z
v1.0.1          2026-06-16T18:42:36Z
v1.0.0          2026-06-14T14:26:27Z
```

### Git tags

`git tag --list 'v*' --sort=version:refname` -> v1.0.0 v1.0.1 v1.0.2 v1.0.3 v1.1.0 v1.2.0 v1.2.1 v1.2.2 v1.3.0 v1.4.0
`git rev-parse v1.4.0` -> `ae3b38fc546734abb00c04360375f7f1aa7fac8b`
`git cat-file -t v1.4.0` -> `commit` (lightweight tag, not an annotated tag object)
`git rev-list --count v1.3.0..v1.4.0` -> 38
`git rev-list --count v1.4.0..<base>` -> 24
`git tag --contains af23d14` -> `v1.3.0`, `v1.4.0`
`git tag --contains 130fdec` -> (empty: the scope rename is in no tag)

### Package identity, 1.3.0 versus base (for the rename entry)

`git show v1.3.0:package.json` (name, bin, engines, exports only):

```
name:    "@garrison-hq/muster"
bin:     { "muster": "dist/cli/index.js" }
engines: { "node": ">=22" }
exports: (absent)
```

`git show <base>:package.json`:

```
name:    "@ocelle/muster"
bin:     { "muster": "dist/cli/index.js" }
engines: { "node": ">=22.12.0" }
exports: {
  "./report/types":            { "types": "./dist/report/types.d.ts",    "import": "./dist/report/types.js" },
  "./report/validate":         { "types": "./dist/report/validate.d.ts", "import": "./dist/report/validate.js" },
  "./schemas/report-v1.json":  "./schemas/report-v1.json"
}
```

`git show 130fdec --stat`: subject `feat(package)!: release Muster under the Ocelle npm scope`; summary line `46 files changed, 1300 insertions(+), 46 deletions(-)`; body footer:

```
BREAKING CHANGE: The npm package moved from @garrison-hq/muster to
@ocelle/muster. Update install and import paths.
```

The body also says "Refs #143 and #154." and "Bootstrap with provenance and verify subsequent trusted releases against the prior tag."

## 3. Classification table

Columns: index in the base `## Unreleased` list, first 70 characters of the entry (backticks shown as apostrophes, `|` escaped), issue/PR numbers cited, first-hit commit, first tag containing it, target section. Rows are keyed by the commit.

| # | Entry start | Cited | Commit | First tag | Target |
|---|---|---|---|---|---|
| 1 | **Run repository conformance checks together (#155).** Use 'muster ini | #155 | 8ba4e57 | none | 2.0.0 |
| 2 | **Export static findings as SARIF (#96).** Use '--report-format sarif' | #96 | 4ce1db8 | none | 2.0.0 |
| 3 | **Check Cursor project rule activation (#153).** Run 'muster cursor-ru | #153 | db3dc9b | none | 2.0.0 |
| 4 | **Check Markdown against a local rule pack (#152).** Use 'check --rule | #152 | a08f3ff | none | 2.0.0 |
| 5 | **Check Claude subagent definitions before merge (#149).** Run 'muster | #149 | 0a196cb | none | 2.0.0 |
| 6 | **Prepare unsigned report attestations (#148).** Use 'muster attest' t | #148 | 06c0aa8 | none | 2.0.0 |
| 7 | **Expose report-v1 package entry points (#150).** ESM consumers can im | #150 | 345946a | none | 2.0.0 |
| 8 | Compare saved report-v1 files or directories offline with 'muster repo | #151 | 9bc83d3 | none | 2.0.0 |
| 9 | **Gate on new static findings (#147).** Record reviewed findings with | #147 | 243471f | none | 2.0.0 |
| 10 | **Bind v1 reports to their inputs and rule sources (#144).** Reports i | #144 | 5eed915 | none | 2.0.0 |
| 11 | **Offer competing tools in Skills conformance (#82).** Add an ordered | #82 | 5f82825 | v1.4.0 | 2.0.0 |
| 12 | **Review changes to a local MCP tool list (#146).** Generate a pin for | #146 | a618d8b | none | 2.0.0 |
| 13 | **Replay skills and heartbeat checks offline (#161).** Record skill to | #161 | 715ec67 | v1.4.0 | 2.0.0 |
| 14 | **Replay SOP and crosslayer behavioral checks offline (#162).** Record | #162 | c8c5623 | v1.4.0 | 2.0.0 |
| 15 | **Publish conformance status as JUnit XML (#160).** Add '--report <dir | #160 | 35a778b | v1.4.0 | 2.0.0 |
| 16 | **Replay memory checks offline (#159).** Record recall, privacy, and m | #159 | 9dc65d5 | v1.4.0 | 2.0.0 |
| 17 | **Save readable conformance reports as Markdown (#158).** Use '--repor | #158 | 3f6067b | v1.4.0 | 2.0.0 |
| 18 | **Combine a CI run’s reports into one JSON result (#157).** Run 'muste | #157 | 434fa22 | v1.4.0 | 2.0.0 |
| 19 | **Save versioned JSON reports from conformance commands (#92).** Add ' | #92 | 0e1b89b | v1.4.0 | 2.0.0 |
| 20 | **See which queries improve or regress after a skill description edit | #156 | 657c617 | v1.4.0 | 2.0.0 |
| 21 | **Compare overlapping skill descriptions (#139).** Run 'muster skills | #139 | ee38a64 | v1.4.0 | 2.0.0 |
| 22 | **Cassette record/replay for 'behave run'.** 'behave run --cassette <d | - | af23d14 | v1.3.0 | 1.3.0 |
| 23 | Every report and '--json' payload from a '--replay' run now carries a | - | af23d14 | v1.3.0 | 1.3.0 |
| 24 | A stale cassette — a case whose recorded exchange no longer matches, o | - | af23d14 | v1.3.0 | 1.3.0 |
| 25 | **Explain a resolved Soul setting (#140).** Add '--explain voice.verbo | #140 | eeef1c0 | v1.4.0 | 2.0.0 |
| 26 | **Scope RFC-1 document reads to a trusted root.** 'muster check' and ' | - | ef6c4a0 | none | 2.0.0 |
| 27 | Crosslayer verifies that relative case includes and layer fixtures res | #71 | c8b9a86 | none | 2.0.0 |
| 28 | Spec Kitty profile findings could cite a schema revision that did not | #66 | 2e10333 | v1.4.0 | 2.0.0 |
| 29 | The live Skills CTS accepts its discrimination control only when both | #76, #109 | 37782d5 | v1.4.0 | 2.0.0 |
| 30 | Commands that read 'MUSTER_ENDPOINT' now honor 'MUSTER_BASE_URL' as it | #125 | b30d4fd | v1.4.0 | 2.0.0 |
| 31 | Crosslayer contradiction checks now recognize complete operator phrase | #86 | e830c1a | v1.4.0 | 2.0.0 |
| 32 | 'sop run' transcripts no longer stamp 'model: "mock"', 'baseUrl: "mock | #90 | af23d14 | v1.3.0 | 1.3.0 |
| 33 | Crosslayer runs now stop with exit 2 and a field diagnostic when a sel | #70 | acad2e3 | v1.4.0 | 2.0.0 |
| 34 | 'sop run --json' preserves judge replies and judge failure details in | #118 | 358cee5 | v1.4.0 | 2.0.0 |
| 35 | **See when SOP probes need an endpoint or cassette (#98).** When probe | #98 | cc40d57 | v1.4.0 | 2.0.0 |
| 36 | 'skills run' now checks that each declared static violation matches an | #129 | dac95ee | v1.4.0 | 2.0.0 |
| 37 | **Credit Skills controls that demonstrate discrimination (#77).** A de | #77 | 1802cef | v1.4.0 | 2.0.0 |
| 38 | **A2A controls fail when grading cannot reach a verdict (#120).** Miss | #120 | 36fc733 | v1.4.0 | 2.0.0 |

Notes: rows 22, 23, 24 and 32 all come from commit `af23d14` (PR #105, in `v1.3.0` and `v1.4.0`): the three cassette entries and the `sop run` mock-stamp fix (#90); one commit appearing four times is expected. Row 29 cites two numbers (#76, #109), rows 22, 23, 24 and 26 cite none. The 13 "none" rows are bullets whose commits are in no tag (the scope-rename commit `130fdec` has no bullet; see section 5).

## 4. Totals check

- Bullets under `## Unreleased` at `<base>`: **38**.
- First tag: `v1.4.0` = **21**, `v1.3.0` = **4**, none = **13** (21 + 4 + 13 = 38).
- Target section: `2.0.0` = **34**, `1.3.0` = **4** (34 + 4 = 38).
- feat/fix/perf commits in `v1.3.0..<base>` (no merges): **38** = 34 bullet commits + `130fdec` (scope rename, covered by the new BREAKING entry, FR-003) + the 3 BD-5 commits `ae3b38f`, `d71c33d`, `6ac978a`.
- Distinct bullet commits: 34 in the range plus `af23d14` (outside the range, it is the `v1.3.0` commit) = 35 distinct SHAs for 38 bullets.
- Result: **matches the expected counts**; no hand-back needed.

## 5. Coverage (T003)

`git log v1.3.0..<base> --no-merges --format='%h %s'` gives 62 commits; 38 have a `feat`/`fix`/`perf` subject (with or without scope or `!`). Mapping is by commit SHA from section 3, not by PR number.

| Commit | Subject | Mapped to |
|---|---|---|
| `6ac978a` | fix: remove super-linear model path and Markdown fence matching (#202) | NO ENTRY - BD-5 addition |
| `ef6c4a0` | fix(cli): confine check and resolve document reads to a trusted root (#201) | bullet #26 |
| `d71c33d` | fix: remove super-linear trimming from redaction and JUnit (#200) | NO ENTRY - BD-5 addition |
| `c8b9a86` | fix(crosslayer): contain relative manifest inputs (#192) | bullet #27 |
| `8ba4e57` | feat(repo): initialize and run repository checks from one configuration (#191) | bullet #1 |
| `a08f3ff` | feat(cli): enforce declarative local rule packs (#190) | bullet #4 |
| `4ce1db8` | feat(report): write static findings as SARIF (#188) | bullet #2 |
| `db3dc9b` | feat(cli): check local Cursor rule directories (#187) | bullet #3 |
| `243471f` | feat(cli): gate passive static checks with baselines and waivers (#185) | bullet #9 |
| `9bc83d3` | feat(cli): compare saved reports offline (#184) | bullet #8 |
| `345946a` | feat(package): ship supported report imports and a non-root image (#183) | bullet #7 |
| `06c0aa8` | feat(cli): emit unsigned in-toto report statements (#182) | bullet #6 |
| `0a196cb` | feat(cli): check Claude Code subagent directories (#180) | bullet #5 |
| `5eed915` | feat(report): bind v1 reports to checked inputs and execution (#176) | bullet #10 |
| `130fdec` | feat(package)!: release Muster under the Ocelle npm scope | new BREAKING entry (FR-003); no existing bullet |
| `a618d8b` | feat(tools): validate local MCP descriptors against approved pins (#172) | bullet #12 |
| `ae3b38f` | feat(cli): bound and plan behavioral model requests (#173) | NO ENTRY - BD-5 addition |
| `5f82825` | feat(skills): test triggers alongside competing tools (#174) | bullet #11 |
| `1802cef` | fix(skills): reflect healthy controls in command results (#169) | bullet #37 |
| `e830c1a` | fix(crosslayer): recognize multi-word contradiction operators (#164) | bullet #31 |
| `acad2e3` | fix(crosslayer): return an execution error for invalid persona input (#167) | bullet #33 |
| `cc40d57` | fix(sop): explain missing endpoint probe failures (#165) | bullet #35 |
| `715ec67` | feat(cassette): replay skills and heartbeat checks offline (#161) | bullet #13 |
| `c8c5623` | feat(cassette): replay SOP and crosslayer probes offline (#162) | bullet #14 |
| `35a778b` | feat(report): write JUnit test results from Muster reports (#160) | bullet #15 |
| `9dc65d5` | feat(memory): record and replay conformance probes (#159) | bullet #16 |
| `3f6067b` | feat(report): write Markdown reports for CI summaries (#158) | bullet #17 |
| `434fa22` | feat(report): merge conformance reports into a stack verdict (#157) | bullet #18 |
| `657c617` | feat(skills): compare routing before and after description edits (#156) | bullet #20 |
| `0e1b89b` | feat(report): publish a unified report envelope and validator (#141) | bullet #19 |
| `2e10333` | fix(skprofile): verify vendored schema bytes against the upstream pin (#138) | bullet #28 |
| `eeef1c0` | feat(resolve): explain the source of an effective Soul field (#140) | bullet #25 |
| `ee38a64` | feat(skills): compare routing across overlapping skill descriptions (#139) | bullet #21 |
| `37782d5` | feat(adapter): checkControlDiscriminated/totalErrored so the live discrimination control fails by discriminating (muster#76) (#109) | bullet #29 |
| `b30d4fd` | fix(adapter): honor the MUSTER_BASE_URL alias in every command that reads MUSTER_ENDPOINT (#125) | bullet #30 |
| `36fc733` | fix(adapter): don't invert A2A control cases that never reached a verdict (#120) | bullet #38 |
| `358cee5` | fix(adapter): keep the openclaw-sop judge's reason in the report (#118) | bullet #34 |
| `dac95ee` | fix(skills): enforce expected static findings (#129) | bullet #36 |

Result: 34 commits map to a bullet; `130fdec` is the rename (new BREAKING entry); three have no entry: `ae3b38f` (#173, "bound and plan behavioral model requests", inside `v1.4.0`), `d71c33d` (#200) and `6ac978a` (#202). These are the BD-5 additions. No other unmapped feat/fix/perf commit exists, so there is no operator-decision hand-back.

## 6. Excluded commits (24, not feat/fix/perf)

| Commit | Subject |
|---|---|
| `fae8dcf` | chore(deps): update Commander to 15.1.0 on dev (#199) |
| `4298c2d` | ci: verify SonarCloud scan action v8.5.1 on dev (#198) |
| `c1c9642` | chore(deps): update Vitest and coverage together on Node 22 (#196) |
| `5a02ac9` | ci: update Node and pnpm setup actions across dev workflows (#197) |
| `4b5aa3d` | chore(deps): update YAML to 2.9.1 on dev (#195) |
| `8357499` | ci: update checkout to v7.0.1 across dev workflows (#194) |
| `ace13a6` | ci(release): gate publishing on the BDD-tested tarball (#189) |
| `c36e445` | docs: link the conformance guides to Ocelle Muster Action (#186) |
| `79ca398` | docs(rubric): restore SOP directive mapping guidance (#168) |
| `3b9cef9` | docs(conformance): reconcile shipped examples and profile links (#171) |
| `c397855` | docs(rubric): point Skills control citations at the exact source (#170) |
| `0a224ab` | docs(cassette): show how to migrate and replay test fixtures (#166) |
| `240ba15` | test(skills): use realistic discrimination control near misses (#163) |
| `f005e0e` | test(heartbeat): isolate offline fixtures and budget live trials (#137) |
| `5d1855f` | docs(site): publish the Ocelle Muster site (#132) |
| `ae57d25` | test: scan only committable files for secrets (#126) |
| `b4a4904` | test: assert RUBRIC_VERSION matches the SOP rubric front matter (#127) |
| `23c420e` | test: escape Windows paths in openclaw-sop YAML fixtures (#119) |
| `c25fa7b` | test: fix the remaining platform assumptions that fail on Windows (#124) |
| `81b22c9` | test: resolve the crosslayer test project root correctly on Windows (#122) |
| `1fdc550` | test: resolve A2A test server fixtures correctly on Windows (#121) |
| `0b3ae16` | ci: type-check test sources in the required build job (#128) |
| `62a409b` | ci(sonar): point at ocelle-hq org and skip scan on Dependabot PRs (#131) |
| `b5fd4d8` | docs(mission): post-merge review findings and retrospective for #99 (#107) |

## 7. Re-wording candidates (T004)

Grep over the 38 base bullets (text between `## Unreleased` and the next heading) for `unreleased|next release|x\.y\.z|upcoming|this release|v1\.4|1\.4\.0` (case-insensitive) and for `2\.1\.0|22\.12`, run over the whole base CHANGELOG:

- Stale-wording pattern: the only hit is line 11, the `## Unreleased` heading itself, outside the bullets.
- `2\.1\.0|22\.12`: row 2 (#96) "SARIF 2.1.0" (a format version) and row 7 (#150) "Node 22.12.0" (the engine floor, true at base: `engines.node >=22.12.0`). Neither is stale.

Judgement: **no re-wording candidates.** WP02 applies no re-wording to the 38 bullets (NFR-002).

## 8. Appendix: script (Python 3.10+, standard library only)

Run with `python`. It exits with a HAND BACK message if the bullet count is not 38 or a key does not give exactly one hit.

```python

import subprocess, re, sys
BASE = "6ac978a3389f04af36b7e175a7d5fd227b09cb9d"

def git(*a):
    r = subprocess.run(["git", *a], capture_output=True)
    return r.stdout.decode("utf-8")

def vkey(t):
    return tuple(int(x) for x in t[1:].split("."))

text = git("show", BASE + ":CHANGELOG.md")
lines = text.split("\n")
start = next(i for i, l in enumerate(lines) if l.strip() == "## Unreleased")
bullets, cur = [], None
for l in lines[start + 1:]:
    if l.startswith("## "):
        break
    if l.startswith("- "):
        cur = [l[2:]]
        bullets.append(cur)
    elif cur is not None and l.strip() and not l.startswith("#"):
        cur.append(l.strip())
bullets = [" ".join(b) for b in bullets]
if len(bullets) != 38:
    sys.exit("HAND BACK: bullets=%d" % len(bullets))
keys = [b[:40] for b in bullets]
assert len(set(keys)) == 38
rows = []
for i, b in enumerate(bullets, 1):
    key = b[:40]
    hits = git("log", "--reverse", "--format=%H", "-S" + key, BASE, "--", "CHANGELOG.md").split()
    if len(hits) != 1:
        sys.exit("HAND BACK: key %d gives %d hits" % (i, len(hits)))
    sha = hits[0]
    tags = [t for t in git("tag", "--contains", sha).split() if re.fullmatch(r"v\d+\.\d+\.\d+", t)]
    tags.sort(key=vkey)
    first = tags[0] if tags else "none"
    target = "1.3.0" if first != "none" and vkey(first) <= (1, 3, 0) else "2.0.0"
    refs = ", ".join(dict.fromkeys(re.findall(r"#\d+", b))) or "-"
    rows.append((i, b[:70], refs, sha[:7], first, target))
for r in rows:
    print("| " + " | ".join(str(x) for x in r) + " |")
from collections import Counter
print(Counter(r[4] for r in rows), Counter(r[5] for r in rows))
```
