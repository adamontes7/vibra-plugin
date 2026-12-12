// Checks what vibra-sound-implement left in a project: every approved moment
// wired, the manifest pointing at the approved Events, the settings present,
// the plan marked installed. Reads the project's git state; changes nothing.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
const lines = (s) => s.split(/\r?\n/).filter(Boolean);
const quotedId = (id) => new RegExp(`["'\`]${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\`]`, "g");
const KIT_PATH = /(^|\/)(vibra|VibraKit)(\/|$)|vibra-sound\.|vibra\.sounds\.json$|VIBRA-LICENSE/i;

/** Files the install added or changed since the given commit (tracked changes plus new untracked files). */
export function changedFiles(cwd, sinceRef) {
  const changed = lines(git(cwd, ["diff", "--name-only", sinceRef]));
  const added = lines(git(cwd, ["ls-files", "--others", "--exclude-standard"]));
  return [...new Set([...changed, ...added])].map((f) => f.replace(/\\/g, "/"));
}

/** @param {string} cwd the project @param {object} plan the approved plan @param {string} sinceRef the commit before the install */
export function checkInstall(cwd, plan, sinceRef) {
  const files = changedFiles(cwd, sinceRef);
  const appFiles = files.filter((f) => !KIT_PATH.test(f) && !f.startsWith(".vibra/") && !/\.(mp3|wav|m4a|caf|ahap|ogg)$/i.test(f));
  const read = (f) => (existsSync(join(cwd, f)) ? readFileSync(join(cwd, f), "utf8") : "");

  const finalPlanPath = join(cwd, ".vibra/sound-plan.json");
  let finalPlan = null;
  try {
    finalPlan = JSON.parse(readFileSync(finalPlanPath, "utf8"));
  } catch {
    finalPlan = null;
  }

  const manifestFile = files.find((f) => /(^|\/)vibra\.sounds\.json$/.test(f)) ?? null;
  let manifest = null;
  if (manifestFile) {
    try {
      manifest = JSON.parse(read(manifestFile));
    } catch {
      manifest = null;
    }
  }

  const moments = Array.isArray(plan?.moments) ? plan.moments : [];
  const cued = moments.filter((m) => m.decision && m.decision !== "silent");
  const wired = [];
  const notWired = [];
  const wrongEvent = [];
  for (const m of cued) {
    const file = String(m.location ?? "").replace(/:\d+(?:-\d+)?$/, "");
    const inFile = (read(file).match(quotedId(m.id)) ?? []).length;
    const elsewhere = inFile ? [] : appFiles.filter((f) => f !== file && quotedId(m.id).test(read(f)));
    if (inFile > 0 || elsewhere.length > 0) wired.push({ id: m.id, file: inFile ? file : elsewhere[0], moved: inFile === 0 });
    else notWired.push(m.id);
    if (manifest && m.eventId) {
      const ev = manifest.moments?.[m.id]?.event;
      if (!ev || String(ev).split(":")[0] !== m.eventId) wrongEvent.push({ id: m.id, manifest: ev ?? null, plan: m.eventId });
    }
  }
  const silentWired = moments
    .filter((m) => m.decision === "silent")
    .filter((m) => appFiles.some((f) => /\.(t|j)sx?$|\.swift$|\.kt$/.test(f) && new RegExp(`\\.?play\\w*\\(\\s*["'\`]${m.id}["'\`]`).test(read(f))))
    .map((m) => m.id);

  const appText = appFiles.map(read).join("\n");
  const soundToggle = /SoundSettings|VibraSoundSettings|set\(\s*\{\s*sound\b|set\(\s*sound:|settings\.sound\b|setSound(Enabled)?\(/.test(appText);
  const hapticToggle = /SoundSettings|VibraSoundSettings|set\(\s*\{[^}]*haptics\b|set\(\s*haptics:|settings\.haptics\b|setHaptics(Enabled)?\(/.test(appText);

  const commitsAfter = Number(git(cwd, ["rev-list", "--count", `${sinceRef}..HEAD`]));

  return {
    planStatus: finalPlan?.status ?? null,
    finalPlan,
    manifestFile,
    cued: cued.length,
    wired: wired.length,
    moved: wired.filter((w) => w.moved).map((w) => w.id),
    notWired,
    wrongEvent,
    silentWired,
    toggles: { sound: soundToggle, haptics: hapticToggle },
    license: files.some((f) => /VIBRA-LICENSE/i.test(f)),
    filesAdded: files.length,
    appFilesChanged: appFiles,
    commitsAfter,
  };
}
