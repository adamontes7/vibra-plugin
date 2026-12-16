# Vibra plugin

Add good sound and haptics to the app you are building, without leaving your coding agent.

The Vibra plugin audits your app's UX and finds the moments that matter: submits, errors, successes, toggles, deletes, payments. For each one it recommends sound, haptics, both, or **staying silent**. It checks every recommendation against Apple, Google, WCAG and the sound-design literature, and against your brand. It picks Events from the [Vibra Repository](https://vibra.dev) and asks you to approve them. Only after you approve does it install the files and the playback code.

> **Status: unreleased, after 0.1.0.** The brand, audit and install skills, the subagent and the commands are built (see [the epic](https://github.com/adamontes7/Vibra-Website-V2/issues/39)). The same repo installs in Claude Code, Codex, VS Code, Grok Build (formerly Cursor), Gemini CLI and Devin Desktop (formerly Windsurf). [What works in each host](#what-works-in-each-host) says which can sign in today.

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
| MCP server `vibra` | `https://www.vibra.dev/api/mcp` | Catalog search, recommendations, the standards check, download links |
| Skill `vibra-brand-sound` | `skills/vibra-brand-sound/` | Reads your brand into `.vibra/brand.md` |
| Skill `vibra-sound-audit` | `skills/vibra-sound-audit/` | Finds the moments, recommends, checks, asks you to approve |
| Skill `vibra-sound-implement` | `skills/vibra-sound-implement/` | Installs the approved plan |
| Subagent, commands | `agents/`, `commands/`, `.codex/agents/` | The audit's code sweep in its own context; `/vibra:audit`, `/vibra:implement` |

The skills follow the [Agent Skills spec](https://agentskills.io/specification), so the same `skills/` folder works in every host below. Each host reads its own manifest:

| File | Read by |
|---|---|
| `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.mcp.json` | Claude Code; Devin Desktop |
| `plugin.json`, `mcp.json` ([Agent Plugins 1.0.0](https://agent-plugins.org)) | Codex, VS Code, Grok Build |
| `.agents/plugins/marketplace.json` | Codex |
| `.cursor-plugin/plugin.json` | Grok Build (formerly Cursor) |
| `gemini-extension.json` | Gemini CLI |

## Install in other agents

The server URL is `https://www.vibra.dev/api/mcp`, with `www`: `vibra.dev` redirects there, and the server's sign-in metadata names the `www` address.

### Codex

```bash
codex plugin marketplace add adamontes7/vibra-plugin
codex plugin add vibra@vibra
codex mcp login vibra
```

Or run `/plugins` inside Codex and turn on `vibra`. Codex reads `plugin.json` and `mcp.json`, and finds the marketplace in `.agents/plugins/marketplace.json`. The Codex IDE extension doesn't load plugins: use the CLI or the desktop app.

**The subagent:** Codex plugins can't ship custom agents. Copy [`.codex/agents/sound-auditor.toml`](.codex/agents/sound-auditor.toml) into `~/.codex/agents/` (or your project's `.codex/agents/`). Without it, the audit sweeps inline.

**MCP only** (no skills): `codex mcp add vibra --url https://www.vibra.dev/api/mcp`, then `codex mcp login vibra`.

### VS Code (GitHub Copilot)

[Install in VS Code](https://vscode.dev/redirect?url=vscode%3A%2F%2Fchat-plugin%2Finstall%3Fsource%3Dadamontes7%252Fvibra-plugin%26plugin%3Dvibra), which opens:

```
vscode://chat-plugin/install?source=adamontes7%2Fvibra-plugin&plugin=vibra
```

The link needs `chat.plugins.enabled`. Or add the marketplace in your settings, then install `vibra` from the Agent Plugins view:

```json
"chat.plugins.marketplaces": ["adamontes7/vibra-plugin"]
```

VS Code reads `plugin.json` first, so it loads the skills and `mcp.json`. It doesn't load `agents/` or `commands/` from this format. The first Vibra tool call asks you to sign in.

**MCP only:** add the server to `.mcp.json` at your workspace root, or to `~/.copilot/mcp-config.json`:

```json
{ "mcpServers": { "vibra": { "type": "http", "url": "https://www.vibra.dev/api/mcp" } } }
```

`code --add-mcp '{"name":"vibra","type":"http","url":"https://www.vibra.dev/api/mcp"}'` also works, but it writes the older `.vscode/mcp.json` format, which only the deprecated Local harness reads (removed February 2027).

### Grok Build (formerly Cursor)

Cursor became Grok Build on 2026-11-30. Its docs are now at docs.grok.com, but the file names and links below still say `cursor`.

- **Marketplace:** once listed, open Customize, search for Vibra and install. Every listing is reviewed by hand. Submit the repo at [cursor.com/marketplace/publish](https://cursor.com/marketplace/publish).
- **Before it's listed:** copy this repo into `~/.cursor/plugins/local/vibra` and reload the window. Symlinks are skipped, so copy, don't link.
- **MCP only, one click:** [Add the Vibra server](https://cursor.com/install-mcp?name=vibra&config=eyJ1cmwiOiJodHRwczovL3d3dy52aWJyYS5kZXYvYXBpL21jcCJ9), or the deeplink (GitHub won't render it as a link):

```
cursor://anysphere.cursor-deeplink/mcp/install?name=vibra&config=eyJ1cmwiOiJodHRwczovL3d3dy52aWJyYS5kZXYvYXBpL21jcCJ9
```

`config` is base64 of `{"url":"https://www.vibra.dev/api/mcp"}`. Grok Build reads `.cursor-plugin/plugin.json`, which loads `skills/`, `agents/` and `commands/` by folder and holds the server inline.

### Gemini CLI

```bash
gemini extensions install https://github.com/adamontes7/vibra-plugin
```

Then `/mcp auth vibra` to sign in, which **fails today** (see [Sign-in](#sign-in-which-hosts-can-connect)). Gemini CLI reads `gemini-extension.json` and `skills/`. The server's prompts work as `/audit` and `/implement`. It doesn't load the Claude-format subagent; the audit sweeps inline.

Since 2026-06-18, free and Google AI Pro/Ultra accounts use Antigravity CLI instead of Gemini CLI. Gemini CLI now serves Gemini Code Assist Standard and Enterprise. Antigravity converts Gemini extensions (`agy plugin import gemini`), which hasn't been tried with this one.

### Devin Desktop (formerly Windsurf)

Windsurf became Devin Desktop on 2026-06-02, and its Cascade agent was removed on 2026-09-08 (Devin Local replaced it). Devin reads Claude Code plugins as they are:

```bash
devin plugins install adamontes7/vibra-plugin
```

Or use Customize → Plugins in Devin Desktop. Then use **Authenticate** on `vibra` in Customize → MCPs, or run `devin mcp login vibra`.

**MCP only:** add this to `.devin/mcp_config.json` in your project, or to `~/.config/devin/mcp_config.json` (on Windows, `%APPDATA%\devin\mcp_config.json`):

```json
{ "mcpServers": { "vibra": { "url": "https://www.vibra.dev/api/mcp", "transport": "http" } } }
```

Use this snippet as well if the plugin's server shows a broken URL. The plugin's `.mcp.json` uses Claude Code's `${VIBRA_MCP_URL:-...}` syntax, and whether Devin expands it hasn't been checked. Devin still imports the old `~/.codeium/windsurf/mcp_config.json`.

Skills also load from `.agents/skills/` or `.devin/skills/` if you'd rather copy the `skills/` folders in.

## What works in each host

Checked 2026-12-12. "Tried here" is what this repo's P2 work (Vibra-Website-V2#54) actually ran; everything else comes from the host's docs and is marked unverified.

| Host | Installs as | Skills | Subagent | MCP prompts | MCP Apps (audition player) | Sign-in | Tried here |
|---|---|---|---|---|---|---|---|
| **Claude Code** 2.1.220 | Plugin | Yes | Yes, `vibra:sound-auditor` | Yes, `/mcp__plugin_vibra_vibra__audit` | No (Claude Code doesn't render them) | **Yes**, CIMD | Full audit run on the Next.js fixture against the local harness. Sign-in through AuthKit wasn't completed (needs a person in the browser) |
| **Codex** CLI 0.177.3 | Plugin (Agent Plugins) | Yes | Copy the TOML by hand | Not documented | Desktop app yes; CLI unverified | **Yes**, CIMD | Marketplace add, plugin add and `mcp list` in a throwaway `CODEX_HOME`. `codex mcp login` chose CIMD on its own, and AuthKit accepted the client and showed its sign-in page. Audit not run (no OpenAI account here) |
| **VS Code** 1.149+ with Copilot | Plugin (Agent Plugins) | Yes | No (Claude `agents/` not read in this format) | Only in the deprecated Local harness | Experimental (`chat.mcp.apps.enabled`) | **Yes**, CIMD (per docs) | VS Code 1.149's own code confirms it reads `plugin.json` before `.claude-plugin/`. Not installed or run |
| **Grok Build** (formerly Cursor) | Plugin (`.cursor-plugin`) | Yes | Probably: it reads `agents/*.md` | Yes | Supported (per docs) | **Probably not**: DCR or a static client ID; CIMD isn't mentioned | Not run (not installed here) |
| **Gemini CLI** | Extension | Yes | No (Gemini rejects the Claude-format agent file and loads the rest) | Yes, `/audit`, `/implement` | Not documented | **No**: no CIMD | Not run: this environment blocked running Gemini CLI |
| **Devin Desktop** (formerly Windsurf) | Plugin (reads `.claude-plugin`) | Yes | Probably: plugin `agents/*.md` load in local agents | Yes, `/mcp__vibra__audit` | Not documented | **Probably not**: DCR by default; CIMD unconfirmed | Not run (not installed here) |

Nowhere has the audit run end to end against production with a real sign-in. That's for the evals (Vibra-Website-V2#55).

### Sign-in: which hosts can connect

The server signs people in through WorkOS AuthKit. AuthKit has **Client ID Metadata Documents (CIMD) on and Dynamic Client Registration (DCR) off**: its metadata advertises `client_id_metadata_document_supported: true` and has no `registration_endpoint` (Vibra-Website-V2#45 set it up that way).

- **Can sign in:** Claude Code, Codex and VS Code all do CIMD.
- **Can't:** Gemini CLI has no CIMD (google-gemini/gemini-cli#25724, closed as "no immediate plans") and gives up without a registration endpoint or a client ID.
- **Probably can't:** Grok Build and Devin Desktop document DCR or a hand-entered client ID, and neither mentions CIMD.

**Decision (proposed default, owner to confirm):** turn on DCR in AuthKit (WorkOS dashboard → Connect → Configuration) next to CIMD, so these three hosts register themselves. This reverses #45's "leave DCR off", so the owner decides. Nothing in this repo changes AuthKit.

The other way is a static OAuth client in WorkOS for each host, with its client ID published here (Gemini `oauth.clientId`, Devin `oauthClientId`, Grok Build `auth.CLIENT_ID`). It's harder: Gemini CLI's redirect uses a random localhost port.

### What changed in the hosts' docs (2026-12-12)

- **Cursor is now Grok Build** (renamed 2026-11-30 after SpaceX bought Anysphere). `cursor.com/docs` 308-redirects to `docs.grok.com`. The old identifiers still work: `.cursor-plugin/`, `${CURSOR_PLUGIN_ROOT}`, `cursor://` deeplinks, cursor.com/marketplace. A `grok://` link opens nothing.
- **Windsurf is now Devin Desktop** (2026-06-02), and **Cascade is gone** (2026-09-08). Devin installs plugins (`devin plugins install`) and reads Claude Code plugins, so Devin gets the whole plugin, not just an MCP snippet. Config moved to `~/.config/devin/`.
- **Agent Plugins 1.0.0** (agent-plugins.org): a root `plugin.json` plus a root `mcp.json` (no dot) with `type: "streamable-http"`. It forbids variable expansion in `url`, so this file holds the literal URL. Codex, VS Code and Grok Build read it **before** `.claude-plugin/`.
- **Codex** reads `.agents/plugins/marketplace.json` and the Claude marketplace file, and chooses CIMD automatically (`--oauth-client-registration auto|cimd|dcr`). Plugins can't ship custom agents.
- **VS Code** reads four plugin formats. The Copilot harness has been the default since 1.143. The Local harness is deprecated and will be removed in February 2027, and with it `.vscode/mcp.json`, `code --add-mcp` and MCP prompts as slash commands. The native MCP file is now `.mcp.json` with `mcpServers`.
- **Gemini CLI** moved free and individual accounts to Antigravity CLI (2026-06-18). `httpUrl` is deprecated in favour of `url` with `type: "http"`. Extensions load skills by default.
- **Grok Build plugin variables:** `${VAR}` in a plugin means a dashboard variable, not an environment variable, so the Grok Build manifest holds the literal URL.

## Privacy

Your source code never leaves your machine. The audit runs inside your agent, and the server sees only short descriptions of moments, such as "form submit succeeded, frequent, has visual toast". See the [Vibra privacy policy](https://vibra.dev/privacy) and [terms](https://vibra.dev/terms).

## Development

### Point the plugin at a local or preview server

`.mcp.json` reads the server URL from `VIBRA_MCP_URL` and falls back to production:

```json
"url": "${VIBRA_MCP_URL:-https://www.vibra.dev/api/mcp}"
```

Start the website's dev server (in the Vibra website repo, `npm run dev`, which serves port 3000), then start Claude Code with the override. Local dev without `WORKOS_AUTHKIT_DOMAIN` answers 503, because every tool needs a sign-in: set the AuthKit variables, or serve the website's `createVibraMcpRoute` from a small local harness that signs its own token.

```bash
# bash / zsh
VIBRA_MCP_URL=http://localhost:3000/api/mcp claude
```

```powershell
# PowerShell
$env:VIBRA_MCP_URL = "http://localhost:3000/api/mcp"; claude
```

For a Vercel preview, use `https://<preview-host>/api/mcp`. Check it with `claude mcp list`: the `plugin:vibra:vibra` line shows the URL in use.

`gemini-extension.json` takes the same `VIBRA_MCP_URL` override. The other hosts read files that must hold a literal URL (`mcp.json`, `.cursor-plugin/plugin.json`), so to test them against a local server, add a second server by hand, for example `codex mcp add vibra-dev --url http://localhost:3000/api/mcp`, and turn the plugin's `vibra` off while you test.

### Load your working copy instead of the installed plugin

```bash
claude --plugin-dir /path/to/vibra-plugin
```

Opening this repo itself in Claude Code also offers `.mcp.json` as a project server named `vibra`. That prompt is expected, because the plugin's server file sits at the repo root.

### Checks

These run in CI on every pull request:

```bash
claude plugin validate .            # .claude-plugin/plugin.json, marketplace.json, .mcp.json
node scripts/lint-skills.mjs        # SKILL.md frontmatter against the Agent Skills spec
node scripts/check-manifests.mjs    # every host's manifest agrees
node --test scripts/*.test.mjs      # tests for the lint and the manifests check
```

The skills lint fails on:
- a missing `SKILL.md`;
- a `name` that doesn't match its folder or isn't lowercase-and-hyphens of 64 characters or fewer;
- a missing `description`, or one over 1024 characters;
- any frontmatter field outside the spec, except `disable-model-invocation` (Claude Code's, allowed with a warning).

The manifests check fails when:
- a manifest names the plugin something other than `vibra`, or has a different version from `.claude-plugin/plugin.json`;
- an MCP entry doesn't fall back to `https://www.vibra.dev/api/mcp`;
- a variable sits in the `url` of `mcp.json` or `.cursor-plugin/plugin.json`;
- `plugin.json` lacks the Agent Plugins `$schema`;
- a marketplace file doesn't list `vibra`.

### Releasing

Bump `version` in `.claude-plugin/plugin.json`, `plugin.json`, `.cursor-plugin/plugin.json` and `gemini-extension.json` together (the manifests check fails otherwise), and add a `CHANGELOG.md` entry. Claude Code, Codex and Gemini CLI pin installs to that version, so people only get changes after a bump.

### Layout

```
.claude-plugin/plugin.json        the Claude Code plugin manifest (Devin Desktop reads it too)
.claude-plugin/marketplace.json   the "vibra" marketplace, listing this repo as plugin "vibra"
.mcp.json                         the Vibra MCP server for Claude Code, with the VIBRA_MCP_URL override
plugin.json  mcp.json             the Agent Plugins 1.0.0 manifest and server (Codex, VS Code, Grok Build)
.agents/plugins/marketplace.json  the Codex marketplace
.cursor-plugin/plugin.json        the Grok Build (formerly Cursor) manifest
gemini-extension.json             the Gemini CLI extension
skills/                           one folder per skill, each with SKILL.md
agents/  commands/                Claude Code subagent and slash commands
.codex/agents/                    the subagent for Codex, copied in by hand
assets/icon.png                   the plugin icon (source: assets/icon.svg)
scripts/                          the skills lint, the manifests check and their tests
evals/                            golden fixture apps and evals
```

## License

[MIT](LICENSE) for the plugin's code and skills. Event files you download from the Vibra Repository are covered by the Repository's own terms.

## Brand sound profile (`vibra-brand-sound`)

Ask your agent what your app should sound like, or to match its sounds to your brand. The skill:

1. reads the brand from your repo (brand and style docs, README, marketing copy, design tokens, app name) and quotes where each fact came from;
2. asks you at most five short questions, one at a time, each with a suggested default you can just accept;
3. writes `.vibra/brand.md`: three descriptors in the sound-system vocabulary (such as **Organic · Grounded · Calm**), the closest Repository sound system (Minimal or one of the UX Sound Set brief's style directions), whether interface sounds are on, a brand → sound map, hero-moment candidates, and do's and don'ts.

With no brand material in the repo it still finishes, on defaults, and says so. Running it again updates the file in place and shows the diff. The method and its sources (Kantar, Material Design 2's sound hierarchy, *The Sonic Boom*) are in [`skills/vibra-brand-sound/references/brand-to-sound.md`](skills/vibra-brand-sound/references/brand-to-sound.md). The profile's format is the brand template from the standards rubric (Vibra-Website-V2#41), copied into the skill's `assets/`.

## UX sound audit (`vibra-sound-audit`)

Ask your agent to add sound or haptics to your app, or to audit its UX feedback. The skill **reads your code and writes a plan; it never edits your app**:

1. detects the stack and platforms, and runs `vibra-brand-sound` first if `.vibra/brand.md` is missing;
2. sweeps the code for moments (submits, errors, saves, deletes, payments, arrivals, drags, onboarding done) with [`references/moment-patterns.md`](skills/vibra-sound-audit/references/moment-patterns.md), and lists the places that should never make a sound (keystrokes, scrolling, route changes, dismissals);
3. classifies each moment (role, trigger, frequency, importance, whether the screen already shows it) and asks the server's `recommend_events` for one sound system and a decision per moment: sound, haptic, both or silent;
4. runs `validate_sound_plan` and applies its fixes until the plan passes. You never see a plan that fails a "must" rule;
5. writes `.vibra/sound-audit.md`: the sound system and why it fits your brand, a table of moments with `file:line`, the Event and its audition link, a **Leave silent** list, platform caveats, and notes on the rules only a person can judge;
6. asks you to approve all, approve some, or change picks (swaps stay inside the one sound system), checks again after every change, and saves `.vibra/sound-plan.json` with `status: approved`.

Then run `vibra-sound-implement` to install it. If the `vibra` server isn't connected, the audit first asks "Connect MCP to get sound and haptic asset references": **Connect and sign in** starts the sign-in, and **Skip, I just want the audit** writes the inventory only, with no Events and no plan, since nothing is shown unchecked. A copy of the standards rubric (Vibra-Website-V2#41) sits in the skill's `references/` for reading offline; the server stays the authority.

## Commands, the sound-auditor subagent and MCP prompts

**Commands (Claude Code).** Two thin entry points that run the skills:

| Command | Runs | Argument |
|---|---|---|
| `/vibra:audit` | `vibra-sound-audit`, from detection to the approval question | optional: the part of the app to focus on |
| `/vibra:implement` | `vibra-sound-implement` on an approved plan | optional: the plan's path (default `.vibra/sound-plan.json`) |

**The `sound-auditor` subagent** ([`agents/sound-auditor.md`](agents/sound-auditor.md), `vibra:sound-auditor` in Claude Code) does the audit's inventory sweep in its own context. It has only Read, Grep and Glob, reads the audit skill's [`moment-patterns.md`](skills/vibra-sound-audit/references/moment-patterns.md) before it searches, and hands back one JSON object: `moments` (the audit's step 4 fields, in the sound plan's moment shape without the decision), `leaveSilent` and `existingFeedback`. The main conversation gets that list, not the files it read. It is optional: without subagents, the skill sweeps inline and finds the same moments.

**Codex** gets a twin, [`.codex/agents/sound-auditor.toml`](.codex/agents/sound-auditor.toml). Codex spawns a subagent only when asked, so the audit skill asks for `sound-auditor` by name. Codex plugins can't ship custom agents, so copy the file into your project's `.codex/agents/` or `~/.codex/agents/` (see [Codex](#codex)). Keep its instructions in step with the Claude Code file.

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
3. calls `get_install_guide` and `get_download_links`, then downloads every Event file and every playback kit file and checks its sha256 **before writing anything**, so a missing membership or a bad file leaves your project untouched. The kit's code goes from the server to disk without passing through the agent, which keeps the install short;
4. writes the playback kit as downloaded, and `vibra.sounds.json` and the license notice exactly as the server gives them;
5. adds one call at each approved moment's `file:line`, and touches only the files the plan names. It asks before overwriting a file that exists with different content;
6. puts the Sound and Haptics switches on your settings screen, or proposes a place if the app has none;
7. runs your build, lint and tests once, fixes what the install broke, and reports what was already broken (it reruns only a failing check, with the install stashed, to tell the two apart);
8. sets the plan to `status: installed`, and lists the files added and changed, how to hear each moment, and how to undo.

Running it again changes nothing. It never commits or pushes unless you ask. The download check is [`scripts/fetch-verified.mjs`](skills/vibra-sound-implement/scripts/fetch-verified.mjs), which writes all the files or none.

## Evals and the release gate

[`evals/`](evals/) runs the real plugin headless in Claude Code and Codex on every golden fixture app, with both brand briefs, three times each, and scores each run against the hand-labelled answers: moment recall and precision, must-stay-silent respected, "must" rule violations, whether the brand changed the sound system, whether the install wired every approved moment and the app still builds, what the plugin sent the server, and the cost and time of each run. Reports go in [`evals/reports/`](evals/reports/), the security review in [`evals/security/`](evals/security/).

```bash
node evals/run.mjs --estimate                                    # what the full matrix costs; runs nothing
node evals/harness/start.mjs --website ../Vibra-Website-V2       # a local server (the website's real MCP route)
node evals/run.mjs --mcp-url http://localhost:3055/api/mcp --fixtures nextjs-app --brands brand-a --hosts claude --reps 1
```

On every pull request CI also checks the fixtures' answer keys, tests the scorer, and checks the production server's sign-in contract (and, with a `VIBRA_MCP_TOKEN` secret, lists its tools with MCP Inspector). The eval runs themselves use a model, so they only run when someone starts them by hand. See [evals/README.md](evals/README.md) for the scores, the D9 bar and the release gate.
