import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkClaudeSubagentDirectory } from "../../src/adapters/claude-subagent/index.js";

const roots: string[] = [];

async function root(): Promise<string> {
  const path = await mkdtemp(join(tmpdir(), "muster-claude-subagent-"));
  roots.push(path);
  return realpath(path);
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((path) => rm(path, { force: true, recursive: true })));
});

async function put(directory: string, file: string, text: string | Buffer): Promise<void> {
  const path = join(directory, file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
}

const header = (yaml: string) => `---\n${yaml}\n---\nBody ignored by the checker.\n`;
const agent = (name = "reviewer", extra = "") => header(`name: "${name}"\ndescription: Reviews changes\n${extra}`);

describe("offline Claude subagent directory checks", () => {
  it.each([
    ["encoding", Buffer.from([0xff])],
    ["frontmatter", "Intro\n" + agent()],
    ["frontmatter", "\ufeff" + agent()],
    ["frontmatter", "---\nname: lone\ndescription: Unclosed"],
    ["yaml", header("name: [malformed")],
    ["yaml", header("- list instead of mapping")],
    ["yaml", header("name: one\nname: two\ndescription: Duplicate key")],
    ["yaml", header("1: nonstring key\nname: reviewer\ndescription: Fine")],
    ["name-required", header("description: Missing name")],
    ["name-required", header("name: true\ndescription: Bad name type")],
    ["description-required", header("name: missing-description")],
    ["description-required", header("name: reviewer\ndescription: '  '")],
    ["name-leading-dash", agent("-reviewer")],
    ["name-colon", agent("reviewer:two")],
    ["name-length", agent("a".repeat(257))],
  ])("returns exactly one cited error for %s", async (rule, text) => {
    const directory = await root();
    await put(directory, "definition.md", text);
    expect(await checkClaudeSubagentDirectory(directory)).toEqual([
      expect.objectContaining({
        rule,
        severity: "error",
        path: "definition.md",
        helpUri: expect.stringMatching(new RegExp(`/docs/rubric/claude-subagent\\.md#${rule}$`)),
      }),
    ]);
  });

  it("accepts first-line CRLF, 256 code points, a filename mismatch and documented keys", async () => {
    const directory = await root();
    await put(directory, "b.md", agent("大".repeat(256), "model: claude-opus-5-5\npermissionMode: manual\nmaxTurns: 1\nautoCompactWindow: 100000\nomitClaudeMd: true").replaceAll("\n", "\r\n"));
    await put(directory, "a.md", agent("Upper_case name", "model: fable\npermissionMode: auto\ntools: Read\ndisallowedTools: Edit\nskills: [review]\nmcpServers: []\nhooks: {}\nmemory: project\nbackground: false\neffort: max\nisolation: worktree\ncolor: cyan\ninitialPrompt: Start\nexperimental: {cacheTtl: 1h}"));
    await put(directory, "c.md", agent("a".repeat(256), "model: future-model-token"));
    expect(await checkClaudeSubagentDirectory(directory)).toEqual([]);
  });

  it.each([
    ["permissionMode", "accept-edits", "permission-mode"],
    ["memory", "workspace", "memory"],
    ["effort", "minimum", "effort"],
    ["isolation", "branch", "isolation"],
    ["color", "grey", "color"],
    ["color", "[red]", "color"],
    ["permission_mode", "auto", "unknown-field"],
    ["cacheTtl", "1h", "unknown-field"],
  ])("warns truthfully about %s", async (field, value, rule) => {
    const directory = await root();
    await put(directory, "definition.md", agent("sample", `${field}: ${value}`));
    const findings = await checkClaudeSubagentDirectory(directory);
    expect(findings).toEqual([
      expect.objectContaining({
        rule,
        severity: "warning",
        path: "definition.md",
        field,
        message: expect.stringContaining(field),
        helpUri: expect.stringMatching(new RegExp(`/docs/rubric/claude-subagent\\.md#${rule}$`)),
      }),
    ]);
  });

  it("returns one duplicate per exact name with stable sorted participants", async () => {
    const directory = await root();
    const reordered = await root();
    const paths = ["z.md", "sub/a.md", "A.md"];
    for (const file of paths) await put(directory, file, agent("shared"));
    for (const file of [...paths].reverse()) await put(reordered, file, agent("shared"));
    await put(directory, "near.md", agent("Shared"));
    const findings = await checkClaudeSubagentDirectory(directory);
    expect(findings).toEqual([
      expect.objectContaining({
        rule: "duplicate-name",
        severity: "error",
        field: "name",
        path: "A.md",
        relatedPaths: ["A.md", "sub/a.md", "z.md"],
        helpUri: expect.stringMatching(/#duplicate-name$/),
      }),
    ]);
    expect(await checkClaudeSubagentDirectory(reordered)).toEqual(findings);
  });

  it("rejects absent and non-directory roots and ignores non-Markdown contents", async () => {
    const directory = await root();
    await put(directory, "ignored.txt", Buffer.from([0xff]));
    await put(directory, "ignored.MD", "Not an agent.");
    await expect(checkClaudeSubagentDirectory("")).rejects.toThrow("explicit agent directory");
    await expect(checkClaudeSubagentDirectory(join(directory, "missing"))).rejects.toMatchObject({ code: "ENOENT" });
    await expect(checkClaudeSubagentDirectory(join(directory, "ignored.txt"))).rejects.toThrow("directory");
    expect(await checkClaudeSubagentDirectory(directory)).toEqual([]);
  });

  it("does not follow symlink files or directories and rejects a symlink root", async () => {
    const directory = await root();
    const outside = await root();
    await put(outside, "unread.md", "Not an agent.");
    if (process.platform !== "win32") {
      await symlink(join(outside, "unread.md"), join(directory, "link.md"), "file");
    }
    await symlink(outside, join(directory, "nested"), "junction");
    expect(await checkClaudeSubagentDirectory(directory)).toEqual([]);
    await expect(checkClaudeSubagentDirectory(join(directory, "nested"))).rejects.toThrow("directory");
    if (process.platform !== "win32") {
      await expect(checkClaudeSubagentDirectory(join(directory, "nested") + "/")).rejects.toThrow("directory");
      await mkdir(join(outside, "child"));
      await expect(checkClaudeSubagentDirectory(join(directory, "nested", "child"))).rejects.toThrow("directory");
    }
  });

  it("reports only the precisely documented roles exceptions on tracked agents", async () => {
    const expected = [
      "architect-alphonso", "curator-carla", "debugger-debbie", "designer-dagmar",
      "doctrine-daphne", "frontend-freddy", "generic-agent", "implementer-ivan",
      "java-jenny", "node-norris", "paula-patterns", "planner-priti", "python-pedro",
      "randy-reducer", "researcher-robbie", "retrospective-facilitator", "reviewer-renata",
    ];
    const findings = await checkClaudeSubagentDirectory(".claude/agents");
    expect(findings.map(({ path, rule, severity, field }) => [path, rule, severity, field])).toEqual(
      expected.map((file) => [`${file}.md`, "unknown-field", "warning", "roles"]),
    );
  });
});
