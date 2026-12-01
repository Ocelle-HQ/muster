// Verify the local image by immutable ID and retain its exact OCI archive for publication.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { chmod, copyFile, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [image, context, destination] = process.argv.slice(2);
if (!destination) throw new Error("Usage: node scripts/smoke-image.mjs <local-image> <prepared-context> <new-artifact-dir>");
const base = "gcr.io/distroless/nodejs22-debian12@sha256:afa48e2ae1100924bfb069244f4ef70c0f9c061654c669da6b7faa7881c1ec7f";
const docker = (...args) => execFileSync("docker", args, { encoding: "utf8" });
const inspect = ref => JSON.parse(docker("image", "inspect", ref))[0];
const meta = JSON.parse(await readFile(join(context, "metadata.json"), "utf8"));
const app = resolve(context, "app");
const candidate = inspect(image);
const configId = candidate.Id;
const platform = `${candidate.Os}/${candidate.Architecture}`;
assert.equal(platform, "linux/amd64");
const baseLayers = inspect(base).RootFS.Layers;
assert.deepEqual(candidate.RootFS.Layers.slice(0, baseLayers.length), baseLayers);
assert.equal(candidate.Config.User, "65532:65532");
assert.deepEqual(candidate.Config.Entrypoint, ["/nodejs/bin/node", "/app/dist/cli/index.js"]);
assert.deepEqual(Object.keys(candidate.Config.ExposedPorts ?? {}), []);
for (const [label, expected] of Object.entries({
  "org.opencontainers.image.source": "https://github.com/Ocelle-HQ/muster",
  "org.opencontainers.image.version": meta.version,
  "org.opencontainers.image.revision": meta.revision,
  "io.ocelle.muster.npm-integrity": meta.integrity,
})) assert.equal(candidate.Config.Labels[label], expected, label);

const run = (options, ...command) => docker("run", "--rm", "--pull=never", "--platform=linux/amd64",
  "--network=none", "--read-only", ...options, configId, ...command);
const node = ["--entrypoint", "/nodejs/bin/node"];
const runtime = JSON.parse(run(node, "-e", "console.log(JSON.stringify([process.versions.node,process.getuid(),process.getgid()]))"));
const [major, minor] = runtime[0].split(".").map(Number);
assert.equal(major, 22);
assert.ok(minor >= 12);
assert.deepEqual(runtime.slice(1), [65532, 65532]);
assert.equal(run([], "--version").trim(), meta.version);

const output = resolve(destination);
const stage = await mkdtemp(join(dirname(output), ".smoke-image-"));
const mounts = await mkdtemp(join(tmpdir(), "muster-image-"));
let reserved = false;
try {
  const input = join(mounts, "input");
  const reports = join(mounts, "reports");
  await mkdir(input);
  await mkdir(reports);
  await chmod(input, 0o755);
  // Only this fresh, initially empty directory is writable by the nonroot image.
  await chmod(reports, 0o777);
  await copyFile(join(app, "souls/voice-frontdesk/Soul.md"), join(input, "Soul.md"));
  await chmod(join(input, "Soul.md"), 0o644);
  const inputMount = `type=bind,src=${input},dst=/input,readonly`;
  const reportMount = `type=bind,src=${reports},dst=/reports`;
  run(["--mount", inputMount, "--mount", reportMount], "check", "/input/Soul.md", "--report", "/reports");
  const files = await readdir(reports);
  assert.equal(files.length, 1);
  assert.match(files[0], /^rfc1-check-[a-f0-9]{64}\.json$/);
  // Muster deliberately writes private report files. Read as their owner and
  // validate those bytes on the host with the package in the prepared context.
  const bytes = run([...node, "--mount", reportMount + ",readonly"], "-e",
    "process.stdout.write(require('node:fs').readFileSync(process.argv[1]))", "/reports/" + files[0]);
  const report = JSON.parse(bytes);
  const { validateReport } = await import(pathToFileURL(join(app, "dist/report/validate.js")).href);
  assert.deepEqual(validateReport(report), { valid: true, issues: [] });
  assert.equal(report.exitCode, 0);
  assert.equal(report.ok, true);

  const archive = join(stage, "image.tar");
  docker("image", "save", "--output", archive, configId);
  const member = name => execFileSync("tar", ["-xOf", archive, name]);
  assert.equal(JSON.parse(member("oci-layout")).imageLayoutVersion, "1.0.0");
  const { manifests } = JSON.parse(member("index.json"));
  assert.equal(manifests.length, 1);
  const [descriptor] = manifests;
  assert.equal(descriptor.mediaType, "application/vnd.oci.image.manifest.v1+json");
  assert.match(descriptor.digest, /^sha256:[a-f0-9]{64}$/);
  const manifest = member("blobs/sha256/" + descriptor.digest.slice(7));
  assert.equal(descriptor.size, manifest.length);
  assert.equal("sha256:" + createHash("sha256").update(manifest).digest("hex"), descriptor.digest);
  assert.equal(JSON.parse(manifest).config.digest, configId);
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(archive)) hash.update(chunk);
  const receipt = { ...meta, platform, base, nodeVersion: runtime[0], configId,
    manifestDigest: descriptor.digest, archiveSha256: hash.digest("hex") };
  await writeFile(join(stage, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n");
  await mkdir(output);
  reserved = true;
  await rename(stage, output);
  reserved = false;
  console.log(JSON.stringify(receipt));
} finally {
  if (reserved) await rm(output, { recursive: true, force: true });
  await rm(stage, { recursive: true, force: true });
  await rm(mounts, { recursive: true, force: true });
}
