// Prepare a fresh Docker context from the verified release and the lock at its source revision.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { dirname, join, resolve } from "node:path";

const [tarball, integrity, revision, lockfile, store, destination] = process.argv.slice(2);
if (!destination || !/^sha512-[A-Za-z0-9+/]{86}==$/.test(integrity) || !/^[a-f0-9]{40}$/.test(revision)) {
  throw new Error("Usage: node scripts/prepare-image.mjs <tarball> <sha512-integrity> <full-source-sha> <pnpm-lock.yaml> <pnpm-store> <new-context-dir>");
}
process.umask(0o022);
const output = resolve(destination);
const stage = await mkdtemp(join(dirname(output), ".prepare-image-"));
let reserved = false;
try {
  const snapshot = join(stage, "release.tgz");
  await copyFile(tarball, snapshot);
  const hash = createHash("sha512");
  for await (const chunk of createReadStream(snapshot)) hash.update(chunk);
  if (`sha512-${hash.digest("base64")}` !== integrity) throw new Error("Package integrity mismatch");

  const app = join(stage, "app");
  await mkdir(app);
  execFileSync("tar", ["-xzf", snapshot, "--strip-components=1", "-C", app, "package"]);
  const pkg = JSON.parse(await readFile(join(app, "package.json"), "utf8"));
  if (pkg.name !== "@ocelle/muster" || typeof pkg.version !== "string" ||
      !/^\d+\.\d+\.\d+$/.test(pkg.version) || pkg.bin?.muster !== "dist/cli/index.js") {
    throw new Error("Expected a stable @ocelle/muster release with its CLI");
  }

  // pnpm pack removes source-only configuration such as overrides. Install from
  // the release checkout and verify that it describes the sealed runtime graph.
  const closure = join(stage, "closure");
  await mkdir(closure);
  const manifest = join(dirname(resolve(lockfile)), "package.json");
  const source = JSON.parse(await readFile(manifest, "utf8"));
  for (const field of ["name", "dependencies", "optionalDependencies", "peerDependencies", "peerDependenciesMeta"]) {
    if (!isDeepStrictEqual(source[field], pkg[field])) throw new Error(`Release/source mismatch in ${field}`);
  }
  await copyFile(manifest, join(closure, "package.json"));
  await copyFile(lockfile, join(closure, "pnpm-lock.yaml"));
  const workspace = join(dirname(resolve(lockfile)), "pnpm-workspace.yaml");
  if (!existsSync(workspace)) {
    throw new Error(`Release source predates the secure-dependencies migration; pnpm-workspace.yaml is required beside ${resolve(lockfile)}`);
  }
  await copyFile(workspace, join(closure, "pnpm-workspace.yaml"));
  // Relative executable links keep host staging paths out of the image.
  execFileSync("pnpm", ["install", "--offline", "--prod", "--frozen-lockfile", "--ignore-scripts",
    "--config.prefer-symlinked-executables=true", "--package-import-method=copy", "--store-dir", resolve(store)], { cwd: closure, stdio: "inherit" });
  await rename(join(closure, "node_modules"), join(app, "node_modules"));
  await rm(closure, { recursive: true });
  // Keep runtime modules and pnpm's relative links, discard machine-local install metadata.
  for (const file of ["node_modules/.modules.yaml", "node_modules/.pnpm-workspace-state-v1.json", "node_modules/.pnpm/lock.yaml"]) {
    await rm(join(app, file), { force: true });
  }
  execFileSync("chmod", ["-R", "a+rX", app]);
  await rm(snapshot);
  const metadata = { name: pkg.name, version: pkg.version, revision, integrity };
  await writeFile(join(stage, "metadata.json"), JSON.stringify(metadata, null, 2) + "\n");
  await mkdir(output);
  reserved = true;
  await rename(stage, output);
  reserved = false;
  console.log(JSON.stringify(metadata));
} finally {
  if (reserved) await rm(output, { recursive: true, force: true });
  await rm(stage, { recursive: true, force: true });
}
