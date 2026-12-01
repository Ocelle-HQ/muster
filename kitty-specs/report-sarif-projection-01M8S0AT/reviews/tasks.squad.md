# SARIF work-package review

WP01 publishes viability and loss guidance. WP02 owns the pure projector, offline schema validation and mixed-source controls. WP03 owns direct/merge CLI integration, safe output, regenerated SARIF and comparison with existing formats. WP02 now requires a same-case Memory regression covering suppressed static lint, excluded behavior, no invented source and a visible exclusion warning.

R6 PASS. Cases are addressed by source position during classification, preserving repeated IDs, and inherited reports do not acquire a synthetic merged location.
