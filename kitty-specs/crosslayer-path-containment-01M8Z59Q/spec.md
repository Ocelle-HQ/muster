# Crosslayer manifest-relative input containment

Mission crosslayer-path-containment-01M8Z59Q targets feat/crosslayer-path-containment, based on dev ace13a6b8f65d3c83f26779d7dc54314dd237976. Issue #71 requests enforcement of the existing manifest directory boundary across filesystem indirection for relative case and layer references. The existing native contract deliberately admits explicitly absolute inputs. [Issue #71](https://github.com/Ocelle-HQ/muster/issues/71)

| ID | Requirement |
|---|---|
| FR-001 | Resolve each relative case include and selected relative layer fixture against the top-level manifest directory. Require both the existing lexical boundary and filesystem-resolved containment before consuming the selected content. Preserve normal nested paths and aliases whose final target remains contained. |
| FR-002 | Apply the same decision to case includes before parsing, to fixture selection before case execution, and to plan paths that actually assemble a composition. The bytes consumed and reported must come from the approved read; never reopen the unchecked logical fixture after approval. |
| FR-003 | Preserve explicitly absolute paths, class filtering, parse-only dry runs, manifest-relative resolution, normal public locations, report binding digests, native exit codes and ordinary valid output. A containment rejection is a manifest-level input error before grading or endpoint selection. Preserve existing native treatment of ordinary missing fixtures wherever physically possible. |
| NFR-001 | Use host-native Node path semantics and a component-aware relation, including Windows roots and different volumes. No case folding or slash-prefix assumptions in application code. |
| C-001 | Defensive source change only. No provider, external path content, vulnerability reproduction, attack fixtures, contributor PR changes or new release/dependency. Scope is the two manifest fields; nested RFC composition rules retain their own resolution semantics. |
| SC-001 | Valid relative include, selected nested fixture, explicitly absolute fixture and benign contained alias yield expected existing results/identities on a harmless self-contained corpus. |
| SC-002 | Injected policy metadata yields a closed decision before content reader invocation, grader, session or callback. Cover both input fields, selected plan execution, and POSIX/Windows reference decisions without creating an escaping filesystem object. |
| SC-003 | Existing healthy native static CLI and report-binding controls remain green; plain dry-run reads no fixture bytes, excluded cases are not eagerly opened and canonical citations still pass. |
