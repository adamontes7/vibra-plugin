// Tests for skills/vibra-sound-implement/scripts/fetch-verified.mjs: the kit
// index mode (#68) and the links-file mode, against a local server.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../skills/vibra-sound-implement/scripts/fetch-verified.mjs", import.meta.url));
const sha = (b) => createHash("sha256").update(b).digest("hex");
const FILES = { "vibra-sound.ts": "export const VIBRA_KIT_VERSION = \"1.0.0\";\n", "use-vibra-sound.ts": "export function useVibraSound() {}\n" };

let server;
let origin;
let tamper = false;
let foreign = false;

before(async () => {
  server = createServer((req, res) => {
    const name = req.url.split("/").pop();
    if (name === "index.json") {
      const files = Object.entries(FILES).map(([f, body]) => ({
        suggestedPath: `lib/vibra/${f}`,
        url: foreign && f === "use-vibra-sound.ts" ? `https://elsewhere.example/${f}` : `${origin}/mcp/kits/nextjs/1.0.0/${f}`,
        sha256: sha(Buffer.from(body)),
        bytes: Buffer.byteLength(body),
      }));
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ kit: "web", version: "1.0.0", files }));
      return;
    }
    const body = FILES[name];
    if (!body) return res.writeHead(404).end();
    res.writeHead(200).end(tamper && name === "use-vibra-sound.ts" ? `${body}// changed` : body);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  origin = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

function run(args) {
  return new Promise((resolve) => {
    execFile(process.execPath, [SCRIPT, ...args], (err, stdout, stderr) => {
      let json = null;
      try {
        json = JSON.parse(stdout);
      } catch {
        // usage errors print no JSON
      }
      resolve({ code: err ? err.code : 0, json, stderr });
    });
  });
}

test("--index checks without writing, then writes every kit file byte for byte", async () => {
  const root = mkdtempSync(join(tmpdir(), "fv-"));
  const index = `${origin}/mcp/kits/nextjs/1.0.0/index.json`;
  const dry = await run(["--index", index, root]);
  assert.equal(dry.code, 0);
  assert.equal(dry.json.dryRun, true);
  assert.deepEqual(dry.json.written.sort(), ["lib/vibra/use-vibra-sound.ts", "lib/vibra/vibra-sound.ts"]);
  assert.equal(existsSync(join(root, "lib/vibra/vibra-sound.ts")), false);
  const wet = await run(["--index", index, root, "--write"]);
  assert.equal(wet.code, 0);
  for (const [f, body] of Object.entries(FILES)) assert.equal(readFileSync(join(root, "lib/vibra", f), "utf8"), body);
  const again = await run(["--index", index, root, "--write"]);
  assert.equal(again.json.unchanged.length, 2);
  assert.equal(again.json.written.length, 0);
});

test("--index writes nothing when one kit file doesn't match its sha256", async () => {
  const root = mkdtempSync(join(tmpdir(), "fv-"));
  tamper = true;
  const r = await run(["--index", `${origin}/mcp/kits/nextjs/1.0.0/index.json`, root, "--write"]);
  tamper = false;
  assert.equal(r.code, 1);
  assert.match(r.json.failed[0].reason, /sha256 mismatch/);
  assert.equal(existsSync(join(root, "lib/vibra/vibra-sound.ts")), false);
});

test("--index refuses an index that sends a file to another server, and a plain-http index off this machine", async () => {
  const root = mkdtempSync(join(tmpdir(), "fv-"));
  foreign = true;
  const r = await run(["--index", `${origin}/mcp/kits/nextjs/1.0.0/index.json`, root, "--write"]);
  foreign = false;
  assert.equal(r.code, 2);
  assert.match(r.stderr, /is not on/);
  const http = await run(["--index", "http://example.com/mcp/kits/nextjs/1.0.0/index.json", root]);
  assert.equal(http.code, 2);
  assert.match(http.stderr, /refusing/);
});

test("the links-file mode still works, and refuses a non-https link", async () => {
  const root = mkdtempSync(join(tmpdir(), "fv-"));
  const dir = mkdtempSync(join(tmpdir(), "fv-links-"));
  const body = FILES["vibra-sound.ts"];
  const links = join(dir, "links.json");
  writeFileSync(links, JSON.stringify({ files: [{ eventId: "evt-1", suggestedPath: "public/sounds/vibra/a.ts", url: `${origin}/x/vibra-sound.ts`, sha256: sha(Buffer.from(body)), bytes: Buffer.byteLength(body) }] }));
  const ok = await run([links, root, "--write"]);
  assert.equal(ok.code, 0);
  assert.equal(readFileSync(join(root, "public/sounds/vibra/a.ts"), "utf8"), body);
  writeFileSync(links, JSON.stringify({ files: [{ eventId: "evt-1", suggestedPath: "public/sounds/vibra/b.ts", url: "http://example.com/b", sha256: null }] }));
  const bad = await run([links, root, "--write"]);
  assert.equal(bad.code, 1);
  assert.match(bad.json.failed[0].reason, /not https/);
});
