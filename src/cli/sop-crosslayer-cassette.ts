import type { CrossLayerSession, CrossLayerSource } from "../crosslayer/manifest-runner.js";
import { createHash } from "node:crypto";
import { canonicalJson } from "../core/canonical-json.js";
import { hostnameOf } from "../core/behavioral/client.js";
import type { ChatClient, EndpointConfig } from "../core/behavioral/types.js";
import type { EnrolledSopOptions, SopCaseClient, SopPopulation } from "../adapters/openclaw-sop/runner.js";
import { MemoryCassette, type MemoryCassetteOptions } from "./memory-cassette.js";
import type { EndpointIdentity } from "./report/privacy.js";

export const sopCassetteCaseId = (ruleId: string, probeId: string) =>
  "sop-" + createHash("sha256").update(canonicalJson([ruleId, probeId])).digest("hex");

export function checkSopPopulation(plan: SopPopulation, runs: number): void {
  if (!Number.isSafeInteger(runs) || runs < 1) throw new Error("SOP runs must be a positive safe integer");
  if (plan.passThreshold !== undefined && plan.passThreshold > runs) throw new Error("SOP passThreshold exceeds effective run count");
}

export class SopCassette {
  readonly identities: EndpointIdentity[] = [];
  private tape?: MemoryCassette;

  constructor(private readonly opts: MemoryCassetteOptions, private readonly manifest: string,
    private readonly source: () => {client: ChatClient; endpoint: EndpointConfig}) {}

  enroll: EnrolledSopOptions["enroll"] = (plans, explicitK) => {
    if (explicitK !== undefined && this.opts.runs !== undefined && explicitK !== this.opts.runs) {
      throw new Error("SOP k conflicts with --runs");
    }
    const runs = explicitK ?? this.opts.runs;
    const sessions = new Map<string, SopCaseClient>();
    if (plans.length) {
      if (!this.opts.replay) for (const plan of plans) checkSopPopulation(plan, runs ?? plan.k);
      let live: ReturnType<typeof this.source> | undefined;
      const tape = new MemoryCassette({...this.opts, runs}, plans.map(p => sopCassetteCaseId(p.ruleId, p.probeId)),
        {layer:"sop", manifest:this.manifest}, () => { live = this.source(); return live; });
      this.tape = tape;
      if (live) this.identities.push({model:live.endpoint.model, baseUrl:live.endpoint.baseUrl});
      for (const plan of plans) {
        const id = sopCassetteCaseId(plan.ruleId, plan.probeId);
        const session = tape.start(id, plan.k);
        checkSopPopulation(plan, session.runs);
        const provenance = tape.replayed ? tape.recordedProvenance(id) : undefined;
        if (provenance) this.identities.push(provenance);
        sessions.set(id, {client:session.client, runs:session.runs,
          model:provenance?.model ?? live?.endpoint.model ?? "unconfigured",
          hostname:provenance?.hostname ?? (live ? hostnameOf(live.endpoint.baseUrl) : "unconfigured"),
          takeStale:() => {
            const misses = session.staleExchanges.splice(0);
            if (misses.length) return "[cassette stale] " + misses.map(m => [m.caseId,m.kind,m.ordinal,m.requestHash].join(" ")).join(", ");
          }});
      }
    }
    return (ruleId, probeId) => sessions.get(sopCassetteCaseId(ruleId, probeId))!;
  };

  finish(warn: (message: string) => void): void { this.tape?.finish(warn); }

  hasTape(): boolean { return this.tape !== undefined; }
}

export function crossLayerPopulations(cases: Parameters<CrossLayerSource["enroll"]>[0]) {
  return cases.map(c => {
      const digest = createHash("sha256").update(canonicalJson([c.id])).digest("hex");
      return {id:c.id, baselineId:"baseline-" + digest, treatmentId:"treatment-" + digest,
        baselineRuns:c.baselineConfig?.runs ?? 3, composedRuns:c.composedRuns ?? 3};
    });
}

export class CrossLayerCassette implements CrossLayerSource {
  readonly replay: boolean;
  readonly identities: EndpointIdentity[] = [];
  private tape?: MemoryCassette;

  constructor(private readonly opts: MemoryCassetteOptions, private readonly manifest: string,
    private readonly clientFactory: (config: EndpointConfig) => ChatClient,
    private readonly warn: (message: string) => void) {
    this.replay = opts.replay === true;
  }

  enroll: CrossLayerSource["enroll"] = (cases, config) => {
    const sessions = new Map<string, CrossLayerSession>();
    if (!cases.length) return sessions;
    const plans = crossLayerPopulations(cases);
    if (!this.replay) {
      for (const plan of plans) for (const count of [plan.baselineRuns, plan.composedRuns]) {
        const effective = this.opts.runs ?? count;
        if (!Number.isSafeInteger(effective) || effective < 1) throw new Error("Crosslayer runs must be a positive safe integer");
      }
    }
    const ids = plans.flatMap(p => [p.baselineId, p.treatmentId]);
    const tape = new MemoryCassette(this.opts, ids, {layer:"crosslayer",manifest:this.manifest}, () => {
      if (!config) throw new Error("Crosslayer recording requires a configured endpoint");
      const endpoint = {baseUrl:config.base_url, model:config.model, apiKeyEnv:config.api_key_env};
      if (this.opts.record && !process.env[endpoint.apiKeyEnv]) {
        this.warn(`API key environment variable "${endpoint.apiKeyEnv}" is not set; recording proceeds without credentials.`);
      }
      this.identities.push({model:endpoint.model,baseUrl:endpoint.baseUrl,credential:process.env[endpoint.apiKeyEnv]});
      return {endpoint, client:this.clientFactory(endpoint)};
    });
    this.tape = tape;
    for (const plan of plans) {
      const baseline = tape.start(plan.baselineId, plan.baselineRuns);
      const treatment = tape.start(plan.treatmentId, plan.composedRuns);
      if (this.replay) for (const id of [plan.baselineId,plan.treatmentId]) {
        const provenance = tape.recordedProvenance(id);
        if (provenance) this.identities.push(provenance);
      }
      sessions.set(plan.id, {baselineRuns:baseline.runs, composedRuns:treatment.runs,
        clients:{baseline:baseline.client,treatment:treatment.client},
        staleDiagnostic:() => {
          const misses = [...baseline.staleExchanges, ...treatment.staleExchanges];
          if (misses.length) return "[cassette stale] " + misses.map(m => [m.caseId,m.kind,m.ordinal,m.requestHash].join(" ")).join(", ");
        }});
    }
    return sessions;
  };

  finish(warn: (message: string) => void): void { this.tape?.finish(warn); }

  hasTape(): boolean { return this.tape !== undefined; }
}
