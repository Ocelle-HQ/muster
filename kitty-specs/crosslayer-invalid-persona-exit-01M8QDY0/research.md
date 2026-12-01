# Research and source-CLI control

Current product code inspected at `715ec6744e5af74b4ae05dc7ab749dcb5c312c34`. The control ran from an archive of planning commit `ad399a79eae1f8543eaa17d6eb9e236c08b756da`; its src, fixtures/crosslayer and crosslayer tests have no diff against that product base. Remote main subsequently advanced to 240ba15 (Skills fixture/test). Recheck the control on the integrated revision rather than identifying a local planning commit as upstream main.

Copied `fixtures/crosslayer/benign/` and removed only the top-level voice section from a second persona file. The original benign case includes the SOP and an expected clean result. A second case substituted the altered persona and an ID. A mixed manifest lists invalid first and valid second. All paths remain ordinary contained fixture paths. In the untouched source archive with pinned Node/pnpm and both endpoint variables unset, ran the following for clean, bad and mixed manifests, once with and once without --json:

    pnpm exec tsx src/cli/index.ts crosslayer run <absolute-manifest> --static-only --json

| Fixture | Baseline human/JSON exit | Baseline observation |
| --- | --- | --- |
| Clean | 0 / 0 | Existing passing summary; empty stderr |
| Missing only voice | 1 / 1 | Empty stderr. JSON has failed=1, no findings, and error “Persona layer failed RFC-1 strict-mode validation: [Appendix E] voice: must have required property 'voice'”. The intended exit-2 check fails. |
| Invalid then clean | 1 / 1 | Empty stderr. JSON includes both results; valid sibling passes, proving the baseline continues. |

`resolvePersonaLayer` in src/crosslayer/composition.ts currently throws a generic Error after filtering resolveCompositionDetailed violations to severity error. `runManifestWithEvidence` catches all dispatch exceptions, pushes an empty evidence slot and a failed case result, and continues. Both static and behavioral assembly use the resolver. CLI static/live/replay paths already translate rejected runs into ExecutionError, and the default no-endpoint branch distinguishes a missing endpoint by message text. Classifying only the new typed error must take priority over that legacy fallback. Existing tests explicitly preserve continuation for missing fixture files. Original FR-008's endpoint-error scenario requires later behavioral cases to run. The uniform CLI contract distinguishes a completed grade (1) from execution failure (2).

The issued reproduction's broad JSON shape observation is explicitly corrected in the issue. Behavioral results can lack findings and a static missing expectation can set error and skip; neither is evidence of this failure. No operator setting or broader reclassification is needed. This changes callers' continuation semantics only for the specified precondition failure.
