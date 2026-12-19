import { AsyncLocalStorage } from "node:async_hooks";
import { Then } from "@cucumber/cucumber";

const assertions = new AsyncLocalStorage();

export function withCandidateAssertions(checks, run) {
  return assertions.run(checks, run);
}

function check(id) {
  return async () => {
    const assertion = assertions.getStore()?.[id];
    if (!assertion) throw new Error("Missing packaged candidate assertion");
    await assertion();
  };
}

Then("the packaged front desk passes strict persona checking", check("valid_persona"));
Then("the packaged missing-voice persona fails strict persona checking", check("invalid_persona"));
Then("every packaged CTS case runs and passes", check("cts_suite"));
Then("the installed candidate produces one coherent verbosity grade", check("graded_behavior"));
