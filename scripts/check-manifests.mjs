#!/usr/bin/env node
// Keeps the per-host manifests in step, so one repo installs the same plugin
// in every agent:
//
//   .claude-plugin/plugin.json + .mcp.json        Claude Code
//   plugin.json + mcp.json (Agent Plugins 1.0.0)  Codex, VS Code, Grok Build
//   .cursor-plugin/plugin.json                    Grok Build (formerly Cursor)
//   .agents/plugins/marketplace.json              Codex marketplace
//   gemini-extension.json                         Gemini CLI
//
//   node scripts/check-manifests.mjs [repo-root]
//
// It checks that every manifest names the plugin "vibra" at the same version,
// that every MCP entry points at the same production URL, and that the files
// read by hosts that don't expand variables in a URL hold a literal one.

import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PLUGIN_NAME = "vibra";
// The canonical resource (Vibra-Website-V2 #45): vibra.dev 308-redirects to
// www, and the server's protected resource metadata names the www URL, which
// a strict OAuth client compares with the URL it was given.
export const PRODUCTION_URL = "https://www.vibra.dev/api/mcp";
const AGENT_PLUGINS_PLUGIN = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
const AGENT_PLUGINS_MCP = "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json";

// ${VAR:-default}: Claude Code and Gemini CLI expand it. The default must be production.
const OVERRIDE_RE = /^\$\{[A-Z0-9_]+:-(.+)\}$/;

export function checkManifests(root) {
  const errors = [];
  const read = (rel) => {
    const file = join(root, rel);
    if (!existsSync(file)) { errors.push(`${rel}: missing`); return null; }
    try { return JSON.parse(readFileSync(file, "utf8")); }
    catch (e) { errors.push(`${rel}: not valid JSON (${e.message})`); return null; }
  };

  const claude = read(".claude-plugin/plugin.json");
  const agent = read("plugin.json");
  const cursor = read(".cursor-plugin/plugin.json");
  const gemini = read("gemini-extension.json");
  const claudeMcp = read(".mcp.json");
  const agentMcp = read("mcp.json");
  const claudeMarket = read(".claude-plugin/marketplace.json");
  const codexMarket = read(".agents/plugins/marketplace.json");

  // Name and version: Claude Code's manifest is the reference.
  const version = claude?.version;
  for (const [rel, m] of [[".claude-plugin/plugin.json", claude], ["plugin.json", agent], [".cursor-plugin/plugin.json", cursor], ["gemini-extension.json", gemini]]) {
    if (!m) continue;
    if (m.name !== PLUGIN_NAME) errors.push(`${rel}: name is "${m.name}"; every manifest must say "${PLUGIN_NAME}"`);
    if (!m.version) errors.push(`${rel}: version is required`);
    else if (version && m.version !== version) errors.push(`${rel}: version ${m.version} differs from .claude-plugin/plugin.json (${version}); bump them together`);
  }

  if (agent && agent.$schema !== AGENT_PLUGINS_PLUGIN) errors.push(`plugin.json: $schema must be ${AGENT_PLUGINS_PLUGIN}, or hosts won't read it as an Agent Plugins manifest`);
  if (agentMcp && agentMcp.$schema !== AGENT_PLUGINS_MCP) errors.push(`mcp.json: $schema must be ${AGENT_PLUGINS_MCP}`);

  for (const [rel, market] of [[".claude-plugin/marketplace.json", claudeMarket], [".agents/plugins/marketplace.json", codexMarket]]) {
    if (market && !market.plugins?.some((p) => p.name === PLUGIN_NAME)) errors.push(`${rel}: lists no plugin named "${PLUGIN_NAME}"`);
  }

  // MCP entries. literal: the host doesn't expand variables in url.
  const entries = [
    [".mcp.json", claudeMcp?.mcpServers?.[PLUGIN_NAME], false],
    ["gemini-extension.json", gemini?.mcpServers?.[PLUGIN_NAME], false],
    ["mcp.json", agentMcp?.mcpServers?.[PLUGIN_NAME], true],
    [".cursor-plugin/plugin.json", cursor?.mcpServers?.[PLUGIN_NAME], true],
  ];
  for (const [rel, server, literal] of entries) {
    const json = { ".mcp.json": claudeMcp, "gemini-extension.json": gemini, "mcp.json": agentMcp, ".cursor-plugin/plugin.json": cursor }[rel];
    if (!json) continue;
    if (!server) { errors.push(`${rel}: no MCP server named "${PLUGIN_NAME}"`); continue; }
    const url = String(server.url ?? "");
    if (literal) {
      if (url.includes("$")) errors.push(`${rel}: url "${url}" has a variable; the hosts reading this file don't expand one in url, so write the URL itself`);
      else if (url !== PRODUCTION_URL) errors.push(`${rel}: url is ${url}; expected ${PRODUCTION_URL}`);
    } else {
      const m = OVERRIDE_RE.exec(url);
      const fallback = m ? m[1] : url;
      if (fallback !== PRODUCTION_URL) errors.push(`${rel}: url falls back to ${fallback}; expected ${PRODUCTION_URL}`);
    }
  }
  const agentServer = agentMcp?.mcpServers?.[PLUGIN_NAME];
  if (agentServer && agentServer.type !== "streamable-http") errors.push(`mcp.json: type must be "streamable-http" (the Agent Plugins name for HTTP)`);

  return { errors };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] ?? ".");
  const { errors } = checkManifests(root);
  for (const e of errors) console.error(`error    ${e}`);
  console.log(errors.length ? `\n${errors.length} error(s)` : "Manifests check passed");
  process.exit(errors.length ? 1 : 0);
}
