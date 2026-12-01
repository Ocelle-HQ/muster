# Claude Code subagent static validation

This rubric uses Anthropic's Claude Code documentation as vendor documentation. All vendor quotations on this page were verified on 2026-12-01 UTC. The [Markdown rendition of the vendor guide](https://code.claude.com/docs/en/sub-agents.md) retrieved on that date had SHA-256 `61643ff25371c2fc37c8445a34226e2b4a47cbb3065b5496f61c6752ba7a60ca`.

The checker reads regular `.md` files in one explicitly selected directory and its descendants. It skips symbolic links within that tree and rejects a selected directory path that traverses a symbolic link. Relative paths and findings are sorted deterministically. Each passing and failing control below is exercised by the offline fixture suite. [Claude Code subagents guide](https://code.claude.com/docs/en/sub-agents)

## Encoding

“Configure a subagent with YAML frontmatter between `---` markers at the top of its file, and write its system prompt as Markdown after the closing `---`.” Muster requires valid UTF-8 before interpreting the file. A valid UTF-8 definition passes; a file with byte `FF` fails. The encoding rule is a muster input policy. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)

## Frontmatter

“An opening `---` that isn't the file's first line” is read as no frontmatter. Muster requires literal opening and closing lines. It accepts LF and CRLF, and treats a byte-order mark as preceding text. A definition with delimiter lines passes; a preamble, BOM, or missing closing line fails. The checker treats each scanned Markdown file as an intended definition. [Subagent files Claude Code skips](https://code.claude.com/docs/en/sub-agents#subagent-files-claude-code-skips)

## YAML

For “YAML that doesn't parse”, Claude Code “reads no fields from the file, skips it, and writes the parse error to the debug log.” Muster requires a YAML mapping with distinct string keys. A valid mapping passes; malformed YAML, a sequence, duplicate mapping keys or a nonstring key fails. The checker reads required values as direct scalars and does not expand YAML aliases. [Subagent files Claude Code skips](https://code.claude.com/docs/en/sub-agents#subagent-files-claude-code-skips)

## Name required

“Only `name` and `description` are required.” Claude Code treats a file with no name “as documentation kept beside your agents.” Muster reports an error for an intended definition missing a nonempty string name. A definition with `name: reviewer` passes; missing name or `name: true` fails. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference), [subagent files Claude Code skips](https://code.claude.com/docs/en/sub-agents#subagent-files-claude-code-skips)

## Description required

For “A `name` but no `description`”, Claude Code “skips the file and writes the reason to the debug log.” Muster expects a nonempty string description. `description: Reviews changes` passes; a missing or blank description fails. [Subagent files Claude Code skips](https://code.claude.com/docs/en/sub-agents#subagent-files-claude-code-skips)

## Name leading dash

Claude Code skips “A `name` that starts with `-`, contains `:`, or is longer than 256 characters”. For this check, `reviewer` passes and `-reviewer` fails. [Subagent files Claude Code skips](https://code.claude.com/docs/en/sub-agents#subagent-files-claude-code-skips)

## Name colon

Claude Code skips “A `name` that starts with `-`, contains `:`, or is longer than 256 characters”. For this check, `reviewer` passes and `reviewer:two` fails. [Subagent files Claude Code skips](https://code.claude.com/docs/en/sub-agents#subagent-files-claude-code-skips)

## Name length

The vendor calls `name` a “Unique identifier of at most 256 characters” and says “The filename doesn't have to match.” Muster counts Unicode code points. The vendor page leaves the Unicode counting method unspecified. A name of 256 characters passes and one of 257 ASCII characters fails. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)

## Unknown field

“Multi-word field names use camelCase, such as `maxTurns` and `disallowedTools`, and must match the table exactly: Claude Code ignores a field it doesn't recognize without reporting an error.” The guide describes a version-dependent debug message that can name up to five unknown fields. Muster warns with the exact unknown top-level field name. `permissionMode` passes and `permission_mode` warns. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)

The verified table lists `name`, `description`, `tools`, `disallowedTools`, `model`, `permissionMode`, `maxTurns`, `autoCompactWindow`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `omitClaudeMd`, `effort`, `isolation`, `color`, `initialPrompt`, and `experimental`. The table specifies aliases and full IDs for `model`. Model resolution and nested optional configuration are outside the static rules. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)

## Permission mode

The vendor lists “`default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan`, or `manual` as an alias for `default`.” Muster warns on unsupported values. `manual` passes and `accept-edits` warns. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)

## Memory

The vendor lists “`user`, `project`, or `local`.” Muster warns on unsupported values. `project` passes and `workspace` warns. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)

## Effort

The vendor lists “`low`, `medium`, `high`, `xhigh`, `max`; available levels depend on the model.” Muster checks membership and leaves model-specific availability to Claude Code. `max` passes and `minimum` warns. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)

## Isolation

The vendor says “Set to `worktree` to run the subagent in a temporary git worktree”. Muster warns on other configured values. `worktree` passes and `branch` warns. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)

## Color

The vendor lists “`red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink`, or `cyan`.” Muster warns on unsupported values. `cyan` passes and `grey` warns. [Frontmatter reference](https://code.claude.com/docs/en/sub-agents#frontmatter-reference)

## Duplicate name

“Claude Code scans `.claude/agents/` and `~/.claude/agents/` recursively.” “If two files under the same `.claude/agents/` directory declare the same name, Claude Code loads only one of them.” Muster produces one error per exact duplicate name and includes all participating paths. Distinct names pass; three files in one scan tree declaring `shared` cause one error. [Choose the subagent scope](https://code.claude.com/docs/en/sub-agents#choose-the-subagent-scope)
