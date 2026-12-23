#!/usr/bin/env node
// Keeps the per-host manifests in step, so one repo installs the same plugin
// in every agent:
//
//   .claude-plugin/plugin.json                    Claude Code
//   plugin.json (Agent Plugins 1.0.0)             Codex, VS Code, Grok Build
//   .cursor-plugin/plugin.json                    Grok Build (formerly Cursor)
//   .agents/plugins/marketplace.json              Codex marketplace
//   gemini-extension.json                         Gemini CLI
//
//   node scripts/check-manifests.mjs [repo-root]
//
// It checks that every manifest names the plugin "vibra" at the same version,
// that no manifest connects an MCP server (since 0.3.0 the plugin works
// offline: the catalog and the engine ship in the repo), and that the
// shipped catalog and engine were built for this version.

import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PLUGIN_NAME = "vibra";
export const ENGINE = "skills/vibra-sound-audit/scripts/vibra.mjs";
export const CATALOG = "catalog/catalog.json";
// The discovery audit's needs record tool: hand-written here, catalog-free.
export const NEEDS = "skills/vibra-sound-audit/scripts/needs.mjs";
const AGENT_PLUGINS_PLUGIN = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";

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
  const claudeMarket = read(".claude-plugin/marketplace.json");
  const codexMarket = read(".agents/plugins/marketplace.json");

  // Name and version: Claude Code's manifest is the reference.
  const version = claude?.version;
  for (const [rel, m] of [[".claude-plugin/plugin.json", claude], ["plugin.json", agent], [".cursor-plugin/plugin.json", cursor], ["gemini-extension.json", gemini]]) {
    if (!m) continue;
    if (m.name !== PLUGIN_NAME) errors.push(`${rel}: name is "${m.name}"; every manifest must say "${PLUGIN_NAME}"`);
    if (!m.version) errors.push(`${rel}: version is required`);
    else if (version && m.version !== version) errors.push(`${rel}: version ${m.version} differs from .claude-plugin/plugin.json (${version}); bump them together`);
    if (m.mcpServers) errors.push(`${rel}: declares mcpServers; the plugin works offline and connects no MCP server`);
  }

  if (agent && agent.$schema !== AGENT_PLUGINS_PLUGIN) errors.push(`plugin.json: $schema must be ${AGENT_PLUGINS_PLUGIN}, or hosts won't read it as an Agent Plugins manifest`);

  for (const [rel, market] of [[".claude-plugin/marketplace.json", claudeMarket], [".agents/plugins/marketplace.json", codexMarket]]) {
    if (market && !market.plugins?.some((p) => p.name === PLUGIN_NAME)) errors.push(`${rel}: lists no plugin named "${PLUGIN_NAME}"`);
  }

  for (const rel of [".mcp.json", "mcp.json"]) {
    if (existsSync(join(root, rel))) errors.push(`${rel}: present; the plugin connects no MCP server, so delete it`);
  }

  // The offline catalog and engine, built together for this version.
  if (!existsSync(join(root, ENGINE))) errors.push(`${ENGINE}: missing; build it from the website repo (node scripts/plugin-engine/build.mjs <this repo>)`);
  if (!existsSync(join(root, "catalog/README.md"))) errors.push("catalog/README.md: missing; the engine build writes it");
  if (!existsSync(join(root, NEEDS))) errors.push(`${NEEDS}: missing; the audit and review skills save every need and decision through it`);
  else if (/from "(?!node:)[^"]+"/.test(readFileSync(join(root, NEEDS), "utf8"))) errors.push(`${NEEDS}: imports something other than Node built-ins; discovery must not depend on the catalog or the engine`);
  const catalog = existsSync(join(root, CATALOG)) ? read(CATALOG) : (errors.push(`${CATALOG}: missing; the engine build writes it`), null);
  if (catalog) {
    if (version && catalog.engineVersion !== version) errors.push(`${CATALOG}: built for ${catalog.engineVersion}, the plugin is ${version}; rebuild the engine`);
    if (!Array.isArray(catalog.events) || catalog.events.length === 0) errors.push(`${CATALOG}: has no Events`);
    for (const e of catalog.events ?? []) {
      if (!/^https:\/\/www\.vibra\.dev\/repository\/events\//.test(String(e.auditionUrl))) { errors.push(`${CATALOG}: ${e.id} has no vibra.dev interaction link`); break; }
    }
  }

  return { errors };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] ?? ".");
  const { errors } = checkManifests(root);
  for (const e of errors) console.error(`error    ${e}`);
  console.log(errors.length ? `\n${errors.length} error(s)` : "Manifests check passed");
  process.exit(errors.length ? 1 : 0);
}
