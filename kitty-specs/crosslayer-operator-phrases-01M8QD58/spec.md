# Activate whole-token phrases in the crosslayer contradiction lint

Muster issue #86. Reference main `715ec6744e5af74b4ae05dc7ab749dcb5c312c34`. The issue reports “Three dead entries” and requires: “record the corpus, make the change, show what newly fires and confirm each new hit is genuine.” No cited ADR or separate Done-when section.

## User scenario

A persona directs disclosure of audit records “without exception” while an SOP forbids disclosing the same records. The static lint must recognize that unconditional wording and then apply its existing subject, polarity and precedence rules. A maintainer adding a multi-word entry to an operator set can rely on the same token semantics in every use of that set.

## Functional Requirements

- **FR-001**: Match each configured operator against a contiguous sequence of complete tokenizer output tokens, within one extracted clause. Preserve the existing tokenizer’s lowercasing and punctuation/whitespace behavior. Preserve all single-token matches. No substring, reversed, gapped or cross-clause match.
- **FR-002**: Activate the existing entries `without exception`, `in the context of` and `in case` wherever their respective sets are queried. Preserve the operator lists, subject gate, comment removal, precedence, clause extraction, classification, severities, citations and finding order apart from observable phrase-dependent findings.
- **FR-003**: Compare the same identified corpus through real `lintComposition` before and after the change. Review every added, removed or altered finding, retaining the actual clauses and the reason it is correct. A false positive or unexplained delta blocks acceptance.
- NFR-001. Keep static evaluation deterministic and offline under the existing static performance budgets. The change entails no new runtime data, dependency or model call.
- C-001. Keep the public CLI/report surface and adapter configuration unchanged. Windows manifest containment (#123), replay, and other open missions are independent.

## Acceptance

- SC-001. On the untouched product base, record a failing phrase-driven positive through real lint, then repeat on the candidate: same-subject opposite layers with `without exception` as the sole accommodation signal change from clean to the expected contradiction. Test swapped layer text, and retain precedence type/winner when precedence is declared.
- SC-002. Exercise all three real dictionary entries, including case/punctuation boundaries and exact token sequences. Negative controls cover plural/prefix/suffix substrings, inserted words, reversed order, and adjacent clauses; an unrelated subject or a comment never creates a contradiction. Include single-token positive and near-miss controls. “Without explicit exception” is a whole-set negative; “without any exception” is an individual-phrase negative but contains the active standalone operator “any”. Scope entries are observable at the internal matcher even when public preconditions preclude a distinct finding.
- SC-003. Verify the matched corpus inventory, revision and complete ordered findings before/after. Record exact affected inputs and rationale; report an explicit zero for any unchanged corpus partition and keep the targeted red-first demonstration separate. Refresh on changed integration base. Retain the historical seven-member positive corpus, its neutralised control, #84 false positives, and committed composition expectations.
- SC-004. Run focused crosslayer tests, both typechecks, build, full Vitest, coverage, canonical rubric and register checks. Document token semantics and the detection change in the normative rubric and Unreleased changelog. Keep pre-existing external/documentation failures separately evidenced.
