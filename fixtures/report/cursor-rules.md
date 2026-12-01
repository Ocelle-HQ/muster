# Conformance report

**Verdict: FAIL** (exit 1)

- Passed: 2
- Failed: 2
- Skipped: 0
- Errored: 0
- Total: 4

## Report

- Summary: Cursor project rules check
- Schema version: 1
- Tool version: 0&#46;0&#46;0
- Command: cursor&#45;rules check
- Input: cursor&#45;rules&#58;project&#58;examples&#47;cursor&#45;rules&#47;rules
- Rubric: docs&#47;rubric&#47;cursor&#45;rules&#46;md
- File: examples&#47;cursor&#45;rules&#47;rules
- URI base: projectRoot

## Suite 1: cursor&#45;rules

- Passed: 2
- Failed: 2
- Skipped: 0
- Errored: 0
- Total: 4

### Case 1.2: ignored&#46;md (failed)

- Passed: 0
- Failed: 1
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: cursor&#45;rules
- File: examples&#47;cursor&#45;rules&#47;rules&#47;ignored&#46;md
- URI base: projectRoot
- Measurement: ruleType
  - Value: ignored

### Case 1.4: nested&#47;bad&#45;globs&#46;mdc (failed)

- Passed: 0
- Failed: 1
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: cursor&#45;rules
- File: examples&#47;cursor&#45;rules&#47;rules&#47;nested&#47;bad&#45;globs&#46;mdc
- URI base: projectRoot
- Measurement: ruleType
  - Value: indeterminate

### Case 1.1: always&#46;mdc (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: cursor&#45;rules
- File: examples&#47;cursor&#45;rules&#47;rules&#47;always&#46;mdc
- URI base: projectRoot
- Measurement: ruleType
  - Value: always

### Case 1.3: manual&#46;mdc (passed)

- Passed: 1
- Failed: 0
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: cursor&#45;rules
- File: examples&#47;cursor&#45;rules&#47;rules&#47;manual&#46;mdc
- URI base: projectRoot
- Measurement: ruleType
  - Value: manual

## Rules and findings

### Rule: globs

- Rule ID: cursor&#45;rules&#47;globs
- Layer: cursor&#45;rules
- Description: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;cursor&#45;rules&#46;md&#35;globs
- Default level: error
- Help: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;cursor&#45;rules&#46;md&#35;globs
- Finding owner: Suite 1 &#47; Case 4
  - Finding: error
    - Rule: cursor&#45;rules&#47;globs
    - Native severity: error
    - Fingerprint: ae69b4f3b67e4b7de98b46c951499ea79545019e5ee19addfbb7a5ec1b50a7b8
    - Message: Expected a comma&#45;separated glob string with a nonempty pattern in every list position&#46;
    - File: examples&#47;cursor&#45;rules&#47;rules&#47;nested&#47;bad&#45;globs&#46;mdc
    - URI base: projectRoot
    - Logical path: globs

### Rule: ignored&#45;extension

- Rule ID: cursor&#45;rules&#47;ignored&#45;extension
- Layer: cursor&#45;rules
- Description: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;cursor&#45;rules&#46;md&#35;ignored&#45;extension
- Default level: error
- Help: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;cursor&#45;rules&#46;md&#35;ignored&#45;extension
- Finding owner: Suite 1 &#47; Case 2
  - Finding: error
    - Rule: cursor&#45;rules&#47;ignored&#45;extension
    - Native severity: error
    - Fingerprint: 77fb10e90ecfe69953bce9688af63577076e4778b5753d002c6cbb2e8cefe18b
    - Message: A plain &#46;md file in the project rules directory is ignored in the Agents Window&#46; Use &#46;mdc for a project rule&#46;
    - File: examples&#47;cursor&#45;rules&#47;rules&#47;ignored&#46;md
    - URI base: projectRoot

### Rule: manual&#45;only

- Rule ID: cursor&#45;rules&#47;manual&#45;only
- Layer: cursor&#45;rules
- Description: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;cursor&#45;rules&#46;md&#35;manual&#45;only
- Default level: warning
- Help: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;cursor&#45;rules&#46;md&#35;manual&#45;only
- Finding owner: Suite 1 &#47; Case 3
  - Finding: warning
    - Rule: cursor&#45;rules&#47;manual&#45;only
    - Native severity: warning
    - Fingerprint: 42ee96125ee0fc96cebd6221630f0b2e35b452e97ed1e8f9731b51f2c1c51633
    - Message: This rule is manual&#45;only&#46; Mention it by name to apply it&#46;
    - File: examples&#47;cursor&#45;rules&#47;rules&#47;manual&#46;mdc
    - URI base: projectRoot

Report artifact: e680298492f3e8683612be9d8b8c78f605d33981ca7b59d80dbfd199a162e7cc d484a7cad937b14dcab64b8e65c263840015c30b493c4c897fcb4a462f8a0a26
