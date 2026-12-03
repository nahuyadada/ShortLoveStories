"""Generate every spoken line of an episode part.

VoxCPM2 (Apache-2.0) clones a ~9 s reference clip per voice; the reference clips are
made with Kokoro (Apache-2.0). Kid voices are the adult clones pitched up.

Usage (from the repo root, with the VoxCPM2 venv python):
  node tools/dump-lines.mjs episodes/001-the-promise/episode.mjs part1 > /tmp/lines.json
  HF_HUB_DISABLE_XET=1 <venv>/bin/python -I tools/voices.py /tmp/lines.json <kokoro_dir> <out_dir>

Kokoro must be importable by the same python (the voice venv has it).
Writes <out_dir>/<line-id>.wav (48 kHz mono) and <out_dir>/manifest.json with each
line's duration and a 15 fps loudness envelope (0..1) used for mouth movement.

Love Story Reels (lines JSON from a format:'reels' episode) adds:
  refs: { <kokoro voice>: <path> }  locked reference clips (reels/series/voices/); made once with Kokoro if missing
  voice.seed                        the character's locked VoxCPM2 seed (retries use seed+12, seed+26)
Env: VOX_DEVICE=cpu|cuda|mps (default cpu), VOX_THREADS (default all cores).
"""
import json, os, re, subprocess, sys, time
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tighten import tighten  # noqa: E402

lines_path, kokoro_dir, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]
only = set(sys.argv[4].split(",")) if len(sys.argv) > 4 else None
os.makedirs(out_dir, exist_ok=True)
ref_dir = os.path.join(out_dir, "_refs")
os.makedirs(ref_dir, exist_ok=True)
data = json.load(open(lines_path))
SR_OUT, FPS = 48000, 15

REF_TEXT = (
    "I never thought I would see her again. Every summer I went back to that old tree by the river, "
    "just in case. And every summer, it was only me and the cicadas."
)

# 1. Kokoro reference clips, one per base voice (made with the system python).
kokoro_voices = sorted({v["kokoro"] for v in data["voices"].values()})
refs = data.get("refs") or {}
ref_path = lambda v: refs.get(v) or f"{ref_dir}/{v}.wav"
for v in kokoro_voices:
    if refs.get(v):
        os.makedirs(os.path.dirname(refs[v]), exist_ok=True)
missing = [v for v in kokoro_voices if not os.path.exists(ref_path(v))]
if missing:
    code = (
        "import sys, soundfile as sf\n"
        "from kokoro_onnx import Kokoro\n"
        "k = Kokoro(sys.argv[1] + '/kokoro-v1.0.onnx', sys.argv[1] + '/voices-v1.0.bin')\n"
        "for v in sys.argv[4:]:\n"
        "    a, sr = k.create(sys.argv[3], voice=v, lang='en-us')\n"
        "    sf.write(sys.argv[2] + '/' + v + '.wav', a, sr)\n"
    )
    subprocess.run([sys.executable, "-I", "-c", code, kokoro_dir, ref_dir, REF_TEXT, *missing], check=True)
    for v in missing:  # locked clips live with the series (reels/series/voices/), not in the build folder
        if refs.get(v):
            os.replace(f"{ref_dir}/{v}.wav", refs[v])

# 2. VoxCPM2
import torch
from voxcpm import VoxCPM

torch.set_num_threads(int(os.environ.get("VOX_THREADS") or os.cpu_count() or 4))
t0 = time.time()
model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False, device=os.environ.get("VOX_DEVICE", "cpu"))
SR = getattr(model.tts_model, "sample_rate", 48000)
print(f"VoxCPM2 loaded in {time.time() - t0:.0f}s (sr {SR})", flush=True)


def words(text):
    return len(re.findall(r"[A-Za-z']+", text))


def trim(a, sr, thresh=0.012, pad=0.06):
    nz = np.where(np.abs(a) > thresh)[0]
    if not len(nz):
        return a
    p = int(sr * pad)
    return a[max(0, nz[0] - p): min(len(a), nz[-1] + p)]


def envelope(a, sr):
    hop = sr // FPS
    n = int(np.ceil(len(a) / hop))
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    top = np.percentile(rms, 95) or 1.0
    return [round(float(min(1.0, r / top)), 3) for r in rms]


manifest_path = os.path.join(out_dir, "manifest.json")
manifest = json.load(open(manifest_path)) if os.path.exists(manifest_path) else {}

# Script edits shift line ids (scene-index). A line whose id now holds different text is regenerated,
# unless the same speaker already said the same text under another id: then that audio is reused.
import shutil
old_manifest = dict(manifest)
said = {}
for k, m in old_manifest.items():
    if os.path.exists(f"{out_dir}/{m['file']}"):
        said.setdefault((m.get("speaker"), m.get("text")), k)
reuse_dir = os.path.join(out_dir, "_reuse")
plan = {}
for line in data["lines"]:
    lid, m = line["id"], old_manifest.get(line["id"])
    if m and m.get("text") == line["text"]:
        continue
    src = said.get((line["speaker"], line["text"]))
    if src:
        os.makedirs(reuse_dir, exist_ok=True)
        if not os.path.exists(f"{reuse_dir}/{src}.wav"):
            shutil.copyfile(f"{out_dir}/{old_manifest[src]['file']}", f"{reuse_dir}/{src}.wav")
        plan[lid] = src
    manifest.pop(lid, None)
for lid, src in plan.items():
    shutil.copyfile(f"{reuse_dir}/{src}.wav", f"{out_dir}/{lid}.wav")
    manifest[lid] = {**old_manifest[src], "file": f"{lid}.wav"}
    print(f"{lid}: reused audio of {src}", flush=True)
if plan:
    shutil.rmtree(reuse_dir, ignore_errors=True)
json.dump(manifest, open(manifest_path, "w"), indent=1)

for line in data["lines"]:
    lid, text, voice = line["id"], line["text"], line["voice"]
    if only and lid not in only:
        continue
    if lid in manifest and not only and os.path.exists(f"{out_dir}/{lid}.wav"):
        continue
    ref = ref_path(voice["kokoro"])
    expected = max(0.8, words(text) / 2.6)  # seconds at ~156 wpm
    best = None
    base = int(os.environ.get("VOICE_SEED_BASE", "0"))
    s0 = int(voice.get("seed", 11))
    for attempt, seed in enumerate((s0 + base, s0 + 12 + base, s0 + 26 + base)):
        torch.manual_seed(seed)
        t = time.time()
        wav = np.asarray(model.generate(text=text, reference_wav_path=ref, cfg_value=2.0, inference_timesteps=10), dtype=np.float32)
        wav = trim(wav, SR)
        dur = len(wav) / SR
        ratio = dur / expected
        print(f"{lid} try{attempt + 1}: {dur:.2f}s (x{ratio:.2f} of expected) in {time.time() - t:.0f}s", flush=True)
        if best is None or abs(np.log(ratio)) < abs(np.log(best[1])):
            best = (wav, ratio)
        if 0.55 <= ratio <= 1.9:
            break
    wav = best[0]
    tmp = f"{out_dir}/{lid}.raw.wav"
    sf.write(tmp, wav, SR)
    pitch = voice.get("pitch", 0)
    filters = []
    if pitch:
        f = 2 ** (pitch / 12)
        filters += [f"asetrate={int(SR * f)}", f"aresample={SR}", f"atempo={1 / f:.5f}"]
    filters += ["highpass=f=70", "loudnorm=I=-16:TP=-1.5:LRA=7"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", ",".join(filters), "-ar", str(SR_OUT), "-ac", "1",
                    f"{out_dir}/{lid}.wav"], check=True)
    os.remove(tmp)
    a, sr = sf.read(f"{out_dir}/{lid}.wav", dtype="float32")
    a = tighten(a, sr, 0.26)
    sf.write(f"{out_dir}/{lid}.wav", a, sr)
    manifest[lid] = {"file": f"{lid}.wav", "speaker": line["speaker"], "text": text,
                     "duration": round(len(a) / sr, 3), "env": envelope(a, sr)}
    json.dump(manifest, open(manifest_path, "w"), indent=1)

print("done:", len(manifest), "lines", flush=True)
