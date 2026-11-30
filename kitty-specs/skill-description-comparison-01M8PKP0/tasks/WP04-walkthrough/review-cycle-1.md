---
affected_files: []
cycle_number: 1
mission_slug: skill-description-comparison-01M8PKP0
reproduction_command:
reviewed_at: '2026-11-30T17:03:58Z'
reviewer_agent: codex
verdict: rejected
wp_id: WP04
---

REJECT — WP04 a5ad732, independent review by Renata.

The custom live workflow in examples/skills-diff/README.md:21 instructs the operator to run a single POSIX shell script and make a description edit at the indicated step. Lines 36 and 39 are only comments. Running it as instructed collects revision tuning immediately after baseline and proceeds directly to held-out capture, with no opportunity to inspect the baseline and edit or choose the revision to freeze. I reproduced this by executing the literal installed README block against my own loopback endpoint: all 36 requests arrived without operator interaction. Keep the reproducible pre-authored driver. Make the custom workflow concretely usable by staging steps or explicitly pausing for operator editing and freeze, while retaining the fail-fast capture behavior.

Independently checked that the 14 installed example files match tarball and lane bytes. The documented writable-copy workflow resolved all relative manifests correctly. Four real native captures with incorrect predictions (grading exit 1) continued and yielded completed reports; with the endpoint absent, capture exit 2 stopped the script before revision output. The independent server verified the exact baseline/revision descriptions in their respective tuning and held-out phases. The packaged driver exercises distinct fresh tuning and held-out paths and compares both, separately from its saved tuning files.
