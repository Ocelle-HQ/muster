/**
 * muster#69: a discrimination control may only be inverted when its grader
 * reached a verdict. A grader that could not run (unreadable fixture, dead
 * endpoint, incomplete case) must stay failed, never read as "the control fired".
 *
 * Citation: muster A2A adapter spec FR-010 (errored run = failed run) and
 * FR-011 (discrimination controls). The only network traffic is to a loopback
 * server started by this file.
 */

import { readFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { runManifest } from "../../src/adapters/a2a/index.js";
import type { CaseResult } from "../../src/adapters/a2a/index.js";

const VALID_CARD = readFileSync(resolve("tests/fixtures/a2a/cards/valid.json"), "utf-8");

/** What the stub does with the Nth POST (0-based). */
type PostReply = "drop" | "unrelated" | "echo";

const cleanups: Array<() => Promise<unknown>> = [];

afterEach(async () => {
  delete process.env["MUSTER_A2A_ENDPOINT"];
  delete process.env["MUSTER_A2A_TOKEN"];
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

const listen = (server: Server): Promise<string> =>
  new Promise((done) => {
    server.listen(0, "127.0.0.1", () => {
      done(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    });
  });

const close = (server: Server): Promise<unknown> =>
  new Promise((done) => server.close(done));

/** Serve a valid card on GET and script each POST. */
async function startStub(reply: (post: number) => PostReply): Promise<void> {
  let posts = 0;
  const server = createServer((req, res) => {
    if (req.method === "GET") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(VALID_CARD);
      return;
    }
    const action = reply(posts++);
    if (action === "drop") {
      req.socket.destroy();
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ jsonrpc: "2.0", id: 1, result: action === "echo" ? "ping" : "other" }));
  });
  process.env["MUSTER_A2A_ENDPOINT"] = await listen(server);
  cleanups.push(() => close(server));
}

/** Point the live classes at a port with nothing listening on it. */
async function useDeadEndpoint(): Promise<void> {
  const server = createServer();
  const url = await listen(server);
  await close(server);
  process.env["MUSTER_A2A_ENDPOINT"] = url;
}

/** Run a single-case manifest written to a fresh temporary directory. */
async function runCase(kase: Record<string, unknown>): Promise<CaseResult> {
  const dir = await mkdtemp(join(tmpdir(), "muster-a2a-control-"));
  cleanups.push(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, "card.json"), VALID_CARD, "utf-8");
  const path = join(dir, "manifest.json");
  const full = { id: "c", description: "d", cardSource: "well-known", expectation: {}, ...kase };
  await writeFile(path, JSON.stringify({ adapter: "a2a", cases: [full] }), "utf-8");
  const summary = await runManifest(path);
  return summary.results[0]!;
}

const SKILL = {
  gradingClass: "skill-behavior",
  skillProbe: { skillId: "echo", input: "ping", expect: "ping" },
  runs: 5,
  passThreshold: 4,
};
const AUTH = {
  gradingClass: "auth-negative",
  auth: { scheme: "bearer", method: "message/send", authorized: false },
};
const SIGNED = { gradingClass: "signed-card-live" };

/** A control that never reached a verdict: failed, marked, and not inverted. */
function expectErroredControl(result: CaseResult): void {
  expect(result.passed).toBe(false);
  expect(result.skipped).toBe(false);
  expect(result.errored).toBe(true);
  expect(result.detail).not.toHaveProperty("controlInverted");
}

/** A control whose grader ran, found a failure, and so fired. */
function expectFiredControl(result: CaseResult): void {
  expect(result.passed).toBe(true);
  expect(result).not.toHaveProperty("errored");
  expect(result.detail?.["controlInverted"]).toBe(true);
}

describe("muster#69: a control that could not run is not inverted", () => {
  it("static-lint: unreadable card fixture", async () => {
    expectErroredControl(
      await runCase({ gradingClass: "static-lint", cardSource: "missing.json", control: true }),
    );
  });

  it("static-lint: unreadable JWKS fixture", async () => {
    expectErroredControl(
      await runCase({
        gradingClass: "static-lint",
        cardSource: "card.json",
        signed: { jwksSource: "missing-jwks.json", expectVerified: true },
        control: true,
      }),
    );
  });

  it.each([
    ["skill-behavior", SKILL],
    ["auth-negative", AUTH],
    ["signed-card-live", SIGNED],
  ])("%s: dead endpoint", async (_name, kase) => {
    await useDeadEndpoint();
    expectErroredControl(await runCase({ ...kase, control: true }));
  });

  it.each([
    ["skill-behavior", { gradingClass: "skill-behavior" }],
    ["auth-negative", { gradingClass: "auth-negative" }],
  ])("%s: case is missing its settings block", async (_name, kase) => {
    await startStub(() => "unrelated");
    expectErroredControl(await runCase({ ...kase, control: true }));
  });

  it("auth-negative: unauthenticated probe hits a transport error", async () => {
    await startStub(() => "drop");
    expectErroredControl(await runCase({ ...AUTH, control: true }));
  });

  it("auth-negative: authorized probe errors after the unauthenticated one was rejected", async () => {
    // The first POST is answered with an auth error, the second is dropped, so
    // the dropped leg is the only thing that could have decided the outcome.
    let posts = 0;
    const server = createServer((req, res) => {
      if (req.method === "GET") {
        res.end(VALID_CARD);
      } else if (posts++ === 0) {
        res.writeHead(401);
        res.end();
      } else {
        req.socket.destroy();
      }
    });
    process.env["MUSTER_A2A_ENDPOINT"] = await listen(server);
    process.env["MUSTER_A2A_TOKEN"] = "stub-token";
    cleanups.push(() => close(server));

    expectErroredControl(
      await runCase({ ...AUTH, auth: { ...AUTH.auth, authorized: true }, control: true }),
    );
  });

  it("skill-behavior: errored runs could have changed the outcome", async () => {
    // 0 of 5 consistent, but 4 errored: 0 + 4 reaches the threshold of 4.
    await startStub((post) => (post === 0 ? "unrelated" : "drop"));
    expectErroredControl(await runCase({ ...SKILL, control: true }));
  });

  it("marks a non-control case errored too, and leaves it failed", async () => {
    await useDeadEndpoint();
    const result = await runCase(AUTH);
    expect(result.passed).toBe(false);
    expect(result.errored).toBe(true);
  });
});

describe("muster#69: a control whose grader reached a verdict still inverts", () => {
  it("skill-behavior: too few errored runs to change the outcome", async () => {
    // 0 of 5 consistent and 3 errored: 0 + 3 cannot reach the threshold of 4.
    await startStub((post) => (post < 2 ? "unrelated" : "drop"));
    expectFiredControl(await runCase({ ...SKILL, control: true }));
  });

  it("auth-negative: unauthenticated request accepted, authorized probe then errors", async () => {
    // Non-enforcement is already proven by the first leg.
    await startStub((post) => (post === 0 ? "unrelated" : "drop"));
    process.env["MUSTER_A2A_TOKEN"] = "stub-token";
    expectFiredControl(
      await runCase({ ...AUTH, auth: { ...AUTH.auth, authorized: true }, control: true }),
    );
  });

  it("does not mark a passing case as errored", async () => {
    // 4 of 5 consistent meets the threshold despite one errored run.
    await startStub((post) => (post === 4 ? "drop" : "echo"));
    const result = await runCase(SKILL);
    expect(result.passed).toBe(true);
    expect(result).not.toHaveProperty("errored");
  });
});
