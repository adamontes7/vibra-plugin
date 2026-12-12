// A minimal MCP Streamable HTTP client: enough to call one tool from the scorer
// and the CI contract check. No SDK, so the evals have no runtime dependencies.

/** Reads a JSON-RPC answer from a JSON or text/event-stream response. */
async function readRpc(res, id) {
  const type = res.headers.get("content-type") ?? "";
  const text = await res.text();
  if (type.includes("text/event-stream")) {
    for (const block of text.split(/\r?\n\r?\n/)) {
      const data = block
        .split(/\r?\n/)
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trimStart())
        .join("\n");
      if (!data) continue;
      const msg = JSON.parse(data);
      if (msg.id === id) return msg;
    }
    throw new Error(`No answer to request ${id} in the event stream`);
  }
  if (!text) return null;
  return JSON.parse(text);
}

export class McpClient {
  /** @param {string} url @param {{ token?: string }} [opts] */
  constructor(url, opts = {}) {
    this.url = url;
    this.token = opts.token;
    this.session = null;
    this.nextId = 1;
    this.protocolVersion = null;
  }

  headers() {
    const h = { "content-type": "application/json", accept: "application/json, text/event-stream" };
    if (this.token) h.authorization = `Bearer ${this.token}`;
    if (this.session) h["mcp-session-id"] = this.session;
    if (this.protocolVersion) h["mcp-protocol-version"] = this.protocolVersion;
    return h;
  }

  async post(body) {
    const res = await fetch(this.url, { method: "POST", headers: this.headers(), body: JSON.stringify(body) });
    const sid = res.headers.get("mcp-session-id");
    if (sid) this.session = sid;
    return res;
  }

  async request(method, params) {
    const id = this.nextId++;
    const res = await this.post({ jsonrpc: "2.0", id, method, params });
    if (!res.ok) {
      const err = new Error(`${method}: HTTP ${res.status} ${await res.text().catch(() => "")}`.trim());
      err.status = res.status;
      err.headers = res.headers;
      throw err;
    }
    const msg = await readRpc(res, id);
    if (msg?.error) throw new Error(`${method}: ${msg.error.message}`);
    return msg?.result;
  }

  async connect() {
    const result = await this.request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "vibra-plugin-evals", version: "0.1.0" },
    });
    this.protocolVersion = result?.protocolVersion ?? null;
    await this.post({ jsonrpc: "2.0", method: "notifications/initialized" });
    return result;
  }

  async callTool(name, args) {
    return this.request("tools/call", { name, arguments: args });
  }

  async listTools() {
    return (await this.request("tools/list", {}))?.tools ?? [];
  }

  async listPrompts() {
    return (await this.request("prompts/list", {}))?.prompts ?? [];
  }
}

/** Runs validate_sound_plan on a plan; returns { pass, counts, findings } or { error }. */
export async function validatePlan(url, plan, opts = {}) {
  try {
    const client = new McpClient(url, opts);
    await client.connect();
    const result = await client.callTool("validate_sound_plan", { plan });
    if (result?.isError) {
      const text = (result.content ?? []).map((c) => c.text ?? "").join("\n");
      return { error: text || "validate_sound_plan returned an error" };
    }
    const data = result?.structuredContent;
    if (!data) return { error: "validate_sound_plan returned no structuredContent" };
    return { pass: data.pass, counts: data.counts, findings: data.findings, rubricVersion: data.rubricVersion };
  } catch (e) {
    return { error: String(e.message ?? e) };
  }
}
