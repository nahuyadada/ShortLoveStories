# Nightly episode runbook

The scheduled nightly session follows this, start to finish, without asking questions.
Goal: by 6:00 AM Manila time, one new two-part story is rendered, checked, **uploaded to
YouTube** (Part 1 public right away, Part 2 scheduled 3 hours later) and sent to the owner
with every title and description ready. **The owner posts to TikTok by hand. Never post to
TikTok.**

## 1. Pick the story
- Nightly sessions push to their own branches, so first collect every episode that exists on
  any branch: `git fetch origin '+refs/heads/*:refs/remotes/origin/*'` then
  `for b in $(git for-each-ref --format='%(refname)' refs/remotes/origin); do git ls-tree --name-only $b episodes/; done | sort -u`.
- Take the first item in `stories/backlog.md` that is unchecked **and** whose premise has no
  episode yet (compare by slug/premise). The next episode id is the next free number across
  all branches: `episodes/NNN-<slug>/`.
- If the backlog has fewer than 5 unchecked items, add 10 new original premises in the same
  format (popular trope, new story, a counter, a Part 1 cliffhanger). Only premises that fit
  the existing sets.

## 2. Write it (creative, original)
- **Every story has a magic or fantasy twist** (owner's rule): one simple magic rule, explained
  in a line, that drives the cliffhanger. Use the fantasy toolkit listed in CLAUDE.md (`magic`
  mood, sparkles and poof effects, red string, cat versions, contract close-ups,
  `hide`/`show` beats). New backlog premises must have a twist too.
- Ignore `episodes/_*` folders (test fixtures) when numbering or checking used premises.
- `episodes/NNN-<slug>/script.md`: same format as `episodes/001-the-promise/script.md`.
  Narrator is the lead speaking as "I". A side character for comedy. Plain, natural
  lines that TTS says well: short sentences, no stage directions inside quotes.
- `episodes/NNN-<slug>/episode.mjs`: same shape as 001's spec.
  - Sets: `classroom`, `riverside`, `busstop`. Moods: `day`, `sunset`, `night`, `sepia`
    (flashbacks), `magic` (spells, wishes, transformations).
  - **Consistency:** define the cast and their voices once, at the top of the spec. Part 1
    and Part 2 must use the same characters with the same names, looks and voices. No
    per-part restyling. Kid flashback versions keep the adult's hair and colours.
  - Cast kits (engine/rig.js): body `tall`/`kid`; hair `messy`/`long`/`buzz`;
    `hairColor`, `outfit`, `tie`, `clip`, `skirt`, `glasses`, `skin`, `pants`. Give the new
    couple different hair colours and accessories from recent episodes.
  - Expressions: neutral happy hopeful grin excited deadpan shocked stunned cold lookaway
    crushed smug pouty determined proud nervous squint sparkly suspicious sad cry smitten
    tearyhappy enchanted spellbound poofed sneeze. Poses: down wave up hold.
  - Shots: `wide`, `two`, `closeL`, `closeR`, `close:<actor>`, `two:<a>,<b>`, plus set
    shots (classroom `door`, `board`; busstop `bus`).
  - Voices: pick Kokoro bases (male: am_liam, am_adam, am_michael, am_puck, am_eric;
    female: af_heart, af_bella, af_nicole, af_sarah). Kid voices add `pitch`.
  - Music: two tracks from `music/kevin-macleod/` (playful bed, then an emotional track
    for the cliffhanger/ending). Don't reuse yesterday's exact pair.
  - `screenTitle`: the hook, 15 words or fewer.
- **Length:** each part must be at least 65 s of real story (aim 70-95 s). If the
  builder warns it padded a part, add story beats and rebuild. Don't hand over padding.
- **Pacing:** no long silent holds. Holds are 0.5-1.6 s except reveals (≤ 2 s) and the
  end card (≤ 3 s).
- Part 1 ends on the cliffhanger with an endCard `{ line: '<the question>', next: 'PART 2 →' }`.
  Part 2 ends with `{ line: 'Follow for more "What if" stories', next: 'FOLLOW ♡' }`.

## 3. Make it
```
bash scripts/make-episode.sh episodes/NNN-<slug>
```
It records voices, checks every line with Whisper (redoing bad ones), builds both parts and
renders them. If a line keeps failing, rewrite it more simply in the spec and rerun.

## 4. Review
For each part, snapshot every beat and look at them:
`node .claude/skills/hyperframes/scripts/plugin-cli.mjs snapshot --at <times> --no-end -o <dir>`
from the part's build folder, using beat times from `build/<part>/timing.json`. Fix anything
cut off, covered, off-model or framed badly, then re-render that part.

## 5. Package
In `episodes/NNN-<slug>/out/`:
- `part1-post.json`, `part2-post.json`: YouTube title `<screenTitle> (Part N)`, description
  with the hook, `#shorts` and the hashtags, and the music credit from `partN-credits.txt`
  (required by CC BY). `privacy: public`, `categoryId: "1"`, `madeForKids: false`.
- `tiktok.txt`: both parts' TikTok descriptions (hook, "Part 2 on my page", hashtags with
  `#fyp`, no links, music credit), plus reminders: AI-generated content on, no added sound.
- Tick the backlog item with the episode id. Commit and push everything except `build/`.

## 6. Upload to YouTube (automatic, owner-approved)
- `bash scripts/check-youtube.sh` (must say channel **ShortyRom**).
- Part 1: `python3 -I tools/youtube_upload.py episodes/NNN-<slug>/out/part1.mp4 episodes/NNN-<slug>/out/part1-post.json`
  (public now). Save the result as `out/part1-youtube.json`.
- Part 2: add `Missed Part 1? <part 1 link>` to its description, set `publishAt` to 3 hours
  after now (UTC, RFC 3339), upload the same way, and save `out/part2-youtube.json`.
- If an upload fails, don't retry more than twice. Say so in the post kit and notification.

## 7. Post kit + deliver
- Write `out/post-kit.md`, the owner's morning checklist:
  - **TikTok:** Part 1 and Part 2 descriptions (copy-ready blocks), with reminders: AI-generated
    content on, no added sound, keep the music credit.
  - **YouTube:** title, description and live or scheduled link for each part, plus Part 2's
    publish time in Manila time.
- Commit and push everything except `build/`.
- `SendUserFile` with `status: "proactive"`: `out/part1.mp4`, `out/part2.mp4`, `out/post-kit.md`.
- `PushNotification`: "Story NNN is ready: <screenTitle>. YouTube Part 1 is live; Part 2 at
  <time>. TikTok captions are in the post kit."
- Then stop. Never post to TikTok.
