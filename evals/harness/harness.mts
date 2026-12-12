/*
 * Local eval harness for the Vibra MCP server (Vibra-Website-V2#55).
 *
 * Runs INSIDE a checkout of the website repo (adamontes7/Vibra-Website-V2):
 * `node evals/harness/start.mjs --website <path>` copies this file to
 * <website>/.vibra-eval/harness.mts and runs it with the website's tsx, so the
 * `@/lib/...` imports resolve to the website's real code.
 *
 * Serves the website's real route (lib/mcp/route.ts: sign-in, scopes, rate
 * limit, tools, prompts) on http://localhost:$PORT/api/mcp. It signs its own
 * access token with a local key pair (a stand-in AuthKit) and adds it to every
 * request, so a headless agent can call the tools without a browser sign-in.
 * Everything after the token check is production code.
 *
 * Stand-ins (the only parts that are not production):
 *   - the token issuer (a local key pair instead of WorkOS AuthKit);
 *   - the member check: MEMBER=0 means the caller has no membership;
 *   - the file store: the mock catalog has no uploaded files, so Event files
 *     are generated (a short WAV per sound, an AHAP or waveform JSON per
 *     haptic) with real sha256 values, and served from /files/<key>.
 *   - TAMPER=<eventId> serves that Event's files with bytes that don't match.
 *
 * It also serves the playback kit's public downloads (/mcp/kits/..., #68)
 * when the website has them, and start.mjs sets VIBRA_KIT_ORIGIN so
 * get_install_guide points kit links here.
 *
 * Never point this at a real database or bucket: it has no sign-in.
 */
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { createVibraMcpRoute } from "@/lib/mcp/route";
import { getRepositoryCatalog } from "@/lib/repository/repositoryCatalog";
import type { DownloadServices, StoredFile } from "@/lib/mcp/downloads";

const PORT = Number(process.env.PORT ?? 3055);
const HOST = process.env.HARNESS_HOST ?? "localhost";
const ORIGIN = `http://localhost:${PORT}`;
const RESOURCE = `${ORIGIN}/api/mcp`;
const ISSUER = "https://vibra-eval-harness.authkit.invalid";
const LOG = process.env.HARNESS_LOG ?? "harness.log";
const log = (line: string) => appendFileSync(LOG, `${new Date().toISOString()} ${line}\n`);

const { privateKey, publicKey } = await generateKeyPair("RS256");
const keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid: "k", alg: "RS256", use: "sig" }] });
const token = () =>
  new SignJWT({ scope: "openid profile email offline_access repository:read repository:download", client_id: "vibra-eval", sid: "s" })
    .setProtectedHeader({ alg: "RS256", kid: "k", typ: "at+jwt" })
    .setIssuer(ISSUER)
    .setAudience(RESOURCE)
    .setSubject(process.env.HARNESS_MEMBER_ID ?? "user_01EVALHARNESSMEMBER")
    .setIssuedAt()
    .setExpirationTime("10m")
    .setJti(crypto.randomUUID())
    .sign(privateKey);

/** A 0.12 s mono 16-bit WAV, with a pitch from the seed so different Events differ. */
function wav(seed: number): Buffer {
  const rate = 22050;
  const n = Math.floor(rate * 0.12);
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 2, 4);
  b.write("WAVE", 8);
  b.write("fmt ", 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 2, 40);
  const f = 330 + (seed % 400);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * f * i) / rate) * 8000 * (1 - i / n)), 44 + i * 2);
  return b;
}
const seedOf = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const AHAP = Buffer.from(
  JSON.stringify({ Version: 1, Pattern: [{ Event: { Time: 0, EventType: "HapticTransient", EventParameters: [{ ParameterID: "HapticIntensity", ParameterValue: 0.6 }] } }] }),
);
const WAVE = Buffer.from(JSON.stringify({ timings: [0, 20], amplitudes: [0, 180] }));

const bytesByKey = new Map<string, Buffer>();
const catalog = getRepositoryCatalog();
const downloads: DownloadServices = {
  async findFiles(eventIds) {
    const out: StoredFile[] = [];
    for (const id of eventIds) {
      for (const a of catalog.getEvent(id)?.assets ?? []) {
        const key = `${id}/${a.platform}-${a.modality}.${a.format}`;
        const bytes = a.modality === "sound" ? wav(seedOf(key)) : a.format === "ahap" ? AHAP : WAVE;
        bytesByKey.set(key, bytes);
        out.push({ eventId: id, platform: a.platform, modality: a.modality, format: a.format, storageKey: key, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") });
      }
    }
    return out;
  },
  async sign(storageKey) {
    return `${ORIGIN}/files/${encodeURIComponent(storageKey)}?sig=${crypto.randomUUID()}`;
  },
  async record(memberId, files) {
    log(`record ${memberId} ${files.length} files`);
  },
};

// The kit downloads route exists from Vibra-Website-V2#68 on; older checkouts don't have it.
const kitDownloads = await import("@/lib/mcp/kits/kitDownloads").catch(() => null);

const route = createVibraMcpRoute({
  catalog: () => catalog,
  enabled: () => true,
  rateLimit: { requests: 10000, windowMs: 60000 },
  auth: {
    config: () => ({ issuer: ISSUER, resource: RESOURCE, resources: [RESOURCE] }),
    keys,
    resolveMember: async () => ({ hasLibraryAccess: process.env.MEMBER !== "0" }),
  },
  downloads: async () => downloads,
});

createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", ORIGIN);
    if (url.pathname === "/health") {
      res.writeHead(200, { "content-type": "text/plain" }).end("ok");
      return;
    }
    const kit = /^\/mcp\/kits\/([^/]+)\/([^/]+)\/([^/]+)$/.exec(url.pathname);
    if (kit && kitDownloads) {
      const r = kitDownloads.kitDownloadResponse(kit[1], kit[2], decodeURIComponent(kit[3]), ORIGIN);
      log(`GET kit ${kit[1]}/${kit[2]}/${kit[3]} ${r.status}`);
      res.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()));
      return;
    }
    if (url.pathname.startsWith("/files/")) {
      const key = decodeURIComponent(url.pathname.slice("/files/".length));
      let bytes = bytesByKey.get(key);
      if (!bytes) {
        res.writeHead(404).end("no such file");
        return;
      }
      if (process.env.TAMPER && key.startsWith(`${process.env.TAMPER}/`)) bytes = Buffer.concat([bytes, Buffer.from("tampered")]);
      log(`GET file ${key}`);
      res.writeHead(200, { "content-type": "application/octet-stream", "content-length": bytes.length }).end(bytes);
      return;
    }
    if (url.pathname !== "/api/mcp") {
      res.writeHead(404).end("not found");
      return;
    }
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    try {
      const msg = body ? JSON.parse(body.toString()) : null;
      for (const m of Array.isArray(msg) ? msg : msg ? [msg] : []) log(`${m.method}${m.method === "tools/call" ? ` ${m.params?.name}` : ""}`);
    } catch {
      // Not JSON: the route answers the parse error.
    }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
    headers.set("authorization", `Bearer ${await token()}`);
    headers.set("host", `localhost:${PORT}`);
    const r = await route(new Request(RESOURCE, { method: req.method, headers, body: req.method === "GET" || req.method === "HEAD" ? undefined : body }));
    const out: Record<string, string> = {};
    r.headers.forEach((v, k) => (out[k] = v));
    res.writeHead(r.status, out);
    if (r.body) {
      const reader = r.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
    }
    res.end();
  } catch (e) {
    console.error(e);
    res.writeHead(500).end(String(e));
  }
}).listen(PORT, HOST, () => console.log(`harness ready on ${RESOURCE} (member ${process.env.MEMBER !== "0"}, tamper ${process.env.TAMPER ?? "none"})`));
