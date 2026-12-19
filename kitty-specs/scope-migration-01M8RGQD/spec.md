# Move the published muster package to @ocelle/muster

Issue #154. Exact source base a618d8bed304960dbe8700ae2908322044f6b172 includes #172. The owner selected @ocelle/muster, no subsequent release under the old scope, and delegated release work. The CLI remains muster. Before product edits, orchestration must record the decision and its stated rationale on #154 per AC-1. Confirm the owner’s wording rather than inventing scope ownership.

| ID | Requirement |
| --- | --- |
| FR-001 | Change only the root npm package identity. Keep public access, bin target, repository URL, versioning policy and pack contents. |
| FR-002 | Update current install/import and example-package lookup references, badge, site and briefing examples. Preserve historical GitHub citations and identify historical old-name context explicitly. |
| FR-003 | Document the migration and ordered operational handoff. No new old-scope publication, no unpublish or transfer; verify new package before deprecating the old one. |
| FR-004 | Enforce exact new package name and reviewed source in the release workflow, one explicit manual bootstrap of 1.4.0 with provenance and a dedicated short-lived granular credential; ordinary main releases use direct npm OIDC with no bootstrap credential. |
| FR-005 | Use the configured analyzer and distinguish older superseded CI heads, intentional no-release commits and independently verified retries from a silent current-head nonpublish, which must fail visibly. Verify version/tag/latest, artifact integrity and signed provenance. |
| FR-006 | Document release auth and actual shipped roots. Verify each pending registry, provenance, deprecation and normal-follow-on gate independently under its owning issue. |
| C-001 | One atomic source/workflow PR: WP01 owns package and docs; WP02 owns #143 authentication wiring, release guard and provenance checks. Bootstrap, owner login, release, old-package deprecation and action-repository follow-up are external gates. #150 owns future exports and image. |
| NFR-001 | Offline pack and installation prove the exact new package identity without contacting npm, mutating a tag or requiring a credential. |

SC-001: packed manifest identifies @ocelle/muster and retains the muster bin; a fresh offline install exercises --version and check --help. SC-002: compare before/after pack path lists and sensitive legacy output; frozen install and site/docs checks pass. No old-name current install examples outside migration/changelog history. SC-003 (operational, pending): approved new-name 1.4.0 registry release and provenance, clean installed CLI, old-name install warning naming the replacement, ordinary automatic new-only release, external action follow-up. Source completion alone does not close #154.

SC-004: guard branches pass deterministic offline tests, including wrong scope, failed CI, concurrent advancement and missing publication. SC-005: all actionable new-name install instructions, links/badges and snippets on every user-facing surface are explicitly conditional on verified public availability until that verification is completed. Retain the current working old installation until then. Both WPs land as one protected-CI PR referencing #143 and #154; neither issue is closed by merge.
