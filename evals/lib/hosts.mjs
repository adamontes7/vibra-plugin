// Host adapters: how to run one turn of the plugin headless in each coding
// agent, and how to read cost, time and tool calls back out of its transcript.
//
// Approvals are automatic in eval mode only, and only here:
//   - tool permissions: an allow-list (Claude Code) or --full-auto (Codex),
//     so the agent can read, write and run the build in the throwaway copy;
//   - the plan approval: the runner answers the audit's approval question
//     with "Approve all." in a second turn, as a person would. The skills
//     themselves never approve on their own.
import { spawn, spawnSync } from "node:child_process";
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const VIBRA_TOOL_PREFIXES = ["mcp__plugin_vibra_vibra__", "mcp__vibra__", "mcp__vibra-dev__"];

/** Runs a command, streaming stdout to a file. Resolves with the exit code; kills it after timeoutMs. */
function runToFile(cmd, args, { cwd, env, outFile, errFile, timeoutMs }) {
  return new Promise((resolve) => {
    const out = openSync(outFile, "w");
    const err = openSync(errFile, "w");
    const started = Date.now();
    const child = spawn(cmd, args, { cwd, env, stdio: ["ignore", out, err], shell: false, windowsHide: true });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, timeoutMs);
    const done = (code) => {
      clearTimeout(timer);
      closeSync(out);
      closeSync(err);
      resolve({ code, timedOut, wallMs: Date.now() - started });
    };
    child.on("exit", done);
    child.on("error", (e) => {
      clearTimeout(timer);
      closeSync(out);
      closeSync(err);
      resolve({ code: -1, timedOut, wallMs: Date.now() - started, spawnError: String(e.message ?? e) });
    });
  });
}

function readJsonl(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim().startsWith("{"))
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

/** Finds a command on PATH (claude.exe / claude.cmd on Windows). */
export function which(name) {
  const r = spawnSync(process.platform === "win32" ? "where" : "which", [name], { encoding: "utf8" });
  if (r.status !== 0) return null;
  const lines = r.stdout.split(/\r?\n/).filter(Boolean);
  return lines.find((l) => /\.(exe|cmd)$/i.test(l)) ?? lines[0] ?? null;
}

// ---------------------------------------------------------------------------
// Claude Code: `claude -p` with the plugin loaded from the working copy.

const CLAUDE_ALLOWED = [
  "Read",
  "Write",
  "Edit",
  "Glob",
  "Grep",
  "Skill",
  "Task",
  "Agent",
  "TodoWrite",
  "Bash(git:*)",
  "Bash(npm:*)",
  "Bash(npx:*)",
  "Bash(node:*)",
  "Bash(swift:*)",
  "Bash(curl:*)",
  "Bash(ls:*)",
  "Bash(cat:*)",
  "Bash(mkdir:*)",
  "Bash(cp:*)",
  "Bash(sha256sum:*)",
  "Bash(shasum:*)",
  "Bash(grep:*)",
  "Bash(head:*)",
  "Bash(tail:*)",
  "Bash(wc:*)",
  "Bash(find:*)",
  // The plugin's server shows up as plugin_vibra_vibra when installed, and as vibra with --plugin-dir in -p mode.
  "mcp__plugin_vibra_vibra",
  "mcp__vibra",
];

export const claude = {
  name: "claude",
  label: "Claude Code",
  available() {
    return which("claude");
  },
  version() {
    const bin = which("claude");
    if (!bin) return null;
    return spawnSync(bin, ["--version"], { encoding: "utf8", shell: /\.cmd$/i.test(bin) }).stdout.trim();
  },
  prompts: {
    audit: "/vibra:audit",
    auditSuffix: "Use your defaults for the brand questions.",
    approve: "Approve all.",
    implement: "/vibra:implement Don't ask me anything, just use your defaults.",
  },
  /** One turn. `resume` is a session id from an earlier turn of the same conversation. */
  async turn({ cwd, prompt, resume, outFile, errFile, cfg }) {
    const bin = which("claude");
    const args = ["-p", prompt, "--plugin-dir", cfg.pluginDir, "--add-dir", cfg.pluginDir, "--permission-mode", "acceptEdits", "--allowedTools", ...CLAUDE_ALLOWED, "--output-format", "stream-json", "--verbose"];
    if (resume) args.push("--resume", resume);
    if (cfg.model) args.push("--model", cfg.model);
    if (cfg.maxBudgetUsd) args.push("--max-budget-usd", String(cfg.maxBudgetUsd));
    // Keep the person's own plugins, hooks, memory and connectors out of the run.
    if (process.env.ANTHROPIC_API_KEY) args.push("--bare");
    else args.push("--setting-sources", "project,local");
    const env = { ...process.env, VIBRA_MCP_URL: cfg.mcpUrl, ENABLE_CLAUDEAI_MCP_SERVERS: "false", CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1" };
    const viaCmd = /\.cmd$/i.test(bin ?? "");
    const r = await runToFile(viaCmd ? "cmd.exe" : bin, viaCmd ? ["/d", "/s", "/c", bin, ...args] : args, { cwd, env, outFile, errFile, timeoutMs: cfg.turnTimeoutMs });
    return { ...r, ...claude.read(outFile) };
  },
  /** Cost, time, tokens, session id and Vibra tool calls from a stream-json transcript. */
  read(file) {
    const events = readJsonl(file);
    const init = events.find((e) => e.type === "system" && e.subtype === "init");
    const result = [...events].reverse().find((e) => e.type === "result");
    const toolCalls = [];
    const skills = [];
    for (const e of events) {
      if (e.type !== "assistant") continue;
      for (const c of e.message?.content ?? []) {
        if (c.type !== "tool_use") continue;
        if (VIBRA_TOOL_PREFIXES.some((p) => c.name?.startsWith(p))) toolCalls.push({ tool: c.name.replace(/^mcp__[^_]+(?:_[^_]+)*?__/, ""), input: c.input });
        if (c.name === "Skill") skills.push(c.input?.skill ?? c.input?.name);
        if (c.name === "Task" || c.name === "Agent") skills.push(`agent:${c.input?.subagent_type ?? "?"}`);
      }
    }
    const u = result?.usage ?? {};
    return {
      sessionId: result?.session_id ?? init?.session_id ?? null,
      model: init?.model ?? null,
      vibraServer: (init?.mcp_servers ?? []).find((s) => /vibra/.test(s.name)) ?? null,
      costUsd: typeof result?.total_cost_usd === "number" ? result.total_cost_usd : null,
      durationMs: result?.duration_ms ?? null,
      numTurns: result?.num_turns ?? null,
      tokens: { input: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), output: u.output_tokens ?? 0, cacheRead: u.cache_read_input_tokens ?? 0 },
      isError: result ? !!result.is_error : true,
      stopReason: result?.subtype ?? "no result",
      finalText: typeof result?.result === "string" ? result.result : "",
      toolCalls,
      skills,
    };
  },
};

// ---------------------------------------------------------------------------
// Codex: `codex exec` with the plugin added to a throwaway CODEX_HOME.
// Written from the Codex CLI docs; not yet run here (no Codex install or
// OpenAI account on the machine that built it). See evals/README.md.

export const codex = {
  name: "codex",
  label: "Codex",
  available() {
    return which("codex");
  },
  version() {
    const bin = which("codex");
    if (!bin) return null;
    return spawnSync(bin, ["--version"], { encoding: "utf8", shell: /\.cmd$/i.test(bin) }).stdout.trim();
  },
  prompts: {
    audit: "Use the vibra-sound-audit skill on this project, from its first step to the approval question.",
    auditSuffix: "Use your defaults for the brand questions.",
    approve: "Approve all.",
    implement: "Use the vibra-sound-implement skill to install the approved plan in .vibra/sound-plan.json. I'm asking you to install it. Don't ask me anything, just use your defaults.",
  },
  /** Gives the cell its own CODEX_HOME with the plugin and, for a local server, a dev MCP entry. */
  prepare({ cellDir, cfg }) {
    const home = join(cellDir, "codex-home");
    mkdirSync(home, { recursive: true });
    const auth = join(process.env.CODEX_HOME ?? join(homedir(), ".codex"), "auth.json");
    if (existsSync(auth)) cpSync(auth, join(home, "auth.json"));
    const bin = which("codex");
    const env = { ...process.env, CODEX_HOME: home };
    const sh = (args) => spawnSync(bin, args, { env, encoding: "utf8", shell: /\.cmd$/i.test(bin) });
    const steps = [sh(["plugin", "marketplace", "add", cfg.pluginDir]), sh(["plugin", "add", "vibra@vibra"])];
    // mcp.json holds the literal production URL (Agent Plugins forbids variables there), so a local server is a second entry.
    if (!/^https:\/\/www\.vibra\.dev\//.test(cfg.mcpUrl)) steps.push(sh(["mcp", "add", "vibra-dev", "--url", cfg.mcpUrl]));
    if (process.env.OPENAI_API_KEY && !existsSync(join(home, "auth.json"))) {
      steps.push(spawnSync(bin, ["login", "--with-api-key"], { env, input: process.env.OPENAI_API_KEY, encoding: "utf8", shell: /\.cmd$/i.test(bin) }));
    }
    const failed = steps.find((s) => s.status !== 0);
    return { env, error: failed ? `${failed.stderr || failed.stdout}`.trim() : null };
  },
  async turn({ cwd, prompt, resume, outFile, errFile, cfg, prepared }) {
    const bin = which("codex");
    const common = ["--json", "--full-auto", "--skip-git-repo-check"];
    if (cfg.codexModel) common.push("--model", cfg.codexModel);
    const args = resume ? ["exec", "resume", resume, ...common, prompt] : ["exec", ...common, "-C", cwd, prompt];
    const viaCmd = /\.cmd$/i.test(bin ?? "");
    const r = await runToFile(viaCmd ? "cmd.exe" : bin, viaCmd ? ["/d", "/s", "/c", bin, ...args] : args, { cwd, env: prepared.env, outFile, errFile, timeoutMs: cfg.turnTimeoutMs });
    return { ...r, ...codex.read(outFile, cfg) };
  },
  /** Reads `codex exec --json` events: thread.started, item.completed (mcp_tool_call), turn.completed (usage). */
  read(file, cfg = {}) {
    const events = readJsonl(file);
    const thread = events.find((e) => e.type === "thread.started");
    const toolCalls = [];
    let input = 0;
    let cached = 0;
    let output = 0;
    let failed = false;
    let finalText = "";
    for (const e of events) {
      if (e.type === "item.completed" && e.item?.type === "mcp_tool_call" && /vibra/.test(e.item.server ?? "")) {
        let args = e.item.arguments;
        if (typeof args === "string") {
          try {
            args = JSON.parse(args);
          } catch {
            // keep the string
          }
        }
        toolCalls.push({ tool: e.item.tool, input: args });
      }
      if (e.type === "item.completed" && e.item?.type === "agent_message") finalText = e.item.text ?? finalText;
      if (e.type === "turn.completed") {
        input += e.usage?.input_tokens ?? 0;
        cached += e.usage?.cached_input_tokens ?? 0;
        output += e.usage?.output_tokens ?? 0;
      }
      if (e.type === "turn.failed" || e.type === "error") failed = true;
    }
    const p = cfg.codexPricing;
    const costUsd = p ? ((input - cached) * p.inputPerMTok + cached * (p.cachedInputPerMTok ?? p.inputPerMTok) + output * p.outputPerMTok) / 1e6 : null;
    return {
      sessionId: thread?.thread_id ?? null,
      model: cfg.codexModel ?? null,
      vibraServer: null,
      costUsd,
      durationMs: null,
      numTurns: null,
      tokens: { input, output, cacheRead: cached },
      isError: failed || events.length === 0,
      stopReason: failed ? "failed" : events.length ? "completed" : "no output",
      finalText,
      toolCalls,
      skills: [],
    };
  },
};

export const HOSTS = { claude, codex };
