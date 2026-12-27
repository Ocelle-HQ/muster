import { mkdtemp, mkdir, writeFile, rm, symlink, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { createReportInputCapture } from "../../src/core/report/binding.js";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { checkCursorRulesDirectory } from "../../src/adapters/cursor-rules/index.js";

let root: string;
beforeEach(async () => { root = await mkdtemp(join(tmpdir(),"muster-cursor-")); });
afterEach(async () => { await rm(root,{recursive:true,force:true}); });
const header = (yaml:string) => "---\n" + yaml + "\n---\nBody-only-nonce";
async function fixture(name:string, body:string|Buffer) {
  const path = join(root,name);
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,body);
}

it.each([
  ["alwaysApply: true","always",[]],
  ["alwaysApply: true\nglobs: '*.ts'\ndescription: When relevant","always",[]],
  ["alwaysApply: false\nglobs: '**/*.ts'\ndescription: When relevant","auto-attached",[]],
  ["globs: 'docs/**/*.md, docs/**/*.mdx'","auto-attached",[]],
  ["globs: '{foo,bar}/[x,y]/**, (a,b), c\\,d'","auto-attached",[]],
  ["globs: 'nonexistent/**/*.md'","auto-attached",[]],
  ["alwaysApply: false\ndescription: Guidelines","agent-requested",[]],
  ["alwaysApply: false","manual",["manual-only"]],
  ["description: '  '","manual",["manual-only"]],
  ["","manual",["manual-only"]],
  ["alwaysApply: 'false'","indeterminate",["always-apply"]],
  ["description: false","indeterminate",["description"]],
  ["globs: 'src/**,,docs/**'","indeterminate",["globs"]],
  ["alwaysApply: true\nglobs: ','","always",["globs"]],
  ["globs: [a,b]","indeterminate",["globs"]],
  ["globs: ''","indeterminate",["globs"]],
  ["globs: 'a,'","indeterminate",["globs"]],
  ["globs: ',a'","indeterminate",["globs"]],
  ["defaults: &x valid\ndescription: *x","indeterminate",["description"]],
  ["unknown: {thing: 23}\nalwaysApply: true","always",[]],
  ["unknown: !local arbitrary\nalwaysApply: true","always",[]],
  ["description: !local custom","indeterminate",["description"]],
  ["globs: '*.ts'\ndescription: 3","auto-attached",["description"]],
  ["description: one\ndescription: two","indeterminate",["yaml"]],
  ["[broken","indeterminate",["yaml"]],
  ["[one, two]","indeterminate",["yaml"]],
] as const)("classifies %s", async (metadata,type,rules) => {
  await fixture("example.mdc",header(metadata));
  const result = await checkCursorRulesDirectory(root);
  expect(result.files).toEqual([{path:"example.mdc",type}]);
  expect(result.findings.map(f => f.rule)).toEqual(rules);
  expect(result.ok).toBe(!rules.some(r => r !== "manual-only"));
  expect(JSON.stringify(result)).not.toContain("Body-only-nonce");
  const rubric = await readFile("docs/rubric/cursor-rules.md","utf8");
  for (const f of result.findings) {
    expect(f.helpUri).toMatch(new RegExp("cursor-rules.md#" + f.rule + "$"));
    expect(rubric.toLowerCase()).toContain("## " + f.rule.replaceAll("-"," "));
  }
});

it("preserves directory-relative inventory, deterministic order and individual rubric anchors",async () => {
  await fixture("z/rule.mdc",header("alwaysApply: true").replaceAll("\n","\r\n"));
  await fixture("a/rule.mdc","no metadata");
  await fixture("ignored.md",Buffer.from([255]));
  await fixture("bad.mdc",Buffer.from([255]));
  await fixture("open.mdc","---\nalwaysApply: true");
  await fixture("other.txt","ignored");
  await symlink(join(root,"z"),join(root,"alias"));
  const result = await checkCursorRulesDirectory(root);
  expect(result.files.map(f => f.path)).toEqual(["a/rule.mdc","bad.mdc","ignored.md","open.mdc","z/rule.mdc"]);
  expect(result.findings.map(f => f.rule)).toEqual(["manual-only","encoding","ignored-extension","frontmatter"]);
  const rubric = await readFile("docs/rubric/cursor-rules.md","utf8");
  for (const f of result.findings) {
    expect(f.helpUri).toMatch(new RegExp("cursor-rules.md#" + f.rule + "$"));
    expect(rubric.toLowerCase()).toContain("## " + f.rule.replaceAll("-"," "));
  }
  expect(result.findings.find(f => f.rule === "ignored-extension")!.message).toContain("ignored in the Agents Window");
  await expect(checkCursorRulesDirectory(join(root,"alias"))).rejects.toThrow();
  await expect(checkCursorRulesDirectory(join(root,"missing"))).rejects.toThrow();
});

it("quotes malformed input with escaped controls and caps the displayed field",async () => {
  const glob = 'src/**,,quoted"\nline';
  await fixture("bad.mdc", header("globs: " + JSON.stringify(glob)));
  const [finding] = (await checkCursorRulesDirectory(root)).findings;
  expect(finding!.message).toContain(JSON.stringify(glob));
  await fixture("bad.mdc", header("globs: " + JSON.stringify("x".repeat(900) + ",")));
  expect((await checkCursorRulesDirectory(root)).findings[0]!.message.length).toBeLessThan(400);
});

it("accepts an empty directory", async () => {
  expect(await checkCursorRulesDirectory(root)).toEqual({ok:true,files:[],findings:[]});
});

it("binds exactly the bytes read and preserves native bytes across creation orders and roots", async () => {
  const values = [["a.mdc",header("globs: 'src/**'")],["nested/a.mdc",header("description: Here")],["note.md","plain"]] as const;
  const results: string[] = [];
  for (const [index,order] of [[...values],[...values].reverse()].entries()) {
    const folder = "root-" + index;
    for (const [filename,content] of order) await fixture(folder + "/" + filename,content);
    await fixture(folder + "/other.txt","unobserved");
    const directory = join(root,folder);
    const capture = createReportInputCapture();
    results.push(JSON.stringify(await capture.run(() => checkCursorRulesDirectory(directory))));
    expect(capture.snapshot()).toEqual([values[0],values[1],values[2]].map(([name,content]) => ({
      path:join(directory,name),role:"checked-file",sha256:createHash("sha256").update(content).digest("hex"),
    })));
  }
  expect(results[0]).toBe(results[1]);
});
