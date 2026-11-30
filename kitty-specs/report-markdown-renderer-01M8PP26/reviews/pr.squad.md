# Markdown report pre-publication review

The independent squad reviewed integrated commit `3331f74` against `0e1b89b`.

- The boundary lens confirmed literal GFM, exact-byte ownership witnesses and stable finding owner references. It found that a replaced staging name could be published and a replacement at a lock or temporary name could be removed.
- The correctness lens exercised the four explicit format variants, legacy output, and the installed renderer. It reproduced a valid envelope with a failed native verdict displaying a leading PASS.
- The architecture and documentation lens independently confirmed the verdict issue and the separation from the standalone report merge writer. The published command reference and changelog are scheduled for the landing fold.

Repeated formats refer to duplicates in one format list. The original CLI permits repeated option occurrences, so the plan keeps that parser behavior. Untrusted values remain confined to literal evidence fields and cannot introduce GFM structure.

The author remediated both substantive findings outside the squad. Independent verification at `1f33973` ran 57 focused tests. Restoring the two previous implementations made all five new controls fail. The renderer retains native exit and counts while choosing a conservative display verdict. The report writer holds file descriptors through publication, verifies staged file and lock identity, and cleans up its own files. All twelve existing Markdown goldens still regenerate byte-for-byte.
