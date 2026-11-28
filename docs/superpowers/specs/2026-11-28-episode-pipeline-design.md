# Episode pipeline: design (episode 001, Part 1 first)

## Intent
Turn an approved script into a finished 9:16 episode in the locked style
(Soft Chibi, tall, in an outlined toon 3D world). The same pipeline must
later make one story a day with minimal hand work. Episode 001 ("The Promise")
is the first run. Part 1 ships first, and Part 2 reuses everything.

## Goals
- A repeatable path: **structured episode spec → voices → timed scenes → MP4**.
- Characters act: expressions ease through a squash (never a hard snap), mouths
  move with the voice, eyes blink, and the body breathes.
- Readable on a phone with the sound off: burned-in captions and a large title.

## Non-goals (for this pass)
- Music and sound effects. There is no free, commercially safe source wired up
  yet, so Part 1 ships with voice only and this is stated in the delivery note.
- Automated posting and daily generation (roadmap steps 3 and 4).

## Approaches considered
1. **HyperFrames scenes with three.js sets and rig-drawn character cards (chosen).**
   Uses the installed tooling and the locked style lab code. Renders are
   deterministic, and scenes stay editable in the HyperFrames app.
2. Headless three.js with frames captured by a custom script. More control, but
   it rebuilds what HyperFrames already does (timing, audio mux, captions, review).
3. Blender. Better 3D, but a different toolchain from the approved look, and slow
   to automate on CPU.

## Design
- **Frame (1080×1920):** pink notebook-paper background. "PART 1" label and the
  "What if…" title sit at the top, inside the safe zone. The 3D panel is 1080×608
  at y = 470. Captions sit under the panel, and a counter "ticket" sits
  top-left inside the panel.
- **Spec:** `episodes/<id>/episode.mjs` holds the cast (from the character kit)
  and scenes made of beats. A beat is either a spoken line (speaker, text,
  expressions, shot) or a silent visual beat with a duration.
- **Voices:** `tools/voices.py` renders each line with VoxCPM2, cloning Kokoro
  reference clips (Liam, Heart, Puck), and pitches the kid lines up. It writes WAVs,
  plus a manifest with each line's duration and a 15 fps loudness envelope used
  for the mouth movement.
- **Builder:** `tools/build-episode.mjs` sets each beat's time from its voice length
  plus breathing room. It writes a HyperFrames project per part: `index.html`
  holds the frame, scene hosts and voice `<audio>`, and `compositions/<scene>.html`
  holds a canvas, caption clips and the counter. Shared code lives in `assets/lib/`
  (three.js, the rig and the stage).
- **Rendering inside a scene:** one paused GSAP timeline, and a driver tween's
  `onUpdate` calls `stage.render(localTime)`. This is a pure function of time.
  Character textures are pre-rendered from the rig before the timeline registers.
- **Character kit:** hair (messy, long, buzz), glasses, body (tall or kid),
  outfit colours and accessories. Faces come from the expression rig in the lab.

## Left to the builder
Shot presets per set, exact pauses between lines, and caption styling within
the brand colours.
