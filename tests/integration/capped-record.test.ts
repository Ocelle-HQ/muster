import { existsSync, readdirSync, readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { parse } from "yaml";
import { afterEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { MemoryCassette } from "../../src/cli/memory-cassette.js";
import { SkillHeartbeatCassette } from "../../src/cli/skill-heartbeat-cassette.js";
import { RequestBudget, RequestBudgetExceededError } from "../../src/core/behavioral/request-budget.js";

const fault = vi.hoisted(() => ({destination:""}));
vi.mock("node:fs", async importOriginal => {
  const fs = await importOriginal<typeof import("node:fs")>();
  return {...fs, renameSync:(from: string, to: string) => {
    if (to === fault.destination) {
      fault.destination = "";
      throw new Error("scripted recording publication failure");
    }
    fs.renameSync(from, to);
  }};
});

const endpoint = {baseUrl: "https://script.invalid/v1", model: "fixture", apiKeyEnv: "MUSTER_API_KEY"};
const roots: string[] = [];
function target() {
  const root = mkdtempSync(join(tmpdir(), "muster-record-budget-"));
  roots.push(root);
  return join(root, "cassette");
}
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, {recursive: true, force: true});
  fault.destination = "";
  vi.unstubAllEnvs();
});

it("shares the record allowance across memory sessions and charges zero for replay", async () => {
  const cassette = target();
  const manifest = cassette + ".json";
  writeFileSync(manifest, "{}");
  const input = {layer: "memory", manifest};
  const chat = vi.fn(async () => "reply");
  const source = () => ({client: {chat}, endpoint});
  const budget = new RequestBudget(2);
  const writer = new MemoryCassette({cassette, record: true, budget}, ["a","b"], input, source);
  await writer.start("a",1).client.chat([], {});
  await writer.start("b",1).client.chat([], {});
  expect(budget.used).toBe(2);
  writer.finish();
  const zero = new RequestBudget(0);
  const neverLive = vi.fn((): never => {throw new Error("unexpected live factory");});
  const reader = new MemoryCassette({cassette, replay: true, budget: zero}, ["a","b"], input, neverLive);
  await expect(reader.start("b",1).client.chat([], {})).resolves.toBe("reply");
  const fresh = new MemoryCassette({budget: zero}, ["a"], input, source);
  await expect(fresh.start("a",1).client.chat([], {})).rejects.toBeInstanceOf(RequestBudgetExceededError);
  expect(chat).toHaveBeenCalledTimes(2);
  expect(neverLive).not.toHaveBeenCalled();
  expect(zero.used).toBe(0);
});

it("counts tool recording and leaves valid and stale tool replay outside the allowance", async () => {
  const cassette = target();
  const runs = [{id:"case", runs:1}];
  const budget = new RequestBudget(1);
  const tools = vi.fn(async () => ({answer:"fixture"}));
  const live = () => ({chat: vi.fn(), chatWithTools: tools});
  const recorder = new SkillHeartbeatCassette({record:true,cassette,budget}, runs, "chatWithTools","suite",endpoint);
  await recorder.start("case",live).client.chatWithTools([], []);
  expect(budget.used).toBe(1);
  recorder.finish(() => {});
  const zero = new RequestBudget(0);
  const reader = new SkillHeartbeatCassette({replay:true,cassette,budget:zero}, runs,"chatWithTools","suite");
  const session = reader.start("case");
  await expect(session.client.chatWithTools([], [])).resolves.toEqual({answer:"fixture"});
  await expect(session.client.chatWithTools([], ["other"])).rejects.not.toBeInstanceOf(RequestBudgetExceededError);
  expect(session.stale).toHaveLength(1);
  expect(zero.used).toBe(0);
  expect(tools).toHaveBeenCalledTimes(1);
});

it("publishes only completed capped memory recordings and preserves a prior complete tape byte-for-byte", async () => {
  const cassette = target();
  const cmd = ["memory","run","fixtures/cassettes/memory/manifest.json","--behavioral","--record","--cassette",cassette];
  let response = "TypeScript";
  const chat = vi.fn(async () => response);
  const invoke = (limit: number, extra: string[] = []) => runCli([...cmd, "--max-requests", String(limit), ...extra], {
    clientFactory: () => ({chat}), out: () => {}, err: () => {},
  });
  // All three recall runs finish; the first privacy call is denied.
  expect(await invoke(3)).toBe(2);
  expect(chat).toHaveBeenCalledTimes(3);
  expect(existsSync(cassette)).toBe(false);
  await invoke(5);
  const inventory = () => Object.fromEntries(readdirSync(cassette).sort().map(
    name => [name, readFileSync(join(cassette, name))],
  ));
  const before = inventory();
  expect(Object.keys(before)).toEqual(["_suite-index.json","privacy-sample.json","recall-sample.json"]);
  response = "different candidate content";
  expect(await invoke(3, ["--force"])).toBe(2);
  expect(inventory()).toEqual(before);
  expect(chat).toHaveBeenCalledTimes(11);
});

it("commits or rolls back an entire capped behave recording and preserves uncapped tape layout", async () => {
  const cassette = target(), manifestPath = cassette + ".yaml";
  const manifest = parse(readFileSync("behave/voice-frontdesk.yaml", "utf8"));
  const prototype = manifest.cases[0];
  manifest.cases = Array.from({length:5}, (_,i) => ({...prototype, id:"case-"+i,
    soul:resolve("souls/voice-frontdesk/Soul.md"), turns:[prototype.turns[0]]}));
  writeFileSync(manifestPath, JSON.stringify(manifest));
  let response = "hello";
  const chat = vi.fn(async () => response);
  async function run(args:string[]) {
    let out = "", err = "";
    const code = await runCli(["behave","run",manifestPath,"--json","--runs","1","--cassette",cassette,...args], {
      clientFactory:()=>({chat}), out:s=>{out+=s;},err:s=>{err+=s;},
    });
    return {code,out,err};
  }
  const cap = (n:number, extra:string[] = []) => run(["--record","--max-requests",String(n),...extra]);
  const fresh = await cap(3);
  expect(fresh.code).toBe(2);
  expect(chat).toHaveBeenCalledTimes(3);
  const rows = JSON.parse(fresh.out);
  expect(rows.slice(0,3).map((c:{passed:boolean})=>c.passed)).toEqual([true,true,true]);
  expect(rows.slice(3)).toEqual(["case-3","case-4"].map(id=>({id,status:"errored",reason:"request-budget-exhausted"})));
  expect(existsSync(cassette)).toBe(false);
  expect((await run(["--record"])).code).toBe(0);
  writeFileSync(join(cassette,"unrelated.txt"),"retain fixture");
  const inventory = () => Object.fromEntries(readdirSync(cassette).sort().map(
    name=>[name,readFileSync(join(cassette,name))],
  ));
  const previous = inventory();
  response = "changed reply";
  expect((await cap(3, ["--force"])).code).toBe(2);
  expect(inventory()).toEqual(previous);
  fault.destination = join(cassette,"case-2.json");
  expect((await cap(5, ["--force"])).code).toBe(2);
  expect(fault.destination).toBe("");
  expect(inventory()).toEqual(previous);
  expect((await cap(5, ["--force"])).code).toBe(0);
  expect(inventory()["case-0.json"]).not.toEqual(previous["case-0.json"]);
  const before = chat.mock.calls.length;
  expect((await run(["--replay","--max-requests","0"])).code).toBe(0);
  expect(chat.mock.calls.length).toBe(before);
});
