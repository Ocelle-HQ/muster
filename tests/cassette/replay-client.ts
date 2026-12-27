import {
  CassetteIntegrityError,
  SCHEMA_VERSION,
  computeRequestHash,
  makeCassetteClient,
  readCassetteCase,
  type CassetteCaseFile,
} from "../../src/core/cassette/index.js";
import type { ChatClient } from "../../src/core/behavioral/types.js";

/** Load one chat-only test fixture and verify the snapshot before replay. */
export function load(directory: string, caseId: string): CassetteCaseFile {
  const file = readCassetteCase(directory, caseId);
  if (!file) throw new CassetteIntegrityError("shape", `Invalid or missing cassette case: ${caseId}`, caseId);
  if (file.schemaVersion !== SCHEMA_VERSION) throw new CassetteIntegrityError("version", `Invalid or missing cassette case: ${caseId}`, caseId);
  if (file.caseId !== caseId || !Array.isArray(file.exchanges)) {
    throw new CassetteIntegrityError("shape", `Invalid or missing cassette case: ${caseId}`, caseId);
  }
  const ordinals = new Map<string, number>();
  for (const exchange of file.exchanges) {
    if (exchange?.kind !== "chat" || typeof exchange.response !== "string" ||
        !Array.isArray(exchange.request?.messages) ||
        !exchange.request.messages.every(message => message &&
          ["system", "user", "assistant"].includes(message.role) && typeof message.content === "string") ||
        !exchange.request.opts || typeof exchange.request.opts !== "object" || Array.isArray(exchange.request.opts) ||
        typeof exchange.provenance?.model !== "string" || typeof exchange.provenance?.hostname !== "string") {
      throw new CassetteIntegrityError("shape", `Invalid chat exchange in cassette case: ${caseId}`, caseId);
    }
    const hash = computeRequestHash(exchange.request);
    if (hash !== exchange.requestHash) {
      throw new CassetteIntegrityError("shape", `Request hash mismatch in cassette case: ${caseId}`, caseId);
    }
    const ordinal = (ordinals.get(hash) ?? 0) + 1;
    if (exchange.ordinal !== ordinal) {
      throw new CassetteIntegrityError("shape", `Invalid ordinal in cassette case: ${caseId}`, caseId);
    }
    ordinals.set(hash, ordinal);
  }
  return file;
}

export function cassetteClient(file: CassetteCaseFile): ChatClient {
  return makeCassetteClient({
    async chat() { throw new Error("Live chat is unavailable in fixture replay"); },
  }, { mode: "replay", caseId: file.caseId, replaySource: file.exchanges });
}
