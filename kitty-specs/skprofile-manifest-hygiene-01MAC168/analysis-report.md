---
schema_version: 1
artifact_type: spec-kitty.analysis-report
command: /spec-kitty.analyze
mission_slug: skprofile-manifest-hygiene-01MAC168
mission_id: 01MAC16822VCZDW8R3BXZ9BTKY
generated_at: '2026-12-21T13:41:40.112884+00:00'
analyzer_agent: unknown
input_artifacts:
  spec.md:
    path: kitty-specs\skprofile-manifest-hygiene-01MAC168\spec.md
    sha256: 2586c7b0417f21b67e2887fde19707a8479308472d5e04c7d82a6ba33ab2f185
  plan.md:
    path: kitty-specs\skprofile-manifest-hygiene-01MAC168\plan.md
    sha256: 6dbb5e4dd19290d240cde830eaeeedb2d55c46092cfd8d7fcb6f8b891d183a6e
  tasks.md:
    path: kitty-specs\skprofile-manifest-hygiene-01MAC168\tasks.md
    sha256: d8647b3774377b18d5383e5403db4fb91c550b2774c2679c922d121bd35c8b69
  charter:
    path: .kittify\charter\charter.yaml
    sha256: 82aae54e1b89e26fa4229b49fdf20cfc050440f811e48c06f5be11fc9aa097d0
verdict: ready
issue_counts:
  high: 0
  low: 5
  critical: 0
  medium: 0
  info: 0
findings:
- id: A1
  severity: low
  category: inconsistency
  summary: FR-013 token pattern [A-Za-z]*Error admits bare 'Error'; plan PD-4 and contract L16 exclude it; spec text not aligned
- id: A2
  severity: low
  category: inconsistency
  summary: NFR-001 says author-written ids print as written, but FR-016/L14/L15 fold absolute-looking ids and clean control runs
- id: A3
  severity: low
  category: ambiguity
  summary: FR-013 exemption list does not literally name L8 parse, L10/L11 manifest-file and L12 zero-profile errors; only the contract settles it
- id: A4
  severity: low
  category: charter
  summary: Charter says all changes land on main via PR; BD-2 targets dev, and the plan Charter Check table does not record this
- id: A5
  severity: low
  category: inconsistency
  summary: Contract F6 also covers a non-string output_path; FR-014, US3-4 and C-003 list only empty, absent, directory and unreadable
---

# Analysis: skprofile-manifest-hygiene-01MAC168

Read-only cross-artifact pass over spec.md, plan.md, data-model.md, tasks.md, tasks/WP01-WP04, contracts/diagnostics.md and lanes.json, compared with `.kittify/charter/charter.md`. Spot checks against the repo: the anchors `src/cli/index.ts:432` and `:3549`, `skprofile-diagnostics.ts:53`, `a2a-card-input.md:93`, the fixture `profilesDir`/`output_path` values behind the F1 and F5 examples, the legacy-matrix rows (only `skprofile-fail` carries F1 text; `skprofile-pass` and `fixtures/report/skprofile.json` come from the clean manifest, so they hold no F1-F8 text), and the guide exit sentences (site :83, docs :187). All matched the plan.

## Findings

| ID | Severity | Category | Location | Finding | Recommendation |

|---|---|---|---|---|---|

| A1 | low | inconsistency | spec FR-013; plan PD-4; contract L16 | The spec's token pattern `[A-Za-z]*Error` matches a bare `Error`. PD-4 and L16 add "not exactly `Error`". This narrows the spec (the token is optional), but the spec text disagrees with the contract. | Add "other than `Error`" to FR-013, or note that the contract is authoritative. |

| A2 | low | inconsistency | spec NFR-001 vs FR-016; contract L14/L15 | NFR-001 says identifiers the author writes, such as case or profile ids, "print as written". FR-016 and L14/L15 fold an absolute-looking id to `[absolute path]` and clean control runs. NFR-001 is meant as a floor, so this is not a conflict in behaviour, but the two read differently. | Change NFR-001 to "print as written, except the FR-016 echoes". |

| A3 | low | ambiguity | spec FR-013 | The exemption list ("typed input, path and digest errors, and the FR-016 messages") does not literally cover `SkProfileFileParseError` (L8), `SkProfileManifestFileError` (L10/L11) or `SkProfileNoProfilesError` (L12). Contract §3/§5 and WP03 T015 render each one. | Point FR-013 to contract §5, or list the classes. |

| A4 | low | charter | charter Branch Strategy; spec BD-2; plan Charter Check | The charter says "All changes land on main through a pull request". BD-2 targets `dev`, and the change reaches main later through release PR #203 or its successor. This follows established project practice (#236 / PR #242), but the Charter Check table does not mention it. | Add one Charter Check row: the change lands on `main` through the dev-to-main release PR. |

| A5 | low | inconsistency | contract F6; spec FR-014, US3-4, C-003 | F6 also fires for an `output_path` that is not a string (`stringField` gives `""`). Today that case resolves to the folder and exits 2 with EISDIR. It therefore also moves from 2 to 1, but C-003 lists only "empty, absent, directory or unreadable". | Add "or not a string" to FR-014 and to the C-003 exit-change list, or treat it as "absent" explicitly. WP04's CHANGELOG wording follows C-003. |

| A6 | info | coverage | plan "WP01" requirements; tasks.md; WP01 frontmatter | NFR-003 is mapped to WP01 only and is missing from plan WP01's list. Every WP is bound by it through tasks.md "No dependency change". | No action needed; optionally align the plan list. |

| A7 | info | underspecification | spec (narrow-reading paragraph); contract §2 `profileFileLabel` | Joining as written gives a doubled slash for a `profilesDir` with a trailing slash. The spec accepts this by choosing "no normalisation", but no test pins it. | Optionally add one label case in `profile-findings.test.ts`. |

No duplication worth flagging: the contract owns the strings, and the WP prompts point to it without copying.

## Coverage

| Requirement | WP(s) | Tasks | Covered |

|---|---|---|---|

| FR-001 `cases` non-empty list | WP01 | T003 | yes |

| FR-002 case entries | WP01 | T003 | yes |

| FR-003 `schemaSha` | WP01 | T003, T004 | yes |

| FR-004 optional fields present: non-blank string | WP01 | T003, T005 | yes |

| FR-005 optional path unavailable (L7) | WP02, WP03 | T007-T009, T015 | yes |

| FR-006 optional file parse (L8) | WP02, WP03 | T007-T009, T015 | yes |

| FR-007 manifest read/parse (L10/L11, BD-6) | WP01, WP03 | T004, T015 | yes |

| FR-008 F4/F5 as written | WP02, WP03 | T008, T010, T014 | yes |

| FR-009 check order | WP01 | T003 | yes |

| FR-010 one stderr line, exit 2 | WP01, WP03 | T003, T012, T015 | yes |

| FR-011 valid manifests unchanged | WP03 | T014, T018 | yes |

| FR-012 profile findings F1-F3 | WP03 | T013, T014, T016 | yes |

| FR-013 fallback L16 | WP03 (templates WP01) | T002, T015 | yes |

| FR-014 output_path F6-F8 | WP02 | T007, T010 | yes |

| FR-015 zero-profile stop L12 | WP03 | T012, T014 | yes |

| FR-016 echoed values L13-L15 | WP01, WP03 | T004, T015 | yes |

| FR-017 no YAML warnings | WP01, WP02, WP03 | T004, T008, T013, T014 | yes |

| FR-018 help, guides, CHANGELOG | WP03, WP04 | T015, T019, T020 | yes |

| NFR-001 byte-identical, no absolute path | WP03 (WP01/WP02 tests) | T012, T018 | yes |

| NFR-002 import boundaries | WP03 (rule in all WPs) | T014, T018 | yes |

| NFR-003 no new dependency, network or process use | WP01 (rule in all WPs) | T006 and later gates | yes |

| SC-001..SC-003, C-003 | WP03 (cited), accept gate | T012, T018 | yes |

## Charter check

| Charter MUST | Status |

|---|---|

| Vitest; fixture suites pass fully | Met: gates per WP; the full suite on Linux is the accept gate. |

| Every check cites a normative source | Met: no new finding kind; F6-F8 reuse `projection-output-missing` with its §7.2 citation (§7.2 sentence in WP04). |

| Errored run never graded as a pass | Met: the false-PASS rows go to exit 2 (SC-002). |

| tsc strict, Sonar new-code coverage at least 80% | Met: typecheck in every gate; WP01 tests every template, branch and token. |

| Offline, byte-stable determinism | Met: no network; JSON parse detail dropped; fixed order (FR-009). |

| No implementation before spec, plan and tasks are locked | Met: checklist complete; R6 squads recorded. |

| Keep documentation in sync (Directive 2) | Met: WP04 plus the WP03 `--help` text. |

| All changes land on main via PR | See A4 (targets `dev`, then a release PR). |

## Metrics

- Functional requirements: 18; non-functional requirements: 3; constraints: 4; binding decisions: 12.

- Work packages: 4 (strict chain); subtasks: 22.

- Requirement coverage: 21 of 21 (100%); requirements with no task: 0.

- Contract items: 16 stderr lines (L1-L16), 8 finding texts (F1-F8), 8 error classes; each has one owner.

- Ownership overlaps: 0 (one recorded allowance, A1, for one expression in `src/cli/skprofile-diagnostics.ts`).

- Findings: critical 0, high 0, medium 0, low 5, info 2.

- Verdict: ready for implementation; nothing blocks it.
