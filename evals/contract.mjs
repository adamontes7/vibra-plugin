#!/usr/bin/env node
// The MCP contract check that CI runs on every pull request (Vibra-Website-V2#55).
//
//   node evals/contract.mjs [--url https://www.vibra.dev/api/mcp] [--token <bearer>]
//
// Without a token it checks what any client sees before signing in:
//   - POST /api/mcp answers 401 with a Bearer challenge that points at the
//     RFC 9728 protected resource metadata;
//   - that metadata names this resource, at least one authorization server,
//     the header bearer method and the repository:read scope;
//   - the authorization server advertises CIMD (client ID metadata documents),
//     which Claude Code, Codex and VS Code use to sign in.
// With a token (VIBRA_MCP_TOKEN) it also lists the tools and prompts and checks
// the ones the skills call are there, with an output schema each.
// The Inspector CLI step in CI does the same listing with MCP Inspector.
import { parseArgs } from "node:util";
import { McpClient } from "./lib/mcp-client.mjs";

const { values } = parseArgs({ options: { url: { type: "string" }, token: { type: "string" } } });
const url = values.url ?? process.env.VIBRA_MCP_URL ?? "https://www.vibra.dev/api/mcp";
const token = values.token ?? process.env.VIBRA_MCP_TOKEN ?? "";

export const SKILL_TOOLS = ["search_events", "get_event", "list_sound_systems", "list_roles", "recommend_events", "validate_sound_plan", "get_download_links", "get_install_guide"];
export const PROMPTS = ["audit", "implement"];

let failed = 0;
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${msg}`);
  if (!ok) failed++;
};

const res = await fetch(url, {
  method: "POST",
  headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
});
check(res.status === 401, `unauthenticated POST answers 401 (got ${res.status})`);
const challenge = res.headers.get("www-authenticate") ?? "";
check(/^Bearer\b/i.test(challenge), "WWW-Authenticate is a Bearer challenge");
const metaUrl = /resource_metadata="([^"]+)"/.exec(challenge)?.[1];
check(!!metaUrl, `the challenge points at resource metadata (${metaUrl ?? "none"})`);

if (metaUrl) {
  const meta = await (await fetch(metaUrl)).json().catch(() => null);
  check(meta?.resource === url.replace(/\/$/, ""), `metadata resource is ${url} (got ${meta?.resource})`);
  check(Array.isArray(meta?.authorization_servers) && meta.authorization_servers.length > 0, "metadata names an authorization server");
  check((meta?.bearer_methods_supported ?? ["header"]).includes("header"), "bearer tokens go in the header");
  check((meta?.scopes_supported ?? []).includes("repository:read"), "metadata lists repository:read");
  const as = meta?.authorization_servers?.[0];
  if (as) {
    if (/staging/i.test(as) && /^https:\/\/(www\.)?vibra\.dev\//.test(url)) console.log(`warn production trusts a staging authorization server (${as}); see evals/security, SEC-1`);
    const asMeta = await (await fetch(`${as.replace(/\/$/, "")}/.well-known/oauth-authorization-server`)).json().catch(() => null);
    check(asMeta?.client_id_metadata_document_supported === true, "the authorization server supports CIMD");
    check((asMeta?.code_challenge_methods_supported ?? []).includes("S256"), "the authorization server supports PKCE S256");
  }
}

if (token) {
  const client = new McpClient(url, { token });
  await client.connect();
  const tools = await client.listTools();
  const names = tools.map((t) => t.name);
  for (const t of SKILL_TOOLS) check(names.includes(t), `tool ${t} is listed`);
  for (const t of tools.filter((t) => SKILL_TOOLS.includes(t.name))) check(!!t.outputSchema, `tool ${t.name} has an outputSchema`);
  const prompts = (await client.listPrompts()).map((p) => p.name);
  for (const p of PROMPTS) check(prompts.includes(p), `prompt ${p} is listed`);
} else {
  console.log("skip tools and prompts: no VIBRA_MCP_TOKEN");
}

if (failed) {
  console.log(`${failed} check(s) failed`);
  process.exitCode = 1;
}
