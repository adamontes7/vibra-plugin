#!/usr/bin/env node
// Lints every skills/<name>/SKILL.md against the Agent Skills spec
// (https://agentskills.io/specification), so one skills/ folder loads in
// Claude Code, Codex, Cursor, Copilot and Gemini CLI.
//
//   node scripts/lint-skills.mjs [skills-dir]
//
// Errors fail the run. Warnings are printed and do not.

import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SPEC_FIELDS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
// Host fields outside the spec that a skill may still need. Other agents
// ignore them, so they are allowed with a warning, and their values are checked.
//   disable-model-invocation: Claude Code; only the person can start the skill
//   (for skills with side effects, such as vibra-sound-implement).
const HOST_FIELDS = new Map([["disable-model-invocation", (v) => v === "true" || v === "false"]]);
const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_BODY_LINES = 500;

function unquote(value) {
  const v = value.trim();
  if (v.length >= 2 && ((v[0] === '"' && v.at(-1) === '"') || (v[0] === "'" && v.at(-1) === "'"))) {
    return v.slice(1, -1);
  }
  return v;
}

// A small YAML subset: scalars, quoted scalars, block scalars (| and >, with
// - or + chomping) and one level of string maps (for metadata). That is all
// the spec's fields need.
export function parseFrontmatter(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  if (lines[0] !== "---") return null;
  const end = lines.indexOf("---", 1);
  if (end === -1) return null;

  const fm = {};
  let i = 1;
  while (i < end) {
    const line = lines[i];
    if (!line.trim() || line.trimStart().startsWith("#")) { i++; continue; }
    const m = /^([A-Za-z0-9_-]+):(.*)$/.exec(line);
    if (!m) throw new Error(`cannot parse frontmatter line ${i + 1}: ${line}`);
    const [, key, rest] = m;
    const value = rest.trim();
    i++;

    if (/^[|>][+-]?$/.test(value)) {
      const block = [];
      while (i < end && (lines[i].startsWith(" ") || !lines[i].trim())) block.push(lines[i++]);
      const indent = Math.min(...block.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length));
      const body = block.map((l) => l.slice(indent));
      let joined = value[0] === "|" ? body.join("\n") : body.map((l) => l.trim()).filter(Boolean).join(" ");
      fm[key] = value.endsWith("+") ? joined + "\n" : joined.replace(/\s+$/, "");
    } else if (value === "") {
      const map = {};
      while (i < end && lines[i].startsWith(" ")) {
        const mm = /^\s+([A-Za-z0-9_.-]+):(.*)$/.exec(lines[i]);
        if (!mm) throw new Error(`cannot parse frontmatter line ${i + 1}: ${lines[i]}`);
        map[mm[1]] = unquote(mm[2]);
        i++;
      }
      fm[key] = map;
    } else {
      fm[key] = unquote(value);
    }
  }
  return { ...fm, __bodyLines: lines.length - end - 1 };
}

export function lintSkills(dir) {
  const errors = [];
  const warnings = [];
  const folders = readdirSync(dir).filter((f) => statSync(join(dir, f)).isDirectory());
  if (folders.length === 0) warnings.push(`${dir}: no skills found`);

  for (const folder of folders) {
    const where = `${folder}/SKILL.md`;
    const file = join(dir, folder, "SKILL.md");
    if (!existsSync(file)) { errors.push(`${folder}: missing SKILL.md`); continue; }

    let fm;
    try { fm = parseFrontmatter(readFileSync(file, "utf8")); }
    catch (e) { errors.push(`${where}: ${e.message}`); continue; }
    if (!fm) { errors.push(`${where}: no YAML frontmatter (the file must start with ---)`); continue; }

    const { __bodyLines, ...fields } = fm;
    for (const key of Object.keys(fields)) {
      if (HOST_FIELDS.has(key)) {
        if (!HOST_FIELDS.get(key)(fields[key])) errors.push(`${where}: ${key} must be true or false`);
        else warnings.push(`${where}: "${key}" is a Claude Code field outside the Agent Skills spec; other agents ignore it`);
        continue;
      }
      if (!SPEC_FIELDS.has(key)) errors.push(`${where}: unknown field "${key}" (the Agent Skills spec allows ${[...SPEC_FIELDS].join(", ")})`);
    }

    const { name, description, compatibility, metadata } = fields;
    if (typeof name !== "string" || !name) {
      errors.push(`${where}: name is required`);
    } else {
      if (name.length > 64) errors.push(`${where}: name is ${name.length} characters; at most 64`);
      if (!NAME_RE.test(name)) errors.push(`${where}: name "${name}" must be lowercase letters, digits and single hyphens, with no hyphen at either end`);
      if (name !== folder) errors.push(`${where}: name "${name}" does not match the folder "${folder}"`);
    }

    if (typeof description !== "string" || !description.trim()) {
      errors.push(`${where}: description is required`);
    } else {
      if (description.length > 1024) errors.push(`${where}: description is ${description.length} characters; at most 1024`);
      if (!/^Use when\b/.test(description)) warnings.push(`${where}: description should start with "Use when" and name the moments it triggers on`);
    }

    if (compatibility !== undefined && (typeof compatibility !== "string" || compatibility.length < 1 || compatibility.length > 500)) {
      errors.push(`${where}: compatibility must be 1 to 500 characters`);
    }
    if (metadata !== undefined && (typeof metadata !== "object" || Object.values(metadata).some((v) => typeof v !== "string"))) {
      errors.push(`${where}: metadata must be a map of string keys to string values`);
    }
    if (__bodyLines > MAX_BODY_LINES) warnings.push(`${where}: ${__bodyLines} lines; the spec suggests under ${MAX_BODY_LINES}, with detail moved to references/`);
  }
  return { errors, warnings };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = resolve(process.argv[2] ?? "skills");
  const { errors, warnings } = lintSkills(dir);
  for (const w of warnings) console.warn(`warning  ${w}`);
  for (const e of errors) console.error(`error    ${e}`);
  console.log(errors.length ? `\n${errors.length} error(s)` : "Skills lint passed");
  process.exit(errors.length ? 1 : 0);
}
