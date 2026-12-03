# ShortLoveStories

Daily animated "what if" love stories for TikTok and YouTube Shorts. Each video is
cut at its most gripping moment (roughly the midpoint) so viewers visit the
profile for the next part.

> **Two channels live in this repo.** Everything below is the **ShortyRom** channel (`episodes/`).
> The **Love Story Reels** channel ("Open Until 10:15": grounded, serialized, 10-minute 16:9 episodes
> plus 9:16 parts, made locally on the owner's PC) lives in `reels/` and follows `reels/CLAUDE.md`, whose
> rules replace the ShortyRom story, length, watermark and upload rules for that channel. Both share
> `engine/`, `tools/`, `music/` and `sfx/`: keep engine changes backward compatible (ShortyRom builds must not change).

## Decisions so far

- **Stories:** trope-based originals. Take the moments people love from popular
  romances (enemies to lovers, fake dating, one bed, childhood promise, the
  airport run) and write new stories around them. Never adapt copyrighted plots,
  characters or dialogue.
- **Every story has a magic or fantasy twist (owner's rule).** No plain stories. One simple magic
  rule per story that creates the Part 1 cliffhanger (see `stories/backlog.md`). Fantasy toolkit:
  `magic` mood (lavender light, floating motes), expressions `enchanted` `spellbound` `poofed`
  `sneeze`, fx `magic` and `poof`, the red string of fate (`string: { a, b, fray }` beats),
  cat versions of characters (`body: 'cat'`, a separate cast entry with the same fur colour as the
  character's hair), the contract close-ups (`contract`, `contractGlow`; names via `ep.contract`),
  and `hide` / `show` beats for transformations. Visual test: `episodes/_fx-test/`.
- **Cast:** every story has a new couple. Build characters from a shared
  mix-and-match kit; the style stays fixed.
- **Consistency within a story (owner's rule):** every part of a story uses the exact same
  characters: same names, same look (hair, colours, outfit, accessories) and same voice.
  Define the cast and voices once in the story's `episode.mjs`; both parts read from it.
  Never redefine or restyle a character per part. Only a flashback may use the kid versions,
  and they keep the same hair and colours. The builder refuses specs that break this.
- **Look (locked):** "Soft Chibi, tall" 2D characters in an outlined toon 3D world.
  - Characters: about 2.7 heads tall, round head, visible neck, dark plum outline
    (#2A2433), soft radial shading on the face, hair shine, oval eyes with a
    highlight, pink blush. Long back hair sits behind the body, never over it.
  - World: three.js sets with MeshToonMaterial (3-step gradient) and back-face
    outlines; characters are camera-facing cards. Day, sunset and night lighting.
  - Expressions come from one rig: eyes (open, happy, squeeze, heart, wide),
    brows (neutral, up, worried, angry), mouths (smile, toothy, o, wobble, cat),
    blush levels, and marks (sweat, exclaim, hearts).
  - Reference implementation: `design/style-lab-25d.html` (preset `soft`, world `toon`).
- **Video tooling:** HyperFrames (HTML to MP4). Skills are installed in `.claude/skills`.
- **Voices (free, commercial-OK):** VoxCPM2 (`openbmb/VoxCPM2`, Apache-2.0) is the
  main engine. It clones each character from a ~9 s reference clip made with Kokoro
  (Apache-2.0), and Kokoro is also the fast fallback. Narrator/Leo reference voice:
  Kokoro `am_liam`. Mira: Kokoro `af_heart`. VoxCPM2 runs about 3.5x slower than real
  time on CPU, so one 4.5-minute story takes about 16 minutes. Load it with
  `load_denoiser=False, optimize=False, device="cpu"`, set `HF_HUB_DISABLE_XET=1`,
  and install `setuptools<80`. Never use XTTS-v2, F5-TTS or Fish Speech, which
  have non-commercial licenses.
- **Approved voices only (owner's pick, Kokoro bases):** male `am_adam`, `am_fenrir`, `am_liam`;
  female `af_bella`, `af_heart`, `af_nova`, `bf_emma` (British), and `af_nicole` only when a
  character specifically needs it. Never use any other voice.
- **Platforms:** YouTube and TikTok only.
- **Playbook (read before writing): `docs/playbook.md`.** Hooks in the first 3 s, a pattern interrupt every
  3-5 s, payoff + new question per part, looped endings, readable feelings, and what the animation engine does.
- **Long-form first, then cut (owner's workflow, newest):** write the whole story as one `story` key in
  `episode.mjs` with no length limit, mark good cut points with `cliff: true`. `make-episode.sh` renders
  `out/story.mp4` and `tools/cut_parts.py` cuts it into parts of 1:01-1:30 at beat ends; a leftover under a
  minute is merged into the last part. (Older specs with `part1`…`partN` still work.)
- **Length and parts (owner's rule):** every part runs **1:00-1:30** (a merged last part may run longer;
  older part-by-part specs: builder enforces 65 s min, warns over 120 s). A story has **as many parts as it needs** (usually 2-4) to play out
  properly; spec keys `part1`…`partN`. Short-part padding and over-length warnings are bugs.
- **Storytelling (owner's style):** "you" narration (the viewer is the hero), deadpan short
  sentences, tiny relatable moments, slow burn (no big confession until the end), and at least
  two running gags that the final part calls back. Details in `docs/nightly-episode.md`.
- **Gold standard (owner's pick): 003 Glow** (`episodes/003-glow/`). Read its `script.md` and `episode.mjs`
  before writing any new story. Why it works: real, intimate and relatable (a crush, an oblivious guy);
  one simple magic rule that drives every scene; tiny real moments (deleted texts, a hot can of soup, his jacket);
  three running gags paid off at the end (watts, the care kit, covering her face); a twist the viewer sees
  before she does (he glows too); new places each part (train, convenience store, rooftop, bedroom).
- **Pacing reference (owner's pick): 004 The Rainstorm** (2 parts): "perfect pacing" (could be a bit longer).
  Holds of 1-2 s, never long silences; her thoughts as a soft narrator (italic captions) so feelings are always
  clear; short action tags (`label`) so viewers always know what's happening; real rain loud at the start,
  ducked under dialogue; music from the first second. Fewer, fuller parts beat many thin ones.
- **Show, don't just tell (owner's rule):** whatever the narrator says happens on screen. Use props in
  hands (`item`), acting moves (`act`: hop, shake, nod, lunge), walks (`move`), outfit swaps (`hide`/`show`
  with a cast variant that has `as: '<speaker>'`), fx (glow, notes) and overlays (phone, book). If an action
  or object can't be shown, rewrite the line.
- **Every action needs a sound and a clear visible action (owner's rule, from rejected 005 Redo):** a sneeze,
  spill, slam or bump must have its own sound effect AND a big readable movement on screen, or it doesn't
  happen. Fast montages of many attempts confuse viewers; show fewer moments, each one clearly.
- **Vary the places:** don't reuse the same sets story after story. Sets: classroom, riverside, busstop,
  train, konbini, rooftop, bedroom (build new ones when a story needs them).
- **Part 1 is always intriguing (owner's rule):** hook in the first line, cold open at the strangest
  moment, a mystery by second 10, a surprise every 10-15 s, and the strongest cliffhanger.
- **Pacing:** no dead air. Voice clips are auto-tightened (`tools/tighten.py`); keep holds short.
- **Watermark (owner's rule):** one small, static, semi-transparent `@ShortyRom` in the top-right
  corner of the scene panel only (handle = `ep.handle` or `@ShortyRom`). Not over the paper frame,
  not tiled, not moving, not on the counter or end card. Keep it subtle.
- **Music:** Kevin MacLeod tracks in `music/kevin-macleod/` (CC BY 4.0). Every post's
  description must carry the credit lines from `out/partN-credits.txt`.

## Daily workflow
- **The nightly run is OFF (owner, Nov 30).** Don't re-enable `trig_0185hB16mEjzJkvh8BcCRzNP` unless the owner asks.
- A nightly scheduled session follows `docs/nightly-episode.md`: next premise from
  `stories/backlog.md` -> script + spec -> `bash scripts/make-episode.sh episodes/<id>` ->
  review -> post files -> upload to YouTube -> send the MP4s and the post kit to the owner.
- **YouTube is uploaded automatically** by the nightly run (owner's instruction): Part 1 public
  right away, each later part scheduled +3 h after the previous, linking Part 1 (`tools/youtube_upload.py`).
- **"Schedule" means here in Claude, never YouTube (owner's rule, Nov 30).** When the owner says "schedule" or "okay"
  to a time, set a reminder in this session (send_later) that sends the MP4s and captions. Only upload to YouTube when
  the owner explicitly says "upload to YT"; a yes to a suggested YouTube time is not enough.
- **TikTok is posted by the owner by hand.** Never post to TikTok. The nightly run sends
  `out/post-kit.md` with TikTok descriptions and the YouTube titles, descriptions and links.
- Schedule: the nightly run starts 3:43 AM Asia/Manila (scheduled task "Nightly love story",
  `trig_0185hB16mEjzJkvh8BcCRzNP`, fresh session each night), so videos are ready by 6:00 AM.

## Credentials (never ask for secrets in chat)

Cloud environment **ShortLoveStories**:
- `oauth2.googleapis.com` network secret: YouTube OAuth client ID and secret,
  injected by the proxy as Basic auth.
- `YT_REFRESH_TOKEN` environment variable for the love-story channel.
- Verify with `bash scripts/check-youtube.sh`. Channel: **ShortyRom**.
- TikTok: app registration in progress (Login Kit plus Content Posting API with
  Direct Post). Until TikTok's audit passes, posts can only be private or sent
  to the inbox as drafts.

## Roadmap

1. Style guide and character kit
2. One episode made end to end
3. Daily story and video generation
4. Auto-posting, with a human approval step

## Design files

- `design/character-styles.html`: the first 10 style explorations
- `design/outlined-styles.html`: styles 11 to 20, in the reference family
- `design/mochi-cast-sheet.html`: Mochi style expression sheet
- `design/style-lab-25d.html`: the live 2.5D lab and the locked style
