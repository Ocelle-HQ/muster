# Conformance report

**Verdict: FAIL** (exit 1)

- Passed: 0
- Failed: 1
- Skipped: 0
- Errored: 0
- Total: 1

## Report

- Summary: Claude subagent directory check
- Schema version: 1
- Tool version: 0&#46;0&#46;0
- Command: claude&#45;subagent check
- Input: claude&#45;subagent&#58;project&#58;examples&#47;claude&#45;subagent&#47;agents
- Rubric: docs&#47;rubric&#47;claude&#45;subagent&#46;md
- File: examples&#47;claude&#45;subagent&#47;agents
- URI base: projectRoot

## Suite 1: claude&#45;subagent

- Passed: 0
- Failed: 1
- Skipped: 0
- Errored: 0
- Total: 1

### Case 1.1: directory (failed)

- Passed: 0
- Failed: 1
- Skipped: 0
- Errored: 0
- Total: 1
- Evidence layer: claude&#45;subagent

## Rules and findings

### Rule: duplicate&#45;name

- Rule ID: claude&#45;subagent&#47;duplicate&#45;name
- Layer: claude&#45;subagent
- Description: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;claude&#45;subagent&#46;md&#35;duplicate&#45;name
- Default level: error
- Help: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;claude&#45;subagent&#46;md&#35;duplicate&#45;name
- Finding owner: Suite 1 &#47; Case 1
  - Finding: error
    - Rule: claude&#45;subagent&#47;duplicate&#45;name
    - Native severity: error
    - Fingerprint: b4dbe2365fa0b6ec62376d0eccfe4fa2f6cf576dfb2363910f66c30d81c97574
    - Message: Multiple files declare the same name&#58; first&#46;md&#44; second&#46;md&#46;
    - File: examples&#47;claude&#45;subagent&#47;agents&#47;first&#46;md
    - URI base: projectRoot
    - Logical path: name

### Rule: unknown&#45;field

- Rule ID: claude&#45;subagent&#47;unknown&#45;field
- Layer: claude&#45;subagent
- Description: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;claude&#45;subagent&#46;md&#35;unknown&#45;field
- Default level: warning
- Help: https&#58;&#47;&#47;github&#46;com&#47;Ocelle&#45;HQ&#47;muster&#47;blob&#47;main&#47;docs&#47;rubric&#47;claude&#45;subagent&#46;md&#35;unknown&#45;field
- Finding owner: Suite 1 &#47; Case 1
  - Finding: warning
    - Rule: claude&#45;subagent&#47;unknown&#45;field
    - Native severity: warning
    - Fingerprint: 087cb08b7befdd0f5ed618b3593ad005a44b5bdf6e414b9b03410b1330944725
    - Message: Unrecognized frontmatter field &#34;team&#34;&#46;
    - File: examples&#47;claude&#45;subagent&#47;agents&#47;second&#46;md
    - URI base: projectRoot
    - Logical path: team

Report artifact: ba2d852c4bc32d94d58149c83646f5e4ae94511c741ab64c3b7fab4e66dc9300 a7a6d12323d3c0cfee884516fbc81b78394202eb6c20ba30594e26aba4872786
