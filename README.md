# Vibra plugin

Add good sound and haptics to the app you are building, without leaving your coding agent.

The Vibra plugin finds the sounds and haptics your app needs, and helps the people building it decide which ones they want. It first asks what your business is for: who uses it, where, the moment it exists for, and what must never feel playful or alarming. Then it traces what really happens in your app, from each button press through the state change or server response to what the person sees. For each moment that would benefit, it says in plain words what would help, when it fires and why: "A short, noticeable success sound when the export is ready. Someone may have switched tabs while waiting."

You review each moment, deciding sound and haptic separately: approve, adjust, keep silent, or come back later. Your answers are saved in `.vibra/sound-needs.json`, with a readable summary in `.vibra/sound-needs.md` that answers two questions: **what should the sound team make, and where would each sound or haptic be used?**

**It works offline, with no catalog.** The audit doesn't connect to an MCP server, needs no sign-in, names no catalog sounds and links to no files. The sounds it discovers may not exist yet. That's the point.

> **Status: 0.6.0, not yet published to a public marketplace.** The same repo installs in Claude Code, Codex, VS Code, Grok Build (formerly Cursor), Gemini CLI and Devin Desktop (formerly Windsurf). It needs Node.js 20 or later.

## Install (Claude Code)

```bash
claude plugin marketplace add adamontes7/vibra-plugin
claude plugin install vibra@vibra
```

Or in one step from inside Claude Code (2.1.275 or later):

```
/plugin install vibra --marketplace adamontes7/vibra-plugin
```

Then run `/vibra:audit`, and `/vibra:review` to pick up a review where you left it.

## What's inside

| Piece | Where | Job |
|---|---|---|
| Skill `vibra-sound-audit` | `skills/vibra-sound-audit/` | Learns the business, traces the moments, describes what each one needs, starts the review |
| Skill `vibra-sound-review` | `skills/vibra-sound-review/` | One card per moment: approve, adjust, keep silent, review later. Resumable |
| Needs tool | `skills/vibra-sound-audit/scripts/needs.mjs` | Keeps `.vibra/sound-needs.json` and writes `.vibra/sound-needs.md`: stable ids, decisions per channel, the reopen rules. Never reads the catalog |
| Skill `vibra-brand-sound` | `skills/vibra-brand-sound/` | Reads your brand into `.vibra/brand.md`, whose words shape the briefs |
| Subagent, commands | `agents/`, `commands/`, `.codex/agents/` | The audit's code sweep in its own context; `/vibra:audit`, `/vibra:review`, `/vibra:implement` |
| Catalog, engine | `catalog/`, `skills/vibra-sound-audit/scripts/vibra.mjs` | The Vibra Repository's Events and its recommender, standards check and install guide, for the separate asset plan below. Generated |
| Skill `vibra-sound-implement` | `skills/vibra-sound-implement/` | Installs an approved asset plan (`.vibra/sound-plan.json`) |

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

VS Code loads the skills from `plugin.json`. It doesn't load `agents/` or `commands/` from this format, so there is no `/vibra:review` there: say "review my sound needs" or "show me the export ready moment" and the `vibra-sound-review` skill picks it up. The same works in every host.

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

## Needs audit (`vibra-sound-audit`)

Ask your agent to add sound or haptics to your app, or run `/vibra:audit`. The skill **reads your code and writes the needs record. It never edits your app**:

1. **Understands the business.** It reads your README, landing copy and onboarding, then asks only what they didn't answer, plays its understanding back in three sentences and waits for your "yes". The answers go in `.vibra/business.md`.
2. Detects the stack and platforms, and takes a few feel words from `.vibra/brand.md` or the business file ("calm, encouraging, never nagging"). You never pick a sound system.
3. **Traces what actually happens.** For each important interaction it follows the code from the UI action, through the state change or service response, to what the person sees. It records who needs the feedback, what became true, when the cue would fire, what the app already shows, and a code reference with an anchor that survives line moves. It tells a request being queued apart from the work finishing, fires once for a batch or a retried call, and when one gesture causes several outcomes (one check-in completes today's list *and* earns a seven-day streak) it says which cue plays. Pressing Play needs no cue, because the audio starting is the confirmation.
4. **Says what each moment needs**, sound and haptic separately, each with one sentence of why.
5. **Groups the moments into needs.** One quiet confirmation can serve six places. A noticeable "export ready" and a celebratory "first achievement" are needs of their own, even though all three are successes, and each need says in one sentence how it differs.
6. **Asks what the repo can't answer**, each question with its best guess as the recommended first option: "Do reviewers approve these one at a time, or clear thirty in a sitting?" It always ends with "Is there a moment where you expected to feel or hear something that I missed?"
7. Saves everything with the needs tool and shows the review plan: every cue in one table, with one question to approve them all.

## Review (`/vibra:review`, `vibra-sound-review`)

Reviewing takes **at most nine approval questions**. First, one table of every cue the audit recommends, with the moments that use each, and one question:

> **Approve all** (recommended) · **Go through them** (at most 8 questions) · **Review later**

Approve all and you're done. Go through them and you get one question per cue (a cue shared by six moments is one answer), four to a dialog, each with its recommendation first. Past eight cues, the least involved share the last question. You can also answer in your own words: "approve all but keep the reset silent".

Open any moment by name (`/vibra:review export`) to see its card:

> **Export ready**
> When the export finishes and the file is available to download.
> **Sound** — A short, noticeable success sound. Someone may have switched tabs while waiting.
> **Haptic** — One light confirmation on mobile.
> **Approve both** (recommended) · **Adjust** · **Keep silent** · **Review later**

Approving means "I want this feedback at this moment". It installs nothing. Click a button where your agent has them, or just answer: "Approve the sound, leave the haptic undecided", or "Only when the export finishes in the background". **Adjust** changes either channel, describes a different feel, or corrects when it fires. You can also rename, split or merge needs, change which cue wins, or add a moment the audit missed. It's kept in your words and marked as yours.

- Sound and haptic decisions are saved separately. Keeping a moment silent is a decision; "review later" and "not answered yet" are not silence.
- A changed haptic brief reopens that haptic's approval. A changed trigger reopens both.
- Decisions survive new sessions, re-runs of the audit and ordinary line movement: each code reference is found again by its anchor.
- Open one moment directly with `/vibra:review export ready`, or by saying "show me the export ready moment". With no argument, it resumes at the next unanswered moment.

After each decision you see the need's updated brief and the review progress ("4 of 11 moments decided · 2 for later · 5 to review").

### What gets saved

| File | What |
|---|---|
| `.vibra/sound-needs.json` | The versioned record ([schema](skills/vibra-sound-audit/references/sound-needs.schema.json)). Each need and moment has a stable id, whether Vibra inferred it or you asked for it, your own words, and per moment the sound and haptic decisions |
| `.vibra/sound-needs.md` | The summary. **What should the sound team make?** lists approved needs with their briefs and how many places use each, apart from suggestions nobody has approved yet. **Where would each sound or haptic be used?** lists every moment by need, with its decisions and code reference |
| `.vibra/business.md` | What the business is for |

Everything stays in your repo. Nothing is sent anywhere.

## Brand sound profile (`vibra-brand-sound`)

The skill reads the brand from your repo and from `.vibra/business.md`, quoting where each fact came from. It asks you at most five short questions, each with a recommended answer, then writes `.vibra/brand.md`:
- three descriptors in the sound-system vocabulary (such as **Organic · Grounded · Calm**);
- the closest sound system;
- whether interface sounds are on;
- a brand → sound map;
- do's and don'ts.

The method and its sources are in [`skills/vibra-brand-sound/references/brand-to-sound.md`](skills/vibra-brand-sound/references/brand-to-sound.md).

## Using existing Vibra sounds: the asset plan

Approving needs is discovery. It's kept apart from installing. If you want to use sounds that already exist in the [Vibra Repository](https://www.vibra.dev/repository), ask for it ("match my approved needs to Vibra sounds"). The audit skill's [asset plan](skills/vibra-sound-audit/references/asset-plan.md) then takes your approved moments, picks one sound system and an Event per moment with the offline engine, checks the plan against Apple, Google and WCAG guidance, and asks you to approve `.vibra/sound-plan.json`. [`catalog/README.md`](catalog/README.md) lists every sound system and Event with its Listen link. A plan approved with 0.4.0 still installs as before.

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

That writes `skills/vibra-sound-audit/scripts/vibra.mjs`, `catalog/catalog.json` and `catalog/README.md`. Don't edit them by hand.

The needs tool, `skills/vibra-sound-audit/scripts/needs.mjs`, is **not** generated. It lives and is edited in this repo, imports only Node built-ins, and never reads the catalog. Try it on the Steady fixture:

```bash
node skills/vibra-sound-audit/scripts/needs.mjs merge scripts/fixtures/steady-proposal.json \
  --root evals/fixtures/swiftui-app/project --file /tmp/steady/sound-needs.json
node skills/vibra-sound-audit/scripts/needs.mjs card next \
  --root evals/fixtures/swiftui-app/project --file /tmp/steady/sound-needs.json
``` Rebuild after every catalog or rubric change, and after a version bump (the engine carries the plugin's version). Try it:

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
node --test scripts/*.test.mjs      # the lint, the manifests check and the needs tool
```

The manifests check fails when:
- a manifest names the plugin something other than `vibra`, or has a different version from `.claude-plugin/plugin.json`;
- any manifest declares an MCP server, or `.mcp.json` or `mcp.json` exists;
- the engine or the catalog is missing, or the catalog was built for another version;
- the needs tool is missing, or imports anything but Node built-ins;
- an Event in the catalog has no vibra.dev interaction link;
- `plugin.json` lacks the Agent Plugins `$schema`, or a marketplace file doesn't list `vibra`.

### Releasing

Bump `version` in `.claude-plugin/plugin.json`, `plugin.json`, `.cursor-plugin/plugin.json` and `gemini-extension.json` together, rebuild the engine (it carries the version), and add a `CHANGELOG.md` entry. Hosts pin installs to that version, so people only get changes after a bump.

### Evals

[`evals/`](evals/) holds golden fixture apps and their hand-labelled answers. CI checks the answer keys and tests the scorer. Steady (`swiftui-app`) also has a discovery key, `needs.expected.json`: which cue wins when one check-in has several outcomes, and which moments must be different needs. `scripts/needs.test.mjs` checks the needs tool against it. The eval runner still drives the skills through the MCP server, from before 0.4.0. It needs porting to the offline engine before its scores mean anything for this version. See [evals/README.md](evals/README.md).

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
skills/vibra-sound-audit/scripts/needs.mjs   the needs record tool (hand-written, catalog-free)
skills/vibra-sound-audit/scripts/vibra.mjs   the offline engine for the asset plan (generated)
agents/  commands/                Claude Code subagent and slash commands (audit, review, implement)
.codex/agents/                    the subagent for Codex, copied in by hand
assets/icon.png                   the plugin icon (source: assets/icon.svg)
scripts/                          the skills lint, the manifests check, their tests and the needs tool's tests
evals/                            golden fixture apps and evals
```

## License

[MIT](LICENSE) for the plugin's code and skills. Event files you download from the Vibra Repository are covered by the Repository's own terms.
