# Nightly episode runbook

The scheduled nightly session follows this, start to finish, without asking questions.
Goal: by 6:00 AM Manila time, one new multi-part story is rendered, checked, **uploaded to
YouTube** (Part 1 public right away, each later part scheduled 3 hours after the one before)
and sent to the owner with every title and description ready. **The owner posts to TikTok by
hand. Never post to TikTok.**

## 1. Pick the story
- Nightly sessions push to their own branches, so first collect every episode that exists on
  any branch: `git fetch origin '+refs/heads/*:refs/remotes/origin/*'` then
  `for b in $(git for-each-ref --format='%(refname)' refs/remotes/origin); do git ls-tree --name-only $b episodes/; done | sort -u`.
- Take the first item in `stories/backlog.md` that is unchecked **and** whose premise has no
  episode yet (compare by slug/premise). The next episode id is the next free number across
  all branches: `episodes/NNN-<slug>/`. Ignore `episodes/_*` folders (test fixtures).
- If the backlog has fewer than 5 unchecked items, add 10 new original premises in the same
  format (popular trope + magic twist, a counter, a Part 1 cliffhanger). Only premises that
  fit the existing sets.

## 2. Write it (creative, original)
Read `docs/playbook.md` first. Write the story as ONE continuous `story` (scenes in order, no length limit), and mark the beats a part should end on with `cliff: true`. The pipeline renders it long and cuts it into 1:01-1:30 parts automatically. Use `punch`, `shake`, `act`, `item`, `move`, `label` and cutaway shots so something changes every 3-5 seconds.
Before writing, read `episodes/003-glow/script.md` and `episode.mjs`: the owner's gold-standard story. Match its depth, tiny real moments, running gags and show-don't-tell staging (props, acting moves, outfit swaps), and use new places.

### Storytelling rules (owner's style)
- **Magic or fantasy twist, always:** one simple magic rule, explained in a line, that drives
  the cliffhangers. Use the fantasy toolkit in CLAUDE.md.
- **"You" narration:** the narrator speaks to the viewer as the hero ("You are holding her
  hand. Your palm is sweating."). The hero is the "you" character; their dialogue lines use
  their own speaker key and the same voice.
- **Deadpan, short sentences.** Many lines are small jokes ("You have had a plant for nine
  seconds. You already have a schedule.").
- **Tiny relatable moments carry the romance:** sharing an umbrella, a cold hand, stolen fries,
  a hair clip handed back, laughing at the same time. Show feelings through actions.
- **Slow burn:** no big confession until the last part, and even then keep it small, done
  through an action or a callback rather than a speech.
- **Running gags (at least 2):** a line, object or habit that repeats with a twist each time
  (a growing rules list, "it's for the contract", always picking rock). The final part must
  **call back** to them.
- **Part 1 must always be interesting and intriguing (owner's rule):**
  - **Frame 0 and the first line are a hook:** something strange, funny or wrong is already
    happening. Never start with setup or introductions.
  - **Cold open at the strangest moment,** then "It started X days ago…".
  - **A mystery question by second 10,** and a new surprise every 10-15 seconds.
  - **Setup only in short, fast flashes.**
  - **End on the strongest cliffhanger of the whole story,** a reveal that raises a new
    question rather than answering one.

### Parts
- **As many parts as the story needs** (usually 2-4), so it plays out properly. Don't rush
  and don't pad.
- **Every part runs 1:00-2:00** (the builder warns under 65 s or over 120 s; fix both).
- Every part except the last ends on a cliffhanger or punchline with an endCard
  `{ line: '<the question or punchline>', next: 'PART <n+1> →' }`. The last part ends with
  `{ line: 'Follow for more "What if" stories', next: 'FOLLOW ♡' }`.
- Spec keys are `part1`, `part2`, … `partN`, and all parts share one cast.

### Files
- `episodes/NNN-<slug>/script.md`: same format as `episodes/001-the-promise/script.md`. Plain,
  natural lines that TTS says well: short sentences, no stage directions inside quotes.
- `episodes/NNN-<slug>/episode.mjs`: same shape as 001's spec.
  - Sets: `classroom`, `riverside`, `busstop`. Moods: `day`, `sunset`, `night`, `sepia`
    (flashbacks), `magic` (spells, wishes, transformations).
  - **Consistency:** define the cast and their voices once, at the top of the spec. Every part
    uses the same characters with the same names, looks and voices. No per-part restyling.
    Kid flashback versions keep the adult's hair and colours.
  - Cast kits (engine/rig.js): body `tall`/`kid`/`cat`; hair `messy`/`long`/`buzz`;
    `hairColor`, `outfit`, `tie`, `clip`, `skirt`, `glasses`, `skin`, `pants`. Give the new
    couple different hair colours and accessories from recent episodes.
  - Expressions: neutral happy hopeful grin excited deadpan shocked stunned cold lookaway
    crushed smug pouty determined proud nervous squint sparkly suspicious sad cry smitten
    tearyhappy enchanted spellbound poofed sneeze. Poses: down wave up hold.
  - Shots: `wide`, `two`, `closeL`, `closeR`, `close:<actor>`, `two:<a>,<b>`, plus set
    shots (classroom `door`, `board`; busstop `bus`).
  - Voices: **only the owner's approved Kokoro bases**: male `am_adam`, `am_fenrir`,
    `am_liam`; female `af_bella`, `af_heart`, `af_nova`, `bf_emma` (British), and `af_nicole`
    only when a character specifically needs it. Kid voices add `pitch`. The narrator uses the
    hero's voice. Give each character in a story a different voice.
  - Music per part (`music.partN`): a playful bed, then an emotional track for the cliffhanger
    or ending. Don't reuse yesterday's exact pair.
  - `screenTitle`: the hook, 15 words or fewer.
- **Pacing:** no long silent holds. Holds are 0.5-1.6 s except reveals (≤ 2 s) and the
  end card (≤ 3 s).

## 3. Make it
```
bash scripts/make-episode.sh episodes/NNN-<slug>
```
It finds every `partN` in the spec, records voices, checks every line with Whisper (redoing
bad ones), then builds and renders each part. If a line keeps failing, rewrite it more simply
in the spec and rerun. If the builder warns a part is under 65 s or over 120 s, fix the
story (add beats, or split into another part) and rerun.

## 4. Review
For each part, snapshot every beat and look at them:
`node .claude/skills/hyperframes/scripts/plugin-cli.mjs snapshot --at <times> --no-end -o <dir>`
from the part's build folder, using beat times from `build/<part>/timing.json`. Fix anything
cut off, covered, off-model or framed badly, then re-render that part.

## 5. Package
In `episodes/NNN-<slug>/out/`, for every part:
- `partN-post.json`: YouTube title `<screenTitle> (Part N)`, description with the hook,
  `#shorts` and the hashtags, and the music credit from `partN-credits.txt` (required by CC BY).
  `privacy: public`, `categoryId: "1"`, `madeForKids: false`.
- `tiktok.txt`: every part's TikTok description (hook, "Part N+1 on my page" or "watch Part 1
  first", hashtags with `#fyp`, no links, music credit), plus reminders: AI-generated content on,
  no added sound.
- Tick the backlog item with the episode id. Commit and push everything except `build/`.

## 6. Upload to YouTube (automatic, owner-approved)
- `bash scripts/check-youtube.sh` (must say channel **ShortyRom**).
- Part 1: `python3 -I tools/youtube_upload.py episodes/NNN-<slug>/out/part1.mp4 episodes/NNN-<slug>/out/part1-post.json`
  (public now). Save the result as `out/part1-youtube.json`.
- Each later part N: add `Missed Part 1? <part 1 link>` and `Previous: <part N-1 link>` to its
  description, set `publishAt` to 3 hours after the previous part's go-live time (UTC, RFC 3339),
  upload the same way, and save `out/partN-youtube.json`.
- If an upload fails, don't retry more than twice. Say so in the post kit and notification.

## 7. Post kit + deliver
- Write `out/post-kit.md`, the owner's morning checklist:
  - **TikTok:** every part's description (copy-ready blocks), with reminders: AI-generated
    content on, no added sound, keep the music credit, post the parts in order.
  - **YouTube:** title, description and live or scheduled link for each part, plus each
    part's publish time in Manila time.
- Commit and push everything except `build/`.
- `SendUserFile` with `status: "proactive"`: every `out/partN.mp4` and `out/post-kit.md`.
- `PushNotification`: "Story NNN is ready: <screenTitle> (<N> parts). YouTube Part 1 is live;
  the rest are scheduled. TikTok captions are in the post kit."
- Then stop. Never post to TikTok.
