import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { appendFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const repository = "Ocelle-HQ/muster";
const image = "ghcr.io/ocelle-hq/muster";
const versionPattern = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const digest = value => "sha256:"+createHash("sha256").update(value).digest("hex");

function verifyReceipt(release, receipt) {
  assert.equal(release.action, "verified");
  assert.equal(typeof release.version, "string");
  assert.match(release.version, versionPattern);
  assert.match(release.source, /^[a-f0-9]{40}$/);
  assert.match(release.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/);
  assert.equal(receipt?.name, "@ocelle/muster");
  assert.equal(receipt.version, release.version);
  assert.equal(receipt.revision, release.source);
  assert.equal(receipt.integrity, release.integrity);
  assert.equal(receipt.platform, "linux/amd64");
  assert.match(receipt.manifestDigest, /^sha256:[a-f0-9]{64}$/);
  assert.match(receipt.archiveSha256, /^[a-f0-9]{64}$/);
}

export async function publishVerified(release, receipt, io) {
  verifyReceipt(release, receipt);
  const existing = await io.lookup();
  if (existing === receipt.manifestDigest) return "verified";
  assert.equal(existing, null, "Existing version tag conflicts with the approved manifest");
  await io.copy();
  assert.equal(await io.lookup(), receipt.manifestDigest, "Unexpected manifest digest after transfer");
  return "published";
}

export async function readManifest(response) {
  if (response.status === 404) {
    const { errors } = await response.json();
    assert.ok(Array.isArray(errors) && errors.length && errors.every(e => ["NAME_UNKNOWN","MANIFEST_UNKNOWN"].includes(e.code)),
      "Registry 404 did not identify an absent manifest");
    return null;
  }
  assert.equal(response.status, 200, "Registry manifest lookup failed");
  const actual = digest(Buffer.from(await response.arrayBuffer()));
  assert.equal(response.headers.get("docker-content-digest"), actual, "Registry digest differs from manifest bytes");
  return actual;
}

export function verifyPriorRun(run) {
  assert.equal(run.head_repository?.full_name, repository);
  assert.equal(run.repository?.full_name, repository);
  assert.equal(run.head_branch, "main");
  const release = run.path === ".github/workflows/release.yml" && ["workflow_run","workflow_dispatch"].includes(run.event);
  const retry = run.path === ".github/workflows/container-release.yml" && run.event === "workflow_dispatch";
  assert.ok(release || retry, "Expected artifact from official main release or image recovery");
}

export async function verifyArchive(dir, release) {
  const receipt = JSON.parse(await readFile(join(dir, "receipt.json"), "utf8"));
  verifyReceipt(release, receipt);
  const archive = join(dir, "image.tar");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(archive)) hash.update(chunk);
  assert.equal(hash.digest("hex"), receipt.archiveSha256, "Archive differs from receipt");
  const member = name => execFileSync("tar", ["-xOf", archive, name]);
  const index = JSON.parse(member("index.json"));
  assert.equal(index.manifests.length, 1);
  const [entry] = index.manifests;
  assert.equal(entry.digest, receipt.manifestDigest);
  assert.equal(entry.mediaType, "application/vnd.oci.image.manifest.v1+json");
  const manifest = member("blobs/sha256/"+entry.digest.slice(7));
  assert.equal(manifest.length, entry.size);
  assert.equal(digest(manifest), entry.digest);
  assert.equal(JSON.parse(manifest).config.digest, receipt.configId);
  return receipt;
}

async function registryIO(env, archive, receipt) {
  const authorization = "Basic "+Buffer.from(env.GITHUB_ACTOR+":"+env.GHCR_TOKEN).toString("base64");
  const response = await fetch("https://ghcr.io/token?service=ghcr.io&scope=repository:ocelle-hq/muster:pull,push", {
    headers:{authorization}, redirect:"error", signal:AbortSignal.timeout(30_000),
  });
  assert.equal(response.status, 200, "GHCR authorization failed");
  const {token} = await response.json();
  assert.ok(typeof token === "string" && token.length > 0);
  return {
    lookup: async () => readManifest(await fetch(`https://ghcr.io/v2/ocelle-hq/muster/manifests/${receipt.version}`, {
      headers:{authorization:"Bearer "+token, accept:"application/vnd.oci.image.manifest.v1+json, application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.v2+json, application/vnd.docker.distribution.manifest.list.v2+json"},
      redirect:"error", signal:AbortSignal.timeout(30_000),
    })),
    copy: async () => {
      const temp = await mkdtemp(join(tmpdir(),"muster-oci-"));
      try {
        const credentials = join(temp,"auth.json");
        execFileSync("oras", ["login","ghcr.io","--registry-config",credentials,"--username",env.GITHUB_ACTOR,"--password-stdin"], {input:env.GHCR_TOKEN});
        execFileSync("oras", ["cp","--to-registry-config",credentials,"--from-oci-layout",archive+"@"+receipt.manifestDigest,
          image+":"+receipt.version], {stdio:"inherit"});
      } finally { await rm(temp,{recursive:true,force:true}); }
    },
  };
}

async function cli(mode, env) {
  if (mode === "prior-run") {
    assert.match(env.ARTIFACT_RUN_ID, /^[1-9]\d*$/);
    assert.match(env.ARTIFACT_ATTEMPT, /^[1-9]\d*$/);
    const run = JSON.parse(execFileSync("gh",["api",`repos/${repository}/actions/runs/${env.ARTIFACT_RUN_ID}`]));
    return verifyPriorRun(run);
  }
  const release = {action:env.RELEASE_ACTION,version:env.RELEASE_VERSION,source:env.RELEASE_SOURCE,integrity:env.NPM_INTEGRITY};
  const dir = env.IMAGE_ARTIFACT_DIR;
  const receipt = await verifyArchive(dir,release);
  if (mode === "check") {
    return appendFile(env.GITHUB_OUTPUT, `manifest=${receipt.manifestDigest}\narchive=${receipt.archiveSha256}\n`);
  }
  assert.equal(mode, "publish");
  assert.equal(env.APPROVED_MANIFEST, receipt.manifestDigest);
  assert.equal(env.APPROVED_ARCHIVE, receipt.archiveSha256);
  const result = await publishVerified(release,receipt,await registryIO(env,join(dir,"image.tar"),receipt));
  console.log(`${result} ${image}:${release.version}@${receipt.manifestDigest}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await cli(process.argv[2],process.env);
