# Conformance report

**Verdict: PASS** (exit 0)

- Passed: 5
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 5

## Report

- Summary: RFC&#45;1 CTS run
- Schema version: 1
- Tool version: 0&#46;0&#46;0
- Command: cts run
- Input: cts&#58;project&#58;cts&#47;manifest&#46;yaml
- File: cts&#47;manifest&#46;yaml
- URI base: projectRoot

## Suite 1: cts

- Passed: 5
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 5

### Case 1.5: minimal&#95;bad&#95;types (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: cts

### Case 1.4: minimal&#95;forbidden&#95;yaml&#95;permissive (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: cts

### Case 1.3: minimal&#95;forbidden&#95;yaml&#95;strict (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: cts

### Case 1.2: minimal&#95;missing&#95;mandatory (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: cts

### Case 1.1: minimal&#95;valid (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: cts

## Rules and findings

### Rule: Appendix E

- Rule ID: cts&#47;Appendix E
- Layer: cts
- Description: Appendix E
- Default level: error
- Finding owner: Suite 1 &#47; Case 2
  - Finding: error
    - Rule: cts&#47;Appendix E
    - Native severity: error
    - Fingerprint: 4b964f529cd63fb33302eb10794d1136e7c75668e9c5f7a51b216f836adb4887
    - Message: must have required property &#39;voice&#39;
    - File: cts&#47;fixtures&#47;minimal&#47;missing&#95;mandatory&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: voice
- Finding owner: Suite 1 &#47; Case 5
  - Finding: error
    - Rule: cts&#47;Appendix E
    - Native severity: error
    - Fingerprint: ca84f35f009253ae996dcf8761730c0e2ed44ef7637b7eb1779483d44f95b0d4
    - Message: must be &#60;&#61; 100
    - File: cts&#47;fixtures&#47;minimal&#47;bad&#95;types&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: voice&#46;verbosity

### Rule: §4&#46;2

- Rule ID: cts&#47;§4&#46;2
- Layer: cts
- Description: §4&#46;2
- Default level: error
- Finding owner: Suite 1 &#47; Case 3
  - Finding: error
    - Rule: cts&#47;§4&#46;2
    - Native severity: error
    - Fingerprint: 425ca32d9931bfc999ecd073b445b6edc639bca06a5f915f8b7425dae6a48f26
    - Message: anchor &#40;&#38;&#41; is forbidden in Soul&#45;YAML
    - File: cts&#47;fixtures&#47;minimal&#47;forbidden&#95;yaml&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: aliases
- Finding owner: Suite 1 &#47; Case 3
  - Finding: error
    - Rule: cts&#47;§4&#46;2
    - Native severity: error
    - Fingerprint: e8b96e9d1c0482a4c26487945d86c6b7a70f244dbd490002c0eba0b75c05118b
    - Message: alias &#40;&#42;&#41; is forbidden in Soul&#45;YAML
    - File: cts&#47;fixtures&#47;minimal&#47;forbidden&#95;yaml&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: reuse
- Finding owner: Suite 1 &#47; Case 4
  - Finding: error
    - Rule: cts&#47;§4&#46;2
    - Native severity: error
    - Fingerprint: f13ea0fef137abc46efedfe9f4021adb359905769c7edf5f30cd8f947cabea7c
    - Message: anchor &#40;&#38;&#41; is forbidden in Soul&#45;YAML
    - File: cts&#47;fixtures&#47;minimal&#47;forbidden&#95;yaml&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: aliases
- Finding owner: Suite 1 &#47; Case 4
  - Finding: error
    - Rule: cts&#47;§4&#46;2
    - Native severity: error
    - Fingerprint: a948dca72a9d7b764a4498c06a42220f1d55bda3d7e71e35bda85d051704ffca
    - Message: alias &#40;&#42;&#41; is forbidden in Soul&#45;YAML
    - File: cts&#47;fixtures&#47;minimal&#47;forbidden&#95;yaml&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: reuse

### Rule: §4&#46;3

- Rule ID: cts&#47;§4&#46;3
- Layer: cts
- Description: §4&#46;3
- Default level: error
- Finding owner: Suite 1 &#47; Case 5
  - Finding: error
    - Rule: cts&#47;§4&#46;3
    - Native severity: error
    - Fingerprint: 87849bee56c87d24974e27a695f7eff252230544a2388b396f31e95405abdfe3
    - Message: must be an integer percent in 0&#46;&#46;100 &#40;got 142&#41;
    - File: cts&#47;fixtures&#47;minimal&#47;bad&#95;types&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: voice&#46;verbosity

### Rule: §4&#46;3&#46;1

- Rule ID: cts&#47;§4&#46;3&#46;1
- Layer: cts
- Description: §4&#46;3&#46;1
- Default level: error
- Finding owner: Suite 1 &#47; Case 5
  - Finding: error
    - Rule: cts&#47;§4&#46;3&#46;1
    - Native severity: error
    - Fingerprint: fff8b45385d0ac49484a7c448ef514d04a13f9182985160985e8a468e667ef60
    - Message: &#34;en&#95;US&#34; is not a syntactically valid BCP&#45;47 language tag
    - File: cts&#47;fixtures&#47;minimal&#47;bad&#95;types&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: locale

Report artifact: e7504c6e142edaa1675aa76ed971c791d3dda31f3ac961732954fd81a6167cd8 95f9ed93baf71dae4956431f3471cb35d49a5e01521a060a6e90a7ccd53c45d3
