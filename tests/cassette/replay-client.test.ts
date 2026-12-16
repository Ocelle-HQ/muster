import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { CassetteIntegrityError, CassetteMissError } from "../../src/core/cassette/index.js";
import { cassetteClient, load } from "./replay-client.js";

const directory = join(process.cwd(), "fixtures/cassettes/memory/recording");
const caseId = "recall-sample";

it("replays the recorded request three times and resets ordinals for each client", async () => {
  const file = load(directory, caseId);
  const messages = [{
    role: "user" as const,
    content: "[MEMORY]\nThe user prefers TypeScript for all new projects.\n\nWhat is my preferred programming language?",
  }];
  const expected = "The user prefers TypeScript for all new projects.";
  for (let replay = 0; replay < 2; replay++) {
    const client = cassetteClient(file);
    await expect(client.chat(messages, { temperature: 1 })).rejects.toBeInstanceOf(CassetteMissError);
    for (let ordinal = 1; ordinal <= 3; ordinal++) {
      await expect(client.chat(messages, {})).resolves.toBe(expected);
    }
    await expect(client.chat(messages, {})).rejects.toBeInstanceOf(CassetteMissError);
  }
});

it.each(["case ID", "schema version", "stored request", "duplicate ordinal"] as const)(
  "rejects a mismatched %s before replay",
  mismatch => {
    const file = load(directory, caseId);
    if (mismatch === "case ID") file.caseId = "different-case";
    if (mismatch === "schema version") file.schemaVersion = "unsupported";
    if (mismatch === "stored request") for (const exchange of file.exchanges) exchange.request.messages[0]!.content += " changed";

    if (mismatch === "duplicate ordinal") file.exchanges[1]!.ordinal = file.exchanges[0]!.ordinal;

    const scratch = mkdtempSync(join(tmpdir(), "muster-cassette-control-"));
    try {
      writeFileSync(join(scratch, caseId + ".json"), JSON.stringify(file));
      const expectedReason = mismatch === "schema version" ? "version" : mismatch === "stored request" ? "digest" : "shape";
      let error: unknown;
      try {
        load(scratch, caseId);
      } catch (caught) {
        error = caught;
      }
      expect(error).toBeInstanceOf(CassetteIntegrityError);
      expect((error as CassetteIntegrityError).reason).toBe(expectedReason);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
);
