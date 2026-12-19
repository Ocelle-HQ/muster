// Loaded only in the behavioral smoke child. No prompt, response or key is recorded.
import { writeFileSync } from "node:fs";

export function guardedFetch(native, mode, endpoint, model, key, observe) {
  let count = 0;
  return async (input, init) => {
    count++;
    // A repeated or foreign attempt invalidates even a prior completed request.
    observe("attempted");
    if (count !== 1 || String(input) !== endpoint || init?.method !== "POST") {
      throw new Error("Smoke request outside approved scope");
    }
    if (new Headers(init.headers).get("authorization") !== "Bearer "+key || JSON.parse(init.body).model !== model) {
      throw new Error("Smoke request settings mismatch");
    }
    let response;
    if (mode === "controlled") {
      response = await native(input, {...init, redirect:"error"});
    } else {
      if (endpoint !== "https://smoke.invalid/v1/chat/completions" || !["short","long"].includes(mode)) {
        throw new Error("Simulated transport unavailable");
      }
      const content = mode === "short" ? "Nine to five." : "opening ".repeat(100);
      response = Response.json({choices:[{message:{role:"assistant",content}}]});
    }
    if (response.ok) observe("received");
    return response;
  };
}

if (process.env.SMOKE_OBSERVATION) {
  globalThis.fetch = guardedFetch(globalThis.fetch, process.env.SMOKE_TRANSPORT, process.env.SMOKE_CHAT_URL,
    process.env.SMOKE_EXPECTED_MODEL, process.env.MUSTER_API_KEY, state => writeFileSync(process.env.SMOKE_OBSERVATION,state,{mode:0o600}));
}
