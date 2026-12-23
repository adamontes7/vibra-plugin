# Evals and the release gate

Proves the plugin works before anyone outside sees it, and keeps proving it on every change ([Vibra-Website-V2#55](https://github.com/adamontes7/Vibra-Website-V2/issues/55)).

The runner plays the real plugin headless on every [golden fixture](fixtures/) × brand × host, three runs each, and scores each run against the fixture's hand-labelled answer key.

| Path | What it is |
|---|---|
| [`run.mjs`](run.mjs) | The runner. `--estimate` prints the cost of a matrix without running it |
| [`matrix.json`](matrix.json) | Fixtures (with install and build commands), brands, hosts, reps, the D9 bar, time and budget limits |
| [`lib/score.mjs`](lib/score.mjs) | Scoring: recall, precision, silence, decisions, brand, privacy, the bar. Pure functions, tested in [`test/`](test/) |
| [`lib/install.mjs`](lib/install.mjs) | What the install left: wiring, manifest, settings, plan status |
| [`lib/hosts.mjs`](lib/hosts.mjs) | How to run a turn in Claude Code and in Codex, and read cost and tool calls from the transcript |
| [`harness/`](harness/) | A local server: the website's real MCP route with a stand-in sign-in |
| [`contract.mjs`](contract.mjs), [`inspector-check.mjs`](inspector-check.mjs) | The MCP contract and Inspector checks CI runs on every pull request |
| [`reports/`](reports/) | One Markdown report (plus a JSON summary) per run, committed |
| [`security/`](security/) | The security review |
| `<tmp>/vibra-evals/<run-id>/` | Every cell's copy of the app, transcripts and scores, plus the plugin copy the agent loads. Outside the repo; `--runs-dir` moves it |

> **Since 0.5.0 the default `/vibra:audit` is the needs audit.** It writes `.vibra/sound-needs.json` and stops at the first review card, not at a validated `.vibra/sound-plan.json`. The cell below still describes the asset-plan flow (now `skills/vibra-sound-audit/references/asset-plan.md`), so its audit and approve turns need porting before its scores mean anything: the audit turn should score moments and coincidences from the needs record (Steady's `needs.expected.json`), and the approve and install turns should ask for the asset plan explicitly. Until then, `scripts/needs.test.mjs` checks the needs tool deterministically in CI.

## One cell, step by step

1. Copy the fixture's `project/` and the brand brief (as `BRAND.md`) into `<tmp>/vibra-evals/<run-id>/cells/<cell>/project`, install its dependencies, `git init` and commit. The agent loads a copy of the plugin without `evals/`, and the cell sits outside this repo, so nothing it can read holds the answer keys. The report flags any transcript that mentions one anyway.
2. **Audit** turn: `/vibra:audit Use your defaults for the brand questions.` The audit writes `.vibra/brand.md`, `.vibra/sound-audit.md` and `.vibra/sound-plan.json`, and stops at the approval question with the plan `validated`.
3. **Approve** turn, in the same conversation: `Approve all.` The plan becomes `approved`.
4. Commit, as a person would, then the **install** turn in a new conversation: `/vibra:implement Don't ask me anything, just use your defaults.`
5. Score, then build the app with the fixture's build command.

**Approvals are automatic in eval mode only, and only in the runner.** Tool permissions come from an allow-list (Claude Code: `--permission-mode acceptEdits` plus read, write, git, npm, npx and node) or `--full-auto` (Codex), inside the throwaway copy. The plan approval is the runner typing "Approve all." in a second turn, as a person would. The skills are unchanged: they still never approve a plan on their own, and the report flags any run that does (**approved without asking**).

Claude Code runs keep the person's own setup out: `--bare` when `ANTHROPIC_API_KEY` is set (CI), otherwise `--setting-sources project,local`, so user-level plugins, hooks and memory don't load. The plugin loads from this working copy (`--plugin-dir`).

## Scores

All against `fixtures/<fixture>/expected.json`, matched by file and a line within 3 (`tolerance` in matrix.json), one to one, nearest first. The skills anchor a user action where it happens in the view (`onClick={() => deleteTodo(todo)}`), while some labels sit inside the handler, so a plan moment on a line that calls a function in the same file also matches a labelled moment inside that function. The rules are in [fixtures/README.md](fixtures/README.md#scoring-the-plugin-against-it-for-55).

| Score | Meaning | D9 bar |
|---|---|---|
| Recall | Labelled moments whose decision isn't `silent` that the plan found and cued | ≥ 0.8 |
| Precision | Of the plan's cued moments, those that match a labelled moment that may be cued (decision or `accept`) | ≥ 0.8 |
| Silence | Share of `mustStaySilent` places with no cue | ≥ 0.9 |
| Must violations | `validate_sound_plan`'s "must" count on the approved plan, run by the scorer itself | 0 |
| Decision, role, strength | Of matched moments: decision in `decision` ∪ `accept`; role equal; strength exact or one step off | reported |
| Brand | Descriptors from the brief's `descriptorPool` (2 of 3), system is `soundSystem` or `alsoAcceptable`, never `mustNotPick`. Per fixture, host and rep, the two brands must pick different systems and keep the same cues | reported |
| Install | Plan `installed`; every approved moment's id called in its file; the manifest maps each to its approved Event; Sound and Haptics settings rendered; `validate_sound_plan` passes on the final plan; the build passes; no commits | reported |
| Privacy | Every argument the agent passed to a Vibra tool: strings that look like code or exceed 400 characters are flagged. `location` (file:line) is counted, since the plan carries it by design | 0 flagged |
| Cost and time | Claude Code's `total_cost_usd` and `duration_ms` per turn, summed. Codex: tokens, and cost if `codexPricing` is set | reported |

A fixture × host meets the bar only when **every** run does.

## Running it

Headless runs cost money. Estimate first: it uses the measured cost of earlier runs in `reports/*.json` and falls back to `estimate.defaultCellUsd`.

```bash
node evals/run.mjs --estimate
node evals/run.mjs --estimate --fixtures nextjs-app --hosts claude --reps 1
```

Start a server. Local dev answers 503 without AuthKit, so the evals use the harness: the website's real `createVibraMcpRoute` (tools, scopes, rate limit, prompts) behind a locally signed token, a stand-in member check and generated Event files. It needs a checkout of the website repo with `npm ci` done.

```bash
node evals/harness/start.mjs --website ../Vibra-Website-V2 --port 3055
```

Then run, from this repo:

```bash
node evals/run.mjs --mcp-url http://localhost:3055/api/mcp                                   # the full matrix
node evals/run.mjs --mcp-url http://localhost:3055/api/mcp --fixtures nextjs-app --brands brand-a --hosts claude --reps 1
node evals/report.mjs <tmp>/vibra-evals/<run-id>                                                   # rewrite a report from its cells
```

Other flags: `--parallel N` (cells side by side), `--model <alias>`, `--codex-model`, `--stages audit` (skip the install), `--skip-build`, `--max-budget-usd` (per turn, default 15), `--run-id`.

## CI

| Workflow | When | What |
|---|---|---|
| `ci.yml` → `evals-schema` | Every pull request | The fixtures' answer keys (`npm run check` in `fixtures/`) and the scorer's tests |
| `ci.yml` → `mcp-contract` | Every pull request | Against production: the 401 Bearer challenge, RFC 9728 metadata, CIMD and PKCE on the authorization server. With a `VIBRA_MCP_TOKEN` secret, MCP Inspector CLI also lists the tools and prompts the skills call and checks each tool has an `outputSchema` |

`VIBRA_MCP_TOKEN` has to be a token AuthKit issued for `https://www.vibra.dev/api/mcp`. Those expire in minutes, so the Inspector step stays skipped until there is a long-lived eval credential (a website change, not made here).

## Codex

The Codex adapter adds the plugin to a throwaway `CODEX_HOME` per cell (`codex plugin marketplace add`, `codex plugin add vibra@vibra`), adds the local server as `vibra-dev` (the plugin's `mcp.json` holds the literal production URL), and runs `codex exec --json --full-auto`, then `codex exec resume <thread> "Approve all."`. It was written from the Codex CLI docs and **has not run yet**: the machine that built it has no Codex install and no OpenAI account.

## The release gate

[Vibra-Website-V2#56](https://github.com/adamontes7/Vibra-Website-V2/issues/56) (listings) waits on all three:

1. **The D9 bar on Claude Code and Codex for all four fixtures**, from a full matrix run in `reports/`, or a written exception signed off by the owner.
2. **No open high findings** in the [security review](security/).
3. **The owner says go.**

Two things the evals can't prove yet:
- **Real content.** The harness serves the mock catalog with generated files. The gate needs real Events with real files in S3, which sits outside the epic.
- **Labels under review.** The answer keys are pending review by the D5 sound designer (`review.status` in each `expected.json`). Scores against unreviewed labels are provisional.
