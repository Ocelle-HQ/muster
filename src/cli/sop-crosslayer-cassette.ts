import { createHash } from "node:crypto";
import { canonicalJson } from "../core/canonical-json.js";
import { hostnameOf } from "../core/behavioral/client.js";
import type { ChatClient, EndpointConfig } from "../core/behavioral/types.js";
import type { EnrolledSopOptions, SopCaseClient, SopPopulation } from "../adapters/openclaw-sop/runner.js";
import { MemoryCassette, type MemoryCassetteOptions } from "./memory-cassette.js";
import type { EndpointIdentity } from "./report/privacy.js";

const caseId = (ruleId: string, probeId: string) =>
  "sop-" + createHash("sha256").update(canonicalJson([ruleId, probeId])).digest("hex");

function checkPopulation(plan: SopPopulation, runs: number): void {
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
      if (!this.opts.replay) for (const plan of plans) checkPopulation(plan, runs ?? plan.k);
      let live: ReturnType<typeof this.source> | undefined;
      const tape = new MemoryCassette({...this.opts, runs}, plans.map(p => caseId(p.ruleId, p.probeId)),
        {layer:"sop", manifest:this.manifest}, () => { live = this.source(); return live; });
      this.tape = tape;
      if (live) this.identities.push({model:live.endpoint.model, baseUrl:live.endpoint.baseUrl});
      for (const plan of plans) {
        const id = caseId(plan.ruleId, plan.probeId);
        const session = tape.start(id, plan.k);
        checkPopulation(plan, session.runs);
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
    return (ruleId, probeId) => sessions.get(caseId(ruleId, probeId))!;
  };

  finish(warn: (message: string) => void): void { this.tape?.finish(warn); }
}
