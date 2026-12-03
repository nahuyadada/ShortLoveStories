# Love Story Reels · "Open Until 10:15"

Grounded, serialized romance. Each episode renders as one ~10-minute 16:9 YouTube video plus seven
standalone 9:16 Shorts/Reels, all from the same script, voices and scenes. Everything runs on your own PC.

## One-time setup (Windows, macOS or Linux)

Install Node 18+, Python 3.10-3.12, FFmpeg and Git, then from the repo root:

```bash
node tools/setup-local.mjs          # CPU
node tools/setup-local.mjs --cuda   # NVIDIA GPU (then set VOX_DEVICE=cuda when you make episodes)
```

On Windows: `winget install OpenJS.NodeJS.LTS Python.Python.3.12 Gyan.FFmpeg Git.Git`, then run the commands in
PowerShell or Git Bash. Setup creates `.local/voice-venv` (VoxCPM2, Kokoro, faster-whisper), downloads the Kokoro
model to `.local/kokoro`, and checks the renderer's Chrome. Both folders are git-ignored.

## Make an episode

```bash
node tools/make-reels.mjs reels/episodes/001-open-until-1015            # 16:9 master only
node tools/make-reels.mjs reels/episodes/001-open-until-1015 --shorts   # 9:16 parts only
node tools/make-reels.mjs reels/episodes/001-open-until-1015 --all      # both
node tools/make-reels.mjs reels/episodes/001-open-until-1015 --parts part-03 --skip-voices
```

`bash scripts/make-episode.sh reels/episodes/<id> --all` does the same. Steps: story-skills continuity check and
script sync -> every voice line once -> Whisper check (bad lines redone) -> build -> render -> loudness check -> credits.

Outputs in `reels/episodes/<id>/out/`:

| File | What |
|---|---|
| `ep001-full-16x9.mp4` | 1920x1080 YouTube master, ~10 min |
| `ep001-part01-9x16.mp4` ... `part07` | 1080x1920 Shorts/Reels, 65-110 s, hook + segment + sting |
| `*-credits.txt` | Music/sound credits to paste into each post's description |

**Time on a CPU-only PC:** voices take about 3.5x the spoken length (roughly 30-40 minutes for one episode, once).
Rendering depends on your CPU and GPU. Use `--quality draft` for fast previews. Use `--skip-voices` when you only changed visuals.

Useful environment variables: `VOX_DEVICE=cuda` (GPU voices), `VOX_PY` / `KOKORO_DIR` (use your own install).

## Where things live

| Path | What |
|---|---|
| `reels/story/` | story-skills project: bible, characters, locations, Season 1 roadmap, promises ledger, episode scripts |
| `reels/series/cast.mjs` | locked cast, voices and seeds (every episode imports it) |
| `reels/series/voices/` | locked reference voice clips |
| `reels/series/locations.mjs` | locations -> sets, lighting presets, standard marks |
| `reels/episodes/NNN-*/episode.mjs` | the staged episode: scenes + 9:16 segments |
| `tools/lib/reels.mjs` | the builder (16:9 master and 9:16 parts) |
| `tools/make-reels.mjs` | the local pipeline |

Rules for writing episodes: `reels/CLAUDE.md`.
