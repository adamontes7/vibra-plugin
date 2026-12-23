---
name: vibra-brand-sound
description: Use when the person wants their app's sounds or haptics to match their brand; asks what their app should sound or feel like; wants a sonic identity, audio branding, sound logo or brand sound profile; wants to update .vibra/brand.md; or when a sound or haptics task needs the brand and .vibra/brand.md does not exist yet.
license: MIT
metadata:
  rubric-version: "1.1.0"
  template: "adamontes7/Vibra-Website-V2 lib/mcp/standards/brand.template.md"
---

# Vibra brand sound profile

Writes `.vibra/brand.md`: the brand as **three descriptors** in the sound-system vocabulary (for example **Organic · Grounded · Calm**), the closest Repository sound system, whether interface sounds are on, and a brand → sound map. The discovery audit takes its descriptors and don'ts as feel words for the briefs it writes, and never asks the person to pick a sound system. Only the asset plan, which matches needs to existing Repository sounds, uses the sound system line to pick one for the whole app (rubric rule R-BRAND-15).

**Core principle: every brand fact comes from the repo or from the person, and says which.** A fact you can't point to is a question or a default, never a statement.

Your output is a **profile, not a sound design**. It ends at the template's last heading. Moment-by-moment cue maps, frequencies in Hz, dB levels, synthesis recipes, audio files and code all belong to the audit and implement skills. The only file you write is `.vibra/brand.md`.

## The steps

### 1. Check for an existing profile

If `.vibra/brand.md` exists, this is an **update**: go to [Re-running](#re-running). Otherwise go on.

### 2. Look for the brand

Read, in this order, and stop reading a group once you have what it gives:

| Look in | For | Typical paths |
|---|---|---|
| Brand and style docs | personality, audience, voice, don'ts | `BRAND.md`, `brand/`, `docs/brand*`, `STYLE*.md`, `VOICE*.md`, `docs/design*` |
| `.vibra/business.md` | what the business is for, who uses it and where, its Never list (written by the audit's step 0; confirmed answers there are never asked again) |
| README and marketing copy | app name, who it's for, tone | `README.md`, landing page (`app/page.tsx`, `src/pages/Home*`, `index.html`), `locales/en*.json` |
| App name and logo | the name to put in the title | `package.json` `name`, `app.json` `expo.name`, `Info.plist` `CFBundleDisplayName`, layout `metadata.title`, `public/logo*`, `assets/icon*` |
| Design tokens | colour, type, radius, motion | `tailwind.config.*` theme, `@theme` / `:root` variables in CSS, `tokens.json`, `theme.ts`, SwiftUI `Color` assets, Compose `Theme.kt` |
| Product copy | tone in practice | toasts, empty states, error messages, button labels |

When a brand doc and the code disagree (the doc says moss green, the CSS says indigo), the brand doc is the brand. Note the conflict in the summary; don't fix the code.

### 3. Summarise what you found

Show the person a short list. Each line is one fact, a short **verbatim quote**, and its `file:line`:

```
From the repo:
- Audience: "a tablet in a quiet room" (BRAND.md:6)
- Motion: "slow fades (300-400 ms), no bounces" (BRAND.md:20)
- Tone: no exclamation marks in copy (BRAND.md:9)
Not found: any existing sonic logo.
```

If nothing brand-like exists, say so in one sentence: "I found no brand docs, tokens or marketing copy, so this profile will use defaults you can change later."

### 4. Ask at most five questions, one per message

Ask only what the evidence didn't answer. Each question carries a recommended answer, taken from the evidence where possible, so the person can just say "yes". Put it first and say where it came from: in a question dialog (in Claude Code, AskUserQuestion), end its label with "(Recommended)" and put the source in its description; in plain text, write **Recommended:** and the answer. The defaults below are the recommendation when the evidence says nothing:

1. **Personality in three words.** "From BRAND.md I'd say *unhurried, warm, earthy*. Right?"
2. **Who uses it and where** (quiet office, commute, gym, kids, in bed). Default from the audience you found, else "on a phone, out and about".
3. **How present sound should be**: barely there / noticeable / expressive. Default: *barely there* unless the brand says otherwise. If the answer is *expressive*, confirm in the same message whether taps, toggles and navigation should make a sound too (interface sounds). Default: no.
4. **Any existing sonic logo or brand sound.** Default: none.
5. **One product whose feel they love.** Default: none given.

Rules:
- One question per message, then wait for the answer. The recommendation is not the answer until the person accepts it.
- A question the evidence already answers is not asked. List the answer under "Questions asked" as *(from the repo, not asked)* so the person can correct it.
- If the person says "use your defaults", "just pick", or no one can answer (a headless run), stop asking and take the defaults. Record each as *(default, not asked)*.
- Five is the ceiling for the whole run, follow-ups included.

### 5. Choose the three descriptors and the sound system

The three descriptors are **only** words from this vocabulary, the words sound systems use:

**Spacious, Deep, Swoopy, Happy, Airy, Cosmic, Floaty, Bright, Calm, Soft, Grounded, Pure, Sleek, Playful, Bouncy, Synthetic, Glitchy, Retro, Punchy, Organic, Melodic, Warm, Crystalline, Shimmering, Tactile, Crisp, Precise, Vintage, Mellow, Magical, Sparkly**

The sound systems are Minimal plus the style directions of Mike Forst's UX Sound Set brief. [references/brand-to-sound.md](references/brand-to-sound.md) gives each one's palette, the apps it fits and what to watch out for.

| Sound system | Slug | Descriptors |
|---|---|---|
| Minimal | `minimal` | Pure · Sleek · Soft |
| Casual & Bubbly | `casual-bubbly` | Playful · Bouncy · Bright |
| Futuristic Sci-Fi | `futuristic-sci-fi` | Synthetic · Glitchy · Cosmic |
| Retro Chiptune | `retro-chiptune` | Retro · Punchy · Playful |
| Organic / Natural | `organic-natural` | Organic · Grounded · Calm |
| Musical / Instrumental | `musical-instrumental` | Melodic · Warm · Happy |
| Glass & Crystal | `glass-crystal` | Crystalline · Shimmering · Airy |
| Mechanical / Tactile | `mechanical-tactile` | Tactile · Crisp · Precise |
| Warm Analog / Lo-fi | `warm-analog-lo-fi` | Warm · Vintage · Mellow |
| Fantasy & Magical | `fantasy-magical` | Magical · Sparkly · Floaty |

If Node.js is available, run `node <engine> sound-systems` first (the engine is `skills/vibra-sound-audit/scripts/vibra.mjs` in the plugin; in Claude Code, `${CLAUDE_PLUGIN_ROOT}/skills/vibra-sound-audit/scripts/vibra.mjs`): its systems and their descriptors replace the two lists above. The plugin's `catalog/README.md` lists the same systems with every Event and its Listen link. Otherwise use the lists as written.

- Map the brand to descriptors with [references/brand-to-sound.md](references/brand-to-sound.md) (brand signals → descriptors → sound attributes). If you can't open it, map from the brand's own words; the vocabulary above still holds.
- Pick the closest sound system: the one sharing the most descriptors, then the one whose "Fits apps like" matches the app and whose "Watch out for" the brand's don'ts don't make worse. Name it with one sentence of why.
- The brand's explicit don'ts outrank everything ("don't sound like a bank" rules out Warm Analog / Lo-fi).
- Set **Interface sounds** to `off` unless the brand clearly wants an audible interface (see brand-to-sound.md) and the person confirmed it, or answered the presence question that way.
- With no brand material, the defaults are **Pure · Sleek · Soft**, closest Minimal, presence barely there, interface sounds off.

### 6. Write `.vibra/brand.md`

Fill in [assets/brand.template.md](assets/brand.template.md). Its headings, in order: `# Brand sound profile: <App name>` (then `Rubric version:` and `Written:` lines), `## Descriptors`, `## Interface sounds`, `## Brand to sound`, `## Where each fact came from`, `## Hero-moment candidates`, `## Do`, `## Don't`.

- Keep every heading and the order. Replace every `[bracketed]` value. Drop the HTML comment at the top.
- `Rubric version:` is this skill's `rubric-version` (1.1.0). `Written:` is today's date.
- **Descriptors from**: the line under the descriptors reads exactly `Descriptors from: the person` (they answered or confirmed the personality question), `Descriptors from: the repo` (brand docs gave them and the question was skipped), or `Descriptors from: defaults` (nobody chose them: no brand material and no answer, "use your defaults", or a headless run). The audit reads it: on `defaults` it sends the person back here before recommending anything.
- **Interface sounds**: the line reads exactly `Interface sounds: off` or `Interface sounds: on`. The audit reads it as written; say why in the one sentence after it, with its source.
- **Brand to sound**: five rows (pitch range, timbre, envelope, tempo, density), each a *direction* in words ("low to mid", "muted, woody", "soft attack, short decay"), never a number spec. Each row's "Because" is a brand fact and its "Source" is where it came from.
- **Where each fact came from**: one row per fact, with "How" as one of *read from the repo*, *asked the person*, *inferred*, *default*. Then the questions with their answers.
- **Hero-moment candidates**: one to three rare, pivotal moments in plain words ("finishing the whole list", "first payment received"), each with how often it happens. Hero sounds stay rare (R-REPEAT-12).
- **Do / Don't**: three to five each, each tied to a descriptor or a quoted brand don't.

Create the `.vibra/` folder if needed. Write nothing else.

### 7. Report

In four lines or fewer: the descriptors, the sound system, interface sounds on or off, what came from defaults (if anything), and the path. Then the next step: "Next, the Vibra sound audit uses these words to describe the sounds and haptics your app needs."

## Re-running

The profile is **updated, never started over**.

1. Read the current `.vibra/brand.md` and copy it to a temporary file outside the repo.
2. Keep every earlier answer under "Questions asked". Don't ask those again unless the person asks to change them. New questions still count against the five.
   - **A default is not an answer.** If the profile says `Descriptors from: defaults`, or a profile older than that line marks the descriptors *default* or *(default, not asked)*, the personality question (1) and the presence question (3) were never asked: ask them now, one per message, with the current words as the suggested default. When the person confirms or changes them, set `Descriptors from: the person`. If they say to keep the defaults, or no one can answer, leave it as `defaults`.
   - A profile older than the `Descriptors from:` line gets one, from its own "Where each fact came from" rows.
3. Look for the brand again (step 2) and note what changed since the file's `Written:` date.
4. Edit the file in place: change only rows whose evidence or answers changed, and set `Written:` to today.
5. Show the diff: `git diff --no-index -- <temp copy> .vibra/brand.md`. If nothing changed, say "No changes: the profile still matches the repo."

## Common mistakes

| Mistake | Do this instead |
|---|---|
| Writing a sound design: per-moment maps, Hz, dB, synthesis parameters | Stop at the template. The audit and implement skills do the rest. |
| Free-form descriptors ("Cozy · Wooden · Hushed") | Three words from the descriptor vocabulary, so the audit can match a sound system. |
| Turning interface sounds on because sound is welcome | Off unless the brand wants an audible interface and the person confirmed it. Taps and toggles are heard hundreds of times a session. |
| A brand fact with no source | Quote it with `file:line`, or ask, or mark it *default*. |
| Asking everything at once, or a sixth question | One per message; five in total; skip what the repo answers. |
| Stopping because there is no brand material | Finish with defaults and say so. |
| Rewriting the file on a re-run | Edit in place and show the diff. |
| Treating defaults as answers on a re-run | A descriptor marked *default* was never asked: ask the personality and presence questions now. |
| Leaving out `Descriptors from:` | Always write it. The audit checks it before picking a sound system. |
| Editing the person's code or copy to fit the brand | Mention the conflict; change nothing but `.vibra/brand.md`. |
