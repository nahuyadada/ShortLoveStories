# ShortyRom playbook: what makes a part go viral, and how we animate

Research notes (Nov 2026) turned into rules. Most published retention numbers come from tool vendors and
creator blogs, so treat any figure as a direction, not a law. The rules below are the parts that every
source agreed on, plus what the owner has approved on this channel (003 Glow, 004 The Rainstorm).

## 1. The first 3 seconds decide everything

- Viewers decide to stay or swipe in roughly 1.7-3 s. On Shorts a swipe in the first 2 s tells the
  algorithm the video missed.
- **Frame 1 must already be interesting.** Cold open at the strangest moment of the story (her face
  glowing in a dark train; "This is your 47th time asking her out"). Never start on an establishing shot.
- **Hook text on screen from frame 1** (the paper title area, `hooks`), plus the first spoken line is
  the hook. No intro, no logo, no recap.
- **Promise by 3-5 s, first payoff by 10-15 s:** say what the magic rule is, then show it working.

## 2. Keep the eye busy: a pattern interrupt every 3-5 s

- Something visibly changes every 3-5 s: a cut to a new shot, a punch-in, a face change, a prop,
  an action tag, a sound. Static frames are what get swiped.
- Use the tools in `episode.mjs`:
  - `cut: true` with a new `shot` (close, two-shot, wide, set cutaways like `window`, `candles`)
  - `punch: true` (fast push-in) on the line that matters; shocked faces get a small one automatically
  - `shake: true` on slams, thunder, power cuts, big reveals
  - `act` (hop, shake, nod, lunge), `move` (walk), `item` (props), `label` (action tags), overlays
- Interrupts must mean something (a reaction, a reveal). Random zooms read as noise.

## 3. Series structure (cliffhangers that bring people to the next part)

- Label every part ("PART N" pill) and point to the next one ("PART N+1 →").
- **Each part gives a payoff, then opens a new question.** Don't just stop; resolve something small and
  raise something bigger. The strongest cliffhanger goes at the end of Part 1.
- Middle parts raise the stakes or reveal new information. The second-to-last part gets the twist.
  The last part closes every loop and calls back the running gags.
- **Loop the ending:** the final line echoes the first one, so a rewatch feels natural.
- The number that matters is how many Part 1 viewers watch Part 2 (part-to-part carryover), not Part 1 views.

## 4. Long-form first, then cut (the owner's workflow)

1. Write the story as one continuous spec under `story` (scenes in order). No length limit.
2. Mark the best cut points with `cliff: true` on the beat a part should end on.
3. `bash scripts/make-episode.sh episodes/<id>` builds and renders `out/story.mp4`.
   `tools/cut_parts.py` then cuts it:
   - parts of 1:01-1:30, always at the end of a beat
   - it prefers `cliff` beats, then lines ending in ? ! or …
   - a leftover under 1:01 is merged into the last part
   - each part gets the PART pill and the next-part end card
4. Post `story.mp4` as a normal (long) YouTube video too if wanted.

## 5. Feelings must be readable (owner's notes)

- Her or his thoughts as a soft narrator (italic captions) whenever a feeling isn't obvious from the picture.
- Short action tags (`label`) so nobody is lost: POWER OUT, HE GRABS THE BLANKET.
- Holds of 1-2 s. A silence longer than 2 s needs something moving in it.
- Show, don't tell: whatever the narrator says happens on screen.

## 6. Sound

- Real ambience (CC-licensed, credited) loud at the start, ducked under dialogue (`ambience.duck`).
- Music from the first second; soft and slow under talking scenes. Kevin MacLeod, credited.
- A sound on every interrupt (sfx): clicks, rustles, thunder, card flicks.
- Shorts over 1 minute that carry a copyright claim are blocked, so only licensed or self-made audio.

## 7. Animation: making the puppets feel alive

Our characters are three-layer puppets: back hair, body, head (the head hangs from a neck pivot).
These are the classic animation principles, applied automatically by `engine/stage.js`:

| Principle | What the engine does |
|---|---|
| Secondary action / idle life | Breathing (slow body scale), head sway, random blinks every 3-4.5 s |
| Lip sync | Mouth shapes from the audio (`tools/visemes.py`): closed, small, open, wide open, ee, oo |
| Talking acting | Head bobs and tilts with the loudness of the voice |
| Listening | Listeners tilt their head toward whoever is speaking and nod slightly |
| Anticipation | A small lean back before a walk starts; a squash just before a face change |
| Follow-through / overlap | The body leans into a walk and settles after; the head wobbles after a hop |
| Slow in / slow out with weight | Walks ease in and settle with a small overshoot |
| Exaggeration / timing | Big reactions jolt the head; punch-ins and shakes on the camera |
| Staging | Close-ups lift for timers; two-shots frame both faces; cutaways for atmosphere |

Writers still choose the acting: pick an expression for every reaction, give hands something to do
(`item`, `pose`), and move people (`move`) when the story moves.

## Sources

- Hooks and the first 3 seconds: dev.to "Hook Engineering" (2026), opus.pro "8 Things All Viral TikToks Do
  in the First 3 Seconds" and "YouTube Shorts Hook Formulas", captions.ai "video hooks".
- Pattern interrupts: capcut.com "Pattern Interrupt Technique", livecounts.io "MrBeast pattern interrupts
  every 4 seconds", joyspace.ai 2026 guide.
- Series and cliffhangers: capcut.com "Cliffhanger Endings in Short-Form Series" and "Serialized Cliffhanger
  Shorts", socialmediaexaminer.com "Shorts hooks and curiosity loops".
- Shorts length and rules: support.google.com/youtube/answer/15424877 (3-minute Shorts; claimed audio over
  1 minute is blocked), vidiq.com "YouTube Shorts algorithm 2026" (seed audience, swipe-away rate).
- Animation: Adobe Character Animator behaviours (breathe, auto blink, lip sync), Adobe and Morningstar
  guides to the 12 principles, Rhubarb Lip Sync docs (mouth-shape sets for 2D lip sync).

## 8. Reference style (owner's TikTok reference, Nov 2026): used by Thin Walls

Copy the style and the narrative voice, never the story.

- **Narration:** "you" in the present tense, about one short sentence per second. Deadpan.
  ("You knock. Nothing. Then the door opens.")
- **Vocal effects are narrated, never played** (owner's rule): "She laughs. Very quietly." Laughs, gasps,
  sneezes and snores have no sound clip. Knocks, doors and steps still get real sounds.
- **Owner's pick: keep our pink paper frame and our usual subtitles** (not the striped frame or pop captions).
  `captions: 'pop'` and `frame: 'stripes'` stay available but are off by default.
- **Captions (optional, off):** `captions: 'pop'`. One big word at a time in Luckiest Guy, coloured, with a thick outline, in the
  middle of the scene. Word times come from Whisper (`tools/verify_voices.py` stores `words` in the manifest).
- **Camera does the acting:** a new angle every 2-3 s. Shots: `ecu:<who>` (face fills the frame),
  `low:<who>`, `high:<who>` / `top` (from above), `feet:<who>`, `close:`, `two`, set shots. `dutch: ±6`
  tilts a shot. `cuts: [{ at, shot, dutch }]` adds cuts inside one beat.
- **Text pops:** `pop: 'BURRITO'` or `{ text, x, y, color, size, delay, dur }`: small labels next to the action.
- **Inset circle:** `inset: { shot, label, side }` shows a second view in a round bubble (e.g. the room behind the door).
- **Frame (optional, off):** `frame: 'stripes'`: grey stripes above with a white title pill, orange stripes below with a white
  "Part N" pill.
