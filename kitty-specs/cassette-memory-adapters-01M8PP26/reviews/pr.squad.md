# Memory cassette pre-publication review

The independent squad examined integrated commit `9fae41f` against `0e1b89b`.

- Architecture and correctness verified that the cassette observes the judge's actual post-blinding request, maintains per-case ordinals and uses recorded counts. A malformed recorded response byte could pass replacement decoding and become a native observation.
- Boundary review independently confirmed decoder behavior and found that rollback or cleanup could remove a replacement at an owned name. It also found permissive role coercion and raw filesystem exception text passing through to the CLI.
- API and release review ran both memory commands offline with a fetch trap, confirmed the cap and stale verdicts and reproduced an unsafe `--runs` value reaching manifest I/O. Published documentation and the changelog belong to the landing phase.

The synthesis confirmed those findings and returned them to the original author. Existing report format and merge changes are separate. The shared CLI registration and citation numbers will be checked when the branch is rebased.

The author made decoding and role/configuration checks strict, made recording diagnostics path-free, and tied rollback and cleanup to owned file identities. Nine pre-fix controls failed and 110 focused tests passed with exact regenerated tapes. Independent recheck at `dc26703` confirmed those fixes, then found a post-publication cleanup exception could change exit status. A separate change distinguished committed tape data from cleanup. Both post-publication fault controls now return the native exit, print a safe warning and leave the suite replayable. Independent recheck of `9a6b866` passed 36 focused tests. The release proof preserves prior valid files, unrelated entries and the published case/ordinal schema.
