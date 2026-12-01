# Research

At main `240ba151c1b44ddd84b82dc26fd03be444ba1b81`, `node scripts/check-rubric-citations.mjs` exits 0. `extractCitations` recognizes the existing basename-form grade/warning/return citations. It does not recognize comma-separated token plus path at taxonomy line 92. The second `QueryRunResult` citation at line 127 is recognized. The checker recognizes the generic marker `return` at line 457, so it passes even though the cited 457–458 span omits `passed` at 459.

| Issue target | Exact current source |
| --- | --- |
| Both gradeAxis citations | `src/adapters/skills/trigger.ts:213` declares it; :218–226 calculate and compare the pooled rate. Both current references cite the declaration. |
| Warning on an unexpectedly passing control | Same file :448–449 contains the condition and `console.warn`; the message continues to :454. |
| Unmodified finished control verdict | Same file :444 computes the final result; :457–463 returns it, including `passed,` at :459 and both axes and the control indicator. The old citation misses that property. |
| Mocked static control block and assertion | `tests/cts/skills-suite.test.ts:245–322`; exact `verdict.passed` assertion is :311–314; :320 asserts the should-trigger axis fails. |
| Live block and enforcement | Same test :326–461; the live check calls `checkControlDiscriminated` precisely at :436. Its definition in trigger.ts begins at :518. The former overall boolean assertion no longer describes this path. |
| QueryRunResult | `src/adapters/skills/types.ts:165–171` is the complete interface. It declares query, runsTotal, runsTriggered and runsErrored, with no passed field. |
| Live skip wording | CTS :347 checks both MUSTER_ENDPOINT and MUSTER_BASE_URL. The taxonomy’s existing prose captures both. |

The checker resolves a token within a bounded range, so selecting a marker tied to the claim is essential. Targeted coverage uses the real file, existing checker functions and observed source slices. There is no need to change parsing rules or add generalized lint over unrelated prose.
