# From brand to sound

The method behind `.vibra/brand.md`. It runs in three moves: the brand's emotion first, then the musical attributes that carry it, then where in the app's sound hierarchy the brand is allowed to speak.

## The method and its sources

### 1. Emotion first, then musical attributes (Kantar)

Kantar's sonic branding work starts from the emotion the brand's positioning targets, and only then chooses sound:

> "To select the 'right' music, brands must first understand the emotion they want to target through their positioning."

It then describes the target in musical attributes:

> "We described key concepts in musical attributes: tempo, rhythm, texture, persona, etc."

And it holds the result steady across every touchpoint:

> "Consistency is key in sonic branding, regardless of the context."

Source: Martin Ljungdahl, Kantar, [How sonic branding builds a deeper connection with your audience](https://www.kantar.com/Inspiration/Brands/How-sonic-branding-builds-a-deeper-connection-with-your-audience) (25 June 2023). Read 2026-12-12. The attribute list comes from one case study in the article, not a general procedure; Kantar's emotion framework (NeedScope) is proprietary and not reproduced here.

In this skill: the person's three personality words and the brand docs are the target emotion. The three **descriptors** restate it in the sound-system vocabulary. The **Brand to sound** table is the musical-attribute step, using Material's attribute words (pitch, timbre, envelope) plus tempo and density.

### 2. The brand sits at the top of a hierarchy, and stays rare (Material Design 2)

Material's sound choreography ranks sounds: 1 brand sounds, 2 hero sounds, 3 alerts and notifications, 4 primary UX sounds, 5 secondary UX sounds.

> "Sounds that are higher in the hierarchy are important representations of a brand or product."
> ([Sound choreography](https://m2.material.io/design/sound/sound-choreography.html))

> "Sound should be an authentic representation of the product's brand identity and aesthetic."
> ([About sound](https://m2.material.io/design/sound/about-sound.html))

> "Hero sounds occur infrequently, and because of their prominence, they should be applied in consistent ways."
> ([Applying sound to UI](https://m2.material.io/design/sound/applying-sound-to-ui.html))

> "Use softer, quieter timbres for low-priority sounds."
> ([Sound attributes](https://m2.material.io/design/sound/sound-attributes.html))

In this skill: the brand shows most in the one to three **hero-moment candidates**. Everyday sounds carry the brand only through timbre and envelope, quietly. Quotes as recorded in the Vibra rubric (K1, rules R-BRAND-15, R-REPEAT-12, R-STRENGTH-06), verified in a browser 2026-12-12.

### 3. Sound as brand identity (Beckerman, *The Sonic Boom*)

Joel Beckerman, *The Sonic Boom: How Sound Transforms the Way We Think, Feel, and Buy* (2014), [Open Library record](https://openlibrary.org/works/OL19988221W). The rubric cites it as the sonic branding text behind R-BRAND-15. **Not read for this skill**: the record was checked, the text was not, so nothing here quotes it.

### 4. One theme for the whole app (Vibra rubric R-BRAND-15)

"One theme across the app: a single sound system, chosen from the brand profile, supplies every Event. Brand and hero sounds stay rare." That is why the profile ends in exactly three descriptors and one closest sound system: the audit matches them field by field.

## The descriptor vocabulary

The words sound systems use, and the only words allowed in the profile's **Descriptors** line. If the `vibra` MCP server is connected, `list_sound_systems` gives the live list; use it instead of this one.

| Descriptor | What it sounds like | Brand signals that point to it |
|---|---|---|
| **Spacious** | long, open decay; room around each sound; few sounds | "expansive", "room to breathe", generous whitespace, long gradients |
| **Deep** | low to mid pitch; muted, rich timbre | "rich", "weighty", "low-key", dark palettes, serious subject (money, pro tools) |
| **Swoopy** | pitch glides and sweeps rather than single hits | swoopy or sweeping transitions, glides that "sweep in from the side" |
| **Happy** | rising intervals, major colour, brisk | "fun", "upbeat", celebration, exclamation marks, confetti |
| **Airy** | mid to high, breathy, light, soft attack | "light", "quick", pastel or white palettes, thin type |
| **Cosmic** | shimmering, synthetic, wide | space, stars, planets, "wonder", sci-fi themes |
| **Floaty** | slow attack, gentle sustain, drifting | "weightless", "drifting", floaty springs, zero-gravity motion |
| **Bright** | mid to high, bright timbre, crisp attack | saturated colours, "twinkly", "sparkle", bold display type |
| **Calm** | slow tempo, soft attack, sparse | "unhurried", "soothing", "never shouts", slow fades |
| **Soft** | soft attack, muted, quiet | "gentle", "kind", "discreet", rounded type, low contrast |
| **Grounded** | low to mid, woody or organic, short decay | "earthy", "natural", "rooted", materials like wood, linen, clay |
| **Pure** | sine-like, clean, no grit or overtones | "clean", "simple", minimal UI, lots of white space, system fonts |
| **Sleek** | smooth, polished, short and exact | "premium", "polished", "modern", glassy surfaces, tight motion |
| **Playful** | bouncy rhythm, cartoon-light, cheerful | "fun", "silly", mascots, rounded type, emoji in copy |
| **Bouncy** | springy pitch, plucky, rubbery | springy motion, overshoot animations, "pop", "boing" |
| **Synthetic** | electronic tones, clean synth, digital | "tech", "AI", "future", gradients and neon, sci-fi themes |
| **Glitchy** | digital artifacts, bit-crush, stutter | "hacker", "cyber", glitch effects, dark terminal palettes |
| **Retro** | 8-bit and 16-bit, square waves, arcade | pixel art, arcade or game nostalgia, "level up" copy |
| **Punchy** | short, tight, hard attack | "snappy", "energetic", bold type, fast motion |
| **Organic** | wood, water, breath, natural textures | wellness, nature, outdoor, earthy palettes, plants |
| **Melodic** | pitched notes, small chords and intervals | music apps, learning, "harmony", a brand with a jingle |
| **Warm** | rounded, full low mids, felt or tape | "cozy", "human", warm colours, handwritten type |
| **Crystalline** | glassy, bell-like, clear high partials | "clarity", "precision", glass and light, finance and health that want calm trust |
| **Shimmering** | airy high shimmer, chimes, sparkle tails | "delight", "light", luxury or beauty, iridescent surfaces |
| **Tactile** | switches, latches, detents, clicks | pro tools, hardware, cameras, cars, "physical" metaphors |
| **Crisp** | clean transients, sharp and dry | productivity, file managers, keyboards, sharp corners |
| **Precise** | exact, controlled, tight timing | "accurate", engineering, data, measurement |
| **Vintage** | vinyl air, tape saturation, old gear | nostalgia, film grain, analog photo, serif type |
| **Mellow** | gentle, low-key, unhurried, soft wobble | "chill", "relaxed", lo-fi aesthetics, late-night use |
| **Magical** | harp glissandi, chimes, celesta | fantasy, kids, storytelling, wonder, wands and stars |
| **Sparkly** | twinkles, glitter, bright high sparkle | celebration, kids, "magic", confetti, glitter |

Read the brand's **don'ts** against this table before choosing: "nothing bright", "don't be dark or heavy", "no high-pitched anything" each remove a descriptor outright.

## The sound systems

The Repository's sound systems are Minimal plus the style directions of Mike Forst's UX Sound Set brief (Round 1). Every one of them holds every asset in the brief, so the choice is about character, never coverage. The palette, fits and watch-outs are the brief's. Prefer the live `list_sound_systems` answer when it is available: it returns the same `palette`, `fitsApps` and `watchOut` fields.

| Sound system | Slug | Descriptors | Sound palette | Fits apps like | Watch out for |
|---|---|---|---|---|---|
| Minimal | `minimal` | Pure · Sleek · Soft | Sine-based tones: sleek, pure and non-invasive | Any app: the Round 1 default, re-skinned at the top tier to match a brand | Glass & Crystal sits close by; keep a clear point of difference |
| Casual & Bubbly | `casual-bubbly` | Playful · Bouncy · Bright | Pops, plucks, boings, bright toy-like synths, quick pitch bends | Casual games, kids' apps, social, dating | Gets annoying fast at high repetition; can feel cheap in finance |
| Futuristic Sci-Fi | `futuristic-sci-fi` | Synthetic · Glitchy · Cosmic | Synthetic bleeps, data chirps, granular shimmer, glitch, filtered sweeps | Tech tools, crypto, AI products, gaming HUDs | Easily turns clichÃ© or cold; harsh highs on phone speakers |
| Retro Chiptune | `retro-chiptune` | Retro · Punchy · Playful | 8/16-bit square and pulse waves, arpeggios, noise channel hits | Indie games, nostalgia brands, playful productivity | Strong genre stamp, so it's hard to re-skin toward serious |
| Organic / Natural | `organic-natural` | Organic · Grounded · Calm | Wood knocks, water drops, stone clicks, breath, paper | Wellness, meditation, journaling, home, travel | Real recordings can sound thin on phones; needs careful EQ |
| Musical / Instrumental | `musical-instrumental` | Melodic · Warm · Happy | Mallets, marimba, kalimba, celeste, plucked strings, key-based motifs | Learning, family, booking, lifestyle | Can drift into jingle territory; key choice gets locked in |
| Glass & Crystal | `glass-crystal` | Crystalline · Shimmering · Airy | Struck glass, bowls, bell partials, airy shimmer over a soft tone | Premium lifestyle, fashion, fintech, beauty | Very close to the Round 1 sine direction; needs a clear point of difference |
| Mechanical / Tactile | `mechanical-tactile` | Tactile · Crisp · Precise | Switches, latches, detents, keyboard clicks, analog relays | Pro tools, cameras, cars, productivity, file managers | Literal objects conflict with the "abstract over literal" rule |
| Warm Analog / Lo-fi | `warm-analog-lo-fi` | Warm · Vintage · Mellow | Felt piano, tape saturation, vintage synth, soft wobble, vinyl air | Music apps, creator tools, cozy games, notes apps | Noise and wobble disappear on phones; can sound muddy |
| Fantasy & Magical | `fantasy-magical` | Magical · Sparkly · Floaty | Sparkles, chimes, harp glisses, metal and parchment, enchanted swells | RPGs, kids' storytelling, reward-heavy apps | Very genre-bound; Celebration can get over the top |

Pick the system that shares the most descriptors with the profile. On a tie, read the brand against "Fits apps like", then drop any system whose "Watch out for" the brand's don'ts make worse. Minimal is the Round 1 default and suits any app; prefer a style direction when the brand clearly has one. Two contrasting brands must not land on the same descriptors.

## From descriptors and answers to the Brand to sound table

Write each row as a direction in words, never a number spec. Combine the descriptors with the person's answers:

| Row | Driven by |
|---|---|
| **Pitch range** | Deep, Grounded, Warm, Mellow → low to mid. Airy, Bright, Cosmic, Crystalline, Shimmering, Sparkly → mid to high. Calm, Soft, Pure → mid. Audience: a quiet room or someone asleep nearby → nothing high or piercing. Phones give little below 300-500 Hz, so the brand's character has to live in 1-4 kHz (the brief). |
| **Timbre** | Bright, Cosmic, Shimmering → bright, shimmering. Deep, Soft, Mellow → muted. Grounded, Organic → woody, organic. Pure, Sleek → sine-like, clean. Synthetic, Glitchy, Retro → electronic. Warm, Vintage → saturated, analog. Tactile, Crisp → mechanical clicks. Material: softer, quieter timbres for low-priority sounds. |
| **Envelope** | Calm, Soft, Floaty, Mellow → soft attack. Bright, Happy, Punchy, Crisp → crisp attack. Spacious, Floaty, Magical → longer decay. Grounded, Precise → short decay. Brand motion is the best evidence: "slow fades, no bounces" or "snappy springs". Short tails either way: the brief keeps reverb tails short so a sound clears the next action. |
| **Tempo** | Calm, Floaty, Spacious, Mellow → unhurried. Happy, Bright, Bouncy, Punchy → brisk. Otherwise steady. Match the brand's motion durations. |
| **Density** | The presence answer: *barely there* → sparse, *noticeable* → moderate, *expressive* → rich. Even rich keeps silence the default (rubric R-EARN-05): density is how many moments earn a cue, not permission to cue everything. |

## Interface sounds: on or off

The brief's Tier 3 interface sounds (Tap, Tick, Toggle On and Off, Open and Close, Forward and Back) are the quietest, most neutral sounds in a set, heard "hundreds of times in a session". The profile's `Interface sounds:` line decides whether the app plays them.

- **Off** is the default, and right for most apps: those moments stay silent or take the platform haptic alone.
- **On** only when the brand wants an audible, tactile interface, and says so: a game, a creative or music tool, a playful consumer app, or a person who answers *expressive* to the presence question and confirms. Then they play at subtle strength, from the same sound system.
- A quiet-room audience, "never shouts", or any don't about noise keeps them off.

## When the repo has no brand material

Finish anyway, with these defaults, and say plainly that they are defaults:

- Descriptors: **Pure · Sleek · Soft** (clean, quiet, unobtrusive: the brief's Round 1 direction, which suits any app).
- Closest sound system: Minimal (its own three words).
- Presence: barely there. Density: sparse. Interface sounds: off.
- Hero-moment candidates: the app's single biggest completion, if one is obvious from its routes (for example "checkout succeeded"); otherwise "none yet".
- Every row's "How" is *default*, and the report tells the person to re-run the skill once the brand is decided.

If the app name or product copy gives a clear tone even without a brand doc (exclamation marks and emoji everywhere, or a strictly formal voice), use that as evidence, quote it, and move off the defaults accordingly.
