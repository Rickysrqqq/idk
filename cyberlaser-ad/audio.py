# Synthesizes the ad's soundtrack (no external samples) -> cyberlaser-ad.wav
import numpy as np, wave
SR, DUR = 44100, 15.0
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(3)
out = np.zeros(n)
def add(sig, start):
    i = int(start * SR); j = min(n, i + len(sig))
    if i < n: out[i:j] += sig[:j - i]
def tt(d): return np.arange(int(SR * d)) / SR
def env(d, a=.01, r=None):
    x = tt(d); r = r or d - a
    return np.minimum(x / a, 1) * np.exp(-(x - a).clip(0) / (r / 4))
def saw(f, x): return 2 * ((f * x) % 1) - 1
def lp(x, k):                                  # simple one-pole low-pass
    y = np.zeros_like(x); a = 1 / np.broadcast_to(np.asarray(k, float), x.shape); acc = 0
    for i, v in enumerate(x): acc += a[i] * (v - acc); y[i] = acc
    return y

# 1) three laser-engrave zaps while the code is written (0.4s, 1.2s, 2.0s; 0.7s each)
for s in (.4, 1.2, 2.0):
    x = tt(.7); f = 700 + 1300 * (x / .7)
    ph = 2 * np.pi * np.cumsum(f) / SR
    z = (np.sin(ph) * .5 + saw(f / 2 * 0 + 90, x) * .25 + rng.normal(0, .15, len(x))) * np.minimum(x / .02, 1) * (1 - x / .7 * .4)
    add(z * .22, s)
# 2) impact at 3.0 : sub thump + noise burst
x = tt(1.4); add((np.sin(2 * np.pi * (48 + 90 * np.exp(-x * 9)) * x) * np.exp(-x * 3.2) * .9 + lp(rng.normal(0, 1, len(x)), 6) * np.exp(-x * 5) * .6), 3.0)
# 3) riser 3.0 -> 7.0 (rising saw pad + tremolo)
x = tt(4.0); f = 110 * 2 ** (2.2 * x / 4)
ph = 2 * np.pi * np.cumsum(f) / SR
pad = (np.sin(ph) + .5 * np.sin(ph * 2.005) + .3 * np.sin(ph * 3.01)) * (x / 4) ** 1.6 * (.75 + .25 * np.sin(2 * np.pi * (3 + 5 * x / 4) * x))
add(pad * .22, 3.0)
# 4) converge whoosh 7.0 -> 9.8
x = tt(2.8); w = lp(rng.normal(0, 1, len(x)), 3 + 40 * np.sin(np.pi * x / 2.8) ** 2)
add(w * np.sin(np.pi * x / 2.8) ** 2 * 1.6, 7.0)
# 5) logo scan sweep 9.2 -> 10.4 (falling tone)
x = tt(1.2); f = 1500 - 1000 * x / 1.2; ph = 2 * np.pi * np.cumsum(f) / SR
add(np.sin(ph) * np.sin(np.pi * x / 1.2) * .22, 9.2)
# 6) logo hit 10.3 : thump + shimmering chord
x = tt(2.6); thump = np.sin(2 * np.pi * (55 + 80 * np.exp(-x * 10)) * x) * np.exp(-x * 3) * .85
chord = sum(np.sin(2 * np.pi * f * x) for f in (220, 329.6, 440, 659.3, 880)) / 5 * np.exp(-x * 1.4) * .5
add(thump + chord, 10.3)
# 7) typing clicks for the URL (15 chars, 11.5 -> 12.7)
for k in range(15):
    s = 11.5 + 1.2 * k / 15; x = tt(.04)
    add(lp(rng.normal(0, 1, len(x)), 1.5) * np.exp(-x * 160) * .9 + np.sin(2 * np.pi * 1800 * x) * np.exp(-x * 220) * .4, s)

out = np.tanh(out * 1.1)
out *= .9 / np.abs(out).max()
out[-int(SR * .6):] *= np.linspace(1, 0, int(SR * .6))   # fade tail for loop-free end
with wave.open('cyberlaser-ad.wav', 'wb') as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
    f.writeframes((out * 32767).astype('<i2').tobytes())
print('wrote cyberlaser-ad.wav')
