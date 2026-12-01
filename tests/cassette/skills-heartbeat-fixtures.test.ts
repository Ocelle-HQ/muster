import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { parse } from "yaml";
import { afterAll, beforeAll, expect, it } from "vitest";
import { canonicalJson } from "../../src/core/canonical-json.js";
import type { CassetteCaseFile } from "../../src/core/cassette/index.js";

const layers = ["skills", "heartbeat"] as const;
type Layer = typeof layers[number];
const source = join("fixtures", "cassettes");
const manifestName = {skills:"manifest.yaml", heartbeat:"manifest.json"};
const affected = {skills:"weather-routing", heartbeat:"hb-quiet"};
const sibling = {skills:"forecast-routing", heartbeat:"hb-action"};
const exec = promisify(execFile);
const blockTransport = "data:text/javascript," + encodeURIComponent("globalThis.fetch = () => process.exit(93)");
let root: string;

function offlineEnv(): NodeJS.ProcessEnv {
  const env = {...process.env};
  for (const key of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY"]) delete env[key];
  return env;
}

async function cli(layer: Layer, args: string[], input = join(source, layer), json = true) {
  try {
    const {stdout, stderr} = await exec(process.execPath, [
      "--import", "tsx", "--import", blockTransport,
      "src/cli/index.ts", layer, "run", join(input, manifestName[layer]), ...(json ? ["--json"] : []), ...args,
    ], {env:offlineEnv()});
    return {stdout, stderr, exit:0};
  } catch (error) {
    if (!(error instanceof Error) || !("code" in error) || !("stdout" in error) || !("stderr" in error)) throw error;
    if (typeof error.stdout !== "string" || typeof error.stderr !== "string" || typeof error.code !== "number") throw error;
    return {stdout:error.stdout, stderr:error.stderr, exit:error.code};
  }
}

async function generate(destination: string) {
  await exec(process.execPath, ["--import", "tsx", "scripts/generate-skills-heartbeat-cassettes.mts", destination],
    {env:offlineEnv()});
}

async function tree(directory: string) {
  const files = (await readdir(directory)).sort();
  return Promise.all(files.map(async name => ({name, bytes:await readFile(join(directory, name), "utf8")})));
}

beforeAll(async () => { root = await mkdtemp(join(tmpdir(), "muster-skills-heartbeat-fixtures-")); });
afterAll(async () => { await rm(root,{recursive:true,force:true}); });

it("regenerates exact canonical recording trees in fresh destinations", async () => {
  const destinations = ["first", "second"].map(name => join(root, name));
  await Promise.all(destinations.map(generate));
  for (const layer of layers) {
    const checkedIn = await tree(join(source, layer, "recording"));
    for (const destination of destinations) expect(await tree(join(destination, layer, "recording"))).toEqual(checkedIn);
    for (const {bytes} of checkedIn) {
      expect(bytes).toBe(canonicalJson(JSON.parse(bytes)));
      expect(bytes).not.toMatch(/synthetic-cassette-regeneration|MUSTER_API_KEY|https?:\/\/127\.0\.0\.1/);
    }
    const index = checkedIn.find(item => item.name === "_suite-index.json");
    expect(JSON.parse(index!.bytes).recordedAt).toBe("2025-01-02T03:04:05.000Z");
  }
  await expect(generate(destinations[0])).rejects.toThrow("EEXIST");
}, 30_000);

it.each(layers)("%s real CLI replays offline and preserves sibling evidence after a middle miss", async layer => {
  const input = join(source, layer);
  const cassette = join(input, "recording");
  const flags = ["--cassette", cassette, "--replay"];
  const [clean, again, human, legacy] = await Promise.all([
    cli(layer, flags), cli(layer, flags), cli(layer, flags, input, false), cli(layer, []),
  ]);
  expect(clean).toEqual(again);
  expect(clean).toMatchObject({exit:0, stderr:""});
  expect(human.stdout).toContain("[replayed]");
  const good = JSON.parse(clean.stdout);
  const native = JSON.parse(legacy.stdout);
  expect(good).toMatchObject({replayed:true, skipped:0, failed:0});
  expect(native.replayed).toBeUndefined();
  expect(native.skipped).toBe(layer === "skills" ? 2 : 3);
  const staticResults = (results: {type?:string; gradingClass?:string}[]) =>
    results.filter(item => item.type === "static" || item.gradingClass === "static-lint" || item.gradingClass === "interval-config");
  expect(JSON.stringify(staticResults(good.results))).toBe(JSON.stringify(staticResults(native.results)));

  const damaged = join(root, layer + "-stale");
  await cp(cassette, damaged, {recursive:true, errorOnExist:true});
  const file = join(damaged, affected[layer] + ".json");
  const data = JSON.parse(await readFile(file, "utf8")) as CassetteCaseFile;
  const position = layer === "heartbeat" ? 1 : data.exchanges.findIndex(item =>
    item.request.messages[0].content === "Time zone: Rotterdam");
  const [missing] = data.exchanges.splice(position, 1);
  await writeFile(file, canonicalJson(data));
  const stale = await cli(layer, ["--cassette", damaged, "--replay"]);
  expect(stale).toMatchObject({exit:1, stderr:""});
  const result = JSON.parse(stale.stdout);
  expect(result).toMatchObject({replayed:true, failed:1, skipped:0});
  expect(result.results.find((item: {id:string}) => item.id === affected[layer])).toMatchObject({
    passed:false, skipped:false, stale:true,
    staleExchanges:[{requestHash:missing.requestHash, ordinal:missing.ordinal, kind:missing.kind}],
    ...(layer === "heartbeat" ? {detail:{runs:3, k:2, passCount:2}} : {nearMissAxis:{passed:true}}),
  });
  const locateSibling = (item: {id:string}) => item.id === sibling[layer];
  expect(JSON.stringify(result.results.find(locateSibling))).toBe(JSON.stringify(good.results.find(locateSibling)));
}, 30_000);

it.each(layers)("%s rejects empty, absent and malformed replay, with no static-only marker", async layer => {
  const basename = join(root, layer);
  const empty = basename + "-empty";
  const malformed = basename + "-malformed";
  const standalone = basename + "-static";
  await Promise.all([mkdir(empty), mkdir(malformed), cp(join(source,layer), standalone,{recursive:true})]);
  await writeFile(join(malformed, "_suite-index.json"), "{");
  const path = join(standalone, manifestName[layer]);
  const input = parse(await readFile(path, "utf8")) as {cases: {type?:string; gradingClass?:string}[]};
  const cases = input.cases.filter(item => item.type === "static" || item.gradingClass === "static-lint");
  await writeFile(path, JSON.stringify({cases}));
  const [absent, bare, wrong, plain, marked] = await Promise.all([
    cli(layer, ["--cassette", basename + "-absent", "--replay"]),
    cli(layer, ["--cassette", empty, "--replay"]),
    cli(layer, ["--cassette", malformed, "--replay"]),
    cli(layer, [], standalone, false),
    cli(layer, ["--cassette", empty, "--replay"], standalone, false),
  ]);
  for (const result of [absent,bare]) {
    expect(result).toMatchObject({exit:1, stderr:""});
    expect(JSON.parse(result.stdout)).toMatchObject({replayed:true, skipped:0, failed:layer === "skills" ? 2 : 3});
  }
  expect(wrong).toMatchObject({exit:2, stdout:""});
  expect(marked).toEqual(plain);
  expect(marked.stdout).not.toContain("[replayed]");
}, 30_000);
