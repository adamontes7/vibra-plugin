// Tests for check-manifests.mjs. Run: node --test scripts/
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkManifests, CATALOG, ENGINE, NEEDS } from "./check-manifests.mjs";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILES = [
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
  "plugin.json",
  ".cursor-plugin/plugin.json",
  ".agents/plugins/marketplace.json",
  "gemini-extension.json",
  ENGINE,
  NEEDS,
  CATALOG,
  "catalog/README.md",
];

// A copy of this repo's manifests, with edit(json) applied to one of them.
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

test("an MCP server in a manifest fails", () => {
  const { errors } = checkManifests(copy("gemini-extension.json", (j) => { j.mcpServers = { vibra: { url: "https://www.vibra.dev/api/mcp" } }; }));
  assert.match(errors.join("\n"), /declares mcpServers/);
});

test("an .mcp.json file fails", () => {
  const root = copy();
  writeFileSync(join(root, ".mcp.json"), "{}");
  assert.match(checkManifests(root).errors.join("\n"), /\.mcp\.json: present/);
});

test("the Agent Plugins manifest needs its exact $schema", () => {
  const { errors } = checkManifests(copy("plugin.json", (j) => { delete j.$schema; }));
  assert.match(errors.join("\n"), /plugin.json: \$schema must be/);
});

test("a marketplace without the plugin fails", () => {
  const { errors } = checkManifests(copy(".agents/plugins/marketplace.json", (j) => { j.plugins = []; }));
  assert.match(errors.join("\n"), /lists no plugin named "vibra"/);
});

test("a catalog built for another version fails", () => {
  const { errors } = checkManifests(copy(CATALOG, (j) => { j.engineVersion = "0.0.1"; }));
  assert.match(errors.join("\n"), /built for 0.0.1/);
});

test("an Event without its vibra.dev link fails", () => {
  const { errors } = checkManifests(copy(CATALOG, (j) => { j.events[0].auditionUrl = "https://elsewhere.example/x.wav"; }));
  assert.match(errors.join("\n"), /no vibra.dev interaction link/);
});

test("a missing engine fails", () => {
  const root = copy();
  rmSync(join(root, ENGINE));
  assert.match(checkManifests(root).errors.join("\n"), /vibra.mjs: missing/);
});

test("a missing needs tool fails", () => {
  const root = copy();
  rmSync(join(root, NEEDS));
  assert.match(checkManifests(root).errors.join("\n"), /needs\.mjs: missing/);
});

test("a needs tool that imports the catalog or the engine fails", () => {
  const root = copy();
  writeFileSync(join(root, NEEDS), `import x from "../../../catalog/catalog.json";\n${readFileSync(join(root, NEEDS), "utf8")}`);
  assert.match(checkManifests(root).errors.join("\n"), /imports something other than Node built-ins/);
});
