#!/usr/bin/env bash
# Builds a whole episode (every part in its spec) from the spec, unattended.
#   bash scripts/make-episode.sh episodes/<id>
#   bash scripts/make-episode.sh reels/episodes/<id> [--master|--shorts|--all]   (Love Story Reels -> tools/make-reels.mjs)
# Steps: voices (VoxCPM2) -> Whisper check (redo bad lines with new seeds, twice)
#        -> build each part (>= 65 s) -> render each part -> loudness check -> credits.
# Outputs: episodes/<id>/out/partN.mp4 and partN-credits.txt for every part
#
# Paths (the ShortLoveStories cloud environment's setup script installs these):
#   VOX_PY      python of the voice venv: VoxCPM2 + Kokoro + Whisper (default /opt/slsvx/bin/python)
#   KOKORO_DIR  Kokoro model files                (default /opt/kokoro)
set -euo pipefail
cd "$(dirname "$0")/.."
EP="${1:?usage: scripts/make-episode.sh episodes/<id>}"
SPEC="$EP/episode.mjs"
# Love Story Reels episodes (format: 'reels') run the local, cross-platform orchestrator:
#   bash scripts/make-episode.sh reels/episodes/<id> [--master | --shorts | --all]   (default --master)
if grep -q "format: 'reels'" "$SPEC" 2>/dev/null; then exec node tools/make-reels.mjs "$@"; fi
VOX_PY="${VOX_PY:-/opt/slsvx/bin/python}"
KOKORO_DIR="${KOKORO_DIR:-/opt/kokoro}"
HF="node $(pwd)/.claude/skills/hyperframes/scripts/plugin-cli.mjs"
export HF_HUB_DISABLE_XET=1
VO="$EP/build/vo"
PARTS=$(node -e "import('./$SPEC').then(m => console.log(Object.keys(m.default).filter(k => /^part[0-9]+$/.test(k)).sort((a, b) => a.slice(4) - b.slice(4)).join(' ')))")
# long-form workflow: a spec with `story` renders one continuous video, then tools/cut_parts.py cuts it into parts
if node -e "import('./$SPEC').then(m => process.exit('story' in m.default ? 0 : 1))"; then PARTS=story; fi
echo "parts: $PARTS"
mkdir -p "$VO" "$EP/out"
log() { printf '\n== %s\n' "$*"; }

log "preflight: voice tools"
if ! "$VOX_PY" -c "import voxcpm, kokoro_onnx, faster_whisper, soundfile" 2>/dev/null; then
  echo "voice tools missing, installing into $(dirname "$(dirname "$VOX_PY")")"
  if [ ! -x "$VOX_PY" ]; then PYBASE=$(command -v /usr/local/bin/python3 || command -v python3); "$PYBASE" -m venv "$(dirname "$(dirname "$VOX_PY")")"; fi
  "$VOX_PY" -m pip install -q --upgrade pip
  "$VOX_PY" -m pip install -q voxcpm kokoro-onnx soundfile faster-whisper "setuptools<80"
fi
mkdir -p "$KOKORO_DIR"
K=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -s "$KOKORO_DIR/kokoro-v1.0.onnx" ] || curl -sSfL -o "$KOKORO_DIR/kokoro-v1.0.onnx" "$K/kokoro-v1.0.onnx"
[ -s "$KOKORO_DIR/voices-v1.0.bin" ] || curl -sSfL -o "$KOKORO_DIR/voices-v1.0.bin" "$K/voices-v1.0.bin"
"$VOX_PY" -c "import voxcpm, kokoro_onnx, faster_whisper, soundfile; print('voice tools ok')"

log "voices"
for part in $PARTS; do
  node tools/dump-lines.mjs "$SPEC" "$part" > "$EP/build/lines-$part.json"
  "$VOX_PY" -I tools/voices.py "$EP/build/lines-$part.json" "$KOKORO_DIR" "$VO" 2>&1 | grep -E "try|done|Error|error" | grep -v "it/s" || true
done

log "whisper check"
for round in 1 2 3; do
  out=$("$VOX_PY" -I tools/verify_voices.py "$VO" 0.8 2>&1 | grep -vE "Warning|warn" || true)
  echo "$out" | grep -E "BAD|NEEDS" || true
  bad=$(echo "$out" | sed -n 's/^NEEDS REDO: //p')
  if [ -z "$bad" ] || [ "$bad" = "none" ]; then echo "all lines match the script"; break; fi
  if [ "$round" = 3 ]; then echo "STILL FLAGGED after retries: $bad (often homophones like Mei/May; listen, and rewrite only if really wrong)"; break; fi
  for part in $PARTS; do
    VOICE_SEED_BASE=$((round * 100)) "$VOX_PY" -I tools/voices.py "$EP/build/lines-$part.json" "$KOKORO_DIR" "$VO" "$bad" 2>&1 | grep -E "try|Error" | grep -v "it/s" || true
  done
done

log "lip sync (mouth shapes from the audio)"
"$VOX_PY" -I tools/visemes.py "$VO"

for part in $PARTS; do
  log "build $part"
  node tools/build-episode.mjs "$SPEC" "$part"
  log "render $part"
  ( cd "$EP/build/$part" && $HF render -w 4 -o "$(pwd)/../../out/$part.mp4" 2>&1 | tr '\r' '\n' | grep -E "Render complete|rror" | grep -v beginFrame | tail -3 )
  cp "$EP/build/$part/credits.txt" "$EP/out/$part-credits.txt"
  ( cd "$EP/build/$part" && $HF audio "$(pwd)/../../out/$part.mp4" --json 2>/dev/null | python3 -I -c "import json,sys; l=json.load(sys.stdin)['items'][0]['loudness']; d=json.load(open('timing.json')); print('duration %.1fs  loudness %s LUFS  true peak %s dBTP  clipping %s' % (sum(s['duration'] for s in d), l['lufsIntegrated'], l['truePeakDb'], l['clipping']['count']))" )
done
if [ "$PARTS" = story ]; then
  log "cut the long video into parts (1:01-1:30, leftovers merged)"
  python3 -I tools/cut_parts.py "$EP"
  for f in "$EP"/out/part*.mp4; do n=$(basename "$f" .mp4); cp "$EP/out/story-credits.txt" "$EP/out/$n-credits.txt"; done
fi
log "done: $EP/out"
ls -la "$EP/out"
