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


SAME_SOUND = {"coco": "cocoa"}  # Whisper's spelling of a word said correctly


def norm(s):
    s = s.lower().replace("…", " ").replace("-", " ").replace("’", "'")
    words = [w.replace("'", "") for w in re.findall(r"[a-z0-9']+", s)]  # "sign's" and "signs" sound the same
    out = []
    for w in numberize([SAME_SOUND.get(w, w) for w in words]):
        # clock times: Whisper writes "ten thirty-one" as "1031" or "10:31"; split them like the script's words
        m = re.fullmatch(r"(1[0-2]|[1-9])([0-5][0-9])", w)
        out += [m.group(1), str(int(m.group(2)))] if m else [w]
    return out


def align_words(text, heard, dur):
    """Start time of every word of the script (for word-by-word captions), from Whisper's word times.
    Script words Whisper heard differently get times interpolated from their neighbours."""
    script = text.replace("…", "… ").split()
    key = lambda w: re.sub(r"[^a-z0-9']", "", w.lower())
    sm = difflib.SequenceMatcher(None, [key(w) for w in script], [key(w.word) for w in heard], autojunk=False)
    times = [None] * len(script)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            times[a + k] = round(heard[b + k].start, 3)
    known = [(i, v) for i, v in enumerate(times) if v is not None]
    if not known:
        return [round(dur * i / max(1, len(script)), 3) for i in range(len(script))]
    for i in range(len(script)):
        if times[i] is None:
            before = [(j, v) for j, v in known if j < i]
            after = [(j, v) for j, v in known if j > i]
            lo = before[-1] if before else (-1, 0.0)
            hi = after[0] if after else (len(script), dur)
            times[i] = round(lo[1] + (hi[1] - lo[1]) * (i - lo[0]) / (hi[0] - lo[0]), 3)
    return [max(0.0, t) for t in times]


bad = []
for lid, m in manifest.items():
    a16 = load16k(f"{vo_dir}/{m['file']}")
    segs, _ = model.transcribe(a16, language="en", beam_size=5, word_timestamps=True)
    segs = list(segs)
    heard = " ".join(s.text for s in segs).strip()
    m["words"] = align_words(m["text"], [w for s in segs for w in (s.words or [])], len(a16) / 16000)
    a, b = norm(m["text"]), norm(heard)
    score = difflib.SequenceMatcher(None, a, b).ratio()
    flag = "OK " if score >= min_score else "BAD"
    print(f"{flag} {score:.2f} {lid:14s} heard: {heard}", flush=True)
    if score < min_score:
        bad.append(lid)
json.dump(manifest, open(f"{vo_dir}/manifest.json", "w"), indent=1)  # keeps the word times for the captions
print("NEEDS REDO:", ",".join(bad) if bad else "none")
sys.exit(1 if bad else 0)
