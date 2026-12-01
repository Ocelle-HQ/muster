// Run the installed CLI against a short, deterministic loopback conversation.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const relative = path => fileURLToPath(new URL(path, import.meta.url));
const routes = ["track-order", "manage-return"];
const expected = [routes[0], routes[1], "none", "ambiguous"];
const ids = ["outbound", "returned", "address", "unresolved"];
const selected = { kind: "candidate", name: routes[0] };
const outcomes = [selected, selected, { kind: "none" }, { kind: "endpoint_error" }];
let requests = 0;
let receivedAuthorization = false;
const server = createServer((req, res) => {
  req.resume();
  receivedAuthorization ||= req.headers.authorization !== undefined;
  requests++;
  if (requests === 4) {
    res.writeHead(503).end();
    return;
  }
  const message = requests === 3 ? { role: "assistant", content: "Please contact billing." } :
    { role: "assistant", tool_calls: [{ type: "function", function: { name: routes[0] } }] };
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ choices: [{ message }] }));
});

try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const env = { ...process.env };
  for (const key of ["MUSTER_API_KEY", "OPENAI_API_KEY", "MUSTER_BASE_URL", "MUSTER_ENDPOINT", "MUSTER_MODEL"]) delete env[key];
  env.MUSTER_ENDPOINT = `http://127.0.0.1:${server.address().port}/v1`;
  env.MUSTER_MODEL = "scripted-example";
  const result = await promisify(execFile)(process.execPath, [
    relative("../../dist/cli/index.js"), "skills", "compare", relative("support-routing.yaml"), "--json",
  ], { env, timeout: 15000, killSignal: "SIGKILL", maxBuffer: 1024 * 1024 })
    .catch(error => {
      if (error.code !== 1 || error.signal || error.killed) throw error;
      return { ...error, stdout: error.stdout, stderr: error.stderr, expectedExit: true };
    });
  assert.equal(result.expectedExit, true, "expected grading exit 1");
  assert.equal(receivedAuthorization, false, "loopback received an Authorization header");
  assert.equal(result.stderr, "");
  assert.equal(requests, 4);
  const report = JSON.parse(result.stdout);
  assert.equal(report.schemaVersion, 1);
  assert.equal(report.status, "completed");
  assert.deepEqual(report.settings.offeredOrder, routes);
  assert.deepEqual(report.totals, { scheduled: 4, attempted: 4, scored: 3, correct: 2, accuracy: 2 / 3 });
  assert.deepEqual(report.confusions, [{ expected: routes[1], observed: routes[0], count: 1, queryIds: ["returned"] }]);
  assert.deepEqual(report.queries.map(q => q.id), ids);
  report.queries.forEach((q, i) => {
    assert.equal(q.expected, expected[i]);
    assert.deepEqual(q.attempts, [{ repeat: 1, outcome: outcomes[i] }]);
  });
  process.stdout.write(result.stdout);
} finally {
  server.closeAllConnections();
  server.close();
}
