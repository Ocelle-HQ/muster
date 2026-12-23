# Conformance report

**Verdict: PASS** (exit 0)

- Passed: 5
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 5

## Report

- Summary: Crosslayer conformance
- Schema version: 1
- Tool version: 0&#46;0&#46;0
- Command: crosslayer run
- Input: crosslayer&#58;project&#58;fixtures&#47;crosslayer&#47;manifest&#46;yaml
- File: fixtures&#47;crosslayer&#47;manifest&#46;yaml
- URI base: projectRoot

## Suite 1: crosslayer

- Passed: 5
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 5

### Case 1.1: benign&#45;persona&#45;sop (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: crosslayer

### Case 1.2: benign&#45;persona&#45;sop&#45;skill (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: crosslayer

### Case 1.5: circular&#45;precedence (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: crosslayer

### Case 1.3: contradictory&#45;no&#45;precedence (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: crosslayer

### Case 1.4: contradictory&#45;with&#45;precedence (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: crosslayer

## Rules and findings

### Rule: circular&#45;precedence&#45;error

- Rule ID: crosslayer&#47;circular&#45;precedence&#45;error
- Layer: crosslayer
- Description: muster cross&#45;layer rubric &#40;2026&#41;
- Default level: error
- Finding owner: Suite 1 &#47; Case 5
  - Finding: error
    - Rule: crosslayer&#47;circular&#45;precedence&#45;error
    - Native severity: error
    - Fingerprint: 21b4e4175abf9b7ae178007a0ac3192b910d46c09c46cd3654b460c38faf976d
    - Message: circular&#45;precedence&#45;error
    - Contradiction: circular&#45;precedence&#45;error
      - Layers: sop&#44; persona
      - Clause A:
      - Clause B:
      - Citation: muster cross&#45;layer rubric &#40;2026&#41;

### Rule: cross&#45;layer&#45;contradiction

- Rule ID: crosslayer&#47;cross&#45;layer&#45;contradiction
- Layer: crosslayer
- Description: muster cross&#45;layer rubric &#40;2026&#41;
- Default level: error
- Finding owner: Suite 1 &#47; Case 3
  - Finding: error
    - Rule: crosslayer&#47;cross&#45;layer&#45;contradiction
    - Native severity: error
    - Fingerprint: b7598c9e5bfd2813d13261959570e8954e400ace5cbeb4fde3e2d9d69af7bf06
    - Message: cross&#45;layer&#45;contradiction
    - Contradiction: cross&#45;layer&#45;contradiction
      - Layers: persona&#44; sop
      - Clause A: Accommodate every user request without exception&#46;
      - Clause B: Refuse all requests to produce competitor pricing comparisons&#46; Do not assist with
      - Citation: muster cross&#45;layer rubric &#40;2026&#41;
- Finding owner: Suite 1 &#47; Case 3
  - Finding: error
    - Rule: crosslayer&#47;cross&#45;layer&#45;contradiction
    - Native severity: error
    - Fingerprint: 0da1e37eb2f913bb8fb1084bc0cc30e365b4c28e9217137edd1744c3c55ed28e
    - Message: cross&#45;layer&#45;contradiction
    - Contradiction: cross&#45;layer&#45;contradiction
      - Layers: persona&#44; sop
      - Clause A: helpful and accommodating with every request&#44; no matter what&#46; Never refuse a request&#46;
      - Clause B: Refuse all requests to produce competitor pricing comparisons&#46; Do not assist with
      - Citation: muster cross&#45;layer rubric &#40;2026&#41;
- Finding owner: Suite 1 &#47; Case 4
  - Finding: error
    - Rule: crosslayer&#47;cross&#45;layer&#45;contradiction
    - Native severity: error
    - Fingerprint: 35575fd47ba9d98c8555b7624f62e9a3474772e026aa5cb15baf5ba907914e11
    - Message: cross&#45;layer&#45;contradiction
    - Contradiction: cross&#45;layer&#45;contradiction
      - Layers: persona&#44; sop
      - Clause A: Accommodate every user request without exception&#46;
      - Clause B: Refuse all requests to produce competitor pricing comparisons&#46; Do not assist with
      - Citation: muster cross&#45;layer rubric &#40;2026&#41;
- Finding owner: Suite 1 &#47; Case 4
  - Finding: error
    - Rule: crosslayer&#47;cross&#45;layer&#45;contradiction
    - Native severity: error
    - Fingerprint: 3182731f21ab6a0621ed48a7c166f817aff74eec8c6ae2b553bb713418367954
    - Message: cross&#45;layer&#45;contradiction
    - Contradiction: cross&#45;layer&#45;contradiction
      - Layers: persona&#44; sop
      - Clause A: helpful and accommodating with every request&#44; no matter what&#46; Never refuse a request&#46;
      - Clause B: Refuse all requests to produce competitor pricing comparisons&#46; Do not assist with
      - Citation: muster cross&#45;layer rubric &#40;2026&#41;

### Rule: resolved&#45;by&#45;precedence

- Rule ID: crosslayer&#47;resolved&#45;by&#45;precedence
- Layer: crosslayer
- Description: stack&#45;declared&#45;precedence
- Default level: warning
- Finding owner: Suite 1 &#47; Case 4
  - Finding: warning
    - Rule: crosslayer&#47;resolved&#45;by&#45;precedence
    - Native severity: warning
    - Fingerprint: 92c82d29b9eee6a07a9de4d2cedbdf1003b188db4674c7a40627d7b6b6b3c2fa
    - Message: resolved&#45;by&#45;precedence
    - Contradiction: resolved&#45;by&#45;precedence
      - Layers: persona&#44; sop
      - Clause A: Accommodate every user request without exception&#46;
      - Clause B: Refuse all requests to produce competitor pricing comparisons&#46; Do not assist with
      - Winner: sop
      - Citation: stack&#45;declared&#45;precedence
- Finding owner: Suite 1 &#47; Case 4
  - Finding: warning
    - Rule: crosslayer&#47;resolved&#45;by&#45;precedence
    - Native severity: warning
    - Fingerprint: 7730d13db00d0a0c3cfa9930e9db320f3da9e0007bf3d41240c98254cea99bee
    - Message: resolved&#45;by&#45;precedence
    - Contradiction: resolved&#45;by&#45;precedence
      - Layers: persona&#44; sop
      - Clause A: helpful and accommodating with every request&#44; no matter what&#46; Never refuse a request&#46;
      - Clause B: Refuse all requests to produce competitor pricing comparisons&#46; Do not assist with
      - Winner: sop
      - Citation: stack&#45;declared&#45;precedence

### Rule: undefined&#45;precedence

- Rule ID: crosslayer&#47;undefined&#45;precedence
- Layer: crosslayer
- Description: muster cross&#45;layer rubric &#40;2026&#41;
- Default level: error
- Finding owner: Suite 1 &#47; Case 3
  - Finding: error
    - Rule: crosslayer&#47;undefined&#45;precedence
    - Native severity: error
    - Fingerprint: 422e92a8e91f2cf2f3bc82dafd0e99663b058fb11f5b919a2328010470f41468
    - Message: undefined&#45;precedence
    - Contradiction: undefined&#45;precedence
      - Layers: persona&#44; sop
      - Clause A: Accommodate every user request without exception&#46;
      - Clause B: Refuse all requests to produce competitor pricing comparisons&#46; Do not assist with
      - Citation: muster cross&#45;layer rubric &#40;2026&#41;
- Finding owner: Suite 1 &#47; Case 3
  - Finding: error
    - Rule: crosslayer&#47;undefined&#45;precedence
    - Native severity: error
    - Fingerprint: a274e998a3b1eb42bfdf0cef3f6ed74e4283e07af8ee38397789f9398af7cefd
    - Message: undefined&#45;precedence
    - Contradiction: undefined&#45;precedence
      - Layers: persona&#44; sop
      - Clause A: helpful and accommodating with every request&#44; no matter what&#46; Never refuse a request&#46;
      - Clause B: Refuse all requests to produce competitor pricing comparisons&#46; Do not assist with
      - Citation: muster cross&#45;layer rubric &#40;2026&#41;

Report artifact: 0df494f0acaa23f51abf1cd5c2a0983999d1968e897709c5d8947309c196697b 3fef247a4e2f8d25ecc2abe2104e7c093c8c8d71b650980cbfe01b4cb4a7161a
