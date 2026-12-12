#!/usr/bin/env node
// Checks MCP Inspector CLI output (tools/list or prompts/list JSON) for the
// tools and prompts the skills call. Used by CI:
//   npx @modelcontextprotocol/inspector --cli <url> --method tools/list > tools.json
//   node evals/inspector-check.mjs tools tools.json
import { readFileSync } from "node:fs";

const SKILL_TOOLS = ["search_events", "get_event", "list_sound_systems", "list_roles", "recommend_events", "validate_sound_plan", "get_download_links", "get_install_guide"];
const PROMPTS = ["audit", "implement"];
const [kind, file] = process.argv.slice(2);
const text = readFileSync(file, "utf8");
const json = JSON.parse(text.slice(text.indexOf("{")));
const names = (json[kind] ?? []).map((x) => x.name);
const want = kind === "tools" ? SKILL_TOOLS : PROMPTS;
const missing = want.filter((n) => !names.includes(n));
const noSchema = kind === "tools" ? (json.tools ?? []).filter((t) => want.includes(t.name) && !t.outputSchema).map((t) => t.name) : [];
console.log(`${kind}: ${names.join(", ")}`);
if (missing.length) console.log(`FAIL missing: ${missing.join(", ")}`);
if (noSchema.length) console.log(`FAIL no outputSchema: ${noSchema.join(", ")}`);
if (missing.length || noSchema.length) process.exitCode = 1;
