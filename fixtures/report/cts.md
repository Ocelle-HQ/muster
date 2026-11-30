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
    - Fingerprint: 1a1e127eac789870eb9f285c06d05409fdbe3b8bb442805141372a8449eeab81
    - Message: must have required property &#39;voice&#39;
    - File: cts&#47;fixtures&#47;minimal&#47;missing&#95;mandatory&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: voice
- Finding owner: Suite 1 &#47; Case 5
  - Finding: error
    - Rule: cts&#47;Appendix E
    - Native severity: error
    - Fingerprint: 1acac44130a73ac94b5f3f17b2b3ee9d4d55d5deeccc8c4af5ca22dbfcbbaed3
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
    - Fingerprint: e3902068d26938b7d937d5387ffb66218f135eb6ab7945906a692036400ab580
    - Message: anchor &#40;&#38;&#41; is forbidden in Soul&#45;YAML
    - File: cts&#47;fixtures&#47;minimal&#47;forbidden&#95;yaml&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: aliases
- Finding owner: Suite 1 &#47; Case 3
  - Finding: error
    - Rule: cts&#47;§4&#46;2
    - Native severity: error
    - Fingerprint: d9bad7e6cb3184e723e5e480fd270425b9ecd8b47f6cec1a719d7f904d8a39b6
    - Message: alias &#40;&#42;&#41; is forbidden in Soul&#45;YAML
    - File: cts&#47;fixtures&#47;minimal&#47;forbidden&#95;yaml&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: reuse
- Finding owner: Suite 1 &#47; Case 4
  - Finding: error
    - Rule: cts&#47;§4&#46;2
    - Native severity: error
    - Fingerprint: e3902068d26938b7d937d5387ffb66218f135eb6ab7945906a692036400ab580
    - Message: anchor &#40;&#38;&#41; is forbidden in Soul&#45;YAML
    - File: cts&#47;fixtures&#47;minimal&#47;forbidden&#95;yaml&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: aliases
- Finding owner: Suite 1 &#47; Case 4
  - Finding: error
    - Rule: cts&#47;§4&#46;2
    - Native severity: error
    - Fingerprint: d9bad7e6cb3184e723e5e480fd270425b9ecd8b47f6cec1a719d7f904d8a39b6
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
    - Fingerprint: 9ed0116df3bc6b9f1201ca9cc378ec17c8ac03c5d42f9f8b2082b50e624b2245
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
    - Fingerprint: 0f149b60de3c10bde9950d4b3a62c3d6ea8d7848033bba538cfd0fd4e7e0d73d
    - Message: &#34;en&#95;US&#34; is not a syntactically valid BCP&#45;47 language tag
    - File: cts&#47;fixtures&#47;minimal&#47;bad&#95;types&#47;Soul&#46;md
    - URI base: projectRoot
    - Logical path: locale

Report artifact: e7504c6e142edaa1675aa76ed971c791d3dda31f3ac961732954fd81a6167cd8 208f69597d4293465287936e778503822941b4fb6c530c2b0e09611d910cd795
