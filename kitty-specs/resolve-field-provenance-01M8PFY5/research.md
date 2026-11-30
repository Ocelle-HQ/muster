# Planning evidence

Source baseline 5d1855f, Node v22.23.5 and pnpm 10.27.0. Local probes run against this clone and its locked packages. In a Commander 15.0.0 Command with a canonical-json default, getOptionValueSource('outputFormat') returned default for [] and cli for ['--output-format','canonical-json']. The CLI can distinguish explicit from implicit defaults without reparsing argv.

An offline Node probe via --import tsx called the actual merge and RFC1_MERGE_STRATEGY. Prior {x:{v:55}} plus a child ending in {x:{other:true}} yielded {x:{v:55,other:true}}; the same child ending in {x:[]} yielded {x:[]}; the child restored to {x:{v:20}} yielded {x:{v:20}}. This models a completed child's single import. WP01 repeats the probes, then tests the production resolver with a counted loader to confirm every legal occurrence once.

Pipeline inspection: checkSoul already calls the detailed adapter once and aggregates violations before report.ok. composeDocument recursively resolves a child before merging it; state selection follows profile application. The per-invocation factory uses these existing seams. No new packages. Frozen pnpm lockfile supplies resolved versions and integrity metadata. CI action SHAs and its Node 22 matrix stay untouched.
