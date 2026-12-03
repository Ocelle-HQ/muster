import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";

const workflow = readFileSync(new URL("../../.github/workflows/release.yml", import.meta.url), "utf8");

it("guards the false-green semantic-release exit and isolates the bootstrap credential", () => {
  expect(workflow).toContain("node scripts/release-guard.mjs verify");
  expect(workflow.match(/secrets\.NPM_BOOTSTRAP_TOKEN/g)).toHaveLength(1);
  expect(workflow).not.toContain("secrets.NPM_TOKEN");
});

const guard = await import(new URL("../../scripts/release-guard.mjs", import.meta.url).href);
const sha = "a".repeat(40);
const legacySha = "af23d14946efa353b27f6ba67740463a315cf718";
const orphanSha = "ae3b38fc546734abb00c04360375f7f1aa7fac8b";
const name = "@ocelle/muster";
const version = "1.5.0";
const input = {sha, checkout:sha, eventSha:sha, manual:true, expectedVersion:version, name};
const expected = {action:"bootstrap",version};
const dist = {integrity:"sha512-"+Buffer.alloc(64,7).toString("base64"), tarball:"fixture",
  attestations:{url:"fixture", provenance:{predicateType:"https://slsa.dev/provenance/v1"}}};
const record = {name,"dist-tags":{latest:version},versions:{[version]:{name,version,dist}}};
function fake() {
  return {
    main:vi.fn(() => sha), ci:vi.fn(() => true), previous:vi.fn(() => ({tag:"v1.4.0",sha:orphanSha})),
    registry:vi.fn<()=>unknown>(() => undefined), legacy:vi.fn(() => true), abandoned:vi.fn(()=>true),
    analyze:vi.fn<()=>string|null>(() => "minor"), tag:vi.fn<()=>string|undefined>(),
    publish:vi.fn<()=>unknown>(() => ({nextRelease:{version,gitHead:sha}})),
  };
}

it("selects only the exact official successful push or explicit dispatch", () => {
  const env = {GITHUB_REF:"refs/heads/main",GITHUB_REPOSITORY:"Ocelle-HQ/muster",GITHUB_EVENT_NAME:"workflow_run"};
  const run = {head_repository:{full_name:"Ocelle-HQ/muster"},head_branch:"main",event:"push",conclusion:"success",head_sha:sha};
  expect(guard.sourceFor({workflow_run:run},env).sha).toBe(sha);
  for (const change of [{head_repository:{full_name:"example/muster"}},{head_branch:"branch"},{event:"pull_request"},
    {conclusion:"failure"},{head_sha:"main"}]) expect(()=>guard.sourceFor({workflow_run:{...run,...change}},env)).toThrow();
  const manual = {...env,GITHUB_EVENT_NAME:"workflow_dispatch"};
  const inputs = {approved_sha:sha,expected_version:version,bootstrap:"true"};
  expect(guard.sourceFor({inputs},manual)).toMatchObject({sha,manual:true,expectedVersion:version});
  expect(()=>guard.sourceFor({inputs:{...inputs,bootstrap:"false"}},manual)).toThrow();
  expect(()=>guard.sourceFor({inputs},{...manual,GITHUB_REF:"refs/heads/other"})).toThrow();
});

it("requires the reviewed identity, source, CI, analyzer forecast and historical scope", async () => {
  expect(await guard.decide(input,fake())).toEqual(expected);
  for (const change of [{name:"@garrison-hq/muster"},{checkout:legacySha},{eventSha:legacySha},{manual:false},{expectedVersion:"1.4.0"}])
    await expect(guard.decide({...input,...change},fake())).rejects.toThrow();
  for (const key of ["ci","legacy","abandoned"] as const) {
    const io = fake(); io[key].mockReturnValue(false);
    await expect(guard.decide(input,io)).rejects.toThrow();
  }
  const io = fake();
  io.previous.mockReturnValue({tag:"v1.4.0",sha:legacySha});
  await expect(guard.decide(input,io)).rejects.toThrow(/partial/);
  io.previous.mockReturnValue({tag:"v1.3.0",sha:legacySha});
  expect(await guard.decide({...input,expectedVersion:"1.4.0"},io)).toMatchObject({version:"1.4.0"});
  io.tag.mockReturnValue(sha);
  await expect(guard.decide(input,io)).rejects.toThrow(/already exists/);
});

it("distinguishes no-release, supersession, actual publish, current false green and genuine failures", async () => {
  const io = fake();
  io.main.mockReturnValueOnce(legacySha);
  expect(await guard.decide(input,io)).toEqual({action:"superseded"});
  expect(io.analyze).not.toHaveBeenCalled();
  io.analyze.mockReturnValueOnce(null);
  expect(await guard.decide({...input,manual:false},io)).toEqual({action:"no-release"});
  expect(await guard.execute(expected,input,io)).toEqual({action:"verify",version});
  io.publish.mockReturnValueOnce(false);
  await expect(guard.execute(expected,input,io)).rejects.toThrow(/Current releasable/);
  io.publish.mockReturnValueOnce(false);
  io.main.mockReturnValueOnce(sha).mockReturnValueOnce(sha).mockReturnValueOnce(legacySha);
  expect(await guard.execute(expected,input,io)).toEqual({action:"superseded"});
  io.publish.mockReturnValueOnce({nextRelease:{version:"9.0.0",gitHead:sha}});
  await expect(guard.execute(expected,input,io)).rejects.toThrow(/unexpected/);
  io.publish.mockImplementationOnce(()=>{throw new Error("provider timeout");});
  await expect(guard.execute(expected,input,io)).rejects.toThrow("provider timeout");
});

it("retries same-SHA via independent verification and only selects OIDC for later releases", async () => {
  const io = fake(); io.previous.mockReturnValue({tag:"v"+version,sha});
  await expect(guard.decide(input,io)).rejects.toThrow(/partial/);
  io.registry.mockReturnValue(record);
  expect(await guard.decide(input,io)).toEqual({action:"verify",version});
  expect(io.publish).not.toHaveBeenCalled();
  io.previous.mockReturnValue({tag:"v"+version,sha:legacySha});
  await expect(guard.decide(input,io)).rejects.toThrow(/existing package/);
  const complete = priorRelease();
  expect(await guard.decide({...input,manual:false},complete)).toEqual({action:"oidc",version:"1.6.0"});
  expect(complete.smoke).toHaveBeenCalledWith(version,dist,false);
  io.registry.mockReturnValue({...record,"dist-tags":{latest:"1.6.0"}});
  await expect(guard.decide({...input,manual:false},io)).rejects.toThrow(/disagree/);
});

it.each(["missing GitHub release","missing signed proof","wrong signed SHA"])(
  "blocks a next-head OIDC release after a partial publication: %s", async failure => {
    const io = priorRelease();
    if (failure === "missing GitHub release") io.release.mockReturnValue(false);
    if (failure === "missing signed proof") io.smoke.mockReturnValue({verified:[]});
    if (failure === "wrong signed SHA") io.smoke.mockReturnValue(verification().smoke());
    const next = {...input,manual:false};
    await expect(guard.decide(next,io)).rejects.toThrow();
    await expect(guard.execute({action:"oidc",version:"1.6.0"},next,io)).rejects.toThrow();
    expect(io.publish).not.toHaveBeenCalled();
  });

function priorRelease() {
  const io = {...fake(), ...verification(legacySha)};
  io.previous.mockReturnValue({tag:"v"+version,sha:legacySha});
  return io;
}

function statement(source = sha) {
  return {predicateType:"https://slsa.dev/provenance/v1",subject:[{name:"pkg:npm/%40ocelle/muster@"+version,digest:{sha512:Buffer.alloc(64,7).toString("hex")}}],
    predicate:{buildDefinition:{externalParameters:{workflow:{repository:"https://github.com/Ocelle-HQ/muster",path:".github/workflows/release.yml",ref:"refs/heads/main"}},
      resolvedDependencies:[{uri:"git+https://github.com/Ocelle-HQ/muster@refs/heads/main",digest:{gitCommit:source}}]}}};
}
function verification(source = sha) {
  const payload = Buffer.from(JSON.stringify(statement(source))).toString("base64");
  return {registry:vi.fn<()=>unknown>(()=>record),tag:vi.fn((requested:string)=>requested === version ? source : undefined),release:vi.fn(()=>true),
    smoke:vi.fn<()=>unknown>(()=>({verified:[{name,version,attestationBundles:[{predicateType:"https://slsa.dev/provenance/v1",bundle:{dsseEnvelope:{payload}}}]}]}))};
}
it("requires verified registry, tag, release, signed subject, workflow, SHA, tarball and installed CLI", async () => {
  const good = verification(); await guard.verifyPublication(version,sha,good);
  await expect(guard.verifyPublication(version,sha,verification(),{expectedIntegrity:dist.integrity})).resolves.toMatchObject({integrity:dist.integrity});
  await expect(guard.verifyPublication(version,sha,verification(),{expectedIntegrity:"wrong"})).rejects.toThrow(/admitted candidate/);
  expect(good.smoke).toHaveBeenCalledWith(version,dist,true);
  for (const mutate of [
    (io:ReturnType<typeof verification>)=>io.registry.mockReturnValue(null),
    (io:ReturnType<typeof verification>)=>io.registry.mockReturnValue({...record,"dist-tags":{latest:"1.3.0"}}),
    (io:ReturnType<typeof verification>)=>io.registry.mockReturnValue({...record,versions:{[version]:{name,version,dist:{...dist,attestations:undefined}}}}),
    (io:ReturnType<typeof verification>)=>io.tag.mockReturnValue(orphanSha),
    (io:ReturnType<typeof verification>)=>io.release.mockReturnValue(false),
    (io:ReturnType<typeof verification>)=>io.smoke.mockReturnValue({verified:[{name:"other",version,attestationBundles:[]}]}),
    (io:ReturnType<typeof verification>)=>io.smoke.mockImplementation(()=>{throw new Error("invalid signature or tarball");}),
  ]) {
    const io = verification(); mutate(io); await expect(guard.verifyPublication(version,sha,io)).rejects.toThrow();
  }
  for (const field of ["workflow","sha","digest","subject"]) {
    const proof = statement();
    if (field === "workflow") proof.predicate.buildDefinition.externalParameters.workflow.path = ".github/workflows/other.yml";
    if (field === "sha") proof.predicate.buildDefinition.resolvedDependencies[0]!.digest.gitCommit = orphanSha;
    if (field === "digest") proof.subject[0]!.digest.sha512 = "bad";
    if (field === "subject") proof.subject[0]!.name = "pkg:npm/muster";
    expect(()=>guard.verifyStatement(proof,version,sha,dist.integrity)).toThrow(/provenance/);
  }
});

it("hands off only a signed exact release and limits the latest exemption to historical image verification", async () => {
  const io = verification();
  io.registry.mockReturnValue({...record, "dist-tags": {latest:"9.0.0"}});
  await expect(guard.verifyPublication(version, sha, io)).rejects.toThrow(/latest/);
  await expect(guard.verifyPublication(version, sha, io, {requireLatest:false})).resolves.toEqual({
    action:"verified", version, source:sha, integrity:dist.integrity,
  });
  io.smoke.mockReturnValue({verified:[]});
  await expect(guard.verifyPublication(version, sha, io, {requireLatest:false})).rejects.toThrow(/signed/);
});

it("restricts image recovery to the main workflow and matches its exact manually reviewed inputs", () => {
  const request = {RELEASE_VERSION:"2.0.0", RELEASE_SOURCE:sha, GITHUB_REPOSITORY:"Ocelle-HQ/muster",
    GITHUB_REF:"refs/heads/main", GITHUB_EVENT_NAME:"workflow_dispatch",
    GITHUB_WORKFLOW_REF:"Ocelle-HQ/muster/.github/workflows/container-release.yml@refs/heads/main"};
  const event = {inputs:{release_version:"2.0.0", source_sha:sha}};
  expect(guard.imageRequest(event,request)).toEqual({version:"2.0.0",sha,manual:true});
  for (const change of [{GITHUB_REF:"refs/heads/dev"},{GITHUB_EVENT_NAME:"pull_request"},
    {GITHUB_REPOSITORY:"someone/muster"},{RELEASE_SOURCE:orphanSha},{RELEASE_VERSION:"2.0.1"}]) {
    expect(()=>guard.imageRequest(event,{...request,...change})).toThrow();
  }
  for (const v of ["1.5.0","2.0.0-rc.1","02.0.0","2.00.0"]) {
    expect(()=>guard.imageRequest({inputs:{...event.inputs,release_version:v}},{...request,RELEASE_VERSION:v})).toThrow();
  }
  const caller = {...request,GITHUB_WORKFLOW_REF:"Ocelle-HQ/muster/.github/workflows/release.yml@refs/heads/main",
    GITHUB_EVENT_NAME:"workflow_run",RELEASE_ACTION:"verified", RELEASE_INTEGRITY:dist.integrity};
  expect(guard.imageRequest({},caller).manual).toBe(false);
  for (const change of [{RELEASE_ACTION:"no-release"},{RELEASE_INTEGRITY:""},{GITHUB_EVENT_NAME:"pull_request"}]) {
    expect(()=>guard.imageRequest({},{...caller,...change})).toThrow();
  }
});

it("requires the official workflow and candidate for controlled automatic and manual smoke", () => {
  const env = {GITHUB_REF:"refs/heads/main",GITHUB_REPOSITORY:"Ocelle-HQ/muster",GITHUB_EVENT_NAME:"workflow_dispatch",
    GITHUB_ACTIONS:"true",GITHUB_WORKFLOW_REF:"Ocelle-HQ/muster/.github/workflows/release.yml@refs/heads/main",
    GITHUB_SHA:sha,GITHUB_RUN_ID:"12",GITHUB_RUN_ATTEMPT:"1",RELEASE_MODE:"bootstrap",RELEASE_VERSION:version};
  const event = {inputs:{approved_sha:sha,expected_version:version,bootstrap:"true"}};
  expect(()=>guard.controlledSource(event,env,sha,version)).not.toThrow();
  for (const change of [{GITHUB_ACTIONS:"false"},{GITHUB_WORKFLOW_REF:"other"},{GITHUB_SHA:legacySha},{RELEASE_MODE:"oidc"},
    {GITHUB_EVENT_NAME:"pull_request"},{GITHUB_RUN_ID:""},{GITHUB_RUN_ATTEMPT:"0"},{RELEASE_VERSION:"1.2.3"}])
    expect(()=>guard.controlledSource(event,{...env,...change},sha,version)).toThrow();
  const automatic = {workflow_run:{head_repository:{full_name:env.GITHUB_REPOSITORY},head_branch:"main",event:"push",
    conclusion:"success",head_sha:sha}};
  expect(()=>guard.controlledSource(automatic,{...env,GITHUB_EVENT_NAME:"workflow_run",RELEASE_MODE:"oidc"},sha,version)).not.toThrow();
});

it("requires admitted integrity for fresh publication verification on both routes", () => {
  expect(guard.expectedPublishedIntegrity({VERIFY_RELEASE_PLAN_ACTION:"verify"})).toBeUndefined();
  expect(()=>guard.expectedPublishedIntegrity({})).toThrow(/admitted tarball integrity/);
  for (const action of ["bootstrap","oidc"]) {
    expect(()=>guard.expectedPublishedIntegrity({VERIFY_RELEASE_PLAN_ACTION:action})).toThrow(/admitted tarball integrity/);
    expect(()=>guard.expectedPublishedIntegrity({VERIFY_RELEASE_PLAN_ACTION:action,EXPECTED_PUBLISHED_INTEGRITY:""}))
      .toThrow(/admitted tarball integrity/);
    expect(guard.expectedPublishedIntegrity({VERIFY_RELEASE_PLAN_ACTION:action,EXPECTED_PUBLISHED_INTEGRITY:dist.integrity}))
      .toBe(dist.integrity);
  }
});

it("requires independently bound controlled observations and a successful upload at either publication boundary", async () => {
  const {createHash}=await import("node:crypto");
  for (const action of ["bootstrap","oidc"]) {
    const nextVersion=action==="bootstrap" ? version : "1.6.0";
    const results=["valid_persona","invalid_persona","cts_suite","graded_behavior"].map((scenario,index)=>({
      requirement:"FR-002",scenario,attempt:1,status:"passed",nativeExit:index===1 ? 1:0,observationSha256:"b".repeat(64),
    }));
    const folder=mkdtempSync(join(tmpdir(),"release-guard-tarball-"));
    try {
      mkdirSync(join(folder,"package"));
      writeFileSync(join(folder,"package/package.json"),JSON.stringify({
        name,version:nextVersion,bin:{muster:"dist/cli/index.js"},publishConfig:{access:"public"},
      }));
      const tarball=join(folder,"candidate.tgz");
      execFileSync("tar",["-czf",tarball,"-C",folder,"package/package.json"]);
      const bytes=readFileSync(tarball);
      const integrity="sha512-"+createHash("sha512").update(bytes).digest("base64");
      const candidate={integrity,run:"12",attempt:"1",mutation:"none"};
      const tuple=results.map(r=>[r.requirement,r.scenario,r.attempt,r.status,r.nativeExit,r.observationSha256]);
      const evidenceDigest=createHash("sha256").update(JSON.stringify([sha,nextVersion,integrity,"12","1","controlled","none",true,tuple])).digest("hex");
      const receipt={...candidate,source:sha,version:nextVersion,mode:"controlled",ready:true,verified:true,passed:4,exercised:4,results,evidenceDigest};
      const upload={result:"success",id:"123",digest:"e".repeat(64)};
      const archive={result:"success",id:"456",digest:"f".repeat(64)};
      const io=action==="bootstrap" ? fake() : priorRelease();
      io.publish.mockReturnValue({nextRelease:{version:nextVersion,gitHead:sha}});
      const run=(r:typeof receipt,u:typeof upload,c:typeof archive|null=archive)=>guard.publishAfterSmoke({action,version:nextVersion},{...input,manual:action==="bootstrap"},io,
        {candidate:{...candidate,evidenceDigest},receipt:r,smokeStatus:"success",upload:u,archive:c,tarball});
      for (const [r,u] of [[{...receipt,mode:"rehearsal"},upload],[{...receipt,evidenceDigest:"0".repeat(64)},upload],
        [receipt,{...upload,result:"failure"}]] as const) {
        let refused=false;try {await run(r,u);}catch {refused=true;}
        expect(io.publish).not.toHaveBeenCalled();expect(refused).toBe(true);
      }
      for (const invalid of [null,{...archive,id:upload.id},{...archive,id:"0"},{...archive,id:""},
        {...archive,result:"failure"},{...archive,digest:"bad"}]) {
        await expect(run(receipt,upload,invalid)).rejects.toThrow(/candidate artifact/);
        expect(io.publish).not.toHaveBeenCalled();
      }
      writeFileSync(tarball,"wrong bytes");
      await expect(run(receipt,upload)).rejects.toThrow(/integrity/);
      expect(io.publish).not.toHaveBeenCalled();
      writeFileSync(tarball,bytes);
      await expect(run(receipt,upload)).resolves.toEqual({action:"verify",version:nextVersion,integrity});
      expect(io.publish).toHaveBeenCalledExactlyOnceWith({path:tarball,version:nextVersion,integrity,source:sha,action});
    } finally { rmSync(folder,{recursive:true,force:true}); }
  }
});
