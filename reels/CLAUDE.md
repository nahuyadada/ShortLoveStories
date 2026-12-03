# Love Story Reels (channel 2) · "Open Until 10:15"

Everything under `reels/` is the **Love Story Reels** channel. It shares the engine (`engine/`), tools (`tools/`),
music and sound effects with ShortyRom, but its own rules below **replace** the ShortyRom story rules in the root
`CLAUDE.md` (magic twist, "you" narration, 1:00-2:00 parts, `@ShortyRom` watermark, nightly cloud run, YouTube
auto-upload). The look (Soft Chibi in the outlined toon world), the approved voices and the music credits still apply.

## What this channel is

- **100% grounded romance.** No magic, no fantasy, no coincidences that feel written. Real tiredness, grief, loneliness,
  pride and timing. Every episode must make viewers **blush/envy** (quiet devotion, hyper-specific acts of care,
  exclusivity) and **cry** (earned, set-up beats; Dual-POV reveals).
- **One serialized story.** Same world, same recurring cast, locked looks and voices, evolving relationships, tracked
  callbacks. Season 1 = slow burn (no confession before Ep 10, no kiss). Later seasons continue after they get together.
- **Format.** Each episode is one ~10-minute 16:9 YouTube master (540-660 s) built from 6-7 interlocking segments of
  ~85-100 s. Each segment is also a standalone 9:16 Short/Reel (65-110 s) with its own cold-open hook (`reelHook`,
  9:16 only) and cliffhanger (`cliffhangerSting`, 9:16 only). Same script, audio and scenes for both.
- **Runs 100% locally on the owner's PC.** No cloud session, scheduled task or auto-upload for this channel.

## Story bible = story-skills (authoritative)

`reels/story/` is a story-skills project (skills in `.claude/skills/`, CLI bundled at
`.claude/skills/story-maintenance/scripts/story.js`; run it from `reels/story`):
- `story.md`: series bible, tone rules, emotional pacing guide, running gags, Season 1 arc.
- `characters/`: Ren, Hana, Mina, Kenji, Mr. Sato (+ off-screen Grandma Fumi, Michiko Sato, Yoko).
- `worldbuilding/`: locations (`cafe-interior`, `rainy-street`, `train-station`, `hana-apartment`) and props (the open sign, the note, the umbrellas).
- `plot/season-1.md` + `plot/arcs/`: the 10-episode roadmap. `continuity/promises/`: every planted detail and its payoff episode. `continuity/questions/`: open mysteries.
- `chapters/chapter-NN.md`: the episode script (`**NAME:** line`). The episode's `episode.mjs` must say exactly the same lines
  (`node tools/check-script-sync.mjs reels/episodes/<id>`; make-reels runs it).

Never edit `_index.md` registries by hand; after any story change run, in `reels/story`:
`node ../../.claude/skills/story-maintenance/scripts/story.js reindex .`, then `wordcount . --write`, then `check .`.

## Bridge to HyperFrames

- `reels/series/cast.mjs`: the locked cast (looks, outfit variants with `as`), voices (approved Kokoro bases + locked VoxCPM2 seed per character), caption names/colours, inner-voice speakers (`narrator` = Hana's thoughts, `renthought` = Ren's, Dual-POV only), channel handle. Episodes spread it in (`...series`) and must never redefine anyone; the builder refuses a cast or voice that differs.
- `reels/series/voices/<kokoro>.wav`: the locked ~9 s reference clips (committed). Never regenerate them casually; it changes every voice.
- `reels/series/locations.mjs`: location id -> engine set + lighting preset (`warm_10pm`, `rainy_night`, `late_afternoon`, `flashback`) + standard marks (where people stand/sit). New locations: build a set in `engine/stage.js`, add it here and in `reels/story/worldbuilding/locations/`.

## Writing an episode (`reels/episodes/NNN-<slug>/episode.mjs`)

1. Read `reels/story/story.md`, the chapter outline, the character files and the open promises (`story list promises --where status=planted`, or read `continuity/promises/`). Pay off what the roadmap says pays off.
2. Write the script in `reels/story/chapters/chapter-NN.md` (`status: draft`), then stage it in `episode.mjs` with `format: 'reels'`, `scenes` (each with `location`, `actors` placed on marks, `beats`) and `segments` (`id`, `title`, `startBeat`/`endBeat` on scene boundaries, `reelHook` for parts 2-N, `cliffhangerSting`). Reference: `reels/episodes/001-open-until-1015/episode.mjs`.
3. **Hooks (owner's rule, Dec 3: "Part 1 has no interesting hooks"):** never open on atmosphere. Every episode
   opens with `coldOpen` (16:9 master and 9:16 Part 1), and every other part opens with its own `reelHook`, built the same way:
   flash-forward to the most dramatic/intriguing moment first (`beats: [{ flash: 'scene:beat' }, ...]`, the peak
   lines themselves, 3-10 s), a big "What if…?" / curiosity `title` on screen, optionally one new voiced line
   (`{ say, text, at }`), then a `rewind` card ("18 MINUTES EARLIER") and the story plays out to show how they got there.
   The viewer must think "wait, how did it get to THAT?" in the first 2 seconds.
4. Rules that carry over: show, don't just tell (props in hands, `act`, `move`, overlays, `label` action tags); holds of 1-2 s; Hana's thoughts as italic narrator captions; Ren speaks in four words or fewer when he can; a surprise every 10-15 s; every segment opens on a hook and ends on a cliffhanger or punchline.
5. **Framing (9:16 safe):** keep acting in actor shots (`close:<id>`, `two`, `two:a,b`) and the set shots. The stage reframes every shot for the 9:16 panel automatically (group shots widen to fit; `wide` becomes a full-body group shot), so never block important action far off to the side of a two-shot.
6. Make it: `node tools/make-reels.mjs reels/episodes/NNN-<slug> --all` (or `bash scripts/make-episode.sh ... --all`). Review frames of the master and every part; fix and rerun with `--skip-voices` for visual-only changes.
7. **Post-episode continuity sync** (before the next episode): chapter `status: final`; promises planted -> `status: planted`, paid off -> `status: paid-off`; update `continuity/state.md` (`current-chapter`, relationship state, who knows what); answer questions that were resolved; reindex, wordcount, check.

## Voices (approved Kokoro bases only)

Ren `am_fenrir` · Hana + her thoughts `af_heart` · Mina `af_bella` · Kenji `am_liam` · Mr. Sato `am_adam` (pitch -1.5) ·
walk-on customer `af_nova`. Never use any other voice, or XTTS-v2, F5-TTS or Fish Speech.

## Posting

The owner posts by hand. Each render writes a credits file next to the MP4 (`epNNN-...-credits.txt`): its lines go into
every post's description (Kevin MacLeod CC BY 4.0; the rain recording CC BY 4.0). Watermark: `ep.channel.handle`
(set in `reels/series/cast.mjs`), small and static in the top-right of the scene.
