// Tests for check-manifests.mjs. Run: node --test scripts/
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkManifests } from "./check-manifests.mjs";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILES = [
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
  ".mcp.json",
  "plugin.json",
  "mcp.json",
  ".cursor-plugin/plugin.json",
  ".agents/plugins/marketplace.json",
  "gemini-extension.json",
];

// A copy of this repo's manifests, with edit(rel, json) applied to one of them.
function copy(rel, edit) {
  const root = mkdtempSync(join(tmpdir(), "check-manifests-"));
  for (const f of FILES) cpSync(join(repo, f), join(root, f), { recursive: true });
  if (rel) {
    const file = join(root, rel);
    const json = JSON.parse(readFileSync(file, "utf8"));
    edit(json);
    writeFileSync(file, JSON.stringify(json));
  }
  return root;
}

test("this repo's manifests pass", () => {
  assert.deepEqual(checkManifests(repo).errors, []);
});

test("a version out of step fails", () => {
  const { errors } = checkManifests(copy("gemini-extension.json", (j) => { j.version = "9.9.9"; }));
  assert.match(errors.join("\n"), /gemini-extension.json: version 9.9.9 differs/);
});

test("a different name fails", () => {
  const { errors } = checkManifests(copy(".cursor-plugin/plugin.json", (j) => { j.name = "vibra-cursor"; }));
  assert.match(errors.join("\n"), /name is "vibra-cursor"/);
});

test("a variable in a literal-only url fails", () => {
  const { errors } = checkManifests(copy("mcp.json", (j) => { j.mcpServers.vibra.url = "${VIBRA_MCP_URL:-https://www.vibra.dev/api/mcp}"; }));
  assert.match(errors.join("\n"), /mcp.json: url .* has a variable/);
});

test("the bare vibra.dev URL fails, because it redirects", () => {
  const { errors } = checkManifests(copy(".cursor-plugin/plugin.json", (j) => { j.mcpServers.vibra.url = "https://vibra.dev/api/mcp"; }));
  assert.match(errors.join("\n"), /expected https:\/\/www.vibra.dev\/api\/mcp/);
});

test("an override must fall back to production", () => {
  const { errors } = checkManifests(copy(".mcp.json", (j) => { j.mcpServers.vibra.url = "${VIBRA_MCP_URL:-http://localhost:3000/api/mcp}"; }));
  assert.match(errors.join("\n"), /.mcp.json: url falls back to http:\/\/localhost:3000/);
});

test("the Agent Plugins manifest needs its exact $schema", () => {
  const { errors } = checkManifests(copy("plugin.json", (j) => { delete j.$schema; }));
  assert.match(errors.join("\n"), /plugin.json: \$schema must be/);
});

test("mcp.json uses the Agent Plugins transport name", () => {
  const { errors } = checkManifests(copy("mcp.json", (j) => { j.mcpServers.vibra.type = "http"; }));
  assert.match(errors.join("\n"), /streamable-http/);
});

test("a marketplace without the plugin fails", () => {
  const { errors } = checkManifests(copy(".agents/plugins/marketplace.json", (j) => { j.plugins = []; }));
  assert.match(errors.join("\n"), /lists no plugin named "vibra"/);
});
