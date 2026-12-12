# Vibra plugin

Add good sound and haptics to the app you are building, without leaving your coding agent.

The Vibra plugin audits your app's UX and finds the moments that matter: submits, errors, successes, toggles, deletes, payments. For each one it recommends sound, haptics, both, or **staying silent**. It checks every recommendation against Apple, Google, WCAG and the sound-design literature, and against your brand. It picks Events from the [Vibra Repository](https://vibra.dev) and asks you to approve them. Only after you approve does it install the files and the playback code.

> **Status: 0.1.0, skeleton.** The plugin installs and connects to the Vibra MCP server, and its three skills are placeholders. The audit, brand and install workflows arrive in later releases (see [the epic](https://github.com/adamontes7/Vibra-Website-V2/issues/39)).

## Install (Claude Code)

```bash
claude plugin marketplace add adamontes7/vibra-plugin
claude plugin install vibra@vibra
```

Or in one step from inside Claude Code (2.1.275 or later):

```
/plugin install vibra --marketplace adamontes7/vibra-plugin
```

Run `/plugin` to check: it lists the `vibra` plugin with its skills and the `vibra` MCP server. The server needs a free Vibra account. Claude Code opens the sign-in page the first time a Vibra tool runs. Downloading Event files needs a Vibra Repository membership.

## What's inside

| Piece | Where | Job |
|---|---|---|
| MCP server `vibra` | `.mcp.json` → `https://vibra.dev/api/mcp` | Catalog search, recommendations, the standards check, download links |
| Skill `vibra-brand-sound` | `skills/vibra-brand-sound/` | Reads your brand into `.vibra/brand.md` (placeholder) |
| Skill `vibra-sound-audit` | `skills/vibra-sound-audit/` | Finds the moments, recommends, checks, asks you to approve (placeholder) |
| Skill `vibra-sound-implement` | `skills/vibra-sound-implement/` | Installs the approved plan (placeholder) |
| Subagent, commands | `agents/`, `commands/` | Coming with the audit |

The skills follow the [Agent Skills spec](https://agentskills.io/specification), so the same `skills/` folder works in other agents that read skills.

## Privacy

Your source code never leaves your machine. The audit runs inside your agent, and the server sees only short descriptions of moments, such as "form submit succeeded, frequent, has visual toast". See the [Vibra privacy policy](https://vibra.dev/privacy) and [terms](https://vibra.dev/terms).

## Development

### Point the plugin at a local or preview server

`.mcp.json` reads the server URL from `VIBRA_MCP_URL` and falls back to production:

```json
"url": "${VIBRA_MCP_URL:-https://vibra.dev/api/mcp}"
```

Start the website's dev server (in the Vibra website repo, `npm run dev`, which serves port 3000), then start Claude Code with the override:

```bash
# bash / zsh
VIBRA_MCP_URL=http://localhost:3000/api/mcp claude
```

```powershell
# PowerShell
$env:VIBRA_MCP_URL = "http://localhost:3000/api/mcp"; claude
```

For a Vercel preview, use `https://<preview-host>/api/mcp`. Check it with `claude mcp list`: the `plugin:vibra:vibra` line shows the URL in use.

### Load your working copy instead of the installed plugin

```bash
claude --plugin-dir /path/to/vibra-plugin
```

Opening this repo itself in Claude Code also offers `.mcp.json` as a project server named `vibra`. That prompt is expected, because the plugin's server file sits at the repo root.

### Checks

These run in CI on every pull request:

```bash
claude plugin validate .            # plugin.json, marketplace.json, .mcp.json
node scripts/lint-skills.mjs        # SKILL.md frontmatter against the Agent Skills spec
node --test scripts/*.test.mjs      # tests for the lint
```

The skills lint fails on:
- a missing `SKILL.md`;
- a `name` that doesn't match its folder or isn't lowercase-and-hyphens of 64 characters or fewer;
- a missing `description`, or one over 1024 characters;
- any frontmatter field outside the spec.

### Releasing

Bump `version` in `.claude-plugin/plugin.json` and add a `CHANGELOG.md` entry. Claude Code pins installs to that version, so people only get changes after a bump.

### Layout

```
.claude-plugin/plugin.json        the plugin manifest
.claude-plugin/marketplace.json   the "vibra" marketplace, listing this repo as plugin "vibra"
.mcp.json                         the Vibra MCP server
skills/                           one folder per skill, each with SKILL.md
agents/  commands/                Claude Code subagent and slash commands
assets/icon.png                   the plugin icon (source: assets/icon.svg)
scripts/                          the skills lint and its tests
evals/                            golden fixture apps and evals
```

## License

[MIT](LICENSE) for the plugin's code and skills. Event files you download from the Vibra Repository are covered by the Repository's own terms.

## Brand sound profile (`vibra-brand-sound`)

Ask your agent what your app should sound like, or to match its sounds to your brand. The skill:

1. reads the brand from your repo (brand and style docs, README, marketing copy, design tokens, app name) and quotes where each fact came from;
2. asks you at most five short questions, one at a time, each with a suggested default you can just accept;
3. writes `.vibra/brand.md`: three descriptors in the sound-system vocabulary (such as **Calm · Soft · Grounded**), the closest Repository sound system, a brand → sound map, hero-moment candidates, and do's and don'ts.

With no brand material in the repo it still finishes, on defaults, and says so. Running it again updates the file in place and shows the diff. The method and its sources (Kantar, Material Design 2's sound hierarchy, *The Sonic Boom*) are in [`skills/vibra-brand-sound/references/brand-to-sound.md`](skills/vibra-brand-sound/references/brand-to-sound.md). The profile's format is the brand template from the standards rubric (Vibra-Website-V2#41), copied into the skill's `assets/`.
