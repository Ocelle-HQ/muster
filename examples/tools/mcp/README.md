# Review an offline MCP tool list change

From the repository root, build Muster and generate a candidate pin at a fresh
path.

```sh
pnpm build
node dist/cli/index.js tools pin examples/tools/mcp/baseline-tools.json \
  --out proposed-tools.pin.json
cmp proposed-tools.pin.json examples/tools/mcp/tools.pin.json
```

The example manifest compares the checked-in pin with `current-tools.json`.
Both lists use the same local `TOOLS.md`. The current list changes one character
in the description of `list_files`.

```sh
node dist/cli/index.js tools run examples/tools/mcp/manifest.yaml \
  --json --report reports
```

Expect exit 1 and one `mcp-pin-description-changed` finding for `list_files`.
The report records the same finding under the tools layer. A missing file,
malformed JSON or invalid pin exits 2.

To review another revision, point `envDescriptorPath` at your local tool list
and `mcp.pinPath` at the approved pin. Both paths are relative to the manifest.
Inspect reported changes before approving a replacement. Run `tools pin` with
a new output path and review that file before replacing the approved pin.
For shape checks without comparison use `mcp: {}`. Leave selection scenarios
out of the opt-in case.

A pin covers descriptions and complete input schemas. Output schemas are
shape-checked when present. [MCP tool shape and pin rules](../../../docs/rubric/tools-mcp-pinning.md)
