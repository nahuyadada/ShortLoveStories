---
name: love-story-video
description: Use when the owner asks to make, write, build or render a new ShortyRom "What if" love story video (or a new episode, part, series pilot), gives a story idea or premise for the channel, or wants an existing episode changed and re-rendered (new hook, music, look, voices, cut, captions). Covers the long-form format from the owner's Nov 30 reference videos (4-5 min parts, narration-led, speech bubbles) and the older 1:00-1:30 parts.
---

# Make a ShortyRom love story video

## Overview

One spec file (`episodes/<NNN-slug>/episode.mjs`) drives everything: cast, voices, scenes, beats, music.
`bash scripts/make-episode.sh episodes/<id>` records voices, checks them with Whisper, builds, renders
`out/story.mp4` and cuts it into `out/partN.mp4`. The owner reviews; you never post anywhere without
being told. Model spec for the current format: `episodes/007-fake-tutor/episode.mjs`.

## The owner's standing rules (check every time)

| Rule | What it means in practice |
|---|---|
| **No YouTube unless "upload to YT"** | A yes to a suggested YouTube time is NOT permission. Never upload on your own. |
| **"Schedule" = here in Claude** | `send_later` reminders that send the MP4s + captions. Never a YouTube schedule. |
| **Never post to TikTok** | The owner posts by hand. You give captions. |
| **Original stories only** | Tropes yes; never a film's, anime's or reference video's plot, characters or lines. If the owner names one, say so in one line and offer an original with the same feel. |
| **Approved voices only** | male `am_adam` `am_fenrir` `am_liam`; female `af_bella` `af_heart` `af_nova` `bf_emma`; `af_nicole` only if needed. Narrator = `am_liam` (the first video's narrator); "you" speaks in the narrator's voice. |
| **Vocal effects are narrated** | Laughs, gasps, sneezes, snores: "She laughs. Very quietly." No sound clip. Knocks, doors, steps keep real sounds. |
| **Show, don't tell** | Whatever the narrator says happens on screen (`item`, `act`, `move`, `overlay`, `pop`, `label`). |
| **Terse replies** | The owner wants short answers. |

## Ask first (only what the owner hasn't said)

Use AskUserQuestion, max 4 questions: part length (4-5 min long format, or 1:00-1:30), dialogue display
(`captions: 'both'` = bubbles + narrator subtitles), magic or not, the girl's look (old Soft Chibi with
`pretty: true`). Show a cast sheet before rendering: `node tools/cast_sheet.mjs episodes/<id>`
(writes `out/cast.png`; send it with SendUserFile and wait for comments on looks).

## The long format (owner's pick, Nov 30)

Written like the owner's reference videos:
- **Narration carries it:** about 80% narrator lines, short deadpan present-tense "you" sentences,
  characters quoted inside narration ("She says you have rice on your face."). Characters get only the key lines.
- **Cold open at the crisis**, then "Thirteen days ago…". Part 1 ends back at the crisis on the strongest line (`cliff: true`).
- **Chapters:** `title: 'DAY 3 · LIKE I\'M FIVE'` on the first beat of each day (`day()` helper in 007).
- **Running gags:** a rules list that changes (`pages` overlay), a counter (`counter: { label, text }` per scene),
  a character who never speaks until the last joke, a catchphrase called back at the end.
- **End:** loop to the first line + a comment question.

Spec keys for this format: `captions: 'both'`, `gaps: { pre: 0.02, post: 0.1, narrator: 0.12 }`,
`partLength: [180, 320]`, `nextCard: false`, `hooks: { story: '<first line>' }`, `post: { hooks: {1,2}, tags }`.

## Spec cheat sheet

- **Cast kits:** body `tall`/`kid`; hair `long`/`messy`/`buzz`; `hairColor`, `outfit`, `tie`, `skirt`, `glasses`, `clip`;
  pretty girl: `pretty: true, eyeColor, bow`. Lily (006) and Hina (007) are the approved looks.
- **Faces:** neutral happy hopeful grin excited deadpan shocked stunned cold lookaway crushed smug pouty determined
  proud nervous sparkly suspicious sad cry smitten tearyhappy tender soft laugh; `fixed` (normal, never blinks),
  `stare` (crazy eyes, only at the reveal).
- **Poses:** down wave up hold cover eyes chin reach reachR. **Acts:** hop shake nod lunge.
- **Items:** coffee charm diary note cake test phone can bread umbrella patch cards.
- **Shots:** `wide`, `two`, `two:a,b`, `close:x`, `ecu:x`, `low:x`, `high:x`, `feet:x`, set shots; `dutch: ±6`; `cut: true`.
- **Sets:** study (rich house), hallway (doors 4B/4C, rooms behind), shrine, cafe, konbini, classroom, bedroom,
  train, rooftop, riverside, park, livingroom. Vary them; build a new set in `engine/stage.js` when needed.
- **Overlays:** `pages: { key: { title, lines, sign, color } }` then `overlay: 'key'`; `pop`, `label`, `inset`.
- **Music:** `music.story` ranges `{ file, from: sceneId, to: sceneId }` from `music/kevin-macleod/` (credited).
  Owner disliked Carefree; send 20 s samples when unsure.

## Render and review

1. `setsid bash -c 'bash scripts/make-episode.sh episodes/<id> > <scratchpad>/run.log 2>&1; echo EXIT $? >> <scratchpad>/run.log' &`
   then wait with a background `until grep -q ^EXIT …` loop. ~8 min of video ≈ 30 min voices + 45 min render.
2. Check the cut: Part 1 must end on the `cliff` beat. The cutter only picks it inside `partLength`; a leftover
   shorter than the minimum merges into the last part. Estimate before rendering: words ÷ 3.4 = seconds.
3. Contact sheet: `ffmpeg -ss <t> -i out/story.mp4 -frames:v 1 …` every ~12 s, tile, Read it. Look for faces hidden
   by props, cut-off close-ups, bubbles in the wrong place.
4. `node tools/post_kit.mjs episodes/<id>` writes credits, post JSON, `tiktok.txt`, `post-kit.md`.
5. Commit and push (never `out/story.mp4`, it can pass 100 MB; it's gitignored). Send `part*.mp4` + `tiktok.txt`.

## Common mistakes

| Mistake | Fix |
|---|---|
| Editing lines after voices exist shifts beat indices, so clips play on the wrong beats | After editing, run `node tools/rekey_voices.mjs episodes/<id>`, then re-run make-episode; only new or changed lines record. |
| `pkill chrome` / `pkill hyperframes` kills a NEW render too | Kill by PID of the old run only. |
| Two runs writing the same log file | Use a new log name per run. |
| Café/desk props hide faces in `ecu` | Use `close:` there, or move props (`props: { cup: { s: 'up', x: 1.15 } }`). |
| Crazy eyes too early | `fixed` until the reveal, `stare` after. |
| Calling the cliff "done" without checking `cuts.json` | Read `cuts.json`; Part 1 end must equal the cliff beat end. |
