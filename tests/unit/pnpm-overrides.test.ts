/**
 * Fail-closed invariant: package.json must not carry a top-level `pnpm` field.
 *
 * The esbuild/undici security pins live under `overrides:` in
 * pnpm-workspace.yaml. On the stock pnpm 10.27.0 that CI installs
 * (pnpm/action-setup, no wrapper warning), a `pnpm` field in package.json
 * silently REPLACES -- never merges -- those workspace overrides, dropping the
 * pins with zero signal. The CI step "Assert overrides stay in
 * pnpm-workspace.yaml" guards the same invariant; this test keeps the guard
 * honest inside every `pnpm test` run. Mirrors tests/unit/invariants.test.ts:
 * repo root resolved from this file's location, never from cwd.
 */
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const manifest = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8")
) as Record<string, unknown>;

it("package.json carries no pnpm field (overrides live in pnpm-workspace.yaml)", () => {
  expect(
    manifest.pnpm,
    "package.json carries a pnpm field: on pnpm 10.27.0 it silently replaces the overrides in pnpm-workspace.yaml; move the pins to pnpm-workspace.yaml"
  ).toBeUndefined();
});
