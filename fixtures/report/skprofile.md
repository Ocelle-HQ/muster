# Conformance report

**Verdict: PASS** (exit 0)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1

## Report

- Summary: spec&#45;kitty&#45;profile adapter&#58; 0 error finding&#40;s&#41; across 2 profile&#40;s&#41;
- Schema version: 1
- Tool version: 0&#46;0&#46;0
- Command: skprofile run
- Input: skprofile&#58;project&#58;fixtures&#47;skprofile&#47;manifest&#46;yaml
- Rubric: docs&#47;rubric&#47;spec&#45;kitty&#45;profile&#45;taxonomy&#46;md
- File: fixtures&#47;skprofile&#47;manifest&#46;yaml
- URI base: projectRoot

## Suite 1: skprofile

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1

### Case 1.1: all&#45;profiles (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: skprofile

## Rules and findings

### Rule: reference&#45;not&#45;activated

- Rule ID: skprofile&#47;reference&#45;not&#45;activated
- Layer: skprofile
- Description: muster spec&#45;kitty&#45;profile rubric §4&#46;2 &#40;doctrine&#45;reference activation&#41; — docs&#47;rubric&#47;spec&#45;kitty&#45;profile&#45;taxonomy&#46;md
- Default level: warning
- Finding owner: Suite 1
  - Finding: warning
    - Rule: skprofile&#47;reference&#45;not&#45;activated
    - Native severity: warning
    - Fingerprint: 2af9e5bf237cb1d3ccd9c6f2beb1c13d9b8e9dddeaa25e566cb03c431d1ae277
    - Message: tactic id &#34;development&#45;bdd&#34; resolves on disk but is not in the activated set
    - Logical path: tactic&#45;references&#91;0&#93;&#46;id
- Finding owner: Suite 1
  - Finding: warning
    - Rule: skprofile&#47;reference&#45;not&#45;activated
    - Native severity: warning
    - Fingerprint: 76bb10137793a87ef03676edb3edf66622daa98ba874a5d8f4e6e93c9e04820e
    - Message: tactic id &#34;development&#45;bdd&#34; resolves on disk but is not in the activated set
    - Logical path: tactic&#45;references&#91;0&#93;&#46;id
- Finding owner: Suite 1 &#47; Case 1
  - Finding: warning
    - Rule: skprofile&#47;reference&#45;not&#45;activated
    - Native severity: warning
    - Fingerprint: 9928d2c9d3833e4729a5fdcfbc6540215f74cf96375f7dbf72ff2f7702fb6f7e
    - Message: tactic id &#34;development&#45;bdd&#34; resolves on disk but is not in the activated set
    - Logical path: tactic&#45;references&#91;0&#93;&#46;id
- Finding owner: Suite 1 &#47; Case 1
  - Finding: warning
    - Rule: skprofile&#47;reference&#45;not&#45;activated
    - Native severity: warning
    - Fingerprint: 5b23855d505a078190566db26ef22afc22e806729d2167b405fbac987290c97a
    - Message: tactic id &#34;development&#45;bdd&#34; resolves on disk but is not in the activated set
    - Logical path: tactic&#45;references&#91;0&#93;&#46;id

Report artifact: 8271f1f4b46570c7a826a31c74256fb437dc8bcfb5f707f867cce22bc4087a10 89c55e510109e4409ef8dc652740ea8775915b3cf7ca791149d9728fba6331cd
