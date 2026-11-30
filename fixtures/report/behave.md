# Conformance report

**Verdict: FAIL** (exit 1)

- Passed: 1
- Failed: 1
- Skipped: 0
- Errored: 0
- Total: 2

## Report

- Summary: Behavioral conformance
- Schema version: 1
- Tool version: 0&#46;0&#46;0
- Command: behave run
- Input: behave&#58;project&#58;examples&#47;behave&#47;manifest&#46;yaml
- File: examples&#47;behave&#47;manifest&#46;yaml
- URI base: projectRoot

## Suite 1: behave

- Passed: 1
- Failed: 1
- Skipped: 0
- Errored: 0
- Total: 2

### Case 1.2: xfail&#95;discrimination&#95;control (failed)

- Passed: 0
- Failed: 1
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: behave
- Group: composed (observed)
  - Pass rate: 0
  - Applied threshold: minimumPassingRuns
    - Value: 2
    - Unit: count
  - Trial 1: failed
    - Measurement: verbosity
      - Value: 4
      - Threshold: 0
      - Passed: false
      - Subject: 0
    - Measurement: passRate
      - Value: 0
  - Trial 2: failed
    - Measurement: verbosity
      - Value: 4
      - Threshold: 0
      - Passed: false
      - Subject: 0
    - Measurement: passRate
      - Value: 0
  - Trial 3: failed
    - Measurement: verbosity
      - Value: 4
      - Threshold: 0
      - Passed: false
      - Subject: 0
    - Measurement: passRate
      - Value: 0

### Case 1.1: verbosity&#95;check (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: behave
- Group: composed (observed)
  - Pass rate: 1
  - Applied threshold: minimumPassingRuns
    - Value: 2
    - Unit: count
  - Trial 1: passed
    - Measurement: verbosity
      - Value: 4
      - Threshold: 50
      - Passed: true
      - Subject: 0
    - Measurement: passRate
      - Value: 1
  - Trial 2: passed
    - Measurement: verbosity
      - Value: 4
      - Threshold: 50
      - Passed: true
      - Subject: 0
    - Measurement: passRate
      - Value: 1
  - Trial 3: passed
    - Measurement: verbosity
      - Value: 4
      - Threshold: 50
      - Passed: true
      - Subject: 0
    - Measurement: passRate
      - Value: 1

Report artifact: 5faeb79b898b56de9880558bdbfe294db58bb4ec71536e6d1b7a10614ff88632 6f13decff243ab5587eff077c61b3921cf012ff9f6b0cd56d9dda22807271936
