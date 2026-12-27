Feature: Smoke checks on the installed release candidate

  @valid_persona
  Scenario: Accept the packaged front-desk persona
    Then the packaged front desk passes strict persona checking

  @invalid_persona
  Scenario: Reject the packaged persona with missing voice
    Then the packaged missing-voice persona fails strict persona checking

  @cts_suite
  Scenario: Run the packaged CTS manifest
    Then every packaged CTS case runs and passes

  @graded_behavior
  Scenario: Measure one bounded verbosity trial
    Then the installed candidate produces one coherent verbosity grade
