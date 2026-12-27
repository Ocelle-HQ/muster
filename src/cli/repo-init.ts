import { constants, type BigIntStats } from "node:fs";
import { link, lstat, open, readdir, realpath, unlink, type FileHandle } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join, posix, resolve } from "node:path";
import { parseDocument, stringify } from "yaml";
import { parseRepoConfig, repoRoutes, type RepoConfig, type RepoLayer } from "./repo-config.js";
import { checkRepoPath, readRepoFile } from "./repo-inputs.js";

export const repoInitDescription = "Discover repository inputs and create muster.yaml and static manifests without overwriting existing files.";
const configName = "muster.yaml";
const ignored = new Set(["node_modules","dist","build","out","reports","coverage","target","vendor"]);
const raw = new Map<string,RepoLayer>([["Soul.md","cts"],["SKILL.md","skills"],["TOOLS.md","tools"],["HEARTBEAT.md","heartbeat-check"]]);
const special = new Map<string,[string,RepoLayer,"directory"|"file"]>([
  [".well-known",["agent-card.json","a2a-check","file"]],
  [".claude",["agents","claude-subagent","directory"]],
  [".cursor",["rules","cursor-rules","directory"]],
]);
const order = (a:string,b:string) => a < b ? -1 : a > b ? 1 : 0;
const layers = (Object.keys(repoRoutes) as RepoLayer[]).sort(order);

async function info(path:string) {
  try {return await lstat(path,{bigint:true});}
  catch (error) {if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined; throw error;}
}

interface Inventory {
  sources: Map<RepoLayer,string[]>;
  incomplete: Set<string>;
}

async function inventory(root:string):Promise<Inventory> {
  const sources = new Map<RepoLayer,string[]>();
  const incomplete = new Set<string>();
  async function add(layer:RepoLayer,path:string,kind:"file"|"directory") {
    await checkRepoPath(root,path,kind);
    const paths = sources.get(layer) ?? [];
    paths.push(path);
    sources.set(layer,paths);
  }
  async function walk(parent:string) {
    if (parent) await checkRepoPath(root,parent,"directory");
    const entries = await readdir(join(root,parent),{withFileTypes:true});
    for (const entry of entries.sort((a,b)=>order(a.name,b.name))) {
      const path = posix.join(parent,entry.name);
      if (entry.isFile()) {
        const layer = raw.get(entry.name);
        if (layer) await add(layer,path,"file");
        if (entry.name === "AGENTS.md") incomplete.add("sop");
        if (entry.name === "MEMORY.md") incomplete.add("memory");
      } else if (entry.isDirectory()) {
        const known = special.get(entry.name);
        if (known) {
          const [name,layer,kind] = known;
          await checkRepoPath(root,path,"directory");
          const child = posix.join(path,name);
          const stat = await info(join(root,child));
          if (stat && (kind === "file" ? stat.isFile() : stat.isDirectory())) await add(layer,child,kind);
        } else if (!entry.name.startsWith(".") && !ignored.has(entry.name)) {
          await walk(path);
        }
      }
    }
  }
  await walk("");
  for (const paths of sources.values()) paths.sort(order);
  return {sources,incomplete};
}

async function existingManifest(root:string,layer:RepoLayer) {
  const candidates:string[] = [];
  const parent = await info(join(root,layer));
  const bases = ["muster-"+layer];
  if (parent?.isDirectory()) {
    await checkRepoPath(root,layer,"directory");
    bases.push(layer+"/manifest");
  }
  for (const base of bases) for (const extension of ["yaml","yml","json"]) {
    const path = base+"."+extension;
    if (await info(join(root,path))) candidates.push(path);
  }
  if (candidates.length > 1) throw new Error("Ambiguous "+layer+" manifests: "+candidates.join(", "));
  const path = candidates[0];
  if (!path) return;
  const bytes = await readRepoFile(root,path);
  try {
    const text = new TextDecoder("utf-8",{fatal:true}).decode(bytes);
    const doc = parseDocument(text);
    if (doc.errors.length || doc.warnings.length) throw new Error();
    // Native A2A dispatches on kind regardless of suffix. Only its behavioral loader accepts YAML.
    const decoded = doc.toJS({maxAliasCount:0});
    const requiresJson = ["memory","memory-utilization","heartbeat"].includes(layer) ||
      (layer === "a2a" && decoded?.kind !== "behavioral");
    const data = requiresJson ? JSON.parse(text) : decoded;
    if (layer === "a2a" && data?.adapter !== "a2a") throw new Error();
    const recognized = layer === "cts" ? Array.isArray(data) : layer === "sop"
      ? typeof data?.sopFile === "string" && Array.isArray(data.rules) : Array.isArray(data?.cases);
    if (!recognized) throw new Error();
  } catch {throw new Error("Unrecognized native "+layer+" manifest at "+path);}
  return {path,bytes};
}

interface Artifact {path:string; bytes:Buffer}
function generated(layer:RepoLayer,paths:string[]):Artifact | undefined {
  let text:string;
  if (layer === "cts") {
    text = stringify(paths.map(path=>({id:path,root:path,mode:"strict",expect_ok:true})));
  } else if (layer === "skills") {
    text = stringify({cases:paths.map(path=>({id:path,type:"static",skillDir:posix.dirname(path),profile:"base",expectations:{ok:true,violations:[]}}))});
  } else if (layer === "tools") {
    text = JSON.stringify({cases:paths.map(path=>({id:path,toolsFilePath:path,expect:"pass"}))},null,2)+"\n";
  } else return;
  return {path:"muster-"+layer+(layer === "tools" ? ".json" : ".yaml"),bytes:Buffer.from(text)};
}

async function planInit(root:string) {
  const {sources,incomplete} = await inventory(root);
  const config:RepoConfig = {version:1,layers:{}};
  const outputs:Artifact[] = [];
  const existing:Artifact[] = [];
  for (const layer of layers) {
    if (repoRoutes[layer][1] === "run") {
      const manifest = await existingManifest(root,layer);
      if (manifest) {
        config.layers[layer] = manifest.path;
        existing.push(manifest);
        continue;
      }
    }
    const paths = sources.get(layer);
    if (!paths || layer === "a2a-check" && config.layers.a2a || layer === "heartbeat-check" && config.layers.heartbeat) continue;
    const artifact = generated(layer,paths);
    if (artifact) {
      config.layers[layer] = artifact.path;
      outputs.push(artifact);
    } else {
      if (paths.length > 1) throw new Error("Ambiguous "+layer+" inputs: "+paths.join(", "));
      config.layers[layer] = paths[0];
    }
  }
  const diagnostics = [];
  if (incomplete.has("sop") && !config.layers.sop) diagnostics.push("sop: AGENTS.md requires a native SOP manifest with declared rules.");
  if (incomplete.has("memory") && !config.layers.memory) diagnostics.push("memory: MEMORY.md requires a native manifest with labeled cases and companion inputs.");
  const text = stringify(config);
  parseRepoConfig(text);
  return {outputs,existing,config:{path:configName,bytes:Buffer.from(text)},diagnostics,sources};
}

function sameObject(a:BigIntStats|undefined,b:BigIntStats) {
  return a?.dev === b.dev && a.ino === b.ino;
}
interface Receipt extends Artifact {handle:FileHandle; identity:BigIntStats}
async function matches(root:string,receipt:Receipt) {
  const dest = join(root,receipt.path);
  if (!sameObject(await info(dest),receipt.identity)) return false;
  const handle = await open(dest,constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    return sameObject(await handle.stat({bigint:true}),receipt.identity) &&
      (await handle.readFile()).equals(receipt.bytes) && sameObject(await info(dest),receipt.identity);
  } finally {await handle.close();}
}
async function discard(root:string,receipt:Receipt) {
  if (await matches(root,receipt)) await unlink(join(root,receipt.path));
}

async function publish(root:string,artifact:Artifact,receipts:Receipt[]) {
  const temp = ".muster-init-"+randomUUID();
  const file = await open(join(root,temp),"wx",0o600);
  const stage = {...artifact,path:temp,handle:file,identity:await file.stat({bigint:true})};
  let linked = false;
  try {
    await file.writeFile(artifact.bytes);
    await file.sync();
    if (!await matches(root,stage)) throw new Error("Staged repository manifest changed.");
    await link(join(root,temp),join(root,artifact.path));
    receipts.push({...stage,path:artifact.path});
    linked = true;
  } finally {
    try {await discard(root,stage);}
    finally {if (!linked) await file.close();}
  }
}

/** Initialize only the selected directory. Native commands own subsequent conformance checks. */
export async function initRepository(directory:string):Promise<{created:string[];diagnostics:string[]}> {
  const root = resolve(directory);
  const original = await lstat(root,{bigint:true});
  if (!original.isDirectory() || await realpath(root) !== root) throw new Error("Choose a regular repository directory.");
  const noop = {created:[] as string[],diagnostics:[] as string[]};
  if (await info(join(root,configName))) {await checkRepoPath(root,configName,"file"); return noop;}
  const lockPath = ".muster-init.lock";
  const lock = await open(join(root,lockPath),"wx",0o600).catch(()=>{throw new Error("Cannot acquire repository init lock.");});
  const lockReceipt = {path:lockPath,handle:lock,bytes:Buffer.alloc(0),identity:await lock.stat({bigint:true})};
  const receipts:Receipt[] = [];
  try {
    if (await info(join(root,configName))) {await checkRepoPath(root,configName,"file"); return noop;}
    const plan = await planInit(root);
    for (const artifact of plan.outputs) await publish(root,artifact,receipts);
    async function verifyInputs() {
      if (!sameObject(await info(root),original) || !await matches(root,lockReceipt)) throw new Error("Repository changed during init.");
      for (const receipt of receipts) if (!await matches(root,receipt)) throw new Error("Generated manifest changed: "+receipt.path);
      for (const artifact of plan.existing) if (!(await readRepoFile(root,artifact.path)).equals(artifact.bytes)) throw new Error("Existing manifest changed: "+artifact.path);
      for (const [layer,paths] of plan.sources) for (const path of paths) {
        await checkRepoPath(root,path,layer === "cursor-rules" || layer === "claude-subagent" ? "directory" : "file");
      }
    }
    await verifyInputs();
    await publish(root,plan.config,receipts);
    await verifyInputs();
    return {created:receipts.map(r=>r.path),diagnostics:plan.diagnostics};
  } catch (error) {
    for (const receipt of receipts.reverse()) await discard(root,receipt);
    throw error;
  } finally {
    await Promise.all(receipts.map(r=>r.handle.close()));
    try {await discard(root,lockReceipt);} finally {await lock.close();}
  }
}
