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

## UX sound audit (`vibra-sound-audit`)

Ask your agent to add sound or haptics to your app, or to audit its UX feedback. The skill **reads your code and writes a plan; it never edits your app**:

1. detects the stack and platforms, and runs `vibra-brand-sound` first if `.vibra/brand.md` is missing;
2. sweeps the code for moments (submits, errors, saves, deletes, payments, arrivals, drags, onboarding done) with [`references/moment-patterns.md`](skills/vibra-sound-audit/references/moment-patterns.md), and lists the places that should never make a sound (keystrokes, scrolling, route changes, dismissals);
3. classifies each moment (role, trigger, frequency, importance, whether the screen already shows it) and asks the server's `recommend_events` for one sound system and a decision per moment: sound, haptic, both or silent;
4. runs `validate_sound_plan` and applies its fixes until the plan passes. You never see a plan that fails a "must" rule;
5. writes `.vibra/sound-audit.md`: the sound system and why it fits your brand, a table of moments with `file:line`, the Event and its audition link, a **Leave silent** list, platform caveats, and notes on the rules only a person can judge;
6. asks you to approve all, approve some, or change picks (swaps stay inside the one sound system), checks again after every change, and saves `.vibra/sound-plan.json` with `status: approved`.

Then run `vibra-sound-implement` to install it. Without the `vibra` server (not connected, or not signed in) the skill stops after the inventory and says how to connect: no plan is shown unchecked. A copy of the standards rubric (Vibra-Website-V2#41) sits in the skill's `references/` for reading offline; the server stays the authority.

## Commands, the sound-auditor subagent and MCP prompts

**Commands (Claude Code).** Two thin entry points that run the skills:

| Command | Runs | Argument |
|---|---|---|
| `/vibra:audit` | `vibra-sound-audit`, from detection to the approval question | optional: the part of the app to focus on |
| `/vibra:implement` | `vibra-sound-implement` on an approved plan | optional: the plan's path (default `.vibra/sound-plan.json`) |

**The `sound-auditor` subagent** ([`agents/sound-auditor.md`](agents/sound-auditor.md), `vibra:sound-auditor` in Claude Code) does the audit's inventory sweep in its own context. It has only Read, Grep and Glob, reads the audit skill's [`moment-patterns.md`](skills/vibra-sound-audit/references/moment-patterns.md) before it searches, and hands back one JSON object: `moments` (the audit's step 4 fields, in the sound plan's moment shape without the decision), `leaveSilent` and `existingFeedback`. The main conversation gets that list, not the files it read. It is optional: without subagents, the skill sweeps inline and finds the same moments.

**Codex** gets a twin, [`.codex/agents/sound-auditor.toml`](.codex/agents/sound-auditor.toml). Codex spawns a subagent only when asked, so the audit skill asks for `sound-auditor` by name. Packaging it for Codex installs is P2 (Vibra-Website-V2#54); until then, copy the file into your project's `.codex/agents/` or `~/.codex/agents/`. Keep its instructions in step with the Claude Code file.

**MCP prompts** for hosts without skills (VS Code Copilot, MCP Inspector and others): the `vibra` server offers the prompts `audit` (argument `focus`) and `implement` (argument `plan`). Each carries the workflow in short form and names the tools in the order to call them. In Claude Code they also show up as `/mcp__plugin_vibra_vibra__audit` and `/mcp__plugin_vibra_vibra__implement`, but prefer the commands above, which run the full skills. The prompts live in the website repo, under `lib/mcp/prompts/`.

## Install an approved plan (`vibra-sound-implement`)

Once you've approved a plan in `vibra-sound-audit`, start the install yourself. It changes your code, so your agent never starts it on its own:

```
/vibra:vibra-sound-implement
```

`/vibra:implement` does the same: it reads the skill file directly, because the skill is set so the agent can't load it by itself.

The skill:

1. **refuses** unless `.vibra/sound-plan.json` says `status: approved` and `validate_sound_plan` still passes on it. A plan edited by hand to break a "must" rule is refused, and the skill doesn't fix it for you: the audit checks it again and asks for your approval;
2. checks git: on uncommitted changes it asks first, and it offers a `vibra/sound-install` branch;
3. calls `get_install_guide` and `get_download_links`, then downloads every Event file and checks its sha256 **before writing anything**, so a missing membership or a bad file leaves your project untouched;
4. writes the playback kit, `vibra.sounds.json` and the license notice, exactly as the server gives them;
5. adds one call at each approved moment's `file:line`, and touches only the files the plan names. It asks before overwriting a file that exists with different content;
6. puts the Sound and Haptics switches on your settings screen, or proposes a place if the app has none;
7. runs your build, lint and tests, fixes what the install broke, and reports what was already broken;
8. sets the plan to `status: installed`, and lists the files added and changed, how to hear each moment, and how to undo.

Running it again changes nothing. It never commits or pushes unless you ask. The download check is [`scripts/fetch-verified.mjs`](skills/vibra-sound-implement/scripts/fetch-verified.mjs), which writes all the files or none.
