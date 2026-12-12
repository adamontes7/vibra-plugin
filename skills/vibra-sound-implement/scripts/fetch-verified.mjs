#!/usr/bin/env node
// Downloads the Event files from a get_download_links answer, checks each one
// against its sha256, and only then writes them into the project. All or
// nothing: if any file fails to download or doesn't match, nothing is written.
//
//   node fetch-verified.mjs <links.json> <project-root> [--write] [--overwrite=<path>,<path>]
//
// links.json is get_download_links' structured answer ({ "files": [...] }),
// saved OUTSIDE the project (the links are signed: they never go in the repo).
// Without --write it only checks, and reports what writing would do.
// A file that exists with different bytes is a conflict: it is left alone
// unless its path is listed in --overwrite.
//
// Prints one JSON object: { ok, written, unchanged, conflicts, failed, unverified }.
// Exit code 0 when ok, 1 when any file failed (nothing written), 2 on bad usage.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, normalize, resolve, sep } from "node:path";

const args = process.argv.slice(2);
const positional = args.filter((a) => !a.startsWith("--"));
const write = args.includes("--write");
const overwrite = new Set(
  (args.find((a) => a.startsWith("--overwrite="))?.slice("--overwrite=".length) ?? "")
    .split(",")
    .map((p) => p.trim().replace(/\\/g, "/"))
    .filter(Boolean),
);

if (positional.length !== 2) {
  console.error("usage: node fetch-verified.mjs <links.json> <project-root> [--write] [--overwrite=<path>,...]");
  process.exit(2);
}

const [linksFile, rootArg] = positional;
const root = resolve(rootArg);
let answer;
try {
  answer = JSON.parse(readFileSync(linksFile, "utf8"));
} catch (e) {
  console.error(`cannot read ${linksFile}: ${e.message}`);
  process.exit(2);
}
const files = Array.isArray(answer) ? answer : (answer.structuredContent ?? answer).files;
if (!Array.isArray(files) || files.length === 0) {
  console.error("no files in the links answer: pass get_download_links' structured answer, with its files array");
  process.exit(2);
}

/** A project-relative path that stays inside the project, or null. */
function safePath(p) {
  if (typeof p !== "string" || !p || isAbsolute(p) || /^[a-zA-Z]:/.test(p)) return null;
  const n = normalize(p);
  if (n.split(sep).includes("..")) return null;
  return n;
}

const report = { ok: true, written: [], unchanged: [], conflicts: [], failed: [], unverified: [] };
const fetched = new Map(); // path -> bytes
const seen = new Map(); // path -> the first file listed for it

for (const f of files) {
  const path = f.suggestedPath;
  const rel = safePath(path);
  if (!rel) {
    report.failed.push({ path, reason: "suggestedPath is not a path inside the project" });
    continue;
  }
  const first = seen.get(path);
  if (first) {
    // The same file listed twice is fine; two different files for one path would overwrite each other.
    if (first.eventId !== f.eventId || (first.sha256 && f.sha256 && first.sha256 !== f.sha256)) {
      report.failed.push({ path, eventId: f.eventId, reason: `path collision: ${first.eventId} and ${f.eventId} both download to ${path}, so one would replace the other. Report it to Vibra; don't install` });
    }
    continue;
  }
  seen.set(path, f);
  let bytes;
  try {
    const res = await fetch(f.url);
    if (!res.ok) throw new Error(`HTTP ${res.status}${res.status === 403 || res.status === 410 ? " (the link may have expired: call get_download_links again)" : ""}`);
    bytes = Buffer.from(await res.arrayBuffer());
  } catch (e) {
    report.failed.push({ path, eventId: f.eventId, reason: `download failed: ${e.message}` });
    continue;
  }
  if (f.sha256) {
    const got = createHash("sha256").update(bytes).digest("hex");
    if (got !== String(f.sha256).toLowerCase()) {
      report.failed.push({ path, eventId: f.eventId, reason: `sha256 mismatch: expected ${f.sha256}, got ${got}` });
      continue;
    }
  } else {
    report.unverified.push(path);
  }
  if (typeof f.bytes === "number" && f.bytes !== bytes.length) {
    report.failed.push({ path, eventId: f.eventId, reason: `size mismatch: expected ${f.bytes} bytes, got ${bytes.length}` });
    continue;
  }
  fetched.set(path, bytes);
}

if (report.failed.length) {
  report.ok = false;
  fetched.clear(); // all or nothing
  process.exitCode = 1; // not process.exit(): on Windows it can abort while fetch handles close
}

for (const [path, bytes] of fetched) {
  const target = join(root, safePath(path));
  if (existsSync(target)) {
    if (readFileSync(target).equals(bytes)) {
      report.unchanged.push(path);
      continue;
    }
    if (!overwrite.has(path.replace(/\\/g, "/"))) {
      report.conflicts.push(path);
      continue;
    }
  }
  if (write) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
  }
  report.written.push(path);
}

if (!write && report.ok) report.dryRun = true;
console.log(JSON.stringify(report, null, 2));
