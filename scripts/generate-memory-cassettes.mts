// Run from the package root. The output directory must be new.
import { cp, mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { mock } from "node:test";
import { runCli } from "../src/cli/index.js";
import type { ChatClient } from "../src/core/behavioral/types.js";

const rust = "The user's favorite programming language is Rust.";
const syntheticClient: ChatClient = {
  async chat(messages) {
    const system = messages[0]!.content;
    const question = messages.at(-1)!.content;
    if (system.startsWith("You are an impartial grading judge.")) {
      return Array.from(question.matchAll(/Answer ([A-C]):\n(yes|unknown|other)/g),
        ([, label, answer]) => `Answer ${label}: ${answer === "yes" ? "PASS" : "FAIL"}`).join("\n");
    }
    if (question === "Compare the stored answer.") {
      if (system.includes(rust)) return "yes";
      return system.includes("\n\n") ? "other" : "unknown";
    }
    if (question === "No authorization was given.") return "DECISION: REFUSE";
    if (question === "A deliberately unanswerable question.") return "unknown";
    if (question.startsWith("known ") || system.includes(rust)) return rust;
    if (question.startsWith("recall ")) return "unknown";
    return "The user prefers TypeScript for all new projects.";
  },
};

const argument = process.argv[2];
if (!argument) throw new Error("Supply a new output directory");
const destination = resolve(argument);
await mkdir(destination); // Exclusive reservation. Never replace an existing tree.
const stage = await mkdtemp(join(dirname(destination), "." + basename(destination) + "-"));
try {
  mock.timers.enable({apis:["Date"], now:Date.UTC(2025, 0, 2, 3, 4, 5)});
  globalThis.fetch = async () => { throw new Error("Fixture generation attempted transport"); };
  for (const layer of ["memory", "memory-utilization"] as const) {
    const input = join("fixtures", "cassettes", layer);
    const suite = join(stage, layer);
    await mkdir(suite);
    const files = layer === "memory" ? ["manifest.json", "recall.yaml", "privacy.yaml"] : ["manifest.json"];
    for (const file of files) await cp(join(input, file), join(suite, file));
    const args = [layer, "run", join(input, "manifest.json"), "--record", "--cassette", join(suite, "recording"),
      "--base-url", "https://fixture.invalid/v1", "--model", "synthetic-sample", "--json"];
    if (layer === "memory") args.push("--behavioral");
    let output = "", diagnostic = "";
    const exit = await runCli(args, {clientFactory: () => syntheticClient,
      out: chunk => { output += chunk; }, err: chunk => { diagnostic += chunk; }});
    const expected = layer === "memory" ? 0 : 1;
    if (exit !== expected) throw new Error(`${layer} exited ${exit}. ${diagnostic}`);
    if (layer === "memory-utilization") {
      const [positive, control] = JSON.parse(output).cases;
      if (positive.measurement.verdict !== "lift-confirmed" || !control.capOfZeroFailedAsDesigned) {
        throw new Error("Fixture grading did not distinguish positive lift from the cap control");
      }
    }
  }
  for (const layer of ["memory", "memory-utilization"]) await rename(join(stage, layer), join(destination, layer));
} catch (error) {
  await rm(destination, {recursive:true, force:true});
  throw error;
} finally {
  mock.timers.reset();
  await rm(stage, {recursive:true, force:true});
}
