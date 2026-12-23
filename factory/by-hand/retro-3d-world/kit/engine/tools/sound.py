#!/usr/bin/env python3
"""Sound for the retro 3D kit, made from nothing: no samples, no rights to clear.

    python3 sound.py --plan plan.json --mood menu --out sound.wav

plan.json: {"duration": 24.4, "events": [{"t": 1.2, "sfx": "select"}], "voice": [{"t": 4.0, "file": "a.wav"}]}
Moods: menu (a slow pad), harbour (waves, gulls, a soft harp), none.
Everything is made at 22,050 Hz and gets a simple echo, because console games kept their sounds small and used one shared reverb.
"""
import argparse
import json
import subprocess
import wave

import numpy as np

SR = 22050


def note(n):  # MIDI number to Hz
    return 440 * 2 ** ((n - 69) / 12)


def lowpass(x, hz):
    f = np.fft.rfft(x)
    k = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(f / (1 + (k / hz) ** 4), len(x))


def env(n, a, r):
    t = np.arange(n) / SR
    d = n / SR
    return np.clip(t / max(a, 1e-4), 0, 1) * np.clip((d - t) / max(r, 1e-4), 0, 1)


def tone(hz, sec, kind='tri', to=None):
    n = int(sec * SR)
    f = np.linspace(hz, to or hz, n)
    p = np.cumsum(f) / SR
    if kind == 'sq':
        return np.sign(np.sin(2 * np.pi * p)) * 0.6
    if kind == 'saw':
        return 2 * (p % 1) - 1
    if kind == 'bell':  # two-operator FM: the sound chip of the time could play it as a short sample
        t = np.arange(n) / SR
        return np.sin(2 * np.pi * p + 2.2 * np.exp(-t * 6) * np.sin(2 * np.pi * p * 3.5)) * np.exp(-t * 4)
    return 2 * np.abs(2 * (p % 1) - 1) - 1


def add(buf, x, t, gain=1.0):
    i = int(t * SR)
    if i < 0:
        x, i = x[-i:], 0
    e = min(len(buf), i + len(x))
    if e > i:
        buf[i:e] += x[:e - i] * gain


def sfx(kind):
    out = np.zeros(int(1.6 * SR))
    if kind == 'open':
        for i, n in enumerate((50, 57, 62, 69)):
            add(out, tone(note(n), 1.1, 'bell'), i * 0.07, 0.5)
    elif kind == 'move':  # the cursor
        add(out, tone(note(76), 0.045, 'sq') * env(int(0.045 * SR), 0.002, 0.03), 0, 0.3)
    elif kind == 'select':
        for i, n in enumerate((69, 76, 81)):
            add(out, tone(note(n), 0.6, 'bell'), i * 0.055, 0.45)
    elif kind == 'catch':  # something is wrong: two notes, one semitone apart, low
        for n, g in ((45, 0.8), (46, 0.55), (33, 0.5)):
            add(out, tone(note(n), 1.4, 'bell'), 0, g)
    elif kind == 'back':
        for i, n in enumerate((76, 69, 64)):
            add(out, tone(note(n), 0.5, 'bell'), i * 0.06, 0.4)
    else:
        raise SystemExit(f'unknown sound: {kind}')
    return out


def pad(dur, chords, each):
    out = np.zeros(int(dur * SR) + SR)
    for i in range(int(np.ceil(dur / each))):
        for k, n in enumerate(chords[i % len(chords)]):
            for cents in (-7, 6):
                s = each + 1.5
                x = tone(note(n) * 2 ** (cents / 1200), s, 'saw')
                add(out, x * env(len(x), 1.6, 1.8), i * each, 0.05 if k else 0.08)
    return lowpass(out, 620)


def harbour(dur, rng):
    n = int(dur * SR) + SR
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    swell = 0.35 + 0.65 * np.clip(np.sin(2 * np.pi * t / 5.1) * 0.6 + np.sin(2 * np.pi * t / 3.3 + 1) * 0.4, 0, 1) ** 1.6
    out = lowpass(noise, 700) * swell * 0.55 + lowpass(noise[::-1], 180) * 0.5
    for g in np.arange(1.1, dur, 2.7):  # a gull: a short cry that falls, two or three times
        for k in range(2 + int(rng.random() * 2)):
            s = 0.24
            x = tone(1500 + rng.random() * 250, s, 'saw', 1050) * env(int(s * SR), 0.04, 0.14)
            add(out, x, g + k * 0.3 + rng.random() * 0.3, 0.05)
    scale = (62, 66, 69, 71, 74, 78, 81)
    for i, b in enumerate(np.arange(0.2, dur, 0.62)):
        if rng.random() < 0.72:
            add(out, tone(note(scale[(i * 3 + int(rng.random() * 2)) % 7]), 1.5, 'bell'), b, 0.13)
    return out + pad(dur, [(50, 57, 62, 66), (47, 54, 59, 66), (43, 55, 59, 62)], 4.6)[:n] * 0.9


def reverb(x):
    out = x.copy()
    for ms, g in ((29, 0.30), (37, 0.26), (53, 0.22), (71, 0.18), (97, 0.14), (131, 0.10), (173, 0.07)):
        d = int(ms * SR / 1000)
        out[d:] += x[:-d] * g
    return out


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--plan', required=True)
    a.add_argument('--mood', default='menu', choices=['menu', 'harbour', 'none'])
    a.add_argument('--out', required=True)
    o = a.parse_args()
    plan = json.load(open(o.plan, encoding='utf-8'))
    dur = float(plan['duration'])
    n = int(dur * SR)
    rng = np.random.default_rng(7)
    music = np.zeros(n + SR)
    if o.mood == 'menu':
        music = pad(dur, [(38, 50, 57, 60, 65), (34, 50, 58, 62, 65)], dur / max(2, round(dur / 6)))
    elif o.mood == 'harbour':
        music = harbour(dur, rng)
    fx = np.zeros(n + 2 * SR)
    for e in plan.get('events', []):
        add(fx, sfx(e['sfx']), e['t'], e.get('gain', 1) * 0.5)
    voice = np.zeros(n + 2 * SR)
    for v in plan.get('voice', []):
        add(voice, load(v['file']), v['t'], 1.0)
    duck = 1.0
    if plan.get('voice'):  # the music steps back 8 dB while somebody speaks
        level = np.convolve((np.abs(voice) > 0.01).astype(float), np.ones(SR // 4) / (SR // 4), 'same')
        duck = 1 - np.clip(level * 1.6, 0, 1)[:n] * 0.6
    mix = reverb(music)[:n] * duck * 0.8 + reverb(fx)[:n] * 0.8 + (voice * 0.95 + reverb(voice) * 0.22)[:n]
    mix *= np.clip(np.arange(n) / (0.05 * SR), 0, 1) * np.clip((n - np.arange(n)) / (0.25 * SR), 0, 1)
    mix = np.tanh(mix / max(1e-6, np.abs(mix).max()) * 1.2) * 0.8
    with wave.open(o.out, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


if __name__ == '__main__':
    main()
