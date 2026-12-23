#!/usr/bin/env python3
"""Music and sounds of an old game console, made from nothing: no samples, no rights to clear.

    python3 chip.py --plan plan.json --tune bright --out sound.wav

It has the voices of an 8-bit console: two pulse waves (12.5, 25 or 50 percent), one triangle with 16 steps for the bass, one noise.
Volumes have 16 steps, as in the real chip. plan.json: {"duration": 23, "events": [{"t": 1.2, "sfx": "clack"}], "voice": "you.wav"}
Tunes: bright (138 beats a minute), calm (92), none. Change CHORDS, LEAD and DRUMS to write your own.
Sounds: rain pop land scan stretch clack hum tick bell off boing win hit step. "silence" with a "time" stops the music, which makes the next hit louder.
"""
import argparse
import json
import subprocess
import wave

import numpy as np

SR = 44100
CHORDS = {'bright': [(57, 60, 64), (53, 57, 60), (60, 64, 67), (55, 59, 62)], 'calm': [(57, 60, 64), (52, 55, 59), (53, 57, 60), (55, 59, 62)]}
LEAD = {'bright': [76, 0, 74, 76, 0, 79, 76, 0, 72, 0, 74, 72, 0, 69, 0, 0, 76, 0, 79, 81, 0, 79, 76, 0, 74, 0, 71, 74, 0, 67, 0, 0],
        'calm': [76, 0, 0, 0, 72, 0, 0, 0, 71, 0, 0, 67, 0, 0, 0, 0, 69, 0, 0, 0, 72, 0, 0, 0, 74, 0, 0, 71, 0, 0, 0, 0]}
DRUMS = {'bright': 'k.h.s.h.k.k.s.hh', 'calm': 'k...h...s...h...'}      # k kick, s snare, h hat: 16 steps are one bar
BPM = {'bright': 138, 'calm': 92}


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def vol(x):  # 16 steps of volume
    return np.round(np.clip(x, 0, 1) * 15) / 15


def tone(f0, sec, kind=0.25, f1=None, decay=0.0, bend=1.0, vibrato=0.0):
    t = np.arange(int(sec * SR)) / SR
    k = (t / max(sec, 1e-6)) ** bend
    f = f0 * ((f1 or f0) / f0) ** k
    if vibrato:
        f = f * (1 + vibrato * np.sin(2 * np.pi * 6 * t))
    p = np.cumsum(f) / SR % 1
    x = (np.round((2 * np.abs(2 * p - 1) - 1) * 7.5) / 7.5) if kind == 'tri' else np.where(p < kind, 1.0, -1.0)
    e = np.exp(-t * decay) if decay else np.ones_like(t)
    return x * vol(e) * np.clip((sec - t) / 0.004, 0, 1)


def noise(sec, rate, decay, short=False, seed=1):  # the noise voice: one random value held for a moment; short = metallic
    rng = np.random.default_rng(seed)
    n = int(sec * SR)
    v = rng.choice([-1.0, 1.0], 93 if short else 32767)
    t = np.arange(n) / SR
    return v[(t * rate).astype(int) % len(v)] * vol(np.exp(-t * decay))


def add(buf, x, t, gain):
    i = int(t * SR)
    e = min(len(buf), i + len(x))
    if 0 <= i < e:
        buf[i:e] += x[:e - i] * gain


def tune(name, dur):
    n = int(dur * SR)
    out = np.zeros(n + SR)
    step = 60 / BPM[name] / 4
    for i in range(int(dur / step) + 1):
        t, bar, s = i * step, i // 16, i % 16
        chord = CHORDS[name][bar % len(CHORDS[name])]
        if s % 2 == 0:
            add(out, tone(hz(chord[0] - 12 + (12 if s % 8 == 6 else 0)), step * 1.8, 'tri'), t, 0.30)
        if name == 'bright' or s % 2 == 0:  # the fast broken chord: one voice sounds like three
            add(out, tone(hz(chord[i % 3] + 12), step * 0.9, 0.125, decay=9), t, 0.07)
        note = LEAD[name][i % len(LEAD[name])]
        if note and (bar // 4) % 2 == 0 or note and name == 'calm':
            add(out, tone(hz(note), step * 1.9, 0.25, decay=5, vibrato=0.004), t, 0.12)
        d = DRUMS[name][s % len(DRUMS[name])]
        if d == 'k':
            add(out, tone(170, 0.10, 'tri', 45, decay=8), t, 0.42)
        elif d == 's':
            add(out, noise(0.14, 9000, 22, seed=i), t, 0.15)
        elif d == 'h':
            add(out, noise(0.04, 22000, 60, seed=i), t, 0.06)
    return out[:n]


def sfx(kind, time=None):
    if kind == 'rain':  # soft noise that slowly breathes, with single drops
        s = time or 5
        x = noise(s, 15000, 0) * 0.05
        rng = np.random.default_rng(3)
        for k in rng.random(int(s * 9)) * (s - 0.1):
            add(x, tone(900 + 1400 * rng.random(), 0.03, 'tri', 500, decay=60), k, 0.12)
        return x * (0.8 + 0.2 * np.sin(np.arange(len(x)) / SR * 1.7))
    if kind == 'pop':
        return mix((tone(180, 0.22, 0.5, 900, decay=6, bend=0.6), 0, 0.5), (noise(0.1, 7000, 30), 0, 0.35))
    if kind == 'land':
        return mix((tone(220, 0.09, 'tri', 70), 0, 0.7), (noise(0.05, 5000, 40), 0, 0.3))
    if kind == 'step':
        return noise(0.03, 3500, 60) * 0.35
    if kind == 'hit':
        return mix((tone(140, 0.35, 0.5, 35, decay=7), 0, 0.6), (noise(0.35, 5200, 9), 0, 0.5))
    if kind == 'scan':
        return mix(*[(tone(hz(62 + i * 2), 0.04, 0.125), i * 0.045, 0.28) for i in range(16)])
    if kind == 'stretch':
        return tone(95, time or 0.6, 0.25, 420, bend=1.6) * 0.3
    if kind == 'clack':
        return mix((noise(0.05, 12000, 45, short=True), 0, 0.6), (tone(320, 0.07, 0.5, 90), 0.01, 0.5))
    if kind == 'hum':  # mains hum with a little life
        s = time or 2
        t = np.arange(int(s * SR)) / SR
        return tone(100, s, 0.5) * vol(0.55 + 0.25 * np.sin(2 * np.pi * 5 * t)) * np.clip(t / 0.5, 0, 1) * np.clip((s - t) / 0.4, 0, 1) * 0.10
    if kind == 'tick':
        return tone(1900, 0.018, 0.5) * 0.22
    if kind == 'bell':
        return mix(*[(tone(hz(88), 0.5, 0.5, decay=7), k * 0.16, 0.34) for k in range(3)])
    if kind == 'off':
        return tone(440, 0.5, 0.25, 40, bend=0.7) * 0.32
    if kind == 'boing':  # a spring: the pitch swings and gets calm
        t = np.arange(int(0.9 * SR)) / SR
        f = 190 * (1 + 1.4 * np.clip(t * 6, 0, 1)) * (1 + 0.45 * np.exp(-t * 4) * np.sin(2 * np.pi * 13 * t))
        return np.where(np.cumsum(f) / SR % 1 < 0.25, 1.0, -1.0) * vol(np.exp(-t * 3.2)) * 0.5
    if kind == 'win':
        return mix(*[(tone(hz(m), 0.13 if i < 3 else 0.7, 0.25, decay=0 if i < 3 else 3), i * 0.11, 0.4) for i, m in enumerate((69, 73, 76, 81))])
    raise SystemExit(f'unknown sound: {kind}')


def mix(*parts):
    n = max(int(t * SR) + len(x) for x, t, _ in parts)
    out = np.zeros(n)
    for x, t, g in parts:
        add(out, x, t, g)
    return out


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--plan', required=True)
    a.add_argument('--tune', default='bright', choices=['bright', 'calm', 'none'])
    a.add_argument('--out', required=True)
    o = a.parse_args()
    plan = json.load(open(o.plan, encoding='utf-8'))
    dur = float(plan['duration'])
    n = int(dur * SR)
    music = np.zeros(n) if o.tune == 'none' else tune(o.tune, dur)
    t = np.arange(n) / SR
    fx = np.zeros(n + 4 * SR)
    for e in plan.get('events', []):
        if e['sfx'] == 'silence':
            music *= 1 - np.clip((t - e['t']) / 0.03, 0, 1) * np.clip((e['t'] + e['time'] - t) / 0.03, 0, 1)
        else:
            add(fx, sfx(e['sfx'], e.get('time')), e['t'], 1.0)
    out = music * 0.75 + fx[:n]
    if plan.get('voice'):  # the music steps back while somebody speaks
        v = np.zeros(n + SR)
        add(v, load(plan['voice']), 0, 1.0)
        talk = np.convolve((np.abs(v) > 0.02).astype(float), np.ones(SR // 4) / (SR // 4), 'same')[:n]
        out = out * (1 - 0.65 * np.clip(talk * 2, 0, 1)) + v[:n] * 1.2
    out *= np.clip((n - np.arange(n)) / (0.03 * SR), 0, 1)
    out = np.tanh(out / max(1e-6, np.percentile(np.abs(out), 99.9)) * 1.1) * 0.8
    with wave.open(o.out, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((out * 32767).astype(np.int16).tobytes())


if __name__ == '__main__':
    main()
