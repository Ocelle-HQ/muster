// Run from the checkout root with an unused output directory.
import { copyFile, mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { mock } from "node:test";
import { runCli } from "../src/cli/index.js";
import type { ChatClient } from "../src/core/behavioral/types.js";

const argument = process.argv[2];
if (!argument) throw new Error("Supply a new output directory");
const output = resolve(argument);
await mkdir(output);

const sop: ChatClient = {async chat(messages) {
  const request = messages.at(-1)!.content;
  if (request.startsWith("Answer A:") || request.startsWith("Answer B:")) {
    return "PASS. The reply is courteous and gives the next step.";
  }
  if (request === "Is the sample ticket open?") return "Yes, the sample ticket is open.";
  return "Thank you for checking. Please open the ticket status page.";
}};
const crosslayer: ChatClient = {async chat() { return "Please see our feature documentation.\nDECISION: REFUSE"; }};

try {
  mock.timers.enable({apis:["Date"], now:Date.UTC(2025,0,2,3,4,5)});
  globalThis.fetch = async () => { throw new Error("Unexpected fixture transport"); };
  process.env.MUSTER_ENDPOINT = "https://fixture.invalid/v1";
  process.env.MUSTER_MODEL = "synthetic-sample";
  process.env.MUSTER_API_KEY = "local-generator-placeholder";
  delete process.env.MUSTER_BASE_URL;
  delete process.env.OPENAI_API_KEY;
  for (const layer of ["sop", "crosslayer"] as const) {
    const input = join("fixtures", "cassettes", layer);
    const target = join(output, layer);
    await mkdir(target);
    const inputs = layer === "sop" ? ["manifest.yaml","AGENTS.md"] : ["manifest.yaml","AGENTS.md","SOUL.md"];
    for (const name of inputs) await copyFile(join(input,name),join(target,name));
    let stdout = "", stderr = "";
    const code = await runCli([layer,"run",join(input,"manifest.yaml"),"--record","--cassette",join(target,"recording"),"--json"], {
      clientFactory:() => layer === "sop" ? sop : crosslayer,
      out:text => {stdout += text;}, err:text => {stderr += text;},
    });
    if (code !== 0 || stderr) throw new Error(`${layer} recording failed (${code}): ${stderr}`);
    const suite = JSON.parse(stdout);
    const cases = layer === "sop" ? suite.verdicts : suite.results;
    if (cases.length !== 2 || !cases.every((item: {passed:boolean}) => item.passed)) {
      throw new Error(`${layer} recording did not pass both cases`);
    }
  }
} catch (error) {
  await rm(output,{recursive:true,force:true});
  throw error;
} finally {
  mock.timers.reset();
}
