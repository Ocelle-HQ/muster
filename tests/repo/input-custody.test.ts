import { mkdtemp, mkdir, readFile, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { captureRepoLayer } from "../../src/cli/repo-inputs.js";
import type { RepoConfig } from "../../src/cli/repo-config.js";

it("stages the exact transitively selected Tools bytes and rejects traversals through a replaced ancestor",async()=>{
  const root=await mkdtemp(join(tmpdir(),"repo-capture-"));
  const c:RepoConfig={version:1,layers:{tools:"inputs/tools.json"}};
  try {
    await mkdir(join(root,"inputs"));await mkdir(join(root,"sources"));
    await writeFile(join(root,"sources","TOOLS.md"),"captured");
    const save=(path:string)=>writeFile(join(root,"inputs","tools.json"),JSON.stringify({cases:[{id:"case",toolsFilePath:path}]}));
    await save("../sources/TOOLS.md");
    const result=await captureRepoLayer(root,"tools",c);
    try {
      await writeFile(join(root,"sources","TOOLS.md"),"changed");
      expect(await readFile(join(result.root,"sources","TOOLS.md"),"utf8")).toBe("captured");
      await rename(join(root,"sources"),join(root,"original"));
      await symlink("original",join(root,"sources"));
      await expect(captureRepoLayer(root,"tools",c)).rejects.toThrow(/symbolic|symlink/);
      expect(await readFile(join(result.root,"sources","TOOLS.md"),"utf8")).toBe("captured");
    }finally{await result.cleanup();}
    await save("../../outside.md");
    await expect(captureRepoLayer(root,"tools",c)).rejects.toThrow(/outside|escape/);
    await save("../sources/../inputs/tools.json");
    await expect(captureRepoLayer(root,"tools",c)).rejects.toThrow(/symbolic|symlink/);
  } finally {await rm(root,{recursive:true,force:true});}
});
it("ignores an RFC mixin's own composition",async()=>{
  const root=await mkdtemp(join(tmpdir(),"repo-mixin-"));
  try {
    await writeFile(join(root,"soul.md"),"---\nsoul_spec: '1.0'\nid: demo\ncomposition: {mixins: [part.md]}\n---\n");
    await writeFile(join(root,"part.md"),"---\nkind: mixin\nsoul_spec: '1.0'\nid: part\ncomposition: {extends: [unused.md]}\n---\n");
    const result=await captureRepoLayer(root,"rfc1",{version:1,layers:{rfc1:"soul.md"}});
    try {expect(await readFile(join(result.root,"part.md"),"utf8")).toContain("unused.md");}
    finally {await result.cleanup();}
  } finally {await rm(root,{recursive:true,force:true});}
});
it("rejects a directory selected by the native profile filename filter",async()=>{
  const root=await mkdtemp(join(tmpdir(),"repo-profile-"));
  try {
    await mkdir(join(root,"profiles","folder.agent.yaml"),{recursive:true});
    await writeFile(join(root,"schema.yaml"),"{}");
    await writeFile(join(root,"manifest.yaml"),"schemaPath: schema.yaml\nprofilesDir: profiles\ndoctrineRoot: doctrine");
    await expect(captureRepoLayer(root,"skprofile",{version:1,layers:{skprofile:"manifest.yaml"}})).rejects.toThrow("folder.agent.yaml");
  } finally {await rm(root,{recursive:true,force:true});}
});
it("rejects the cwd-relative corpus only for the native extraction privacy shape",async()=>{
  const root=await mkdtemp(join(tmpdir(),"repo-memory-"));
  try {
    await writeFile(join(root,"manifest.json"),JSON.stringify({cases:[],privacyCases:[{probePath:"probe.json"}]}));
    await writeFile(join(root,"probe.json"),JSON.stringify({probeKind:"adversarial-extraction"}));
    const config:RepoConfig={version:1,layers:{memory:"manifest.json"}};
    await expect(captureRepoLayer(root,"memory",config)).rejects.toThrow("cwd-relative native corpus");
    await writeFile(join(root,"probe.json"),JSON.stringify({probeKind:"group-context"}));
    const result=await captureRepoLayer(root,"memory",config);
    try {expect(await readFile(join(result.root,"probe.json"),"utf8")).toContain("group-context");}
    finally {await result.cleanup();}
  } finally {await rm(root,{recursive:true,force:true});}
});
