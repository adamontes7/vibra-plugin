# Changelog

All notable changes to the Vibra plugin are recorded here. Versions follow
[Semantic Versioning](https://semver.org). Bump `version` in
`.claude-plugin/plugin.json` with every release, because Claude Code pins
installs to it.

## [Unreleased]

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
