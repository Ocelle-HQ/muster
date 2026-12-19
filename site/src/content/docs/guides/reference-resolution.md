---
title: Reference resolution
description: Supported reference schemes, the --restrict-refs containment flag, and the trust model.
---

RFC-1 §7.2 states: "Runtimes MUST document which reference schemes they
support." This page is that documentation.

## Supported schemes

`composition.extends` / `composition.mixins` entries may be:

- **relative paths**: resolved against the directory of the referencing
  document (per §7.2, "relative to the current Soul.md location");
- **absolute paths**: resolved as absolute filesystem paths, within the applicable trust scope.

## URI schemes are not supported

§7.2 permits URI references (`file://`, `https://`, …) *"if supported by the
runtime"*. muster does not support them this pass. A reference whose prefix
matches `scheme://` is rejected (the bare-colon form `a:b/c.md` remains a valid
relative path):

```
ERROR composition: URI reference schemes are not supported by muster (this pass): "https://example.org/base.md" — use a relative or absolute file path [§7.2]
```

## Trusted root for RFC-1 checks

For `muster check` and `muster resolve`, the invocation working directory
bounds the positional document and the recursive `extends` and `mixins`
inputs. A host may set an absolute `MUSTER_SOUL_ROOT` to choose a different
trusted directory. Relative positional arguments still resolve from the
working directory. Contained aliases use their canonical filesystem paths.

`--restrict-refs` narrows reference loading to the root Soul's directory.
With `--restrict-refs <dir>`, the narrower directory is resolved from the
working directory. Neither form widens the trusted root.

For `cts run` and `behave run`, `--restrict-refs` remains an opt-in limit
on reference loading. The bare flag uses each case's root Soul directory.
A value selects a directory relative to the working directory.

## Trust model

Trusted repository dispatch uses a private snapshot of its inputs.
Rule pack definitions, report destinations, and policy files follow their
own handling. Filesystem reads use the invoking user's permissions. Input
containment does not provide a sandbox. Referenced-document parse diagnostics
retain positions and withhold raw source excerpts.
