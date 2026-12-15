import { constants, type BigIntStats } from "node:fs";
import { lstat, mkdir, mkdtemp, open, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, posix, resolve } from "node:path";
import { parseDocument } from "yaml";
import { extractFrontmatter } from "../adapters/skills/frontmatter.js";
import { rfc1Adapter } from "../adapters/rfc1/index.js";
import { portableComponents } from "../core/report/finding-policy.js";
import { parseRulePack } from "../core/rule-pack/format.js";
import type { RepoConfig, RepoLayer, RepoPolicy } from "./repo-config.js";

function failure(path:string, reason:string): Error {
  return new Error(`Repository input ${JSON.stringify(path)} ${reason}.`);
}

function portable(path:string): boolean {
  return Boolean(portableComponents(path)) && !/^[a-z][a-z0-9+.-]*:/iu.test(path);
}

function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino && a.size === b.size && a.ctimeNs === b.ctimeNs && a.mtimeNs === b.mtimeNs;
}

async function inspect(root:string, path:string, kind:"directory"|"file", display=path):Promise<BigIntStats> {
  const full = join(root,path);
  const info = await lstat(full,{bigint:true}).catch(()=>{throw failure(display,"is missing or inaccessible");});
  if (info.isSymbolicLink() || await realpath(full).catch(()=>undefined) !== full) throw failure(display,"has a symbolic link or changed location");
  if (kind === "directory" ? !info.isDirectory() : !info.isFile() || info.nlink !== 1n) throw failure(display,`must be an unaliased ${kind}`);
  return info;
}

export async function checkRepoPath(root:string,path:string,kind:"directory"|"file",display=path):Promise<BigIntStats> {
  if (!portable(path)) throw failure(display,"must be a portable project-relative path");
  return inspect(root,path,kind,display);
}

export async function readRepoFile(root:string,path:string,display=path):Promise<Buffer> {
  const before = await checkRepoPath(root,path,"file",display);
  const file = await open(join(root,path),constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    .catch(()=>{throw failure(display,"could not be opened");});
  try {
    if (!sameFile(before,await file.stat({bigint:true}))) throw failure(display,"changed before capture");
    const bytes = await file.readFile();
    if (BigInt(bytes.length) !== before.size || !sameFile(before,await file.stat({bigint:true})) ||
        !sameFile(before,await checkRepoPath(root,path,"file",display))) throw failure(display,"changed during capture");
    return bytes;
  } finally {await file.close();}
}

type Mapping = Record<string,unknown>;
function mapping(value:unknown,label:string):Mapping {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw failure(label,"must contain a native mapping");
  return value as Mapping;
}
function sequence(value:unknown,label:string):unknown[] {
  if (!Array.isArray(value)) throw failure(label,"must contain a native sequence");
  return value;
}
function document(bytes:Buffer,label:string):unknown {
  try {
    const doc = parseDocument(new TextDecoder("utf-8",{fatal:true}).decode(bytes),{uniqueKeys:true});
    if (doc.errors.length || doc.warnings.length) throw new Error();
    return doc.toJS({maxAliasCount:0});
  } catch {throw failure(label,"contains invalid native YAML or JSON");}
}
function externalSchema(value:unknown):boolean {
  if (!value || typeof value !== "object") return false;
  return Object.entries(value).some(([k,v])=> k === "$ref" && typeof v === "string" && !v.startsWith("#") || externalSchema(v));
}

class Capture {
  readonly files = new Map<string,Buffer>();
  private readonly placeholders = new Set<string>();
  private readonly visited = new Set<string>();
  constructor(readonly source:string, readonly destination:string, readonly observeEnumeration?:(path:string)=>void) {}

  async relative(base:string, value:unknown, label:string):Promise<string> {
    if (typeof value !== "string" || !value || /(?:^(?:\/|[a-z][a-z0-9+.-]*:))|[\\\u0000-\u001f\u007f]/iu.test(value)) {
      throw failure(label,"requires a local relative path");
    }
    const parts = base === "." ? [] : base.split("/");
    for (const component of value.split("/")) {
      if (component === "" || component === ".") continue;
      if (component === "..") {
        if (!parts.length) throw failure(label,"escapes outside the repository");
        await inspect(this.source,parts.join("/"),"directory");
        parts.pop();
      } else {
        parts.push(component);
      }
    }
    return parts.join("/") || ".";
  }

  async dir(path:string):Promise<void> {
    if (path !== ".") await checkRepoPath(this.source,path,"directory");
    await mkdir(join(this.destination,path),{recursive:true});
  }

  async file(path:string):Promise<Buffer> {
    const previous = this.files.get(path);
    if (previous) return previous;
    const bytes = await readRepoFile(this.source,path);
    await mkdir(dirname(join(this.destination,path)),{recursive:true});
    await writeFile(join(this.destination,path),bytes,{flag:this.placeholders.delete(path) ? "w" : "wx",mode:0o600});
    this.files.set(path,bytes);
    return bytes;
  }

  async ref(base:string,value:unknown,label:string):Promise<string> {
    const path = await this.relative(base,value,label);
    await this.file(path);
    return path;
  }

  async persona(path:string,crosslayer=false):Promise<void> {
    if (this.visited.has("persona:"+path)) return;
    this.visited.add("persona:"+path);
    const parsed = rfc1Adapter.parse((await this.file(path)).toString("utf8"),path,"permissive");
    if (Array.isArray(parsed)) {
      if (crosslayer) throw failure(path,"uses unsupported crosslayer persona syntax");
      return;
    }
    if (!crosslayer && parsed.kind === "mixin") return; // A native parse failure cannot resolve composition references.
    const front = parsed.frontMatter;
    if (!front || typeof front !== "object" || !("composition" in front) || !front.composition) return;
    const composition = mapping(front.composition,path);
    for (const key of ["extends","mixins"]) {
      if (!Array.isArray(composition[key])) continue;
      for (const ref of composition[key]) {
        if (typeof ref === "string") await this.persona(await this.relative(posix.dirname(path),ref,path+" composition."+key),crosslayer);
      }
    }
  }

  async pack(path:string):Promise<void> {
    if (this.visited.has("pack:"+path)) return;
    this.visited.add("pack:"+path);
    const pack = parseRulePack((await this.file(path)).toString("utf8"));
    for (const ref of pack.extends) await this.pack(await this.relative(posix.dirname(path),ref,"rulePack.extends"));
  }

  async tree(path:string,accept:(name:string)=>boolean,recursive=true,namesOnly=false):Promise<void> {
    this.observeEnumeration?.(path);
    const original = await inspect(this.source,path,"directory");
    await this.dir(path);
    for (const entry of await readdir(join(this.source,path),{withFileTypes:true})) {
      const child = posix.join(path,entry.name);
      if (entry.isDirectory() && recursive) await this.tree(child,accept,true,namesOnly);
      else if ((entry.isFile() || !recursive) && accept(entry.name)) {
        if (namesOnly) {
          await checkRepoPath(this.source,child,"file");
          await this.placeholder(child);
        } else await this.file(child);
      }
    }
    if (!sameFile(original,await inspect(this.source,path,"directory"))) throw failure(path,"changed during enumeration");
  }

  private async placeholder(path:string):Promise<void> {
    if (this.files.has(path) || this.placeholders.has(path)) return;
    await mkdir(dirname(join(this.destination,path)),{recursive:true});
    await writeFile(join(this.destination,path),"",{flag:"wx",mode:0o600});
    this.placeholders.add(path);
  }

  async skill(dir:string):Promise<void> {
    await this.dir(dir);
    const file = posix.join(dir,"SKILL.md");
    const text = (await this.file(file)).toString("utf8");
    // Native Skills layout checks existence, never loads bundled contents.
    const parsed = extractFrontmatter(text,file,dir);
    if ("severity" in parsed) return;
    const refs = new Set(Array.from(parsed.body.matchAll(/(?:^|\s|[(["'])((?:scripts|references|assets)\/[^\s)"'>]+)/gmu),m=>m[1]!));
    for (const ref of refs) {
      const normal = posix.normalize(ref);
      if (!/^(?:scripts|references|assets)\//u.test(normal)) continue;
      const path = await this.relative(dir,normal,file);
      const info = await lstat(join(this.source,path)).catch((error:NodeJS.ErrnoException)=>{
        if (error.code !== "ENOENT") throw error;
        return undefined;
      });
      if (!info) continue;
      if (info.isDirectory()) await this.dir(path);
      else {
        await checkRepoPath(this.source,path,"file");
        await mkdir(dirname(join(this.destination,path)),{recursive:true});
        await this.placeholder(path);
      }
    }
  }

  async skprofile(data:Mapping,base:string):Promise<void> {
    if (data.projectionManifestPath !== undefined) throw failure("skprofile.projectionManifestPath","uses unsupported output-file indirection");
    const schema = await this.ref(base,data.schemaPath,"skprofile.schemaPath");
    if (externalSchema(document(await this.file(schema),schema))) throw failure(schema,"has an unsupported external schema reference");
    await this.tree(await this.relative(base,data.profilesDir,"skprofile.profilesDir"),n=>n.endsWith(".agent.yaml"),false);
    if (data.activationConfigPath !== undefined) await this.ref(base,data.activationConfigPath,"skprofile.activationConfigPath");
    const doctrine = await this.relative(base,data.doctrineRoot,"skprofile.doctrineRoot");
    await this.dir(doctrine);
    for (const kind of ["directives","tactics","toolguides","styleguides"]) {
      const path = posix.join(doctrine,kind);
      try {await lstat(join(this.source,path));}
      catch (err) {if ((err as NodeJS.ErrnoException).code==="ENOENT") continue; throw err;}
      await this.tree(path,()=>true,true,true);
    }
  }

  async native(layer:RepoLayer,path:string):Promise<void> {
    if (layer === "claude-subagent" || layer === "cursor-rules") {
      await this.tree(path,n=>n.endsWith(".md") || layer === "cursor-rules" && n.endsWith(".mdc"));
      return;
    }
    if (layer === "rfc1") return this.persona(path);
    const bytes = await this.file(path);
    if (layer === "markdown" || layer === "heartbeat-check" || layer === "a2a-check") return;
    const base=posix.dirname(path);
    const source = document(bytes,path);
    if (layer === "cts") {
      for (const item of sequence(source,path)) {
        const c = mapping(item,path);
        await this.persona(await this.relative(base,c.root,"cts.root"));
        for (const key of ["expect_effective_yaml","expect_effective_json"]) if (c[key] !== undefined) await this.ref(base,c[key],key);
      }
      return;
    }
    const data = mapping(source,path);
    if (layer === "skprofile") return this.skprofile(data,base);
    if (layer === "sop") {
      await this.ref(base,data.sopFile,"sop.sopFile");
      return;
    }
    for (const item of sequence(data.cases,path+".cases")) {
      const c = mapping(item,path);
      switch(layer) {
        case "skills":
          await this.skill(await this.relative(base,c.skillDir,"skills.skillDir"));
          if (c.querySetPath !== undefined) await this.ref(base,c.querySetPath,"skills.querySetPath");
          break;
        case "tools":
          await this.ref(base,c.toolsFilePath,"tools.toolsFilePath");
          if (c.envDescriptorPath !== undefined) await this.ref(base,c.envDescriptorPath,"tools.envDescriptorPath");
          if (c.mcp !== undefined && mapping(c.mcp,"tools.mcp").pinPath !== undefined)
            await this.ref(base,mapping(c.mcp,"tools.mcp").pinPath,"tools.mcp.pinPath");
          if (c.selectionScenarioPaths !== undefined) for (const ref of sequence(c.selectionScenarioPaths,"tools.selectionScenarioPaths")) await this.ref(base,ref,"tools.selectionScenarioPaths");
          break;
        case "heartbeat":
          for (const field of ["checklistPath","intervalConfig","tickState"]) if (c[field] != null) await this.ref(base,c[field],"heartbeat."+field);
          break;
        case "a2a":
          if (c.soul !== undefined) await this.persona(await this.relative(base,c.soul,"a2a.soul"));
          if (c.cardSource !== undefined && c.cardSource !== "well-known") await this.ref(base,c.cardSource,"a2a.cardSource");
          if (c.cardSource === "well-known" && c.gradingClass === "static-lint") throw failure("a2a.cardSource","requires an explicit local card for static lint");
          if (c.signed !== undefined) {
            const signed = mapping(c.signed,"a2a.signed");
            if (signed.jwksSource !== undefined && signed.jwksSource !== "live") await this.ref(base,signed.jwksSource,"a2a.signed.jwksSource");
          }
          break;
        case "behave":
          await this.persona(await this.relative(base,c.soul,"behave.soul"));
          break;
        case "memory":
        case "memory-utilization": {
          const fixture = layer === "memory" ? c : mapping(c.fixture,"memory-utilization.fixture");
          for (const key of ["memoryPath","userPath","manifestPath"]) await this.ref(base,fixture[key],layer+"."+key);
          break;
        }
        case "crosslayer": {
          const kase = c.$ref === undefined ? c : mapping(document(await this.file(await this.relative(base,c.$ref,"crosslayer.$ref")),path),path);
          for (const entry of sequence(kase.layers,"crosslayer.layers")) {
            const member=mapping(entry,"crosslayer.layers");
            const target=await this.relative(base,member.fixturePath,"crosslayer.fixturePath");
            if(member.layerType === "persona") await this.persona(target,true);
            else await this.file(target);
          }
          break;
        }
      }
    }
    if (layer === "memory") {
      for (const key of ["recallCases","privacyCases"]) {
        for (const item of sequence(data[key] ?? [],key)) {
          const ref=await this.ref(base,mapping(item,key).probePath,"memory."+key+".probePath");
          const probe=mapping(document(await this.file(ref),ref),ref);
          if (key === "privacyCases" && probe.probeKind === "adversarial-extraction") throw failure(ref,"uses an unsupported cwd-relative native corpus");
          // These paths are consumed relative to the invocation cwd in the direct native command.
          for(const field of ["memoryPath","userPath","manifestPath"]) if (probe[field] !== undefined) await this.ref(".",probe[field],key+"."+field);
        }
      }
    }
  }
}

export interface CapturedRepoLayer {
  root:string;
  logicalInput:string;
  inputPath:string;
  policyPaths:RepoPolicy;
  cleanup():Promise<void>;
}

export async function captureRepoLayer(root:string,layer:RepoLayer,config:RepoConfig,
  observeEnumeration?:(path:string)=>void, beforePolicy?:(inputPath:string)=>Promise<void>):Promise<CapturedRepoLayer> {
  const logicalInput=config.layers[layer];
  if (!logicalInput || !portable(logicalInput)) throw failure(layer,"requires a configured portable input");
  const destination=await mkdtemp(join(tmpdir(),"muster-inputs-"));
  const cleanup=()=>rm(destination,{recursive:true,force:true});
  try {
    const capture=new Capture(resolve(root),destination,observeEnumeration);
    await capture.native(layer,logicalInput);
    const inputPath=join(destination,logicalInput);
    await beforePolicy?.(inputPath);
    const policyPaths:RepoPolicy={};
    for (const key of ["baseline","waivers","rulePack"] as const) {
      const path=config.policies?.[layer]?.[key];
      if (!path) continue;
      if (key === "rulePack") await capture.pack(path);
      else await capture.file(path);
      policyPaths[key]=join(destination,path);
    }
    return {root:destination,logicalInput,inputPath,policyPaths,cleanup};
  } catch(error) {
    await cleanup();
    throw error;
  }
}
