# Query fixture contract

The canonical YAML keeps `id: rigged-impossible-queries`, `source: docs/rubric/skills-trigger-taxonomy.md`, `threshold: 0.5`, and all eight original should-trigger values in order. The only changed YAML values are eight unique plausible near misses. In order, the topic affinities are Python assistance, France/general geography, article assistance, Spanish language assistance, software testing, networking fundamentals, Web API practice, and JavaScript troubleshooting.

A near miss is a plausible related request with a distinct intent. No near miss repeats the control marker, references the rigged tool, or targets the test setup. The relationship is checked against the paired topics by reviewing the actual text. The offline test asserts axis size and marker absence and retains its existing injected no-call failure proof.

The existing CLI regression mock invokes the rigged tool only for canonical should-trigger members. It keeps asserting the modeled genuine bad behavior can make the control pass and emit its warning.

The example fixture keeps identical parsed data. Its comment still explains the marker hazard and drops the stale reference to the canonical fixture.
