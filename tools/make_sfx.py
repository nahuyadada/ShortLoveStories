"""Synthesise the sound effects used by stories (rain bed, thunder, match strike, cards, clicks...).
All sounds are generated here from noise and tones, so they are ours to use (no licence needed).
Usage: python3 -I tools/make_sfx.py sfx/    (writes <name>.m4a; needs numpy, soundfile, ffmpeg)
"""
import os, subprocess, sys
import numpy as np, soundfile as sf

SR = 48000
rng = np.random.default_rng(7)
out = sys.argv[1] if len(sys.argv) > 1 else "sfx"
os.makedirs(out, exist_ok=True)


def lp(x, a):  # one-pole low-pass (0<a<1, smaller = darker)
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y


def lpf(x, cutoff):  # fast FFT low-pass
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[f > cutoff] *= np.exp(-(f[f > cutoff] - cutoff) / (cutoff * 0.3))
    return np.fft.irfft(X, len(x))


def hpf(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[f < cutoff] *= (f[f < cutoff] / cutoff) ** 2
    return np.fft.irfft(X, len(x))


def env(n, a, d):  # attack / decay envelope in seconds
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4))


def save(name, x, stereo_width=0.0):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    if stereo_width:
        d = int(SR * 0.011); r = np.concatenate([np.zeros(d), x[:-d]])
        x = np.stack([x, x * (1 - stereo_width) + r * stereo_width], 1)
    wav = f"{out}/{name}.wav"; sf.write(wav, x, SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "aac", "-b:a", "160k", f"{out}/{name}.m4a"], check=True)
    os.remove(wav); print("wrote", name)


# cozy heavy rain heard from inside: soft pink-ish wash + muffled drops on the glass, 130 s
n = SR * 130
wash = lpf(rng.standard_normal(n), 1800) * 0.55 + lpf(rng.standard_normal(n), 500) * 0.6
wash *= 1 + 0.12 * np.sin(np.arange(n) / SR * 2 * np.pi * 0.07)
drops = np.zeros(n)
for i in rng.integers(0, n - 2000, 9000):
    L = int(SR * rng.uniform(0.004, 0.012)); drops[i:i + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(0.1, 0.5)
drops = lpf(hpf(drops, 900), 4200)
# (rain.m4a is now a real recording, see sfx/CREDITS.md; this synthetic version is kept as rain_synth)
save("rain_synth", wash + drops * 0.5, 0.6)

# distant muffled thunder: low rumble with a slow tail
n = SR * 7
r = lpf(rng.standard_normal(n), 140) * env(n, 0.25, 2.2) + lpf(rng.standard_normal(n), 60) * env(n, 0.6, 3.0) * 1.3
save("thunder", r)

# thunder crack (Part 1 power cut): sharp crack into a rumble
n = SR * 6
crack = hpf(rng.standard_normal(n), 300) * env(n, 0.003, 0.09)
save("thundercrack", crack * 0.9 + lpf(rng.standard_normal(n), 180) * env(n, 0.05, 1.8))

# electrical click (power dies / lamp switch)
n = int(SR * 0.25)
c = hpf(rng.standard_normal(n), 1500) * env(n, 0.0005, 0.008) + np.sin(2 * np.pi * 2200 * np.arange(n) / SR) * env(n, 0.0005, 0.004) * 0.4
save("click", c)

# power coming back: click + mains hum swelling in
n = int(SR * 1.6); t = np.arange(n) / SR
hum = (np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t) + 0.2 * np.sin(2 * np.pi * 180 * t)) * np.minimum(1, t / 0.08) * np.exp(-t / 0.9) * 0.5
save("poweron", np.pad(c, (0, n - len(c))) + hum)

# match strike: scratch + flare whoosh
n = int(SR * 1.4)
scratch = hpf(rng.standard_normal(n), 2500) * env(n, 0.01, 0.06)
flare = lpf(rng.standard_normal(n), 2500) * env(n, 0.08, 0.5) * 0.7
save("match", scratch + np.roll(flare, int(SR * 0.05)))

# shuffling / dealing cards: a run of short paper flicks
n = int(SR * 1.6); x = np.zeros(n)
for k in range(14):
    i = int(SR * (0.05 + k * 0.09 + rng.uniform(-0.01, 0.01))); L = int(SR * 0.03)
    x[i:i + L] += hpf(rng.standard_normal(L), 2000) * np.exp(-np.arange(L) / (L / 3)) * rng.uniform(0.5, 1)
save("cards", x)

# one card flicked onto the rug
n = int(SR * 0.3); save("card", hpf(rng.standard_normal(n), 1800) * env(n, 0.002, 0.03))

# fabric / blanket rustle
n = int(SR * 1.3); t = np.arange(n) / SR
save("rustle", lpf(hpf(rng.standard_normal(n), 400), 3500) * np.sin(np.pi * t / 1.3) ** 2 * (1 + 0.5 * np.sin(2 * np.pi * 7 * t)))

# wind gust against the glass
n = SR * 3; t = np.arange(n) / SR
save("wind", lpf(rng.standard_normal(n), 700) * np.sin(np.pi * t / 3) ** 2 * (1 + 0.3 * np.sin(2 * np.pi * 0.9 * t)))

# soft footsteps / rustling in the dark
n = int(SR * 1.8); x = np.zeros(n)
for k in range(4):
    i = int(SR * (0.1 + k * 0.42)); L = int(SR * 0.12); x[i:i + L] += lpf(rng.standard_normal(L), 600) * np.exp(-np.arange(L) / (L / 4))
save("steps", x)

# VHS tape rewind: a fast warbling squeal that sweeps down then up, with tape hiss
n = int(SR * 1.1); t = np.arange(n) / SR
f = 900 + 700 * np.sin(2 * np.pi * 0.9 * t) + 250 * np.sin(2 * np.pi * 23 * t)
squeal = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR) * 0.2
hiss = hpf(rng.standard_normal(n), 3000) * 0.25
env_ = np.minimum(1, t / 0.05) * np.minimum(1, (1.1 - t) / 0.15)
save("rewind", (squeal + hiss) * env_)

# drink spilling on a table: a splash then a short trickle
n = int(SR * 0.9); t = np.arange(n) / SR
splash = lpf(hpf(rng.standard_normal(n), 500), 5000) * np.exp(-t / 0.08)
trickle = lpf(rng.standard_normal(n), 2500) * (np.exp(-np.maximum(0, t - 0.1) / 0.35)) * 0.4 * (1 + 0.5 * np.sin(2 * np.pi * 31 * t))
save("splash", splash + trickle)

# one knock on a wooden door: a low body thump plus a short woody click
n = int(SR * 0.35); t = np.arange(n) / SR
thump = np.sin(2 * np.pi * 110 * t) * np.exp(-t / 0.05) + np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.03) * 0.6
click = lpf(hpf(rng.standard_normal(n), 800), 3500) * np.exp(-t / 0.008) * 0.8
save("knock", thump + click)

# a door opening: soft latch click + a short creak (a gliding resonant squeak)
n = int(SR * 0.9); t = np.arange(n) / SR
creak = np.sin(2 * np.pi * np.cumsum(420 + 180 * np.sin(2 * np.pi * 1.7 * t) + 60 * rng.standard_normal(n).cumsum() / n) / SR) * np.exp(-t / 0.35) * 0.35
latch = hpf(rng.standard_normal(n), 1800) * np.exp(-t / 0.01) * 0.7
save("door", lpf(creak, 3000) + latch)

# a cartoon whoosh for quick moves (flinch, spin)
n = int(SR * 0.4); t = np.arange(n) / SR
save("whoosh", lpf(hpf(rng.standard_normal(n), 300), 2500) * np.sin(np.pi * t / 0.4) ** 2)
