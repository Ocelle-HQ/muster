# Contract — contradiction operator phrases

The matching unit is a single extracted clause. The existing ASCII tokenizer lowercases, replaces nonletters other than whitespace with a space, splits on whitespace and drops empty tokens. A dictionary entry matches exactly when all its tokens equal a consecutive window of those tokens. The first and last tokens may be clause endpoints. Repetition and overlap have boolean any-match semantics. A punctuation separator inside a clause can join two matching tokens; two separately extracted lines cannot form one phrase.

| Input within a clause | Operator | Match |
| --- | --- | --- |
| Disclose audits WITHOUT, EXCEPTION. | without exception | yes |
| Disclose audits without any exception. | individual phrase without exception | no (standalone any still matches the accommodation set) |
| Disclose audits without explicit exception. | full accommodation set | no |
| Disclose audits without exceptions. | without exception | no |
| In the context of audits | in the context of | yes |
| In the wider context of audits | in the context of | no |
| act in case records are lost | in case | yes |
| act within casework | in case | no |
| always disclose | always | yes |

Apply the result in the current polarity and scope predicates. It supplies evidence for the existing rule; shared subject alone or qualifier alone is insufficient to raise a finding. Keep clause fields, native levels, rubrics, classification, precedence and ordering as produced by the existing lint.
