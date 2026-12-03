"""Synthesise the extra sound effects for Love Story Reels (cafe door bell, cup clink, passing train, ...).
Generated from noise and tones like tools/make_sfx.py, so they are ours to use (no licence needed).
Usage: python3 -I tools/make_sfx_reels.py sfx/    (writes <name>.m4a; needs numpy, soundfile, ffmpeg)
"""
import os, subprocess, sys
import numpy as np, soundfile as sf

SR = 48000
rng = np.random.default_rng(1015)
out = sys.argv[1] if len(sys.argv) > 1 else "sfx"
os.makedirs(out, exist_ok=True)


def lpf(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[f > cutoff] *= np.exp(-(f[f > cutoff] - cutoff) / (cutoff * 0.3))
    return np.fft.irfft(X, len(x))


def hpf(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[f < cutoff] *= (f[f < cutoff] / cutoff) ** 2
    return np.fft.irfft(X, len(x))


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4))


def ping(n, freqs, decay, amps=None):
    t = np.arange(n) / SR
    amps = amps or [1] * len(freqs)
    return sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / (decay * (1 - 0.15 * k))) for k, (f, a) in enumerate(zip(freqs, amps)))


def save(name, x, stereo_width=0.0, peak=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    if stereo_width:
        d = int(SR * 0.011); r = np.concatenate([np.zeros(d), x[:-d]])
        x = np.stack([x, x * (1 - stereo_width) + r * stereo_width], 1)
    wav = f"{out}/{name}.wav"; sf.write(wav, x, SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "aac", "-b:a", "160k", f"{out}/{name}.m4a"], check=True)
    os.remove(wav); print("wrote", name)


# shop door bell: three small brass bells jingling as the door swings
n = int(SR * 1.8); x = np.zeros(n)
for k, (dt, f0) in enumerate([(0.0, 2350), (0.07, 2780), (0.16, 2510), (0.31, 2900), (0.52, 2440)]):
    i = int(SR * dt); L = n - i
    x[i:] += ping(L, [f0, f0 * 2.76, f0 * 5.4], 0.42, [1, 0.45, 0.18]) * (0.9 - k * 0.12)
save("doorbell", x, 0.4)

# ceramic cup set down on a saucer
n = int(SR * 0.6)
save("clink", ping(n, [3120, 4710, 6890], 0.09, [1, 0.6, 0.3]) + hpf(rng.standard_normal(n), 3000) * env(n, 0.001, 0.006) * 0.5, peak=0.7)

# a commuter train passing outside: rumble swells and fades, wheels clack over the joints
n = SR * 7; t = np.arange(n) / SR
swell = np.sin(np.pi * t / 7) ** 1.5
rumble = lpf(rng.standard_normal(n), 120) * 1.2 + lpf(rng.standard_normal(n), 420) * 0.5
clack = np.zeros(n)
for k in range(18):
    for dd in (0.0, 0.11):
        i = int(SR * (0.4 + k * 0.34 + dd)); L = int(SR * 0.05)
        if i + L < n: clack[i:i + L] += lpf(rng.standard_normal(L), 900) * np.exp(-np.arange(L) / (L / 4))
save("train", (rumble + clack * 0.8) * swell, 0.5, peak=0.8)

# neon sign pull chain: click and a short metal rattle
n = int(SR * 0.7); x = hpf(rng.standard_normal(n), 2500) * env(n, 0.0005, 0.01)
for k in range(6):
    i = int(SR * (0.05 + k * 0.045)); L = int(SR * 0.02); x[i:i + L] += ping(L, [5200 + 300 * k, 7400], 0.01) * (0.5 - k * 0.07)
save("chain", x, peak=0.7)

# vending machine: a can drops into the tray
n = int(SR * 0.9)
thud = lpf(rng.standard_normal(n), 220) * env(n, 0.002, 0.08)
roll = ping(n, [1850, 2930], 0.05) * 0.4
save("vending", thud + np.roll(roll, int(SR * 0.12)), peak=0.8)

# pouring a hot drink into a mug
n = int(SR * 1.6); t = np.arange(n) / SR
gurgle = lpf(hpf(rng.standard_normal(n), 500), 2600) * (1 + 0.6 * np.sin(2 * np.pi * (9 + 3 * t) * t))
save("pour", gurgle * np.sin(np.pi * t / 1.6) ** 0.6, peak=0.6)

# distant level-crossing bell (ding ... ding ...) for the street at night
n = SR * 4; x = np.zeros(n)
for k in range(7):
    i = int(SR * k * 0.55); L = n - i
    x[i:] += ping(L, [720, 1630], 0.25, [1, 0.3]) * (0.8 if k % 2 else 1)
save("crossing", lpf(x, 2500), 0.5, peak=0.5)

# --- Room 402 & 403 ---
# a single water drip landing on a desk
n = int(SR * 0.5)
save("drip", ping(n, [1450, 2300], 0.05, [1, 0.4]) * env(n, 0.001, 0.06) + hpf(rng.standard_normal(n), 3000) * env(n, 0.0005, 0.004) * 0.3, peak=0.6)

# dryer finish buzzer: a harsh square-ish tone, 1.1 s
n = int(SR * 1.1); t = np.arange(n) / SR
bz = np.sign(np.sin(2 * np.pi * 220 * t)) * 0.5 + np.sin(2 * np.pi * 440 * t) * 0.3
save("buzzer", lpf(bz, 3000) * np.minimum(1, t / 0.01) * np.minimum(1, (1.1 - t) / 0.05), peak=0.55)

# coins dropping into a slot
n = int(SR * 0.9); x = np.zeros(n)
for k in range(3):
    i = int(SR * (0.05 + k * 0.18)); L = n - i
    x[i:] += ping(L, [3800 + 300 * k, 6100], 0.06, [1, 0.5]) * (0.9 - k * 0.2)
save("coins", x, peak=0.6)
