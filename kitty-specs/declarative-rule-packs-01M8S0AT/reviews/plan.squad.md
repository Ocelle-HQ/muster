# Independent plan review for #152

Checked development source at 243471f. The existing CLI check reads the top-level RFC input once inside checkSoulFile and already has a consumed-buffer observation API. The plan can give both the native checker and the pack the same bounded input without changing the validator or issuing a second read. Treat pack/extends and source bytes as local passive data. The clarified contract fixes identity-aware bounded file reads, rejects ambiguous aliases and symlink components, bounds input/graph/front-matter/glob work, and uses literal matching. Rules and citations remain attributed to the declaring file digest, while the existing report-v1 gate and native stdout retain their distinct meanings. Bind the report schema and tests together and leave unrelated CLI and policy paths byte-stable.

R6 PASS for offline design on 243471f. The adoption helper supplies the exact Technical Context heading.
