# Changelog

All notable changes to the Vibra plugin are recorded here. Versions follow
[Semantic Versioning](https://semver.org). Bump `version` in
`.claude-plugin/plugin.json` with every release, because Claude Code pins
installs to it.

## [Unreleased]

## [0.6.0] - 2026-12-23

### Changed
- **The review takes at most nine approval questions.** `/vibra:review` now opens with one table of every recommended cue and the moments that use it, and one question: **Approve all** (recommended) · **Go through them** · **Review later**. Going through them asks one question per cue, not per moment, four to a dialog. Past eight cues, the least involved share a last question. Answers like "approve all but keep the reset silent" work too. Approving all also confirms the plan's coincidence orders and the guesses on its open questions.
- Single cards stay for a moment opened by name, for Adjust, and when the person asks to go one by one.
- The audit's business questions are unchanged.

### Added
- The needs tool's `plan` command (Markdown, or `--json` with `first`, `groups` and `maxQuestions`), and the `decide-many` op: one decision for every open channel of the named needs, the named moments, or all of them, with `except`. It never overwrites a decision made earlier.
- Tests: approve all keeps an earlier one-by-one decision, sound only by cue, all but one moment, and eleven cues folded into eight groups (nine questions).

## [0.5.1] - 2026-12-23

### Changed
- **Every question offers a recommended answer.** The audit's business and follow-up questions, the brand questions, the review card, the Adjust question, the asset plan's tie, approval and re-audit questions, and the install's git and file-matching questions all list the option Vibra would pick first, with a short reason. In a question dialog (Claude Code's AskUserQuestion) its label ends with "(Recommended)"; in plain text it reads **Recommended:**. A recommendation is never an answer: the person still chooses, and a headless run says when it used one. Checks of Vibra's own work ("Did I get that right?") and the open "anything I missed?" question carry none.
- The needs tool's card marks the recommended option, **Approve both** (recommended), and `card --json` returns it as `recommended`: what the audit proposed, or **Keep silent** when it proposed nothing.

## [0.5.0] - 2026-12-23

### Changed
- **`/vibra:audit` discovers what the app needs.** It traces each important interaction from the UI action, through the state change or service response, to what the person sees, and describes each sound or haptic that would help in plain words, with when it fires and why. It names no catalog Event, sound system, audition link, download step or placeholder file, never runs the engine or reads `catalog/`, and works with an empty catalog. Brand words shape the briefs; nobody picks a sound system.
- The trace tells a request being queued apart from the work finishing, fires once for a batch or a retried call, records which cue wins when one gesture has several outcomes (a coincidence, in priority order), and leaves alone actions that confirm themselves, such as pressing Play.
- Moments are grouped into **needs**, one per thing the sound team would make. A need is reused across moments that tell the person the same thing, and split when the person must tell an outcome, urgency or meaning apart. Each says in one sentence how it differs. Families are open-ended, so an app can have several kinds of success.
- The audit asks only what the code can't answer, each question with its best guess, and always asks for moments it missed.
- The `sound-auditor` subagent (Claude Code and Codex) returns moments with their trace, who needs the feedback, what became true, the firing condition, existing feedback and anchored code references, plus coincidences and questions.
- The old catalog-matching flow (engine `recommend` and `validate`, then an approved `.vibra/sound-plan.json`) is now the **asset plan**, `skills/vibra-sound-audit/references/asset-plan.md`. It runs only when the person asks to use existing Repository sounds, and it starts from their approved needs. Existing plans keep installing with `/vibra:implement`.
- `vibra-brand-sound`'s profile feeds the audit's feel words. Only the asset plan uses its sound system line.

### Added
- `/vibra:review` and the `vibra-sound-review` skill: one compact card per moment (**Approve both** · **Adjust** · **Keep silent** · **Review later**), buttons where the host has them and ordinary replies everywhere. Sound and haptic are decided separately, silence is a decision distinct from "not answered", and a moment can be opened by name. The skill triggers on plain language ("review my sound needs") for hosts without slash commands.
- `skills/vibra-sound-audit/scripts/needs.mjs`: the hand-written, catalog-free needs tool. It keeps `.vibra/sound-needs.json` (versioned; schema in `references/sound-needs.schema.json`) and writes the summary `.vibra/sound-needs.md`, which answers what the sound team should make and where each sound or haptic would be used. Needs and moments have stable ids and record whether Vibra inferred them or the person asked for them, in the person's own words. Each decision is pinned to its brief and trigger: a changed brief reopens that channel's approval, a changed trigger reopens both. Code references follow their anchor through line moves, and re-running the audit keeps every decision.
- `assets/sound-needs.template.md`, for writing the summary by hand when Node can't run.
- Steady's discovery answer key, `evals/fixtures/swiftui-app/needs.expected.json`: one check-in that completes the day and reaches a 7-day streak plays only the streak. `npm run check` validates it.
- `scripts/needs.test.mjs`, covering an audit with no catalog, two distinct approved success sounds, one sound reused in three places, a sound approved and a haptic deferred surviving a re-run after the code moved, silence surviving, the reopen rules, Steady's priority, and a missed moment added by the person.
- The manifests check fails if the needs tool is missing or imports anything but Node built-ins.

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
