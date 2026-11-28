"""Shorten long pauses inside voice clips and refresh the manifest.

Usage: python3 -I tools/tighten.py <vo_dir> [max_gap_seconds=0.26]
Any silence longer than max_gap inside a clip is cut down to max_gap (with short
crossfades so nothing clicks). Durations and mouth envelopes are recomputed.
"""
import json, sys
import numpy as np, soundfile as sf

FPS = 15


def tighten(a, sr, max_gap=0.26, thresh=0.012, fade=0.012):
    hop = int(sr * 0.01)
    n = len(a) // hop
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
    quiet = rms < thresh
    keep, i = [], 0
    out_runs = []
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if (j - i) * hop > max_gap * sr and i > 0 and j < n:
                out_runs.append((i * hop, j * hop))
            i = j
        else:
            i += 1
    if not out_runs:
        return a
    pieces, last = [], 0
    half = int(max_gap * sr / 2)
    f = int(fade * sr)
    for s, e in out_runs:
        pieces.append(a[last: s + half])
        last = e - half
    pieces.append(a[last:])
    outp = pieces[0]
    for p in pieces[1:]:
        if len(outp) > f and len(p) > f:
            ramp = np.linspace(0, 1, f, dtype=np.float32)
            outp = np.concatenate([outp[:-f], outp[-f:] * (1 - ramp) + p[:f] * ramp, p[f:]])
        else:
            outp = np.concatenate([outp, p])
    return outp


def envelope(a, sr):
    hop = sr // FPS
    n = int(np.ceil(len(a) / hop))
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    top = np.percentile(rms, 95) or 1.0
    return [round(float(min(1.0, r / top)), 3) for r in rms]


if __name__ == "__main__":
    vo_dir = sys.argv[1]
    max_gap = float(sys.argv[2]) if len(sys.argv) > 2 else 0.26
    manifest = json.load(open(f"{vo_dir}/manifest.json"))
    saved = 0.0
    for lid, m in manifest.items():
        path = f"{vo_dir}/{m['file']}"
        a, sr = sf.read(path, dtype="float32")
        b = tighten(a, sr, max_gap)
        if len(b) < len(a):
            sf.write(path, b, sr)
            saved += (len(a) - len(b)) / sr
            print(f"{lid:14s} {len(a) / sr:.2f}s -> {len(b) / sr:.2f}s")
        m["duration"] = round(len(b) / sr, 3)
        m["env"] = envelope(b, sr)
    json.dump(manifest, open(f"{vo_dir}/manifest.json", "w"), indent=1)
    print(f"saved {saved:.2f}s of dead air")
