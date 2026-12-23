"""Makes quiet sound beds with numpy only: wind, rain, a room, a train, a soft piano. finish.py calls these.

Every maker takes the length in seconds and a random generator, and returns stereo sound. finish.py sets the level.
Hear one alone:  python3 tools/sound.py piano 20 out.wav
"""
import sys
import wave

import numpy as np

RATE = 48000
TAU = 2 * np.pi


def shape(noise, curve):
    """Filters noise by multiplying its spectrum. curve(f) gives the strength for each frequency in Hz."""
    f = np.fft.rfftfreq(noise.shape[-1], 1 / RATE)
    return np.fft.irfft(np.fft.rfft(noise) * curve(np.maximum(f, 1)), noise.shape[-1])


def band(low, high, slope=2.0):
    return lambda f: 1 / np.sqrt((1 + (low / f) ** (2 * slope)) * (1 + (f / high) ** (2 * slope)))


def slow(n, rng, every, low=0.0, high=1.0):
    """A value that wanders slowly between low and high, a new target every so many seconds."""
    points = rng.uniform(low, high, int(n / RATE / every) + 3)
    x = np.arange(n) / RATE / every
    i = x.astype(int)
    k = x - i
    k = k * k * (3 - 2 * k)
    return points[i] * (1 - k) + points[i + 1] * k


def noise(n, rng, low, high, slope=2.0):
    return shape(rng.standard_normal((2, n)), band(low, high, slope))


def room_echo(sound, rng, seconds=2.4, amount=0.35):
    """A simple hall: the sound folded with noise that dies away."""
    n = int(seconds * RATE)
    tail = rng.standard_normal((2, n)) * np.exp(-6.9 * np.arange(n) / n)
    tail = shape(tail, band(180, 4200, 1.0))
    tail /= np.sqrt((tail**2).sum(axis=1, keepdims=True))
    size = sound.shape[1] + n
    wet = np.fft.irfft(np.fft.rfft(sound, size) * np.fft.rfft(tail, size), size)[:, : sound.shape[1]]
    return sound + wet * amount


def wind(s, rng):
    n = int(s * RATE)
    low = noise(n, rng, 90, 420) * slow(n, rng, 2.3, 0.35, 1)
    high = noise(n, rng, 500, 1500) * slow(n, rng, 1.7, 0, 1) ** 2
    return low / low.std() + 0.45 * high / high.std()


def leaves(s, rng):
    n = int(s * RATE)
    return noise(n, rng, 2200, 7500, 1.5) * slow(n, rng, 0.9, 0.05, 1) ** 2


def rain(s, rng):
    n = int(s * RATE)
    drops = np.zeros((2, n))
    for i in rng.integers(0, max(1, n - 900), int(s * 90)):
        t = np.arange(900) / RATE
        drops[:, i : i + 900] += np.sin(TAU * rng.uniform(900, 3800) * t) * np.exp(-t * 260) * rng.uniform(0.2, 1, (2, 1))
    hiss = noise(n, rng, 700, 7000, 1.0)
    return hiss / hiss.std() + 0.6 * drops / (drops.std() + 1e-9)


def river(s, rng):
    n = int(s * RATE)
    out = np.zeros((2, n))
    for low, high, every in ((250, 700, 0.35), (700, 1700, 0.21), (1700, 3600, 0.13)):
        layer = noise(n, rng, low, high) * slow(n, rng, every, 0.25, 1)
        out += layer / layer.std()
    return out


def room(s, rng):
    n = int(s * RATE)
    return noise(n, rng, 45, 260, 1.5) * slow(n, rng, 4, 0.8, 1)


def crickets(s, rng):
    n = int(s * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((2, n))
    for pitch, rate, pan in ((4300, 2.1, 0.25), (4650, 1.7, 0.8), (3950, 2.6, 0.55)):
        chirp = (np.sin(TAU * rate * t + rng.uniform(0, 6)) > 0.35) * (0.5 + 0.5 * np.sin(TAU * 31 * t))
        chirp = np.convolve(chirp, np.ones(240) / 240, "same")
        out += np.sin(TAU * pitch * t) * chirp * np.array([[1 - pan], [pan]])
    return out


def birds(s, rng):
    n = int(s * RATE)
    out = np.zeros((2, n))
    at = rng.uniform(0.2, 1.4)
    while at < s - 0.6:
        base, pan = rng.uniform(2600, 4200), rng.uniform(0.2, 0.8)
        for k in range(rng.integers(2, 6)):
            m = int(rng.uniform(0.05, 0.11) * RATE)
            i = int((at + k * 0.13) * RATE)
            if i + m >= n:
                break
            x = np.linspace(0, 1, m)
            f = base * (1 + 0.22 * np.sin(np.pi * x * rng.uniform(0.6, 1.4)))
            out[:, i : i + m] += np.sin(TAU * np.cumsum(f) / RATE) * np.sin(np.pi * x) ** 2 * np.array([[1 - pan], [pan]])
        at += rng.uniform(1.2, 3.4)
    return room_echo(out, rng, 1.6, 0.6)


def train(s, rng):
    """A train that is already here and leaves: rumble, and the double knock of the wheels."""
    n = int(s * RATE)
    t = np.arange(n) / RATE
    rumble = noise(n, rng, 40, 320, 1.5)
    out = rumble / rumble.std() + 0.25 * noise(n, rng, 900, 2600)
    knock = np.exp(-np.arange(4000) / RATE * 60) * shape(rng.standard_normal(4000), band(90, 900))
    at = 0.1
    while at < s - 0.4:
        for shift, loud in ((0, 1.0), (0.13, 0.8)):
            i = int((at + shift) * RATE)
            out[:, i : i + 4000] += knock[: max(0, min(4000, n - i))] * 34 * loud
        at += 0.62
    return out * (np.clip(t / 0.15, 0, 1) * (1 - np.clip((t - s * 0.45) / (s * 0.55), 0, 1)) ** 2)


def bell(s, rng):
    """The bell of a level crossing: two notes, about two strokes a second."""
    n = int(s * RATE)
    out = np.zeros((2, n))
    m = int(0.45 * RATE)
    t = np.arange(m) / RATE
    for k in range(int(s / 0.46)):
        i = int(k * 0.46 * RATE)
        f = 740 if k % 2 else 700
        hit = sum(a * np.sin(TAU * f * h * t) * np.exp(-t * d) for h, a, d in ((1, 1, 9), (2.76, 0.5, 14), (5.4, 0.25, 24)))
        out[:, i : i + m] += hit[: max(0, min(m, n - i))]
    return out


def steps(s, rng, every=0.52):
    n = int(s * RATE)
    out = np.zeros((2, n))
    at = 0.15
    while at < s - 0.2:
        for shift, low, high, loud in ((0, 120, 700, 1.0), (0.07, 900, 3600, 0.4)):
            m = 3600
            i = int((at + shift + rng.uniform(-0.012, 0.012)) * RATE)
            hit = shape(rng.standard_normal(m), band(low, high)) * np.exp(-np.arange(m) / RATE * 70)
            out[:, i : i + m] += hit[: max(0, min(m, n - i))] * loud * rng.uniform(0.75, 1)
        at += every
    return room_echo(out, rng, 0.5, 0.25)


def clock(s, rng):
    n = int(s * RATE)
    out = np.zeros((2, n))
    m = 2400
    t = np.arange(m) / RATE
    for k in range(int(s)):
        i = int((k + 0.02) * RATE)
        f = 2300 if k % 2 else 1900
        out[:, i : i + m] += (np.sin(TAU * f * t) + 0.5 * np.sin(TAU * f * 1.7 * t)) * np.exp(-t * 190)
    return room_echo(out, rng, 0.7, 0.4)


def phone(s, rng):
    """A phone that buzzes on a table: 0.9 s on, 0.9 s off."""
    n = int(s * RATE)
    t = np.arange(n) / RATE
    on = np.clip(np.minimum(t % 1.8, 0.9 - t % 1.8) / 0.03, 0, 1)
    buzz = sum(a * np.sign(np.sin(TAU * 152 * h * t)) for h, a in ((1, 1), (2, 0.4)))
    rattle = noise(n, rng, 500, 1800) * (np.sin(TAU * 152 * t) > 0.6)
    return shape(np.stack([buzz, buzz]), band(110, 700)) * on + rattle / rattle.std() * 0.25 * on


def fire(s, rng):
    n = int(s * RATE)
    out = noise(n, rng, 60, 380) * slow(n, rng, 0.3, 0.4, 1)
    out /= out.std()
    for i in rng.integers(0, max(1, n - 1200), int(s * 9)):
        m = 1200
        out[:, i : i + m] += shape(rng.standard_normal(m), band(900, 5000)) * np.exp(-np.arange(m) / RATE * 240) * rng.uniform(2, 9)
    return out


# Four chords for each mood, as steps from the low note. Our own, plain and slow.
CHORDS = {
    "warm": (57, [(0, 7, 16, 19), (-4, 3, 12, 20), (3, 10, 19, 22), (-2, 5, 14, 17)]),
    "wonder": (53, [(0, 7, 14, 16), (7, 14, 19, 23), (-3, 4, 12, 16), (5, 12, 16, 21)]),
    "sad": (50, [(0, 7, 15, 19), (-4, 3, 12, 15), (-2, 5, 14, 17), (-7, 5, 8, 12)]),
}


def tone(midi, seconds, bright):
    t = np.arange(int(seconds * RATE)) / RATE
    f = 440 * 2 ** ((midi - 69) / 12)
    out = sum(bright**h / (h + 1) * np.sin(TAU * f * (h + 1) * (1 + 0.0004 * h * h) * t) * np.exp(-t * (0.9 + 0.7 * h)) for h in range(7) if f * (h + 1) < 9000)
    return out * np.clip(t / 0.006, 0, 1)


def piano(s, rng, mood="warm", beat=0.62):
    """Slow broken chords with a few high notes, far away in a hall."""
    n = int(s * RATE)
    out = np.zeros((2, n + RATE * 6))
    root, chords = CHORDS[mood]

    def play(at, midi, loud):
        i = int(at * RATE)
        if i < n:
            sound = tone(midi, 4.5, 0.55) * loud
            pan = np.clip(0.5 + (midi - 66) / 60, 0.2, 0.8)
            out[:, i : i + len(sound)] += (sound * np.array([[1 - pan], [pan]]))[:, : out.shape[1] - i]

    at, bar = 0.25, 0
    while at < s:
        chord = chords[bar % 4]
        for k, step in enumerate((0, 1, 2, 3, 2, 1)):
            play(at + k * beat + rng.uniform(-0.012, 0.02), root + chord[step] - (12 if k == 0 else 0), (0.8 if k == 0 else 0.5) * rng.uniform(0.85, 1))
        if bar % 2:
            play(at + 2.5 * beat, root + 12 + chord[3], 0.34)
            play(at + 3.5 * beat, root + 12 + chord[2], 0.28)
        at += 6 * beat
        bar += 1
    return room_echo(out[:, :n], rng, 3.2, 0.7)


def pad(s, rng, mood="warm", beat=0.62):
    """The same chords as long, soft tones."""
    n = int(s * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((2, n))
    root, chords = CHORDS[mood]
    bar = 6 * beat
    for b in range(int(s / bar) + 1):
        env = np.clip((t - b * bar + 1.2) / 2.0, 0, 1) * np.clip(((b + 1) * bar + 1.4 - t) / 2.2, 0, 1)
        if env.max() <= 0:
            continue
        for step in chords[b % 4]:
            f = 440 * 2 ** ((root + step - 69) / 12)
            for side, cents in ((0, -4), (1, 4)):
                w = TAU * f * 2 ** (cents / 1200) * t + rng.uniform(0, 6)
                out[side] += (np.sin(w) + 0.22 * np.sin(2 * w) + 0.07 * np.sin(3 * w)) * env
    return room_echo(out, rng, 2.8, 0.5)


def drone(s, rng, note=33):
    """One very low note that breathes. For dark, serious films."""
    n = int(s * RATE)
    t = np.arange(n) / RATE
    f = 440 * 2 ** ((note - 69) / 12)
    out = np.stack([sum(a * np.sin(TAU * f * h * (1 + d * side) * t + rng.uniform(0, 6)) * slow(n, rng, 5, 0.5, 1) for h, a, d in ((1, 1, 0.0008), (2, 0.5, 0.0015), (3, 0.24, 0.002), (4.01, 0.1, 0.003))) for side in (-1, 1)])
    air = noise(n, rng, 120, 500)
    return out + 0.18 * air / air.std()


KINDS = {f.__name__: f for f in (wind, leaves, rain, river, room, crickets, birds, train, bell, steps, clock, phone, fire, piano, pad, drone)}


def write(path, sound):
    data = (np.clip(sound, -1, 1).T * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(RATE)
        w.writeframes(data.tobytes())


if __name__ == "__main__":
    kind, seconds, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
    sound = KINDS[kind](seconds, np.random.default_rng(1))
    write(out, sound / np.abs(sound).max() * 0.7)
