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

Read the brand's **don'ts** against this table before choosing: "nothing bright", "don't be dark or heavy", "no high-pitched anything" each remove a descriptor outright.

## The sound systems

From the Repository's catalog (mock data until real Events land). Prefer the live `list_sound_systems` answer when it is available.

| Sound system | Slug | Descriptors | Fits brands that are |
|---|---|---|---|
| Deep Dive | `deep-dive` | Spacious · Deep · Swoopy | immersive, weighty, low-key, premium, professional |
| Lightweight | `lightweight` | Happy · Airy · Swoopy | playful, upbeat, quick, celebratory |
| Space man | `space-man` | Cosmic · Floaty · Bright | wondrous, twinkly, space-themed, young |
| Zen master | `zen-master` | Calm · Soft · Grounded | calm, gentle, natural, used in quiet places |

Pick the system that shares the most descriptors with the profile. On a tie, pick the one none of whose descriptors the brand's don'ts rule out. Two contrasting brands must not land on the same descriptors.

## From descriptors and answers to the Brand to sound table

Write each row as a direction in words, never a number spec. Combine the descriptors with the person's answers:

| Row | Driven by |
|---|---|
| **Pitch range** | Deep, Grounded → low to mid. Airy, Bright, Cosmic → mid to high. Calm, Soft → mid. Audience: a quiet room or someone asleep nearby → nothing high or piercing. |
| **Timbre** | Bright, Cosmic → bright, shimmering. Deep, Soft → muted. Grounded → woody, organic. Material: softer, quieter timbres for low-priority sounds. |
| **Envelope** | Calm, Soft, Floaty → soft attack. Bright, Happy → crisp attack. Spacious, Floaty → longer decay. Grounded → short decay. Brand motion is the best evidence: "slow fades, no bounces" or "snappy springs". |
| **Tempo** | Calm, Floaty, Spacious → unhurried. Happy, Bright → brisk. Otherwise steady. Match the brand's motion durations. |
| **Density** | The presence answer: *barely there* → sparse, *noticeable* → moderate, *expressive* → rich. Even rich keeps silence the default (rubric R-EARN-05): density is how many moments earn a cue, not permission to cue everything. |

## When the repo has no brand material

Finish anyway, with these defaults, and say plainly that they are defaults:

- Descriptors: **Calm · Soft · Airy** (quiet, gentle, unobtrusive: the Calm Technology default that suits most apps).
- Closest sound system: Zen master (shares Calm and Soft).
- Presence: barely there. Density: sparse.
- Hero-moment candidates: the app's single biggest completion, if one is obvious from its routes (for example "checkout succeeded"); otherwise "none yet".
- Every row's "How" is *default*, and the report tells the person to re-run the skill once the brand is decided.

If the app name or product copy gives a clear tone even without a brand doc (exclamation marks and emoji everywhere, or a strictly formal voice), use that as evidence, quote it, and move off the defaults accordingly.
