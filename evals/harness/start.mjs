#!/usr/bin/env node
// Starts the local eval harness inside a website checkout and waits until it answers.
//
//   node evals/harness/start.mjs --website ../Vibra-Website-V2 [--port 3055] [--member 0] [--log harness.log]
//
// The website checkout needs `npm ci` first. The harness keeps running in the
// foreground; stop it with Ctrl+C. Prints the MCP URL to point the runner at.
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const here = dirname(fileURLToPath(import.meta.url));
const { values } = parseArgs({
  options: {
    website: { type: "string" },
    port: { type: "string", default: "3055" },
    member: { type: "string", default: "1" },
    log: { type: "string" },
  },
});
if (!values.website) {
  console.error("Usage: node evals/harness/start.mjs --website <path to a Vibra-Website-V2 checkout> [--port 3055] [--member 0]");
  process.exit(2);
}
const website = resolve(values.website);
for (const need of ["lib/mcp/route.ts", "node_modules/.bin"]) {
  if (!existsSync(join(website, need))) {
    console.error(`${website} has no ${need}. Point --website at a Vibra-Website-V2 checkout and run npm ci in it.`);
    process.exit(2);
  }
}
const dir = join(website, ".vibra-eval");
mkdirSync(dir, { recursive: true });
copyFileSync(join(here, "harness.mts"), join(dir, "harness.mts"));
writeFileSync(join(dir, ".gitignore"), "*\n");

const log = resolve(values.log ?? join(dir, "harness.log"));
const child = spawn("npx", ["tsx", ".vibra-eval/harness.mts"], {
  cwd: website,
  env: { ...process.env, PORT: values.port, MEMBER: values.member, HARNESS_LOG: log, VIBRA_KIT_ORIGIN: `http://localhost:${values.port}` },
  stdio: "inherit",
  shell: process.platform === "win32",
});
child.on("exit", (code) => process.exit(code ?? 1));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));

const url = `http://localhost:${values.port}`;
const deadline = Date.now() + 120_000;
for (;;) {
  try {
    const r = await fetch(`${url}/health`);
    if (r.ok) break;
  } catch {
    // not up yet
  }
  if (Date.now() > deadline) {
    console.error("The harness did not answer within 120 s.");
    child.kill();
    process.exit(1);
  }
  await new Promise((r) => setTimeout(r, 1000));
}
console.log(`VIBRA_MCP_URL=${url}/api/mcp`);
