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

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = {"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90}


def numberize(words):
    """Turn spoken numbers ("three hundred sixty-four") into digits so "364" and words match."""
    out, cur, active, last = [], 0, False, ""
    for w in words + [""]:
        if active and (w in ONES or w in TENS) and last in ONES:
            out.append(str(cur)); cur, active = 0, False  # "nine eight" is two numbers
        last = w
        if w in ONES:
            cur += ONES.index(w); active = True
        elif w in TENS:
            cur += TENS[w]; active = True
        elif w == "hundred" and active:
            cur *= 100
        elif w == "and" and active:
            continue
        else:
            if active:
                out.append(str(cur)); cur, active = 0, False
            if w:
                out.append(w)
    return out


def load16k(path):
    a, sr = sf.read(path, dtype="float32")
    if a.ndim > 1:
        a = a.mean(axis=1)
    n = int(len(a) * 16000 / sr)
    return np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)


def norm(s):
    s = s.lower().replace("…", " ").replace("-", " ")
    words = re.findall(r"[a-z0-9']+", s)
    return numberize(words)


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
