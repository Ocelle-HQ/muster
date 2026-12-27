# #147 independent plan review

Verified exact dev report fields and semantics in `src/core/report/types.ts:33–34,171,188`, `validate.ts:78–85,120–121`, and `merge.ts:108–109`. The unchanged fingerprint scheme sits at `src/cli/report/static.ts:122`. The current report finalizer logs a writer failure and retains prior exit status at `src/cli/report/options.ts:62–76`. The refreshed plan differentiates this preserved no-policy behavior from explicit policy output errors, which return 2. When publication is requested and policy is valid, side-file publication precedes baseline/prune mutation. Native report verdict and status cannot be derived from the effective gate exit.

Causality check: Heartbeat projects an advisory whose native `ok` check admits only info findings (`src/adapters/heartbeat/lint.ts:353–355`; `src/cli/report/static.ts:232–238`). Tools' inversion of an expected failure happens after all raw lint/drift/selection gates (`src/adapters/tools/index.ts:244–252,319–331`). A policy may neither create a new failure from a satisfied native control nor hide a selection, assertion, crash, or unexplained residual native failure. The implementation must preserve conservative attribution for every selected result, including suite-level findings; WP02 explicitly blocks claim progression when any causal branch cannot be represented.

Prune correction is anchored in `contracts/policy.md`: complete unfiltered intended static population, alias prevention, cooperative exclusive publication, snapshot recheck and atomic same-directory replacement, no rewrite on a no-op. No cross-file transaction promise. No-policy behavior, native invocation, pack/schema contracts remain in place. The existing required workflow identity is unaffected.

R6 PASS for plan.
