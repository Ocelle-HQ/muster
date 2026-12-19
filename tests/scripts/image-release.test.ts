import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { parse } from "yaml";

const image = await import(new URL("../../scripts/image-release.mjs", import.meta.url).href);
const release = {action:"verified", version:"2.0.0", source:"a".repeat(40), integrity:"sha512-"+Buffer.alloc(64).toString("base64")};
const digest = "sha256:"+"1".repeat(64);
const receipt = {name:"@ocelle/muster",version:release.version,revision:release.source,integrity:release.integrity,
  platform:"linux/amd64",manifestDigest:digest,archiveSha256:"3".repeat(64)};
const other = "sha256:"+"2".repeat(64);

it("verifies the approved receipt before any registry operation and binds it to the archive and release", async () => {
  for (const candidate of [undefined, {...receipt, version:"1.0.0"}, {...receipt,revision:"b".repeat(40)},
    {...receipt,integrity:"other"}, {...receipt,platform:"linux/arm64"}]) {
    const io = {lookup:vi.fn(), copy:vi.fn()};
    await expect(image.publishVerified(release,candidate,io)).rejects.toThrow();
    expect(io.lookup).not.toHaveBeenCalled();
  }
  for (const change of [{action:"no-release"},{version:"2.0.0-rc.1"},{version:["2.0.0"]},{source:"HEAD"}]) {
    await expect(image.publishVerified({...release,...change},receipt,{})).rejects.toThrow();
  }
});

it("reconciles an immutable tag by the exact manifest before and after transfer", async () => {
  const io = {lookup:vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(digest),copy:vi.fn()};
  await expect(image.publishVerified(release,receipt,io)).resolves.toBe("published");
  expect(io.copy).toHaveBeenCalledOnce();
  io.lookup.mockResolvedValue(digest);
  await expect(image.publishVerified(release,receipt,io)).resolves.toBe("verified");
  expect(io.copy).toHaveBeenCalledOnce();
  io.lookup.mockResolvedValue(other);
  await expect(image.publishVerified(release,receipt,io)).rejects.toThrow(/conflict/i);
  io.lookup.mockRejectedValueOnce(new Error("registry unavailable"));
  await expect(image.publishVerified(release,receipt,io)).rejects.toThrow(/unavailable/);
  expect(io.copy).toHaveBeenCalledOnce();
  io.lookup.mockResolvedValueOnce(null).mockResolvedValueOnce(other);
  await expect(image.publishVerified(release,receipt,io)).rejects.toThrow(/after/i);
});

it("treats only an explicit distribution manifest or repository absence as writable", async () => {
  for (const [status, code] of [[401,"UNAUTHORIZED"],[404,"DENIED"],[500,"UNKNOWN"],[403,"DENIED"]] as const) {
    await expect(image.readManifest(new Response(JSON.stringify({errors:[{code}]}),{status}))).rejects.toThrow();
  }
  for (const code of ["MANIFEST_UNKNOWN","NAME_UNKNOWN"]) {
    await expect(image.readManifest(new Response(JSON.stringify({errors:[{code}]}),{status:404}))).resolves.toBeNull();
  }
  const bytes = '{"schemaVersion":2}\n';
  const expected = "sha256:"+createHash("sha256").update(bytes).digest("hex");
  await expect(image.readManifest(new Response(bytes,{headers:{"docker-content-digest":expected}}))).resolves.toBe(expected);
  await expect(image.readManifest(new Response("{}", {headers:{"docker-content-digest":digest}}))).rejects.toThrow(/digest/i);
});

it("routes both official main entries through one version lock and isolates the package writer", () => {
  const load = (name:string) => parse(readFileSync(new URL("../../.github/workflows/"+name,import.meta.url),"utf8"));
  const npm = load("release.yml"), workflow = load("container-release.yml");
  expect(npm.jobs.image.if).toContain("needs.release.outputs.action == 'verified'");
  expect(npm.jobs.image.uses).toBe("./.github/workflows/container-release.yml");
  expect(Object.keys(workflow.on).sort()).toEqual(["workflow_call","workflow_dispatch"]);
  expect(workflow.jobs.verify.if).toContain("refs/heads/main");
  expect(workflow.jobs.publish.concurrency.group).toContain("needs.verify.outputs.version");
  expect(workflow.jobs.publish.concurrency["cancel-in-progress"]).toBe(false);
  expect(workflow.jobs.publish.permissions.packages).toBe("write");
  expect(JSON.stringify(workflow.jobs.build)).not.toContain('"packages":"write"');
  expect(JSON.stringify(workflow)).not.toMatch(/NPM_BOOTSTRAP_TOKEN|id-token|NPM_TOKEN/);
  for (const job of Object.values(workflow.jobs) as {steps:{uses?:string}[]}[]) {
    for (const step of job.steps) if (step.uses) expect(step.uses).toMatch(/@[0-9a-f]{40}$/);
  }
});

it("accepts retained evidence only from the official main release or recovery workflow", () => {
  const repository = {full_name:"Ocelle-HQ/muster"};
  const run = {repository, head_repository:repository,head_branch:"main",event:"workflow_run",path:".github/workflows/release.yml"};
  expect(()=>image.verifyPriorRun(run)).not.toThrow();
  expect(()=>image.verifyPriorRun({...run,event:"workflow_dispatch",path:".github/workflows/container-release.yml"})).not.toThrow();
  for (const change of [{repository:{full_name:"example/muster"}},{head_repository:{full_name:"example/muster"}},
    {head_branch:"dev"},{event:"pull_request"},{path:".github/workflows/tests.yml"}]) {
    expect(()=>image.verifyPriorRun({...run,...change})).toThrow();
  }
});

it("binds the signed-release identity and transferred archive to its exact OCI manifest bytes", async () => {
  const dir = mkdtempSync(join(tmpdir(),"muster-oci-test-"));
  const sha256 = (bytes:string | Buffer) => createHash("sha256").update(bytes).digest("hex");
  try {
    mkdirSync(join(dir,"blobs/sha256"), {recursive:true});
    const configId = "sha256:"+"c".repeat(64);
    const manifest = JSON.stringify({schemaVersion:2,config:{digest:configId}});
    const hash = sha256(manifest);
    writeFileSync(join(dir,"blobs/sha256",hash),manifest);
    const descriptor = {digest:"sha256:"+hash, size:Buffer.byteLength(manifest),mediaType:"application/vnd.oci.image.manifest.v1+json"};
    writeFileSync(join(dir,"index.json"),JSON.stringify({manifests:[descriptor]}));
    execFileSync("tar",["-cf","image.tar","index.json","blobs"],{cwd:dir});
    const approved = {...receipt,configId,manifestDigest:descriptor.digest,archiveSha256:sha256(readFileSync(join(dir,"image.tar")))};
    writeFileSync(join(dir,"receipt.json"),JSON.stringify(approved));
    await expect(image.verifyArchive(dir,release)).resolves.toEqual(approved);
    for (const change of [{archiveSha256:"f".repeat(64)}, {manifestDigest:other}, {configId:other}]) {
      writeFileSync(join(dir,"receipt.json"),JSON.stringify({...approved,...change}));
      await expect(image.verifyArchive(dir,release)).rejects.toThrow();
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
