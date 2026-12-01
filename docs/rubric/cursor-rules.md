# Cursor project rules in the Agents Window

The [Cursor rules documentation](https://cursor.com/docs/context/rules) redirects to the Grok Build Agents Window guide. On 2026-12-01 UTC its [Markdown source](https://docs.grok.com/build/agents-window/rules.md) had SHA-256 `3afc89c155200ac93fb5aaeccf976067141da3ad0ec69971fdc0ebd0ace0c6e1`. The [companion help](https://docs.grok.com/build/agents-window/help/customization/rules.md) had SHA-256 `cbf524382e75e83c7c28847aeee6c18c95c9af5c17012091f7a6e3687aa07666` and says the project-root `.cursorrules` file “is legacy and will be deprecated.” This checker takes a rules directory explicitly. It reads regular lowercase `.mdc` and `.md` files in that directory and its descendants. It skips symbolic links and leaves the content of rule bodies uninterpreted.

## Ignored extension

“Project rules must use the `.mdc` extension.” The vendor says a plain Markdown file “is ignored in the Agents Window and loaded in the Terminal UI.” A `.md` file receives an error for an intended Agents Window project rule, even when it contains frontmatter. A `.mdc` file passes the extension check. [Vendor rule format](https://docs.grok.com/build/agents-window/rules.md)

## Encoding

“Each rule is a markdown file with frontmatter metadata and content.” Muster requires valid UTF-8 before interpreting an intended `.mdc` rule. Ordinary UTF-8 passes. Invalid bytes produce an encoding error and an indeterminate type. The encoding check is a local input policy. [Vendor rule format](https://docs.grok.com/build/agents-window/rules.md)

## Frontmatter

The vendor examples enclose metadata between two `---` lines. Muster accepts LF and CRLF. Once the first line opens a header, a missing closing delimiter is an error. When there is no header, Muster interprets the file as having no trigger metadata, following issue #153. [Vendor examples](https://docs.grok.com/build/agents-window/rules.md) · [Issue #153](https://github.com/Ocelle-HQ/muster/issues/153)

## YAML

The documented trigger table names “`alwaysApply`”, “`description`” and “`globs`”. Muster accepts an empty header or one YAML mapping with distinct string keys. A sequence, malformed YAML or duplicate mapping key is an error. Unknown fields can coexist with the three selectors. Trigger values must be direct values; Muster leaves aliases unresolved. These YAML validation choices are local. [Vendor trigger table](https://docs.grok.com/build/agents-window/rules.md)

## Always apply

The `true` row says “Always included. Globs and description are ignored.” Muster derives `always` from the boolean true. An omitted flag follows the false branch by local convention. Quoted `"false"` is text and produces an error. If a valid true flag accompanies an ill-typed optional field, the optional field still receives a local format finding while the derived type remains always. [Vendor trigger table](https://docs.grok.com/build/agents-window/rules.md)

## Description

With `alwaysApply: false`, a provided description and omitted globs, the “Agent reads the description and pulls the rule in when relevant.” A nonblank direct text description produces `agent-requested` when no higher-priority selector applies. Blank text counts as absent by local policy. A nonstring description produces a field error. [Vendor trigger table](https://docs.grok.com/build/agents-window/rules.md)

## Globs

With `alwaysApply: false` and globs provided, a rule is “Auto-attached when a matching file is in context.” The format guide says “Separate multiple patterns with commas.” Muster derives `auto-attached` even if a description is present. It accepts `docs/**/*.md, docs/**/*.mdx` and does not check whether any files match. It reports a local list-format error for a nonstring, empty list position, or empty string. For example, `src/**,,docs/**` has an empty middle item. Escaped commas and commas inside bracket, brace or parenthesis groups are treated as part of a pattern. This validates list boundaries only; the vendor does not publish a complete glob grammar here. The native diagnostic quotes the offending field with bounded, escaped text. [Vendor glob examples](https://docs.grok.com/build/agents-window/rules.md)

## Manual only

With false and both selectors omitted the rule is “Included only when you `@`-mention the rule in chat.” Muster warns on this legal manual type. The same warning applies when all three fields are absent. An `alwaysApply: true` file passes this check. A malformed active selector instead produces its field error. [Vendor trigger table](https://docs.grok.com/build/agents-window/rules.md) · [Issue #153](https://github.com/Ocelle-HQ/muster/issues/153)
