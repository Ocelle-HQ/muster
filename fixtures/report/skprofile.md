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
    - Fingerprint: bd7c9f5dac015cdf679aaa35b2037799caa3ced82bb9cd3764fa38f2af331213
    - Message: tactic id &#34;development&#45;bdd&#34; resolves on disk but is not in the activated set
    - Logical path: tactic&#45;references&#91;0&#93;&#46;id
- Finding owner: Suite 1
  - Finding: warning
    - Rule: skprofile&#47;reference&#45;not&#45;activated
    - Native severity: warning
    - Fingerprint: 60c646f251683ea6922f4428592cfabe270cc2c5b9d8a0a29955a8fbf3f2f811
    - Message: tactic id &#34;development&#45;bdd&#34; resolves on disk but is not in the activated set
    - Logical path: tactic&#45;references&#91;0&#93;&#46;id
- Finding owner: Suite 1 &#47; Case 1
  - Finding: warning
    - Rule: skprofile&#47;reference&#45;not&#45;activated
    - Native severity: warning
    - Fingerprint: bd7c9f5dac015cdf679aaa35b2037799caa3ced82bb9cd3764fa38f2af331213
    - Message: tactic id &#34;development&#45;bdd&#34; resolves on disk but is not in the activated set
    - Logical path: tactic&#45;references&#91;0&#93;&#46;id
- Finding owner: Suite 1 &#47; Case 1
  - Finding: warning
    - Rule: skprofile&#47;reference&#45;not&#45;activated
    - Native severity: warning
    - Fingerprint: 60c646f251683ea6922f4428592cfabe270cc2c5b9d8a0a29955a8fbf3f2f811
    - Message: tactic id &#34;development&#45;bdd&#34; resolves on disk but is not in the activated set
    - Logical path: tactic&#45;references&#91;0&#93;&#46;id

Report artifact: 8271f1f4b46570c7a826a31c74256fb437dc8bcfb5f707f867cce22bc4087a10 2b7ddd6d88e831f899faa04e1188bfa5da85274a27dcaf1e1fd4d32cfdb1d4a6
