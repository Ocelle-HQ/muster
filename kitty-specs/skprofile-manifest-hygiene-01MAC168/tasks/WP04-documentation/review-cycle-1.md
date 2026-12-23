---
affected_files: []
cycle_number: 1
mission_slug: skprofile-manifest-hygiene-01MAC168
reproduction_command: spec-kitty agent tasks move-task WP04 --to approved --mission skprofile-manifest-hygiene-01MAC168
reviewed_at: '2026-12-21T13:53:16Z'
reviewer_agent: user
wp_id: WP04
---

Approved by user: Review passed: every doc sentence checked against the built CLI and the pre-mission build (415bda9): direct-mode exits (cases/schemaSha/optional paths/zero profiles -> 2 with one field-named line; output_path empty/absent/non-string/dir/unreadable 2->1 as projection-output-missing) and repo-mode pins (blank id, zero profiles 0->2) confirmed. Fixtures differ only in rubricSha256 (e128dfa2 -> 1e841c39, matches taxonomy digest); stack check true; citations OK; site build 22 pages; report tests 6 fails all in Windows baseline. Non-blocking: --help exit-1 line omits 'not a string' that the docs include (per ruling). --force used only for the lane kitty-specs guard; aa1f3e6 touches no kitty-specs.
