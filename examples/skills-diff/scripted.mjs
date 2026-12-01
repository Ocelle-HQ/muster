// Deterministic observations for exact requests sent by the installed collector.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const local = path => fileURLToPath(new URL(path, import.meta.url));
const cli = local("../../dist/cli/index.js");
const reports = await mkdtemp(join(tmpdir(), "muster-skills-diff-"));
const run = promisify(execFile);
const env = { ...process.env };
for (const key of ["MUSTER_API_KEY", "OPENAI_API_KEY", "MUSTER_BASE_URL", "MUSTER_ENDPOINT", "MUSTER_MODEL"]) delete env[key];
const tracking = "track-order";
const returns = "manage-return";
const descriptions = {
  baseline: ["Locate a package or check an order.", "Help with returns and exchanges."],
  revision: ["Track an order travelling from the shop to the customer.", "Track a parcel sent back to the shop or start a return."],
};
const queries = {
  tuning: [
    ["outbound", "Where is the package you shipped me?", tracking],
    ["returned", "Where is the package I shipped back to you?", returns],
  ],
  "held-out": [
    ["delivery", "When will my purchase reach my door?", tracking],
    ["refund", "Has the shop received the shoes I mailed back?", returns],
    ["address", "Can you update my billing address?", "none"],
    ["unclear", "Can you help with a parcel?", "ambiguous"],
  ],
};
const replies = {
  tuning: {
    baseline: [[tracking, returns, returns], [returns, returns, tracking]],
    revision: [[tracking, tracking, returns], [returns, tracking, tracking]],
  },
  "held-out": {
    baseline: [[tracking, tracking, returns], [returns, returns, returns], ["none", "none", "none"], [tracking, returns, "none"]],
    revision: [[tracking, tracking, tracking], [returns, returns, returns], ["none", "none", "none"], [returns, tracking, "none"]],
  },
};

// Literal expectations independent of the reply script. Counts use offered order, then abstentions.
const expected = {
  tuning: {
    totals: [3, 3, 6],
    rows: {
      outbound: [1, 2, [1, 2, 0], [2, 1, 0]],
      returned: [2, 1, [1, 2, 0], [2, 1, 0]],
    },
  },
  "held-out": {
    totals: [8, 9, 9],
    rows: {
      delivery: [2, 3, [2, 1, 0], [3, 0, 0]],
      refund: [3, 3, [0, 3, 0], [0, 3, 0]],
      address: [3, 3, [0, 0, 3], [0, 0, 3]],
      unclear: [null, null, [1, 1, 1], [1, 1, 1]],
    },
  },
};

async function command(args, capture = false) {
  try {
    return (await run(process.execPath, [cli, "skills", ...args, "--json"], { env, timeout: 30000 })).stdout;
  } catch (error) {
    if (capture && error.code === 1 && !error.signal && !error.killed) return error.stdout;
    throw error;
  }
}

async function compare(split, baseline, revision) {
  const diff = JSON.parse(await command(["diff", baseline, revision, "--splits", local(split + "-splits.json")]));
  const oracle = expected[split];
  const summary = diff.summaries.find(s => s.split === split);
  const [before, after, slots] = oracle.totals;
  assert.deepEqual([summary.baseline.hits, summary.revision.hits, summary.baseline.scheduled, summary.revision.scheduled],
    [before, after, slots, slots]);
  assert.deepEqual(summary.ambiguousIds, split === "held-out" ? ["unclear"] : []);
  assert.deepEqual(diff.queries.map(q => q.id), Object.keys(oracle.rows).sort());
  for (const row of diff.queries) {
    const [a, b, aCounts, bCounts] = oracle.rows[row.id];
    assert.equal(row.split, split);
    assert.equal(row.eligible, true);
    assert.equal(row.hitDelta, a === null ? null : b - a);
    for (const [side, hits, counts] of [[row.baseline, a, aCounts], [row.revision, b, bCounts]]) {
      const [, text, label] = queries[split].find(([id]) => id === row.id);
      assert.deepEqual([side.text, side.expected, side.expectedHits, side.scheduled], [text, label, hits, 3]);
      assert.deepEqual(side.routeCounts, { candidates: [{ name: tracking, count: counts[0] }, { name: returns, count: counts[1] }], none: counts[2] });
    }
  }
  return { summary, rows: diff.queries };
}

function printSummary(phase, { baseline, revision }) {
  console.log(`${phase} expected hits: ${baseline.hits}/${baseline.scheduled} -> ${revision.hits}/${revision.scheduled}`);
}

function formatRoutes({ candidates, none }) {
  return [...candidates.map(({ name, count }) => `${name} ${count}`), `none ${none}`].join(", ");
}

let pending = [];
let fault;
let frozen = false;
const observed = [];
const server = createServer(async (req, res) => {
  try {
    assert.equal(req.method, "POST");
    assert.equal(req.url, "/v1/chat/completions");
    assert.equal(req.headers.authorization, undefined);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks));
    const { version, split, text, reply } = pending.shift();
    assert.deepEqual(body, {
      model: "scripted-example", tool_choice: "auto", messages: [{ role: "user", content: text }],
      tools: [tracking, returns].map((name, i) => ({ type: "function", function: { name, description: descriptions[version][i] } })),
    });
    if (queries["held-out"].some(([, reserved]) => reserved === body.messages[0].content)) assert.equal(frozen, true);
    observed.push(split);
    const message = reply === "none" ? { role: "assistant", content: "Please contact support." }
      : { role: "assistant", tool_calls: [{ type: "function", function: { name: reply } }] };
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ choices: [{ message }] }));
  } catch (error) {
    fault ??= error;
    res.writeHead(400).end();
  }
});

async function capture(version, split) {
  assert.equal(frozen, split === "held-out");
  pending = queries[split].flatMap(([, text], i) => replies[split][version][i].map(reply => ({ split, version, text, reply })));
  const stdout = await command(["compare", local(version + "/" + split + ".yaml")], true);
  if (fault) throw fault;
  assert.equal(pending.length, 0);
  const report = JSON.parse(stdout);
  assert.equal(report.status, "completed");
  assert.deepEqual(report.queries.map(q => [q.id, q.text, q.expected]), queries[split]);
  const path = join(reports, version + "-" + split + ".json");
  await writeFile(path, stdout);
  return path;
}

try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  env.MUSTER_ENDPOINT = "http://127.0.0.1:" + server.address().port + "/v1";
  env.MUSTER_MODEL = "scripted-example";
  console.log("Saving four fresh reports in " + reports + " using predefined loopback replies.");
  const baseline = await capture("baseline", "tuning");
  const tuning = await compare("tuning", baseline, await capture("revision", "tuning"));
  printSummary("Fresh tuning", tuning.summary);
  for (const { baseline: before, revision: after, movement } of tuning.rows) {
    console.log(`  ${JSON.stringify(before.text)} (expected ${before.expected}): ${movement} ` +
      `${before.expectedHits}/${before.scheduled} -> ${after.expectedHits}/${after.scheduled}`);
    console.log(`    routes: ${formatRoutes(before.routeCounts)} -> ${formatRoutes(after.routeCounts)}`);
  }
  assert.deepEqual(observed, Array(12).fill("tuning"));
  frozen = true;
  console.log("Revision frozen after 12 tuning requests.");
  const held = await capture("baseline", "held-out");
  const heldOut = await compare("held-out", held, await capture("revision", "held-out"));
  printSummary("Fresh held-out", heldOut.summary);
  assert.deepEqual(observed.slice(12), Array(24).fill("held-out"));
  const replay = await compare("tuning", local("saved/baseline-tuning.json"), local("saved/revision-tuning.json"));
  printSummary("Saved tuning replay", replay.summary);
  assert.equal(observed.length, 36);
} finally {
  server.closeAllConnections();
  server.close();
}
