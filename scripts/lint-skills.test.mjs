// Tests for lint-skills.mjs. Run: node --test scripts/
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { lintSkills, parseFrontmatter } from "./lint-skills.mjs";

function skillsDir(skills) {
  const root = mkdtempSync(join(tmpdir(), "lint-skills-"));
  for (const [folder, text] of Object.entries(skills)) {
    mkdirSync(join(root, folder));
    if (text !== null) writeFileSync(join(root, folder, "SKILL.md"), text);
  }
  return root;
}

const ok = (name, description = "Use when testing the lint.") =>
  `---\nname: ${name}\ndescription: ${description}\n---\n\n# Body\n`;

test("a valid skill passes", () => {
  const { errors } = lintSkills(skillsDir({ "good-skill": ok("good-skill") }));
  assert.deepEqual(errors, []);
});

test("name must match the folder", () => {
  const { errors } = lintSkills(skillsDir({ "folder-name": ok("other-name") }));
  assert.match(errors.join("\n"), /does not match the folder/);
});

test("name must be lowercase letters, digits and single hyphens", () => {
  for (const bad of ["Bad-Name", "bad--name", "-bad", "bad-", "bad_name"]) {
    const { errors } = lintSkills(skillsDir({ [bad]: ok(bad) }));
    assert.match(errors.join("\n"), /lowercase/, bad);
  }
});

test("name is at most 64 characters", () => {
  const long = "a".repeat(65);
  const { errors } = lintSkills(skillsDir({ [long]: ok(long) }));
  assert.match(errors.join("\n"), /64/);
});

test("description is required and at most 1024 characters", () => {
  const missing = lintSkills(skillsDir({ s: "---\nname: s\n---\n" }));
  assert.match(missing.errors.join("\n"), /description is required/);
  const long = lintSkills(skillsDir({ s: ok("s", "x".repeat(1025)) }));
  assert.match(long.errors.join("\n"), /1024/);
});

test("a folder without SKILL.md fails", () => {
  const { errors } = lintSkills(skillsDir({ empty: null }));
  assert.match(errors.join("\n"), /missing SKILL.md/);
});

test("missing frontmatter fails", () => {
  const { errors } = lintSkills(skillsDir({ s: "# No frontmatter\n" }));
  assert.match(errors.join("\n"), /frontmatter/);
});

test("fields outside the Agent Skills spec fail", () => {
  const { errors } = lintSkills(
    skillsDir({ s: "---\nname: s\ndescription: Use when x.\nmodel: opus\n---\n" }),
  );
  assert.match(errors.join("\n"), /unknown field "model"/);
});

test("compatibility is at most 500 characters", () => {
  const { errors } = lintSkills(
    skillsDir({ s: `---\nname: s\ndescription: Use when x.\ncompatibility: ${"c".repeat(501)}\n---\n` }),
  );
  assert.match(errors.join("\n"), /compatibility/);
});

test("parses quoted values, folded blocks and metadata maps", () => {
  const fm = parseFrontmatter(
    [
      "---",
      'name: "quoted"',
      "description: >-",
      "  Use when the person",
      "  asks for sound.",
      "metadata:",
      "  status: placeholder",
      '  owner: "S1"',
      "---",
      "body",
    ].join("\n"),
  );
  assert.equal(fm.name, "quoted");
  assert.equal(fm.description, "Use when the person asks for sound.");
  assert.deepEqual(fm.metadata, { status: "placeholder", owner: "S1" });
});

test("a description that does not start with 'Use when' is a warning, not an error", () => {
  const { errors, warnings } = lintSkills(skillsDir({ s: ok("s", "Does things.") }));
  assert.deepEqual(errors, []);
  assert.match(warnings.join("\n"), /Use when/);
});

test("disable-model-invocation is allowed with a warning, and must be a boolean", () => {
  const skill = (v) => `---\nname: s\ndescription: Use when testing.\ndisable-model-invocation: ${v}\n---\n`;
  const good = lintSkills(skillsDir({ s: skill("true") }));
  assert.deepEqual(good.errors, []);
  assert.match(good.warnings.join("\n"), /disable-model-invocation/);
  const bad = lintSkills(skillsDir({ s: skill("yes") }));
  assert.match(bad.errors.join("\n"), /must be true or false/);
});
