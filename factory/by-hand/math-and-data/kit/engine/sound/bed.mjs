// Quiet music and small sounds, made by this file from sine waves. Nothing is sampled, so nobody owns a part of it.
// Moods: glow (slow chords and a few bells), thin (soft single notes), steady (the same with a light pulse).
import { writeWav } from '../voice/speak.mjs';

const RATE = 48000;
const TAU = Math.PI * 2;
const note = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI number to hertz

const MOODS = {
  // Each chord: the low note first, then the chord, then the notes the bells may use
  glow: {
    bar: 6,
    chords: [
      [38, 57, 62, 65],
      [34, 58, 62, 65],
      [41, 57, 60, 65],
      [36, 55, 60, 64],
    ],
    bells: 0.5,
    pulse: 0,
  },
  thin: {
    bar: 4.8,
    chords: [
      [41, 60, 65, 69],
      [38, 57, 62, 65],
      [34, 58, 62, 65],
      [36, 55, 60, 64],
    ],
    bells: 1.6,
    pulse: 0,
  },
  steady: {
    bar: 4.8,
    chords: [
      [45, 57, 60, 64],
      [41, 57, 60, 65],
      [48, 55, 60, 64],
      [43, 55, 59, 62],
    ],
    bells: 1.2,
    pulse: 1,
  },
};

function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function add(out, at, seconds, pan, wave) {
  const from = Math.round(at * RATE);
  const n = Math.round(seconds * RATE);
  const left = Math.cos(((pan + 1) * Math.PI) / 4);
  const right = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < n; i++) {
    const k = from + i;
    if (k < 0 || k >= out.length / 2) continue;
    const v = wave(i / RATE);
    out[k * 2] += v * left;
    out[k * 2 + 1] += v * right;
  }
}

function music(out, seconds, mood, seed) {
  const { bar, chords, bells, pulse } = MOODS[mood];
  const rnd = random(seed);
  for (let b = 0; b * bar < seconds; b++) {
    const chord = chords[b % chords.length];
    chord.forEach((n, k) => {
      const f = note(n);
      const loud = k ? 0.05 : 0.09;
      const long = bar + 2;
      for (const [detune, pan] of [
        [0.9985, -0.5],
        [1.0015, 0.5],
      ])
        add(out, b * bar - 0.6, long, pan, (t) => {
          const env = Math.min(1, t / 1.8) * Math.min(1, (long - t) / 2);
          const p = TAU * f * detune * t;
          return loud * env * (Math.sin(p) + 0.22 * Math.sin(2 * p) + 0.07 * Math.sin(3 * p));
        });
    });
    const hits = Math.round(bar * bells);
    for (let i = 0; i < hits; i++) {
      const f = note(chord[1 + Math.floor(rnd() * 3)] + 12);
      const at = b * bar + (i * bar) / hits;
      const pan = rnd() * 1.2 - 0.6;
      const loud = 0.035 + rnd() * 0.03;
      add(out, at, 2.6, pan, (t) => loud * Math.min(1, t / 0.004) * Math.exp(-t * 2.4) * (Math.sin(TAU * f * t) + 0.3 * Math.exp(-t * 6) * Math.sin(TAU * f * 2.01 * t)));
    }
    if (pulse)
      for (let i = 0; i < 8; i++)
        add(out, b * bar + (i * bar) / 8, 0.25, 0, (t) => (i % 2 ? 0.03 : 0.07) * Math.exp(-t * 24) * Math.sin(TAU * (52 * t + 9 * (1 - Math.exp(-t * 30)))));
  }
  // The start and the end fade, so the reel can loop
  const n = out.length / 2;
  for (let i = 0; i < n; i++) {
    const g = Math.min(1, i / RATE / 0.6, (n - i) / RATE / 1.4);
    out[i * 2] *= g;
    out[i * 2 + 1] *= g;
  }
}

const SMALL = {
  tick: (out, t, g) => add(out, t, 0.06, 0, (x) => g * 0.16 * Math.exp(-x * 90) * Math.sin(TAU * 2100 * x)),
  pop: (out, t, g) => add(out, t, 0.16, 0, (x) => g * 0.25 * Math.exp(-x * 28) * Math.sin(TAU * (260 * x + 9 * (1 - Math.exp(-x * 40))))),
  click: (out, t, g, rnd) => add(out, t, 0.03, 0, (x) => g * 0.3 * Math.exp(-x * 260) * (rnd() * 2 - 1)),
  shimmer: (out, t, g) =>
    [74, 81, 86, 93].forEach((n, i) => add(out, t + i * 0.055, 1.6, i / 2 - 0.75, (x) => g * 0.045 * Math.min(1, x / 0.01) * Math.exp(-x * 3) * Math.sin(TAU * note(n) * x))),
  whoosh: (out, t, g, rnd) => {
    let low = 0;
    add(out, t - 0.18, 0.5, 0, (x) => {
      const k = 0.02 + 0.16 * Math.sin((Math.PI * x) / 0.5);
      low += k * (rnd() * 2 - 1 - low);
      return g * 0.34 * low * Math.sin((Math.PI * x) / 0.5) ** 2;
    });
  },
  hit: (out, t, g) => add(out, t, 0.9, 0, (x) => g * 0.4 * Math.exp(-x * 5.5) * Math.sin(TAU * (46 * x + 5 * (1 - Math.exp(-x * 16))))),
};

// In: seconds, a mood or "none", and the moments {t, sfx, gain}   Out: two WAV files, music and sounds
export function makeBed({ seconds, mood = 'glow', events = [], musicFile, soundFile, seed = 7 }) {
  const n = Math.round(seconds * RATE) * 2;
  const bed = new Float32Array(n);
  if (mood !== 'none') music(bed, seconds, MOODS[mood] ? mood : 'glow', seed);
  writeWav(musicFile, bed, RATE, 2);
  const small = new Float32Array(n);
  const rnd = random(seed + 1);
  for (const { t, sfx, gain = 1 } of events) SMALL[sfx]?.(small, t, gain, rnd);
  writeWav(soundFile, small, RATE, 2);
}
