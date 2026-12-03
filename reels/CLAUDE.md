# Love Story Reels (channel 2) · "Room 402 & 403"

Everything under `reels/` is the **Love Story Reels** channel. It shares the engine (`engine/`), tools (`tools/`),
music and sound effects with ShortyRom, but its own rules below **replace** the ShortyRom story rules in the root
`CLAUDE.md` (magic twist, "you" narration, 1:00-2:00 parts, `@ShortyRom` watermark, nightly cloud run, YouTube
auto-upload). The look (Soft Chibi in the outlined toon world), the approved voices and the music credits still apply.

## What this channel is

- **100% grounded college dorm romance.** No magic, no fantasy. Real stakes: scholarship money, night shifts,
  exams, homesickness, loneliness. Every episode must make viewers **blush/envy** (quiet acts of service,
  remembered details, midnight dorm intimacy) and **cry** (earned, set-up beats).
- **Two on-screen characters in Season 1: Ethan (402) and Maya (403).** Everyone else is off-screen only
  (texts on a phone overlay, calls, mentions). Side characters may appear on screen from Season 2.
- **Hidden-reciprocation POV.** Ethan narrates (`narrator` = his thoughts, italic captions); viewers always know he
  likes her. Maya's feelings stay ambiguous; she leaves **silent crumbs** (no narration, music only, at most one
  POV break per episode), e.g. the mug of blue pens she "forgot" to return.
- **Format.** Each episode is one ~10-minute 16:9 YouTube master (540-660 s) built from **6 segments** of
  ~95-105 s. Each segment is also a standalone 9:16 Short/Reel (65-110 s) with its own What-if hook (9:16 only)
  and cliffhanger sting (9:16 only). Same script, audio and scenes for both.
- **Runs 100% locally on the owner's PC.** No cloud session, scheduled task or auto-upload for this channel.

## Story bible = story-skills (authoritative)

`reels/story/` is a story-skills project (skills in `.claude/skills/`, CLI bundled at
`.claude/skills/story-maintenance/scripts/story.js`; run it from `reels/story`):
- `story.md`: series bible, the owner's rules (2 leads, hidden-reciprocation POV, What-if hooks), pacing guide, running gags.
- `characters/`: Ethan and Maya (+ off-screen Dana the RA, Maya's mom).
- `worldbuilding/`: locations (`lecture-hall`, `hallway-floor4`, `room-402`, `room-403`, `room-211`, `laundry-room`, `campus-library`, `dorm-rooftop`, `rainy-quad`) and props (blue pens, lemon candy, the zip-up jacket, sticky notes, the pen mug).
- `plot/season-1.md` + `plot/arcs/`: the 8-episode roadmap. `continuity/promises/`: every planted detail and its payoff episode. `continuity/questions/`: open mysteries.
- `chapters/chapter-NN.md`: the episode script (`**NAME:** line`). The episode's `episode.mjs` must say exactly the same lines
  (`node tools/check-script-sync.mjs reels/episodes/<id>`; make-reels runs it).

Never edit `_index.md` registries by hand; after any story change run, in `reels/story`:
`node ../../.claude/skills/story-maintenance/scripts/story.js reindex .`, then `wordcount . --write`, then `check .`.

## Bridge to HyperFrames

- `reels/series/cast.mjs`: the locked cast (looks, outfit variants with `as`), voices (approved Kokoro bases + locked VoxCPM2 seed per character), caption names/colours, inner-voice speaker (`narrator` = Ethan's thoughts), channel handle. Episodes spread it in (`...series`) and must never redefine anyone; the builder refuses a cast or voice that differs.
- `reels/series/voices/<kokoro>.wav`: the locked ~9 s reference clips (committed). Never regenerate them casually; it changes every voice.
- `reels/series/locations.mjs`: location id -> engine set + lighting preset (`dorm_night`, `fluorescent`, `morning`, `lecture_day`, `rainy_night`, `flashback`) + standard marks (where people stand/sit). New locations: build a set in `engine/stage.js`, add it here and in `reels/story/worldbuilding/locations/`.

## Writing an episode (`reels/episodes/NNN-<slug>/episode.mjs`)

1. Read `reels/story/story.md`, the chapter outline, the character files and the open promises (`story list promises --where status=planted`, or read `continuity/promises/`). Pay off what the roadmap says pays off.
2. Write the script in `reels/story/chapters/chapter-NN.md` (`status: draft`), then stage it in `episode.mjs` with `format: 'reels'`, `scenes` (each with `location`, `actors` placed on marks, `beats`) and `segments` (`id`, `title`, `startBeat`/`endBeat` on scene boundaries, `reelHook` for parts 2-N, `cliffhangerSting`). Reference: `reels/episodes/001-room-402-403/episode.mjs`.
3. **Hooks (owner's rule): every episode and every 9:16 part opens with a spoken "What if…?" hook.** The narrator SAYS
   the question (voiced like any line) and the scene ACTS IT OUT underneath: 2-4 quick cuts, faces, moves, doors, sfx,
   while the question lights up word by word as a big caption. Never a silent title card over a frozen shot, never a slow
   intro. Spec: `coldOpen: { whatif, at: 'scene:beat', shot, face, then: [ { frac, shot, cut, face, move, act, door, show, sfx } ] }`
   for the master and Part 1; the same as `reelHook` for every other part (`frac` = when the cue starts, 0-1 of the line).
   Every part's hook is a What-if question in the viewer's "you" (the owner rejected flash-forward montages with rewind cards).
4. Rules that carry over: show, don't just tell (props in hands, `act`, `move`, overlays, `label` action tags); holds of 1-2 s; Ethan's thoughts as italic narrator captions (deadpan, short); Ethan speaks in few words, Maya fast and warm; a surprise every 10-15 s; every segment opens on a hook and ends on a cliffhanger or punchline.
5. **Framing (9:16 safe):** keep acting in actor shots (`close:<id>`, `two`, `two:a,b`) and the set shots. The stage reframes every shot for the 9:16 panel automatically (group shots widen to fit; `wide` becomes a full-body group shot), so never block important action far off to the side of a two-shot.
6. Make it: `node tools/make-reels.mjs reels/episodes/NNN-<slug> --all` (or `bash scripts/make-episode.sh ... --all`). Review frames of the master and every part; fix and rerun with `--skip-voices` for visual-only changes.
7. **Post-episode continuity sync** (before the next episode): chapter `status: final`; promises planted -> `status: planted`, paid off -> `status: paid-off`; update `continuity/state.md` (`current-chapter`, relationship state, who knows what); answer questions that were resolved; reindex, wordcount, check.

## Voices (approved Kokoro bases only)

Ethan + his thoughts `am_liam` (seed 111) · Maya `af_heart` (seed 222). Never use any other voice, or XTTS-v2,
F5-TTS or Fish Speech.

## Posting

The owner posts by hand. Each render writes a credits file next to the MP4 (`epNNN-...-credits.txt`): its lines go into
every post's description (Kevin MacLeod CC BY 4.0; the rain recording CC BY 4.0). Watermark: `ep.channel.handle`
(set in `reels/series/cast.mjs`), small and static in the top-right of the scene.
