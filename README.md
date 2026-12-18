# Vibra plugin

Add good sound and haptics to the app you are building, without leaving your coding agent.

The Vibra plugin first asks what your business is for: who uses it, where, the moment it exists for, and what must never feel playful or alarming. Then it audits your app's UX and finds the moments that matter, such as submits, errors, successes, toggles, deletes and payments. For each one it recommends sound, haptics, both, or **staying silent**, checked against Apple, Google, WCAG, your brand and your business. Every recommendation names an Event from the [Vibra Repository](https://www.vibra.dev/repository) and links to its page, where you can hear the sound and feel the haptic. Once you approve the plan, the plugin installs the playback code and wires each moment.

**It works offline.** The plugin doesn't connect to an MCP server and needs no sign-in to run. The whole catalog and the Repository's own recommender and standards check ship inside it. The plugin holds **no sound or haptic files**. It points you to each Event's page instead. Listening there needs a free Vibra account, and downloading the files needs Vibra Plus.

> **Status: 0.4.0, not yet published to a public marketplace.** The same repo installs in Claude Code, Codex, VS Code, Grok Build (formerly Cursor), Gemini CLI and Devin Desktop (formerly Windsurf). It needs Node.js 20 or later.

## The catalog

[`catalog/README.md`](catalog/README.md) lists every sound system and every sound and haptic Event in the Vibra Repository. Each entry gives the Event's id, role, strength, how often it can repeat, its platforms, its iOS and Android haptic, and a **Listen** link to its interaction page on vibra.dev. [`catalog/catalog.json`](catalog/catalog.json) holds the same data for agents and scripts.

The audit refers to Events by these ids and links, so a report reads like this:

| Moment | Decision | Sound | Link |
|---|---|---|---|
| Payment sent | both, strong | Send (`evt-organic-natural-send`) | [Listen](https://www.vibra.dev/repository/events/evt-organic-natural-send) |
| Card declined | both, strong | Error (`evt-organic-natural-error`) | [Listen](https://www.vibra.dev/repository/events/evt-organic-natural-error) |

## Install (Claude Code)

```bash
claude plugin marketplace add adamontes7/vibra-plugin
claude plugin install vibra@vibra
```

Or in one step from inside Claude Code (2.1.275 or later):

```
/plugin install vibra --marketplace adamontes7/vibra-plugin
```

Then run `/vibra:audit`.

## What's inside

| Piece | Where | Job |
|---|---|---|
| Catalog | `catalog/` | Every sound system and Event, with its interaction link |
| Engine | `skills/vibra-sound-audit/scripts/vibra.mjs` | The Repository's recommender, standards check and install guide, with the catalog built in. Runs offline |
| Skill `vibra-brand-sound` | `skills/vibra-brand-sound/` | Reads your brand into `.vibra/brand.md` |
| Skill `vibra-sound-audit` | `skills/vibra-sound-audit/` | Learns the business, finds the moments, recommends, checks, asks you to approve |
| Skill `vibra-sound-implement` | `skills/vibra-sound-implement/` | Installs the approved plan |
| Subagent, commands | `agents/`, `commands/`, `.codex/agents/` | The audit's code sweep in its own context; `/vibra:audit`, `/vibra:implement` |

The skills follow the [Agent Skills spec](https://agentskills.io/specification), so the same `skills/` folder works in every host below. Each host reads its own manifest:

| File | Read by |
|---|---|
| `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | Claude Code; Devin Desktop |
| `plugin.json` ([Agent Plugins 1.0.0](https://agent-plugins.org)) | Codex, VS Code, Grok Build |
| `.agents/plugins/marketplace.json` | Codex |
| `.cursor-plugin/plugin.json` | Grok Build (formerly Cursor) |
| `gemini-extension.json` | Gemini CLI |

## Install in other agents

### Codex

```bash
codex plugin marketplace add adamontes7/vibra-plugin
codex plugin add vibra@vibra
```

Or run `/plugins` inside Codex and turn on `vibra`. The Codex IDE extension doesn't load plugins: use the CLI or the desktop app.

**The subagent:** Codex plugins can't ship custom agents. Copy [`.codex/agents/sound-auditor.toml`](.codex/agents/sound-auditor.toml) into `~/.codex/agents/` (or your project's `.codex/agents/`). Without it, the audit sweeps inline.

### VS Code (GitHub Copilot)

[Install in VS Code](https://vscode.dev/redirect?url=vscode%3A%2F%2Fchat-plugin%2Finstall%3Fsource%3Dadamontes7%252Fvibra-plugin%26plugin%3Dvibra). The link needs `chat.plugins.enabled`. Or add the marketplace in your settings, then install `vibra` from the Agent Plugins view:

```json
"chat.plugins.marketplaces": ["adamontes7/vibra-plugin"]
```

VS Code loads the skills from `plugin.json`. It doesn't load `agents/` or `commands/` from this format.

### Grok Build (formerly Cursor)

Copy this repo into `~/.cursor/plugins/local/vibra` and reload the window (symlinks are skipped, so copy, don't link). Once the plugin is listed, install it from Customize instead.

### Gemini CLI

```bash
gemini extensions install https://github.com/adamontes7/vibra-plugin
```

Gemini CLI reads `gemini-extension.json` and `skills/`. It doesn't load the Claude-format subagent, so the audit sweeps inline.

### Devin Desktop (formerly Windsurf)

```bash
devin plugins install adamontes7/vibra-plugin
```

Or use Customize → Plugins. Skills also load from `.agents/skills/` or `.devin/skills/` if you'd rather copy the `skills/` folders in.

## UX sound audit (`vibra-sound-audit`)

Ask your agent to add sound or haptics to your app, or run `/vibra:audit`. The skill **reads your code and writes a plan; it never edits your app**:

1. **Understands the business.** It reads your README, landing copy and onboarding, then asks only what they didn't answer: what the business does and for whom, the moment people come for, where and in what state of mind they use it, what failure costs them, what must never feel playful, celebratory or alarming, and anything sensitive about the setting. It plays its understanding back in three sentences and waits for your "yes" before it goes on. The answers go in `.vibra/business.md`.
2. Detects the stack and platforms, and runs `vibra-brand-sound` if `.vibra/brand.md` is missing.
3. Sweeps the code for moments with [`references/moment-patterns.md`](skills/vibra-sound-audit/references/moment-patterns.md), and lists the places that should never make a sound (keystrokes, scrolling, route changes, dismissals).
4. Classifies each moment by what it means *to your business*: a core value moment is high importance, and a "match" is a celebration in a dating app but only an arrival in a recruiting tool.
5. Runs the engine's `recommend`, which picks one sound system for the app and a decision per moment (sound, haptic, both or silent), with an Event for each cue.
6. **Business sense check.** It reads every pick against `.vibra/business.md` and removes any cue the business would wince at, such as a celebration on a lab result or a playful pop on money leaving the account. This check can lower a cue or swap it within the sound system. It never adds one.
7. Runs the engine's `validate` and applies its fixes until the plan passes. You never see a plan that fails a "must" rule.
8. Writes `.vibra/sound-audit.md`, which covers:
   - what the business is for;
   - the sound system;
   - a **key moments** table with each moment's `file:line`, the sound (Event name and id) and its **Listen** link;
   - the business sense check changes;
   - the **Leave silent** list;
   - platform caveats.
9. Asks you to approve all, approve some, or change picks, checks again after every change, and saves `.vibra/sound-plan.json` with `status: approved`.

A copy of the standards rubric sits in the skill's `references/` for explaining the rules.

## Brand sound profile (`vibra-brand-sound`)

The skill reads the brand from your repo and from `.vibra/business.md`, quoting where each fact came from. It asks you at most five short questions, then writes `.vibra/brand.md`:
- three descriptors in the sound-system vocabulary (such as **Organic · Grounded · Calm**);
- the closest sound system;
- whether interface sounds are on;
- a brand → sound map;
- do's and don'ts.

The method and its sources are in [`skills/vibra-brand-sound/references/brand-to-sound.md`](skills/vibra-brand-sound/references/brand-to-sound.md).

## Install an approved plan (`vibra-sound-implement`)

Start it yourself with `/vibra:implement` (or `/vibra:vibra-sound-implement`). It changes your code, so your agent never starts it on its own. The skill:

1. **refuses** unless `.vibra/sound-plan.json` says `status: approved` and the engine's `validate` still passes on it;
2. checks git, asks before touching uncommitted work, and offers a `vibra/sound-install` branch;
3. gets the playback kit, the manifest, the wiring and the settings from the engine's `install-guide`, offline;
4. checks that every Event file the kit plays is in place. If any is missing, it stops **before writing anything** and gives you a checklist with each Event's **Listen and download** link and the exact path to save it at. Downloading needs Vibra Plus. You can also download them all into one folder and tell it where;
5. writes the kit, adds one call at each approved moment's `file:line`, puts the Sound and Haptics switches on your settings screen, runs your build, lint and tests, and sets the plan to `status: installed`.

Running it again changes nothing. It never commits or pushes unless you ask.

## Development

### Rebuild the engine and the catalog

The engine and the catalog are generated from the Vibra website repo, where the catalog, the recommender and the rubric live:

```bash
# in the website repo
node scripts/plugin-engine/build.mjs ../vibra-plugin
```

That writes `skills/vibra-sound-audit/scripts/vibra.mjs`, `catalog/catalog.json` and `catalog/README.md`. Rebuild after every catalog or rubric change, and after a version bump (the engine carries the plugin's version). Try it:

```bash
node skills/vibra-sound-audit/scripts/vibra.mjs help
node skills/vibra-sound-audit/scripts/vibra.mjs sound-systems
echo '{"soundSystem":"minimal","role":"error"}' | node skills/vibra-sound-audit/scripts/vibra.mjs search -
```

### Load your working copy instead of the installed plugin

```bash
claude --plugin-dir /path/to/vibra-plugin
```

### Checks

These run in CI on every pull request:

```bash
claude plugin validate .            # .claude-plugin/plugin.json, marketplace.json
node scripts/lint-skills.mjs        # SKILL.md frontmatter against the Agent Skills spec
node scripts/check-manifests.mjs    # manifests agree, no MCP server, catalog built for this version
node --test scripts/*.test.mjs      # tests for the lint and the manifests check
```

The manifests check fails when:
- a manifest names the plugin something other than `vibra`, or has a different version from `.claude-plugin/plugin.json`;
- any manifest declares an MCP server, or `.mcp.json` or `mcp.json` exists;
- the engine or the catalog is missing, or the catalog was built for another version;
- an Event in the catalog has no vibra.dev interaction link;
- `plugin.json` lacks the Agent Plugins `$schema`, or a marketplace file doesn't list `vibra`.

### Releasing

Bump `version` in `.claude-plugin/plugin.json`, `plugin.json`, `.cursor-plugin/plugin.json` and `gemini-extension.json` together, rebuild the engine, and add a `CHANGELOG.md` entry. Hosts pin installs to that version, so people only get changes after a bump.

### Evals

[`evals/`](evals/) holds golden fixture apps and their hand-labelled answers. CI checks the answer keys and tests the scorer. The eval runner still drives the skills through the MCP server, from before 0.4.0. It needs porting to the offline engine before its scores mean anything for this version. See [evals/README.md](evals/README.md).

### Layout

```
.claude-plugin/plugin.json        the Claude Code plugin manifest (Devin Desktop reads it too)
.claude-plugin/marketplace.json   the "vibra" marketplace, listing this repo as plugin "vibra"
plugin.json                       the Agent Plugins 1.0.0 manifest (Codex, VS Code, Grok Build)
.agents/plugins/marketplace.json  the Codex marketplace
.cursor-plugin/plugin.json        the Grok Build (formerly Cursor) manifest
gemini-extension.json             the Gemini CLI extension
catalog/                          every sound system and Event, with interaction links (generated)
skills/                           one folder per skill, each with SKILL.md
skills/vibra-sound-audit/scripts/vibra.mjs   the offline engine (generated)
agents/  commands/                Claude Code subagent and slash commands
.codex/agents/                    the subagent for Codex, copied in by hand
assets/icon.png                   the plugin icon (source: assets/icon.svg)
scripts/                          the skills lint, the manifests check and their tests
evals/                            golden fixture apps and evals
```

## License

[MIT](LICENSE) for the plugin's code and skills. Event files you download from the Vibra Repository are covered by the Repository's own terms.
