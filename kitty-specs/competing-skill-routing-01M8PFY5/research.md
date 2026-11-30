# Research · M21

At the inherited baseline 5d1855f, src/cli/index.ts builds tool definitions with only name and description, and src/adapters/skills/trigger.ts reduces the first returned call to a name or null. Reuse the former shape and bypass the latter parser for multi-candidate grading. The generic tools transport uses auto tool choice and omits sampling parameters.

An R3 reproduction against makeClientWithTools returned indistinguishable errors for a broken successful body and malformed JSON; non-2xx text appeared in the thrown message. An independent Node v22.23.5 runtime probe compared new Response('{') with a Response backed by a ReadableStream whose start method errors. Reading .text() succeeded only for the malformed JSON sample, and its subsequent JSON.parse failed. Implement separate typed failure stages inside the generic transport while preserving the legacy failure path. Repeat this probe first in WP02 against production code.

Read pnpm-lock.yaml's root importer and package.json. YAML 2.9.0, commander 15.0.0, TypeScript 6.0.3, Vitest 4.1.9 and pnpm 10.27.0 are existing repository selections; this plan adds no dependency, action, image, or registry fetch beyond the frozen baseline install. Package allowlist includes examples, README, src and dist. Put runnable inputs and driver under examples.
