import { mkdtemp, mkdir, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { loadRepoConfig, parseRepoConfig } from "../../src/cli/repo-config.js";

const base = "version: 1\nlayers: {cts: cts.yml}\n";
it("validates the portable schema and scoped native policy/model options",()=>{
  expect(parseRepoConfig(base)).toEqual({version:1,layers:{cts:"cts.yml"}});
  expect(parseRepoConfig(base+"endpoint: {baseUrlEnv: MUSTER_ENDPOINT}\nmodel: small\nmaxRequests: 0\npolicies: {cts: {waivers: waivers.yml}}")).toMatchObject({model:"small",maxRequests:0});
  expect(parseRepoConfig("version: 1\nlayers: {}").layers).toEqual({});
});
it.each([
  ["version: 2\nlayers: {}","version"], [base+"wrong: 2","wrong"], [base+"endpoint: {baseUrl: http://example.invalid}","baseUrl"],
  [base+"endpoint: {baseUrlEnv: NOT_AUTHORIZED}","baseUrlEnv"], [base+"maxRequests: -1","maxRequests"],
  [base+"model: ' '","model"], [base+"model: &a model","YAML"], [base+"model: !!str x","YAML"],
  [base+"layers: {}","YAML"], [base+"policies: {skills: {waivers: x}}","skills"],
  [base+"policies: {cts: {rulePack: x}}","rulePack"], [base+"policies: {cts: {extra: x}}","extra"],
  ["version: 1\nlayers: {markdown: guide.md}","rulePack"], ["version: 1\nlayers: {unknown: x}","unknown"],
  ...["/etc/file","https://example.invalid/x","../../file","C:/file","a//b","a/./b"].map(path=>["version: 1\nlayers: {cts: '"+path+"'}","cts"]),
])("rejects incorrect configuration data %#", (yaml,field)=>{expect(()=>parseRepoConfig(yaml!)).toThrow(field);});
it("resolves direct refs from the config root and identifies missing or symlinked inputs",async()=>{
  const root=await mkdtemp(join(tmpdir(),"repo-config-"));
  try {
    await mkdir(join(root,"nested"));
    await writeFile(join(root,"nested","muster.yaml"),base);
    await expect(loadRepoConfig(join(root,"nested","muster.yaml"))).rejects.toThrow("cts.yml");
    await writeFile(join(root,"nested","cts.yml"),"[]");
    expect((await loadRepoConfig(join(root,"nested","muster.yaml"))).root).toBe(join(root,"nested"));
    await symlink("cts.yml",join(root,"nested","alias"));
    await writeFile(join(root,"nested","muster.yaml"),base.replace("cts.yml","alias"));
    await expect(loadRepoConfig(join(root,"nested","muster.yaml"))).rejects.toThrow("alias");
  } finally {await rm(root,{recursive:true,force:true});}
});
it("quotes the given config path when the config file is missing",async()=>{
  await expect(loadRepoConfig("nested/missing.yaml")).rejects.toThrow("nested/missing.yaml");
});
it("identifies a budget error when Markdown already has its pack",()=>{
  const yaml="version: 1\nlayers: {markdown: guide.md}\npolicies: {markdown: {rulePack: pack.yml}}\nmaxRequests: -1";
  expect(()=>parseRepoConfig(yaml)).toThrow("maxRequests");
  expect(()=>parseRepoConfig(yaml)).not.toThrow("rulePack");
});
