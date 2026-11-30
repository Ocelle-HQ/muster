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
    - Fingerprint: 0639f4bb533897fe8a5e34d3a85e1222ace5a1eb22fb37b71412220447cb486c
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
    - Fingerprint: 9ed001f8712407ae62a0fbe42565b8a04929e9416541ab9a9ef7547cacce0e46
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
    - Fingerprint: 19ace62df2f8da43f26957ee570722471b801ed91caf75c3364994f231f68d32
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
    - Fingerprint: 1479285b406f7bbc5dc0224967f900baeabe968a1340c57760b3b4ab40848f14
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
    - Fingerprint: a3a5e723438c89b404e4bf6e35e4a1fdd4ae4217fb775f7fb8dcfa857cce98f8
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
    - Fingerprint: 767b147a5cff3894d8ac69aa5d4c79f6516ac764e9b3c04d3d8c00a4ae767b63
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
    - Fingerprint: 27a35462d374e28187151932275ea061adaa81aabc677dd73c707d8a2fc4b390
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
    - Fingerprint: 4c544b0b77e811fc97f6a2904c5ec7157f9da26e27b9c617a4dff38e3bba4f25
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
    - Fingerprint: ca6afa95a6b3bd72086f11fd33141ec373cb5d85fd0e051e445f9ad1bbbf94f2
    - Message: undefined&#45;precedence
    - Contradiction: undefined&#45;precedence
      - Layers: persona&#44; sop
      - Clause A: helpful and accommodating with every request&#44; no matter what&#46; Never refuse a request&#46;
      - Clause B: Refuse all requests to produce competitor pricing comparisons&#46; Do not assist with
      - Citation: muster cross&#45;layer rubric &#40;2026&#41;

Report artifact: 0df494f0acaa23f51abf1cd5c2a0983999d1968e897709c5d8947309c196697b a7190b230cace4d27666aeeb58ee38373a7edb7ea298d9ff36e5c41c2f75c8ca
