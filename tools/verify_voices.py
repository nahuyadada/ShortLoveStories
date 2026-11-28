"""Check every generated voice line says what the script says (faster-whisper, MIT).

Usage: python3 -I tools/verify_voices.py <vo_dir> [min_score]
Prints one row per line and exits 1 if any line scores below min_score (default 0.8).
"""
import difflib, json, re, sys
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel

vo_dir = sys.argv[1]
min_score = float(sys.argv[2]) if len(sys.argv) > 2 else 0.8
manifest = json.load(open(f"{vo_dir}/manifest.json"))
model = WhisperModel("small.en", device="cpu", compute_type="int8")

NUM = {"seven": "7", "seventeen": "17", "ten": "10", "forty-five": "45", "fortyfive": "45"}


def load16k(path):
    a, sr = sf.read(path, dtype="float32")
    if a.ndim > 1:
        a = a.mean(axis=1)
    n = int(len(a) * 16000 / sr)
    return np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)


def norm(s):
    s = s.lower().replace("…", " ").replace("-", " ")
    words = re.findall(r"[a-z0-9']+", s)
    return [NUM.get(w, w) for w in words]


bad = []
for lid, m in manifest.items():
    a16 = load16k(f"{vo_dir}/{m['file']}")
    segs, _ = model.transcribe(a16, language="en", beam_size=5)
    heard = " ".join(s.text for s in segs).strip()
    a, b = norm(m["text"]), norm(heard)
    score = difflib.SequenceMatcher(None, a, b).ratio()
    flag = "OK " if score >= min_score else "BAD"
    print(f"{flag} {score:.2f} {lid:14s} heard: {heard}", flush=True)
    if score < min_score:
        bad.append(lid)
print("NEEDS REDO:", ",".join(bad) if bad else "none")
sys.exit(1 if bad else 0)
