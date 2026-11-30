# Resolve command contract

`muster resolve <soul> --explain <key.path> [--profile <name>] [--state <name>]` uses the existing global mode and reference restriction options. The [specification](../spec.md) defines input grammar, escaped row labels and examples.

1. Malformed syntax, duplicates and explicit format/global JSON conflicts produce stderr, empty stdout and exit 2 before file access.
2. Ordinary check failure produces its normal stderr and exit 1. An execution failure uses ordinary exit 2.
3. After valid resolution, reject reserved top-level segments (including their descendants). An actual historical loss takes precedence over missing/list traversal. A final map or traversal into a list is unsupported. For an absent scalar descendant with no prior leaf, report missing. All lookup failures use stderr, empty stdout and exit 1.
4. On success stdout contains ordered occurrences and the winning source, with actual applied selection and effective value. Exit 0 and empty stderr. Ordinary resolution retains byte-exact output.

Historical loss (FR-004) prints ordered history and identifies the replacing ancestor’s authored file, path and value on stderr, declaring the leaf absent with no winner. Assert all fields independently. If any displayed raw value would encode a nonfinite number at any depth, a successful-report lookup instead emits unsupported nonfinite value with its source location, exit 1, empty stdout and no winner. An actual null remains supported.
