import type { APIRoute } from "astro";
import schema from "../../../../../../schemas/attestation-report-v1.json";

export const prerender = true;

export const GET: APIRoute = () => new Response(JSON.stringify(schema, null, 2) + "\n", {
  headers: { "content-type": "application/schema+json; charset=utf-8" },
});
