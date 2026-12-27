import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";

const plugin = await import(new URL("../../scripts/release-tarball-plugin.mjs", import.meta.url).href);
const sha = "a".repeat(40);
const version = "2.0.0";

function fixture(directory: string, version: string) {
  const pkg = join(directory, "package");
  mkdirSync(pkg);
  writeFileSync(join(pkg,"package.json"), JSON.stringify({
    name:"@ocelle/muster", version, bin:{muster:"dist/cli/index.js"}, publishConfig:{access:"public"},
  }));
  const path = join(directory,"candidate.tgz");
  execFileSync("tar",["-czf",path,"-C",directory,"package/package.json"]);
  const integrity = "sha512-"+createHash("sha512").update(readFileSync(path)).digest("base64");
  return {path,integrity,version,source:sha,action:"bootstrap"};
}

it("admits a real package file and refuses substituted digest, identity, and a symlink", () => {
  const directory = mkdtempSync(join(tmpdir(),"release-tarball-test-"));
  try {
    const candidate = fixture(directory,version);
    expect(plugin.verifyCandidateTarball(candidate.path,candidate)).toBe(candidate.path);
    expect(()=>plugin.verifyCandidateTarball(candidate.path,{...candidate,version:"2.0.1"})).toThrow(/identity/i);
    expect(()=>plugin.verifyCandidateTarball(candidate.path,{...candidate,integrity:"sha512-"+Buffer.alloc(64).toString("base64")})).toThrow(/integrity/i);
    const renamed = join(directory,"renamed.tgz");
    copyFileSync(candidate.path,renamed);
    expect(()=>plugin.verifyCandidateTarball(renamed,candidate)).toThrow(/candidate input/);
    const aliasRoot = join(directory,"alias");
    mkdirSync(aliasRoot);
    const alias = join(aliasRoot,"candidate.tgz");
    symlinkSync(candidate.path,alias);
    expect(()=>plugin.verifyCandidateTarball(alias,candidate)).toThrow(/regular/);
    const hardlink = join(directory,"second-link.tgz");
    linkSync(candidate.path,hardlink);
    expect(()=>plugin.verifyCandidateTarball(candidate.path,candidate)).toThrow(/regular/);
  } finally { rmSync(directory,{recursive:true,force:true}); }
});

it("checks release identity before tag and sends only the admitted file to the npm runner", () => {
  const directory = mkdtempSync(join(tmpdir(),"release-tarball-test-"));
  try {
    const candidate = fixture(directory,version);
    const context = {cwd:directory,nextRelease:{version,gitHead:sha,channel:null},
      env:{NPM_TOKEN:"injected-test-token",NPM_CONFIG_PROVENANCE:"true"}};
    const npm = vi.fn((_exe: string,args: string[],options: {cwd:string;env:NodeJS.ProcessEnv})=>{
      expect(args.slice(1,3)).toEqual(["publish",candidate.path]);
      expect(args).toContain("--provenance");
      expect(options.cwd).not.toBe(directory);
      expect(readFileSync(args[args.indexOf("--userconfig")+1]!,"utf8")).toContain("${NPM_TOKEN}");
      expect(options.env.NPM_TOKEN).toBe("injected-test-token");
    });
    expect(()=>plugin.verifyRelease({candidate},{...context,nextRelease:{...context.nextRelease,gitHead:"b".repeat(40)}})).toThrow();
    plugin.verifyRelease({candidate},context);
    expect(plugin.publishTarball({candidate},context,npm)).toMatchObject({name:"npm package (@ocelle/muster)"});
    expect(npm).toHaveBeenCalledOnce();
    writeFileSync(candidate.path,"substitution");
    expect(()=>plugin.publishTarball({candidate},context,npm)).toThrow(/integrity/i);
    expect(npm).toHaveBeenCalledOnce();
  } finally { rmSync(directory,{recursive:true,force:true}); }
});

it("keeps the existing release lifecycle and lets pinned npm obtain OIDC authentication", () => {
  const releaserc = JSON.parse(readFileSync(new URL("../../.releaserc.json",import.meta.url),"utf8"));
  expect(releaserc.plugins.map((entry: string | [string, unknown])=>Array.isArray(entry) ? entry[0] : entry)).toEqual([
    "@semantic-release/commit-analyzer", "@semantic-release/release-notes-generator",
    "./scripts/release-tarball-plugin.mjs", "@semantic-release/github",
  ]);
  const directory = mkdtempSync(join(tmpdir(),"release-tarball-test-"));
  try {
    const candidate = {...fixture(directory,version),action:"oidc"};
    const context = {cwd:directory,nextRelease:{version,gitHead:sha,channel:null},
      env:{NPM_CONFIG_PROVENANCE:"true",ACTIONS_ID_TOKEN_REQUEST_URL:"provider-context-from-runner"}};
    const npm = vi.fn((_exe: string,args: string[],options: {env:NodeJS.ProcessEnv})=>{
      expect(args[0]).toContain("npm@11.17.0");
      expect(args.slice(1,3)).toEqual(["publish",candidate.path]);
      expect(readFileSync(args[args.indexOf("--userconfig")+1]!,"utf8")).toBe("");
      expect(options.env).toBe(context.env);
    });
    plugin.publishTarball({candidate},context,npm);
    expect(npm).toHaveBeenCalledOnce();
    expect(()=>plugin.publishTarball({candidate},{...context,env:{...context.env,NPM_TOKEN:"wrong-mode"}},npm)).toThrow(/authentication mode/);
    expect(npm).toHaveBeenCalledOnce();
  } finally { rmSync(directory,{recursive:true,force:true}); }
});
