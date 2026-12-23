// The normal semantic-release npm plugin publishes a directory. This plugin
// reuses its authentication preflight and publishes the smoke-tested file.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, isAbsolute, join } from "node:path";
import { verifyConditions as verifyNpmConditions } from "@semantic-release/npm";

const name = "@ocelle/muster";
const registry = "https://registry.npmjs.org";
const npm = "node_modules/.pnpm/npm@11.17.0/node_modules/npm/bin/npm-cli.js";
const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const sri = /^sha512-[A-Za-z0-9+/]{86}==$/;

function requireState(condition, message) {
  if (!condition) throw new Error(message);
}

export function verifyCandidateTarball(path, {version, integrity}) {
  requireState(typeof path === "string" && isAbsolute(path) && basename(path) === "candidate.tgz" &&
    stableVersion.test(version) && sri.test(integrity), "Missing exact release candidate input");
  const file = lstatSync(path, {throwIfNoEntry:false});
  requireState(file?.isFile() && file.nlink === 1 && file.size > 0 && file.size <= 64 * 1024 * 1024 && realpathSync(path) === path,
    "Expected a regular release candidate tarball");
  const bytes = readFileSync(path);
  const observed = "sha512-"+createHash("sha512").update(bytes).digest("base64");
  requireState(observed === integrity, "Release candidate tarball integrity mismatch");
  let manifest;
  try {
    manifest = JSON.parse(execFileSync("tar", ["-xOzf", "-", "package/package.json"], {
      input:bytes, encoding:"utf8", maxBuffer:128 * 1024, timeout:10_000, stdio:["pipe","pipe","pipe"],
    }));
  } catch {
    throw new Error("Cannot read the candidate package manifest");
  }
  requireState(manifest?.name === name && manifest.version === version && manifest.private !== true &&
    manifest.bin?.muster === "dist/cli/index.js" && manifest.publishConfig?.access === "public" &&
    Object.keys(manifest.publishConfig).every(key => key === "access" ||
      (key === "registry" && manifest.publishConfig.registry === registry)), "Candidate package identity mismatch");
  return path;
}

export async function verifyConditions({candidate}, context) {
  requireState(candidate, "Missing admitted release candidate");
  verifyCandidateTarball(candidate.path, candidate);
  await verifyNpmConditions({npmPublish:true}, context);
}

export function verifyRelease({candidate}, {nextRelease}) {
  requireState(candidate && /^[a-f0-9]{40}$/.test(candidate.source) &&
    nextRelease.gitHead === candidate.source && nextRelease.version === candidate.version &&
    nextRelease.channel == null, "Semantic-release candidate identity changed");
  verifyCandidateTarball(candidate.path, candidate);
}

export function publishTarball(config, context, run = execFileSync) {
  verifyRelease(config, context);
  const {candidate} = config;
  const {cwd,env} = context;
  const bootstrap = candidate.action === "bootstrap";
  requireState((bootstrap && Boolean(env.NPM_TOKEN) || candidate.action === "oidc" && !env.NPM_TOKEN) &&
    env.NPM_CONFIG_PROVENANCE === "true", "Unexpected release authentication mode");

  const isolated = mkdtempSync(join(tmpdir(),"muster-npm-publish-"));
  try {
    const userconfig = join(isolated,"npmrc");
    const globalconfig = join(isolated,"global-npmrc");
    writeFileSync(userconfig,bootstrap ? "//registry.npmjs.org/:_authToken=${NPM_TOKEN}\n" : "", {mode:0o600});
    writeFileSync(globalconfig,"",{mode:0o600});
    try {
      run(process.execPath,[join(cwd,npm),"publish",candidate.path,"--registry",registry,"--tag","latest",
        "--access","public","--provenance","--ignore-scripts","--userconfig",userconfig,"--globalconfig",globalconfig],
      {cwd:isolated,env,timeout:120_000,stdio:["ignore","pipe","pipe"]});
    } catch {
      throw new Error("Failed to publish the admitted npm tarball");
    }
  } finally {
    rmSync(isolated,{recursive:true,force:true});
  }
  return {name:`npm package (${name})`,url:`https://www.npmjs.com/package/${name}/v/${candidate.version}`};
}

export function publish(config, context) {
  return publishTarball(config, context);
}
