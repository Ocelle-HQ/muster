# Check a repository with Muster

Use `muster init` to discover the agent files in the current repository and
create `muster.yaml`. Then use `muster run` to run the configured layers in
sequence and merge their reports.

## Try the offline example

From a Muster checkout with the CLI installed, copy the example to a temporary
directory so the checked-in files stay untouched.

```bash
example=$(mktemp -d)
cp -R examples/repo-run/. "$example/"
(
  cd "$example"
  muster init
  muster run
)
```

The example contains a persona, a skill, and a tool description. Init generates
static CTS, Skills, and Tools manifests plus `muster.yaml`. A second init
leaves those files intact. If an init process was forcibly terminated and the
next init cannot acquire its lock, first confirm that no init process is active
for this repository. Then remove the leftover `.muster-init.lock` and rerun
init.

To try a failing layer, remove the `description` field from
`skills/review/SKILL.md` in the copy and run `muster run` again. The Skills
check fails, and the later Tools check still runs.

## Configure an existing repository

Keep your existing layer manifests. Paths in `muster.yaml` are relative to its
directory. To select a config explicitly, use
`muster run --config path/to/muster.yaml`.

```yaml
version: 1
layers:
  cts: muster-cts.yaml
  skills: muster-skills.yaml
  tools: muster-tools.json
```

Init prefers a recognized existing manifest. It generates static manifests
when it can identify a persona, skill, or tool description. A standalone
`AGENTS.md` or `MEMORY.md` may need a native manifest that supplies additional
inputs. An empty inventory produces an empty configuration. Run reports that
there are no configured layers.

Native routes include CTS, Skills, Heartbeat, Tools, Memory, Behave,
Memory Utilization, SOP, Crosslayer, A2A, and Spec Kitty profiles. Direct-file
routes cover RFC-1 personas, Markdown with a rule pack, Heartbeat checklists,
and A2A cards. Claude subagent and Cursor rules routes take directories.
Use the [configuration schema](../../schemas/muster-config-v1.json) for the
exact layer keys and field constraints.

## Read the results

Run exits with the highest effective status across configured layers. Exit 0
means the effective gates passed, 1 means a conformance gate failed, and 2
means an operational error occurred. A complete run records one versioned JSON
report per layer and `merged.json` in a fresh directory under
`.muster/reports/`. The command prints that directory. Use
`muster run --report <directory>` to select a different parent inside the
configuration root and outside the checked inputs. If a layer report cannot
be written, the run exits 2 and retains any reports it could write. The
merged report preserves native
verdicts. For example, an active waiver can make the effective exit 0 while a
native failure is still visible in the merged report.

Use a layer's `policies` entry to reference its baseline, waivers, or rule
pack on eligible routes. Each waiver is evaluated within that layer's native
population. Running an explicitly configured mixed behavioral layer with an
active endpoint and a baseline or waiver is an operational error for that
layer.

## Enable behavioral runs explicitly

Without an authorized endpoint, the runner executes static work and reports
declared behavioral cases as skipped on supported routes. A skipped case has
no observed grade. A layer with zero declared cases has no skipped count.

To enable existing supported model calls, add
`endpoint: {baseUrlEnv: MUSTER_ENDPOINT}` and configure the endpoint outside the
repository. Keep credentials outside `muster.yaml`. The optional `model`
overrides the model for admitted calls. Omit it to retain each command's
default. Set `maxRequests` to limit actual model requests across the entire
run. Skipped and static work consume no requests. A2A runs only its local
checks in repository mode.
