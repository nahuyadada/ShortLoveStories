# ShortLoveStories

Daily animated "what if" love stories for TikTok and YouTube Shorts. Each video is
cut at its most gripping moment (roughly the midpoint) so viewers visit the
profile for the next part.

## Decisions so far

- **Stories:** trope-based originals. Take the moments people love from popular
  romances (enemies to lovers, fake dating, one bed, childhood promise, the
  airport run) and write new stories around them. Never adapt copyrighted plots,
  characters or dialogue.
- **Cast:** every story has a new couple. Build characters from a shared
  mix-and-match kit; the style stays fixed.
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
- **Platforms:** YouTube and TikTok only.
- **Length:** every part is at least 65 s of real story (TikTok Creator Rewards only pays on
  videos over 1 minute). The builder pads short parts and warns; treat that warning as a bug.
- **Pacing:** no dead air. Voice clips are auto-tightened (`tools/tighten.py`); keep holds short.
- **Music:** Kevin MacLeod tracks in `music/kevin-macleod/` (CC BY 4.0). Every post's
  description must carry the credit lines from `out/partN-credits.txt`.

## Daily workflow
- A nightly scheduled session follows `docs/nightly-episode.md`: next premise from
  `stories/backlog.md` -> script + spec -> `bash scripts/make-episode.sh episodes/<id>` ->
  review -> post files -> send the MP4s and TikTok text to the owner -> wait.
- TikTok is posted by the owner by hand (descriptions in `out/tiktok.txt`).
- **"post"** from the owner means: upload the newest episode that has no `out/part1-youtube.json`
  to YouTube with `tools/youtube_upload.py`. Part 1 goes up now, and Part 2 is scheduled with
  `publishAt` (default +3 h).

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
