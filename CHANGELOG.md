# Changelog

All notable changes to the Vibra plugin are recorded here. Versions follow
[Semantic Versioning](https://semver.org). Bump `version` in
`.claude-plugin/plugin.json` with every release, because Claude Code pins
installs to it.

## [Unreleased]

## [0.4.0] - 2026-12-18

### Changed
- **No MCP server.** The plugin works offline with no sign-in. `.mcp.json` and `mcp.json` are gone, and no manifest declares a server. The Repository's own recommender, standards check and install guide ship in the plugin as `skills/vibra-sound-audit/scripts/vibra.mjs`, with the catalog built in. Recommendations are the same ones the server made.
- **The audit starts with the business.** Step 0 reads the repo, asks the person meaning questions (purpose, core value moments, who uses it and where, what failure costs, what must never happen, sensitivities), plays its understanding back for a "yes", and writes `.vibra/business.md`. Moments are classified by what they mean to that business.
- **Business sense check.** After the engine recommends, every pick is read against `.vibra/business.md`, and any cue that breaks it is lowered to a haptic or silence, or swapped within the sound system. It never adds a cue.
- **The report links every sound.** The key moments table gives each moment's sound (Event name and id) and its Listen link, the Event's interaction page in the Vibra Repository.
- `vibra-sound-implement` gets the kit and wiring from the engine offline. It never downloads Event files: it gives the person a checklist of each Event's page and the path to save its file at, and installs nothing until every file is in place.

### Added
- `catalog/README.md` and `catalog/catalog.json`: every sound system and sound and haptic Event, with ids, roles, haptics and interaction links. No sound or haptic files.
- `skills/vibra-sound-audit/assets/business.template.md`.
- The manifests check now fails if an MCP server comes back, or if the catalog was built for another version.

### Removed
- `skills/vibra-sound-implement/scripts/fetch-verified.mjs` (signed download links are gone with the MCP server).
- The CI job that checked the MCP server's sign-in contract.

## [0.3.0] - 2026-12-16

### Changed
- Rubric 1.1.0 (Vibra-Website-V2#83). Two new moment
  fields the audit fills in and the server acts on:
  - `pageLoadFollows`: a full page load right after the moment
    (`window.location.assign`, a reload, a plain form post) would cut a cue
    off, so the server leaves it silent and the next page is the feedback
    (R-SYNC-09).
  - `loss`: a moment that ends something the person had (a plan cancelled, a
    downgrade, an account deleted, unsubscribing) is never cued as a win, and
    any cue on it is subtle (R-STRENGTH-06).
- `vibra-sound-audit` stops when `recommend_events` reports a tie between
  sound systems (`tiedWith`), asks the person to audition them, and calls
  again with `soundSystem` set to their choice.
- `vibra-sound-audit` no longer audits on brand words nobody chose: when
  `.vibra/brand.md` says its descriptors are defaults, it runs
  `vibra-brand-sound` again first, which now asks the skipped personality and
  presence questions on a re-run.
- The brand profile gains a `Descriptors from:` line (the person, the repo or
  defaults). The `sound-auditor` subagent and the moment patterns file teach
  the two new fields.

## [0.2.0] - 2026-12-16

### Changed
- `vibra-sound-audit` says plainly that recommendations for which sounds and
  haptics to use come only from the Vibra MCP server, and gives numbered
  sign-in steps (`/mcp` → `plugin:vibra:vibra` → Authenticate → the Vibra
  Repository sign-in). Skipping ends with the same pointer. Sign-in goes to
  the Repository's own WorkOS, not Vibra Product's.
- Aligned with Mike Forst's UX Sound Set brief (Round 1) and rubric 1.0.0
  (Vibra-Website-V2#76). Roles are the brief's 20 assets (25 counting the
  On/Off, Open/Close, Forward/Back, Engage/Disengage and Grab/Drop sides),
  grouped as Brand Sounds, Key Moments and Interface Sounds. The old words
  (`saved-or-done`, `acknowledge`, `caution`, `toggle` and the rest) still
  work as aliases. The sound systems are Minimal plus the brief's nine style
  directions, with 31 descriptors. Interface sounds (Tap, Tick, toggles,
  open and close, forward and back) stay silent unless `.vibra/brand.md`
  says `Interface sounds: on`, and then play at subtle strength. The plan
  carries `interfaceSounds`. `vibra-sound-implement` installs every
  round-robin take and loop ending, and desktop and web files are WAV. The
  rubric copy, the brand template, the golden fixtures' answer keys, the
  schemas and the scorer moved to the new roles and systems.
- `vibra-sound-audit` asks first when the `vibra` server isn't connected:
  "Connect MCP to get sound and haptic asset references", with **Connect and
  sign in** or **Skip, I just want the audit**. Before, it swept the code and
  only said at the end how to connect. Skip writes the inventory-only report,
  as before. A headless run takes Skip.
- Leaner install (Vibra-Website-V2#68): `vibra-sound-implement` asks the guide
  for the playback kit as checksummed downloads (`"kitFiles": "download"`) and
  writes them with `fetch-verified.mjs --index`, so about 10k characters of
  kit code no longer pass through the agent. The download checks run once,
  not twice, and the build, lint and tests run once, with only a failing
  check rerun against a stash. `fetch-verified.mjs` now refuses plain-http
  links except on localhost, and kit files from another origin than their
  index. Older servers without download mode still work: the skill falls back
  to the inline guide.

### Added
- Evals and the release gate (`evals/`, Vibra-Website-V2#55): a runner that
  plays the plugin headless in Claude Code and Codex on every golden fixture,
  brand and host, a scorer for recall, precision, silence, "must" violations,
  brand, install and privacy, a Markdown report per run, a local MCP harness,
  the MCP contract and Inspector checks on every pull request, and the
  security review.
- `sound-auditor` subagent (`agents/sound-auditor.md`): the audit's read-only
  inventory sweep in its own context, returning only the moment list as JSON.
  Codex twin in `.codex/agents/sound-auditor.toml`.
- Commands `/vibra:audit` and `/vibra:implement`, which run the audit and
  implement skills.
- Packaging for other hosts from the same `skills/` folder:
  - Agent Plugins 1.0.0 `plugin.json` and `mcp.json` (Codex, VS Code,
    Grok Build);
  - Codex marketplace `.agents/plugins/marketplace.json`;
  - Grok Build (formerly Cursor) manifest `.cursor-plugin/plugin.json`;
  - Gemini CLI extension `gemini-extension.json`;
  - Devin Desktop (formerly Windsurf) installs the Claude Code plugin as it is.
- README: install steps per host, the host table, which hosts can sign in, and
  what changed in the hosts' docs.
- `scripts/check-manifests.mjs`, run in CI: every manifest names `vibra` at
  one version and points at one production URL.

### Changed
- The server URL is `https://www.vibra.dev/api/mcp` everywhere, including the
  `.mcp.json` fallback. `vibra.dev` 308-redirects to `www`, and the server's
  OAuth metadata names the `www` URL.
- `vibra-sound-audit` and `vibra-sound-implement` say how to sign in to
  `vibra` in each host, not just Claude Code.
- `vibra-sound-audit` step 3 names the subagent per host and asks Codex for it
  explicitly.

## [0.1.0] - 2026-12-12

### Added
- Claude Code plugin `vibra` and marketplace `vibra` in one repo.
- Remote MCP server `vibra` at `https://vibra.dev/api/mcp`, with the
  `VIBRA_MCP_URL` override for local and preview servers.
- Placeholder skills `vibra-brand-sound`, `vibra-sound-audit` and
  `vibra-sound-implement`. They trigger on the right requests and say the
  workflow is not released yet, instead of improvising sound code.
- Skills lint (`scripts/lint-skills.mjs`) and CI running it with
  `claude plugin validate .`.
