"""Mouth shapes from the voice audio (our own lip sync; no extra software).

For every line in a vo manifest, writes m["vis"]: one letter per 1/15 s (same rate as m["env"]):
  M lips closed   S small / teeth (s, f, t)   A open   D wide open   E wide (ee, eh)   O round (oo, oh)
It looks at loudness, brightness (spectral centroid) and hiss (high-band share) in each frame.

Usage: python3 -I tools/visemes.py <vo_dir>
"""
import json, sys
import numpy as np, soundfile as sf

vo = sys.argv[1]
man = json.load(open(f"{vo}/manifest.json"))
FPS = 15


def frames(a, sr):
    n = int(len(a) / sr * FPS) + 1
    hop = sr // FPS
    win = np.hanning(hop * 2)
    out = []
    for i in range(n):
        seg = a[i * hop: i * hop + hop * 2]
        if len(seg) < hop * 2:
            seg = np.pad(seg, (0, hop * 2 - len(seg)))
        spec = np.abs(np.fft.rfft(seg * win)) + 1e-9
        f = np.fft.rfftfreq(len(seg), 1 / sr)
        rms = float(np.sqrt(np.mean(seg ** 2)))
        voiced = spec[(f > 80) & (f < 4000)]
        cent = float((spec[(f > 80) & (f < 4000)] * f[(f > 80) & (f < 4000)]).sum() / voiced.sum())
        hiss = float(spec[f > 4000].sum() / spec.sum())
        out.append((rms, cent, hiss))
    return out


for lid, m in man.items():
    a, sr = sf.read(f"{vo}/{m['file']}", dtype="float32")
    if a.ndim > 1:
        a = a.mean(axis=1)
    fr = frames(a, sr)
    peak = max(r for r, _, _ in fr) or 1
    cents = [c for r, c, _ in fr if r > peak * 0.25] or [1000]
    lo, hi = np.percentile(cents, 30), np.percentile(cents, 75)
    vis = []
    for r, c, h in fr:
        v = r / peak
        if v < 0.1: ch = "M"
        elif h > 0.45 and v < 0.55: ch = "S"
        elif v > 0.8: ch = "D"
        elif c < lo: ch = "O"
        elif c > hi: ch = "E"
        else: ch = "A" if v > 0.3 else "S"
        vis.append(ch)
    # no single-frame flickers: a shape holds at least 2 frames
    for i in range(1, len(vis) - 1):
        if vis[i] != vis[i - 1] and vis[i] != vis[i + 1]:
            vis[i] = vis[i - 1]
    m["vis"] = "".join(vis)
json.dump(man, open(f"{vo}/manifest.json", "w"), indent=1)
print(f"visemes: {len(man)} lines")
