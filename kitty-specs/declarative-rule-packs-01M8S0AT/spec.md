# Declarative local rule packs

Issue #152 asks to “enforce them with the same reports and gates as the built-in checks” and states that packs “select from a closed set of matchers and cannot execute code.” Baseline dev is `243471f0eab1812442a65a06ab6c0fa85c7b2a73`, with #144 report binding and #147 finding policy. [Issue #152](https://github.com/Ocelle-HQ/muster/issues/152)

| ID | Acceptance contract |
|---|---|
| FR-001 | Explicitly load local YAML packs specifying namespaced rule IDs, layer, file targets, one closed matcher, level and mandatory policy citation. Invalid rules report the rule ID and exit 2. |
| FR-002 | Evaluate required section, required literal text, forbidden literal text, front-matter schema and maximum length over explicitly selected local Markdown files. Each matcher gets positive and negative fixtures. |
| FR-003 | Allow declared built-in severity adjustments for RFC-1 check findings via exact canonical rule IDs. Every attempt to lower a native error remains blocking until an active, unambiguous #147 waiver on that exact occurrence covers it. An unchanged baseline alone does not unlock it. |
| FR-004 | Expose pack evaluation on the existing check/report entry point and support plain Markdown including AGENTS.md. Existing invocations keep their raw formats, verdicts and artifact bytes. |
| FR-005 | Retain exact organization rule IDs and citations in report catalogs and findings. Bind loaded source bytes and the declaring pack revision to each emitted custom rule. Retain the native check/combined conformance verdict separately from the gate process exit. |
| FR-006 | Ship a static AGENTS.md example, a cited policy and runnable offline guide, including an independently verified healthy/failing pair and protected downgrade controls. |
| C-001 | Local paths only. No plugin imports, executable expressions, arbitrary regex, network/module resolution, model calls, new runtime dependencies or redesign of existing built-in rules. |
| C-002 | Use #147 suppression and fingerprint policy and #144 report evidence. Preserve schema version 1 for additive producer metadata and preserve existing producer bytes. Leave project configuration consumption to #155. |
| NFR-001 | Bounded local inputs and matcher cost, deterministic ordering, normalized line breaks for matcher semantics, privacy-projected diagnostics/artifacts and stable bytes across identical runs. |
| SC-001 | Missing citation, unsupported matcher/key or out-of-namespace ID independently exits 2 and identifies the rule, with no report or pack mutation. |
| SC-002 | Ten matcher controls, a valid local extension, rejection controls and repeat-run raw report equality. |
| SC-003 | Against a real strict RFC error, fail and name the rule with no waiver, baseline-only or expired waiver. With an active waiver, show visible suppression metadata and the preserved native failed report, with gate success only if no independent failure remains. |
| SC-004 | Validate generated artifacts structurally and semantically, verify exact consumed byte digests, merge preservation and unchanged ordinary raw streams/existing reports. |

Use the issue's recommendations of local extends, literal text and path-based Markdown targets. The command form and exact limited declarative front-matter schema are implementation decisions. This mission covers single-file static checks; additional adapter-specific override capability may follow once their built-in attribution is verified.
