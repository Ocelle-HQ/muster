import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { analyzeCommits } from "@semantic-release/commit-analyzer";
import { verifyCandidateTarball } from "./release-tarball-plugin.mjs";

const name = "@ocelle/muster";
const repository = "Ocelle-HQ/muster";
const origin = "https://github.com/" + repository;
const registry = "https://registry.npmjs.org";
const abandonedTag = "v1.4.0";
const abandonedSha = "ae3b38fc546734abb00c04360375f7f1aa7fac8b";
const legacySha = "af23d14946efa353b27f6ba67740463a315cf718";
const legacyTag = "v1.3.0";
const registryPath = registry + "/@ocelle%2fmuster";
const ref = "refs/heads/main";
const workflowPath = ".github/workflows/release.yml";
const requireState = (condition, message) => { if (!condition) throw new Error(message); };

export function sourceFor(event, env) {
  requireState(env.GITHUB_REPOSITORY === repository && env.GITHUB_REF === ref, "Expected official main workflow");
  const manual = env.GITHUB_EVENT_NAME === "workflow_dispatch";
  const run = event.workflow_run;
  if (manual) {
    requireState(event.inputs?.bootstrap === "true" && /^\d+\.\d+\.\d+$/.test(event.inputs.expected_version), "Explicit bootstrap approval required");
  } else {
    requireState(env.GITHUB_EVENT_NAME === "workflow_run" && run?.conclusion === "success" &&
      run.event === "push" && run.head_branch === "main" && run.head_repository?.full_name === repository,
      "Expected successful main push CI from official repository");
  }
  const sha = manual ? event.inputs.approved_sha : run.head_sha;
  requireState(/^[a-f0-9]{40}$/.test(sha), "Expected full approved SHA");
  return {sha, manual, expectedVersion:manual ? event.inputs.expected_version : undefined};
}

export function controlledSource(event, env, sha, version) {
  const request = sourceFor(event,env);
  requireState(env.GITHUB_ACTIONS === "true" &&
    env.GITHUB_WORKFLOW_REF === repository+"/"+workflowPath+"@"+ref &&
    request.sha === sha && env.GITHUB_SHA === sha && env.RELEASE_VERSION === version &&
    /^[1-9]\d*$/.test(env.GITHUB_RUN_ID) && /^[1-9]\d*$/.test(env.GITHUB_RUN_ATTEMPT) &&
    (request.manual ? env.RELEASE_MODE === "bootstrap" && request.expectedVersion === version : env.RELEASE_MODE === "oidc"),
    "Expected current official release smoke candidate");
}

function bump(tag, kind) {
  const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag);
  requireState(match, "Missing stable release history");
  const [major, minor, patch] = match.slice(1).map(Number);
  if (kind === "major") return `${major+1}.0.0`;
  if (kind === "minor") return `${major}.${minor+1}.0`;
  requireState(kind === "patch", "Unexpected release type");
  return `${major}.${minor}.${patch+1}`;
}

export async function decide(input, io) {
  requireState(input.name === name && input.checkout === input.sha, "Unexpected package or checkout SHA");
  if (await io.main() !== input.sha) return {action:"superseded"};
  requireState(input.eventSha === input.sha, "Workflow attestation source differs from checkout");
  if (input.manual) requireState(await io.ci(), "Bootstrap requires successful main CI on approved SHA");
  const previous = await io.previous();
  const published = await io.registry();
  const previousVersion = previous.tag.slice(1);
  if (previous.sha === input.sha) {
    requireState(published?.versions?.[previousVersion] && (!input.manual || previousVersion === input.expectedVersion),
      "Release tag already exists without matching registry version; inspect partial release");
    return {action:"verify", version:previousVersion};
  }
  if (published) {
    requireState(published.name === name && published["dist-tags"]?.latest === previousVersion &&
      published.versions?.[previousVersion], "Registry and latest release tag disagree; inspect partial release");
    requireState(!input.manual, "Bootstrap cannot publish over an existing package");
  } else {
    requireState(await io.legacy(), "Missing or conflicting legacy v1.3.0 history");
    const recognized = previous.tag === legacyTag && previous.sha === legacySha ||
      previous.tag === abandonedTag && previous.sha === abandonedSha && await io.abandoned();
    requireState(recognized, "Unrecognized partial release history");
  }
  const kind = await io.analyze(previous.tag);
  if (!kind) {
    requireState(!input.manual, "No approved bootstrap release predicted");
    return {action:"no-release"};
  }
  const version = bump(previous.tag, kind);
  requireState(!await io.tag(version) && !published?.versions?.[version], "Version already exists; inspect partial release");
  if (!published) requireState(input.manual && version === input.expectedVersion, "Explicit bootstrap and matching forecast required");
  if (published) {
    await verifyPublication(previousVersion, previous.sha, io, {record:published, checkCli:false});
  }
  return {action:published ? "oidc" : "bootstrap", version};
}

export async function execute(expected, input, io, candidate) {
  const decision = await decide(input, io);
  if (decision.action === "superseded") return decision;
  requireState(decision.action === expected.action && decision.version === expected.version, "Release decision changed before publish");
  if (await io.main() !== input.sha) return {action:"superseded"};
  const result = await io.publish(candidate);
  if (!result) {
    if (await io.main() !== input.sha) return {action:"superseded"};
    throw new Error("Current releasable head produced no release");
  }
  requireState(result.nextRelease?.version === expected.version && result.nextRelease.gitHead === input.sha,
    "semantic-release published unexpected version or SHA");
  return {action:"verify", version:expected.version, ...(candidate && {integrity:candidate.integrity})};
}

export function verifyStatement(statement, version, sha, integrity) {
  const definition = statement.predicate?.buildDefinition;
  const workflow = definition?.externalParameters?.workflow;
  const subject = statement.subject?.[0];
  const hex = Buffer.from(integrity.slice(7), "base64").toString("hex");
  requireState(statement.predicateType === "https://slsa.dev/provenance/v1" &&
    statement.subject?.length === 1 && subject.name === `pkg:npm/%40ocelle/muster@${version}` &&
    subject.digest?.sha512 === hex && workflow?.repository === origin &&
    workflow.path === workflowPath && workflow.ref === ref &&
    definition.resolvedDependencies?.some(d => d.uri === `git+${origin}@${ref}` && d.digest?.gitCommit === sha),
    "Unexpected provenance subject, workflow, digest or source SHA");
}

export function expectedPublishedIntegrity(env) {
  const action = env.VERIFY_RELEASE_PLAN_ACTION;
  const integrity = env.EXPECTED_PUBLISHED_INTEGRITY;
  if (action === "verify" && !integrity) return undefined;
  requireState(["verify","bootstrap","oidc"].includes(action) && typeof integrity === "string" &&
    /^sha512-[A-Za-z0-9+/]{86}==$/.test(integrity), "Missing admitted tarball integrity for release verification");
  return integrity;
}

export async function verifyPublication(version, sha, io, {record, checkCli = true, requireLatest = true, expectedIntegrity} = {}) {
  record ??= await io.registry();
  const pkg = record?.versions?.[version];
  requireState(record?.name === name && (!requireLatest || record["dist-tags"]?.latest === version) && pkg?.name === name &&
    pkg.version === version && typeof pkg.dist?.integrity === "string" && /^sha512-[A-Za-z0-9+/]{86}==$/.test(pkg.dist.integrity),
    "Missing exact published package, latest version or SHA-512 integrity");
  requireState(expectedIntegrity === undefined || pkg.dist.integrity === expectedIntegrity,
    "Published tarball integrity differs from the admitted candidate");
  requireState(await io.tag(version) === sha && await io.release(version), "Release tag or GitHub release mismatch");
  const attestation = pkg.dist.attestations;
  requireState(attestation?.provenance?.predicateType === "https://slsa.dev/provenance/v1" && attestation.url,
    "Missing registry provenance");
  const audit = await io.smoke(version, pkg.dist, checkCli);
  const target = audit.verified?.find(entry => entry.name === name && entry.version === version);
  const proof = target?.attestationBundles?.find(a => a.predicateType === "https://slsa.dev/provenance/v1");
  requireState(proof?.bundle?.dsseEnvelope?.payload, "Missing signed provenance for installed target");
  verifyStatement(JSON.parse(Buffer.from(proof.bundle.dsseEnvelope.payload, "base64").toString()), version, sha, pkg.dist.integrity);
  return {action:"verified", version, source:sha, integrity:pkg.dist.integrity};
}

function run(cmd, args, options = {}) {
  return execFileSync(cmd, args, {encoding:"utf8", timeout:120_000, ...options}).trim();
}
function git(...args) { return run("git", args); }
async function get(url, allowMissing = false) {
  const target = new URL(url);
  requireState(target.origin === registry, "Unexpected registry origin");
  const response = await fetch(target, {redirect:"error", signal:AbortSignal.timeout(30_000)});
  if (allowMissing && response.status === 404) return null;
  requireState(response.ok, `Registry request failed: ${response.status}`);
  return response;
}
function refs(pattern) {
  return git("ls-remote", "origin", pattern, pattern+"^{}").split("\n").filter(Boolean).map(s => s.split(/\s+/));
}
function tag(version) {
  const remote = refs("refs/tags/v"+version);
  return (remote.find(([,r]) => r.endsWith("^{}")) ?? remote[0])?.[0];
}

export async function analyzeRange(previous, sha) {
  const ids = git("rev-list",previous+".."+sha).split("\n").filter(Boolean);
  const commits = ids.map(hash => ({hash,message:git("show","-s","--format=%B",hash)}));
  const config = JSON.parse(readFileSync(".releaserc.json","utf8"));
  const analyzer = config.plugins.find(p => Array.isArray(p) && p[0] === "@semantic-release/commit-analyzer");
  requireState(analyzer, "Missing configured commit analyzer");
  return analyzeCommits(analyzer[1], {cwd:process.cwd(), commits, logger:{log(){}}});
}

function realIO(input) {
  return {
    main: () => refs(ref)[0]?.[0],
    ci: () => {
      const runs = JSON.parse(run("gh", ["api", `repos/${repository}/actions/workflows/ci.yml/runs?event=push&branch=main&head_sha=${input.sha}`])).workflow_runs;
      return runs[0]?.head_sha === input.sha && runs[0]?.conclusion === "success";
    },
    previous: () => {
      const previous = git("tag","--merged",input.sha,"--list","v*","--sort=-version:refname").split("\n").find(t => /^v\d+\.\d+\.\d+$/.test(t));
      requireState(previous, "Missing release tag");
      const sha = git("rev-parse",previous+"^{}");
      requireState(tag(previous.slice(1)) === sha, "Local and remote release tag differ");
      return {tag:previous, sha};
    },
    registry: async () => (await get(registryPath,true))?.json(),
    legacy: async () => {
      const pkg = await (await get(registry+"/@garrison-hq%2fmuster/1.3.0")).json();
      return pkg.name === "@garrison-hq/muster" && pkg.version === "1.3.0" &&
        (!pkg.gitHead || pkg.gitHead === legacySha) && tag("1.3.0") === legacySha &&
        git("merge-base",legacySha,input.sha) === legacySha;
    },
    abandoned: async () => {
      const old = await get(registry+"/@garrison-hq%2fmuster/1.4.0",true);
      const release = await fetch(origin.replace("github.com","api.github.com/repos")+"/releases/tags/v1.4.0",
        {signal:AbortSignal.timeout(30_000),redirect:"error"});
      return !old && release.status === 404;
    },
    tag,
    analyze: previous => analyzeRange(previous,input.sha),
    publish: async candidate => {
      requireState(candidate, "Missing admitted release candidate");
      const config = JSON.parse(readFileSync(".releaserc.json","utf8"));
      const plugin = "./scripts/release-tarball-plugin.mjs";
      requireState(config.plugins.filter(entry=>entry === plugin).length === 1 &&
        !config.plugins.some(entry=>(Array.isArray(entry) ? entry[0] : entry) === "@semantic-release/npm"),
        "Expected only the exact tarball npm publisher");
      const plugins = config.plugins.map(entry=>entry === plugin ? [plugin,{candidate}] : entry);
      return (await import("semantic-release")).default({plugins});
    },
    release: version => {
      const release = JSON.parse(run("gh",["api",`repos/${repository}/releases/tags/v${version}`]));
      return !release.draft && !release.prerelease && release.tag_name === "v"+version;
    },
    smoke: async (version, dist, checkCli) => {
      const dir = mkdtempSync(join(tmpdir(),"muster-release-"));
      try {
        const tarball = Buffer.from(await (await get(dist.tarball)).arrayBuffer());
        requireState("sha512-"+createHash("sha512").update(tarball).digest("base64") === dist.integrity, "Tarball integrity mismatch");
        writeFileSync(join(dir,"package.json"), '{"name":"muster-release-smoke","version":"0.0.0","private":true}');
        run("npm",["install","--ignore-scripts","--no-audit","--registry",registry,name+"@"+version],{cwd:dir});
        const installed = JSON.parse(readFileSync(join(dir,"node_modules",name,"package.json"),"utf8"));
        requireState(installed.name === name && installed.version === version, "Installed identity mismatch");
        const lock = JSON.parse(readFileSync(join(dir,"package-lock.json"),"utf8"));
        requireState(lock.packages["node_modules/"+name]?.integrity === dist.integrity, "Installed tarball integrity mismatch");
        const audit = JSON.parse(run("npm",["audit","signatures","--json","--include-attestations","--registry",registry],
          {cwd:dir,maxBuffer:32*1024*1024}));
        if (!checkCli) return audit;
        const bin = join(dir,"node_modules/.bin/muster");
        requireState(run(bin,["--version"],{cwd:dir}) === version, "Installed executable version mismatch");
        requireState(run(bin,["check","--help"],{cwd:dir}).includes("--report"), "Installed check help lacks report option");
        for (const artifact of ["schemas/report-v1.json","fixtures/report/check.json","fixtures/report/check.junit.xml"]) {
          requireState(readFileSync(join(dir,"node_modules",name,artifact)).length > 0, "Missing packaged "+artifact);
        }
        return audit;
      } finally { rmSync(dir,{recursive:true,force:true}); }
    },
  };
}

export async function publishAfterSmoke(expected,input,io,evidence) {
  const {admitCandidate} = await import("./release-smoke-evidence.mjs");
  try {
    admitCandidate("controlled",{...evidence.candidate,source:input.sha,version:expected.version,mutation:"none"},
      evidence.receipt,evidence.smokeStatus,evidence.upload);
  } catch {
    throw new Error("Release smoke evidence did not authorize publication");
  }
  const archive = evidence.archive;
  requireState(archive?.result === "success" && typeof archive.id === "string" && /^[1-9]\d*$/.test(archive.id) &&
    typeof archive.digest === "string" && /^[a-f0-9]{64}$/.test(archive.digest) && archive.id !== evidence.upload.id,
    "Release candidate artifact upload did not authorize publication");
  const candidate = {path:evidence.tarball,version:expected.version,source:input.sha,action:expected.action,
    integrity:evidence.candidate.integrity};
  verifyCandidateTarball(candidate.path,candidate);
  return execute(expected,input,io,candidate);
}

function readSmokeReceipt(value) {
  try {
    requireState(typeof value === "string" && value.length <= 16384, "Invalid release smoke receipt");
    return JSON.parse(value);
  } catch { throw new Error("Invalid release smoke receipt"); }
}

function output(decision) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Release decision: **${decision.action}** ${decision.version ?? ""}\n`);
  if (decision.action === "verified") {
    appendFileSync(process.env.GITHUB_OUTPUT, `source=${decision.source}\n`);
  }
  if (decision.integrity) appendFileSync(process.env.GITHUB_OUTPUT, `integrity=${decision.integrity}\n`);
  appendFileSync(process.env.GITHUB_OUTPUT, `action=${decision.action}\nversion=${decision.version ?? ""}\n`);
}
export function imageRequest(event, env) {
  const {RELEASE_VERSION:version, RELEASE_SOURCE:sha} = env;
  const official = repository + "/.github/workflows/";
  const manual = env.GITHUB_WORKFLOW_REF === official+"container-release.yml@"+ref &&
    env.GITHUB_EVENT_NAME === "workflow_dispatch" && event.inputs?.release_version === version && event.inputs?.source_sha === sha;
  const automatic = env.GITHUB_WORKFLOW_REF === official+"release.yml@"+ref &&
    ["workflow_dispatch","workflow_run"].includes(env.GITHUB_EVENT_NAME) && env.RELEASE_ACTION === "verified" &&
    typeof env.RELEASE_INTEGRITY === "string" && /^sha512-[A-Za-z0-9+/]{86}==$/.test(env.RELEASE_INTEGRITY);
  requireState(env.GITHUB_REPOSITORY === repository && env.GITHUB_REF === ref && (manual || automatic) &&
    typeof version === "string" && /^(?:[2-9]|[1-9]\d+)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(version) &&
    typeof sha === "string" && /^[a-f0-9]{40}$/.test(sha), "Expected reviewed main image workflow and stable release source");
  return {version,sha,manual};
}

async function cli(mode, env) {
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,"utf8"));
  const manifest = JSON.parse(readFileSync("package.json","utf8"));
  requireState(!manifest.private && manifest.publishConfig?.access === "public" &&
    (!manifest.publishConfig.registry || new URL(manifest.publishConfig.registry).origin === registry), "Expected a public npm package");
  if (mode === "verify-image") {
    const {version,sha,manual} = imageRequest(event,env);
    requireState(manifest.name === name && git("rev-parse","HEAD") === env.GITHUB_SHA && git("merge-base",sha,"HEAD") === sha,
      "Release source must be in the reviewed main history");
    const verified = await verifyPublication(version,sha,realIO({sha}),{requireLatest:!manual});
    requireState(manual || verified.integrity === env.RELEASE_INTEGRITY, "Verified npm integrity differs from handoff");
    return output(verified);
  }
  const input = {...sourceFor(event,env), eventSha:env.GITHUB_SHA, checkout:git("rev-parse","HEAD"),
    name:manifest.name};
  const io = realIO(input);
  if (mode === "plan") return output(await decide(input,io));
  if (mode === "smoke-preflight" || mode === "publish") {
    controlledSource(event,env,input.sha,env.RELEASE_VERSION);
    if (mode === "smoke-preflight") {
      const current = await decide(input,io);
      requireState(current.action === env.RELEASE_MODE && current.version === env.RELEASE_VERSION, "Release plan changed");
      return;
    }
    requireState(env.RELEASE_MODE === "bootstrap" ? Boolean(env.NPM_TOKEN) : env.RELEASE_MODE === "oidc" && !env.NPM_TOKEN, "Unexpected release credential mode");
    return output(await publishAfterSmoke({action:env.RELEASE_MODE,version:env.RELEASE_VERSION},input,io,{
      candidate:{integrity:env.CANDIDATE_INTEGRITY,evidenceDigest:env.SMOKE_EVIDENCE_DIGEST,run:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT},
      archive:{result:env.CANDIDATE_UPLOAD_RESULT,id:env.CANDIDATE_ARTIFACT_ID,digest:env.CANDIDATE_ARTIFACT_DIGEST},
      tarball:env.CANDIDATE_TARBALL,smokeStatus:env.SMOKE_RESULT,receipt:readSmokeReceipt(env.SMOKE_RECEIPT),
      upload:{result:env.SMOKE_UPLOAD_RESULT,id:env.SMOKE_ARTIFACT_ID,digest:env.SMOKE_ARTIFACT_DIGEST},
    }));
  }
  requireState(mode === "verify" && input.name === name && input.checkout === input.sha, "Unexpected verification source");
  output(await verifyPublication(env.RELEASE_VERSION,input.sha,io,{expectedIntegrity:expectedPublishedIntegrity(env)}));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await cli(process.argv[2],process.env);
}
