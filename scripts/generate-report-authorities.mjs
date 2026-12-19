import { readFileSync, writeFileSync } from "node:fs";
import { canonicalJson } from "../dist/core/canonical-json.js";
import { deriveReportAuthorities } from "../dist/core/report/authority.js";

const root = new URL("../", import.meta.url);
const destination = new URL("dist/core/report/authorities.json", root);
const expected = canonicalJson(deriveReportAuthorities(root));

if (process.argv[2] === "--check") {
  if (readFileSync(destination, "utf8") !== expected) {
    throw new Error("Report authority map differs from its reviewed source bytes; rebuild the package.");
  }
} else {
  writeFileSync(destination, expected);
}
