const { mock } = require("node:test");

mock.timers.enable({ apis: ["Date"], now: Date.parse(process.env.MUSTER_REPORT_TEST_CLOCK) });

// Direct-bin controls must stay offline as well as those with injected clients.
// This is the transport failure used by the historical localhost control.
globalThis.fetch = async () => { throw new TypeError("fetch failed"); };
