/**
 * The one precedence rule for the behavioral-endpoint base URL (FR-002):
 * `MUSTER_ENDPOINT` is canonical and `MUSTER_BASE_URL` is its deprecated alias.
 * Every command that takes a base URL from the environment resolves it here,
 * so no two of them can disagree about whether an endpoint is configured
 * (garrison-hq/muster#81). Printing the deprecation notice is the CLI's job,
 * since only it has an output sink.
 */

/** Result of resolving the canonical/deprecated-alias endpoint base URL. */
export interface ResolvedEndpointBaseUrl {
  /** The resolved base URL, or `undefined` when neither env var is set. */
  baseUrl: string | undefined;
  /**
   * `true` only when `MUSTER_BASE_URL` is the var that actually supplied the
   * value (i.e. `MUSTER_ENDPOINT` was unset). `MUSTER_ENDPOINT` always wins
   * silently when both are set.
   */
  usedDeprecatedAlias: boolean;
}

/** Resolve the base URL from `env`. An empty string counts as unset. */
export function resolveEndpointBaseUrl(
  env: NodeJS.ProcessEnv = process.env
): ResolvedEndpointBaseUrl {
  const canonical = env["MUSTER_ENDPOINT"];
  if (canonical !== undefined && canonical !== "") {
    return { baseUrl: canonical, usedDeprecatedAlias: false };
  }
  const alias = env["MUSTER_BASE_URL"];
  if (alias !== undefined && alias !== "") {
    return { baseUrl: alias, usedDeprecatedAlias: true };
  }
  return { baseUrl: undefined, usedDeprecatedAlias: false };
}
