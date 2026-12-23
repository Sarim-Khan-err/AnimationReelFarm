# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["kokoro==0.9.4", "soundfile", "numpy", "scipy", "pip", "torch==2.7.1"]
# ///
"""Speaks a story and writes down when every word is said.

  uv run engine/voice.py examples/knocker-upper
  uv run engine/voice.py examples/knocker-upper --voice bm_george --speed 1.05

Reads words.txt in that folder: one line for one sentence. A line like [0.8] is a pause of 0.8 seconds.
A line may start with a voice in brackets, for a second character: [bm_lewis] Who is there?
Writes voice.wav and voice.json (words with start and end, lines, and how loud the voice is, 30 times a second).

The voice is Kokoro-82M (Apache 2.0). It runs on this computer. The first run downloads the model, about 330 MB.
"""
import argparse
import json
import pathlib
import re

import numpy as np
import soundfile
from kokoro import KPipeline

RATE = 24000
LEVELS = 30

args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument("folder", type=pathlib.Path)
args.add_argument("--voice", default="bm_george", help="a voice of Kokoro; the first letter is the accent: a American, b British")
args.add_argument("--speed", type=float, default=1.0)
args.add_argument("--gap", type=float, default=0.12, help="seconds of silence between two lines")
args = args.parse_args()

pipes = {}


def speak(text, voice):
    accent = voice[0]
    if accent not in pipes:
        pipes[accent] = KPipeline(lang_code=accent, repo_id="hexgrad/Kokoro-82M")
    sound, words = [], []
    for part in pipes[accent](text, voice=voice, speed=args.speed):
        before = sum(map(len, sound)) / RATE
        for token in part.tokens:
            if not re.search(r"\w", token.text):
                # A comma or a full stop belongs to the word before it.
                if words and not words[-1]["space"]:
                    words[-1]["text"] += token.text
                    words[-1]["space"] = bool(token.whitespace)
                continue
            if token.start_ts is None:
                continue
            if words and not words[-1]["space"]:  # one word cut in two, such as "do" and "n't"
                words[-1]["text"] += token.text
                words[-1]["end"] = before + token.end_ts
                words[-1]["space"] = bool(token.whitespace)
            else:
                words.append({"text": token.text, "start": before + token.start_ts, "end": before + token.end_ts, "space": bool(token.whitespace)})
        sound.append(part.audio.numpy())
        if words:
            words[-1]["space"] = True
    return np.concatenate(sound), words


def trim(sound, words):
    """Cuts the silence at both ends, so that the pauses are ours."""
    loud = np.flatnonzero(np.abs(sound) > 0.008)
    first, last = max(0, loud[0] - 240), min(len(sound), loud[-1] + 1200)
    for word in words:
        word["start"] = max(0.0, word["start"] - first / RATE)
        word["end"] = min((last - first) / RATE, max(word["start"], word["end"] - first / RATE))
    return sound[first:last], words


track, words, lines, now = [np.zeros(int(0.15 * RATE), dtype=np.float32)], [], [], 0.15
for line in (args.folder / "words.txt").read_text(encoding="utf-8").splitlines():
    line = line.strip()
    if not line or line.startswith("#"):
        continue
    if pause := re.fullmatch(r"\[([\d.]+)\]", line):
        track.append(np.zeros(int(float(pause[1]) * RATE), dtype=np.float32))
        now += len(track[-1]) / RATE
        continue
    voice = args.voice
    if other := re.match(r"\[([a-z]{2}_[a-z]+)\]\s*", line):
        voice, line = other[1], line[other.end():]
    sound, said = trim(*speak(line, voice))
    for word in said:
        words.append({"text": word["text"], "start": round(now + word["start"], 3), "end": round(now + word["end"], 3), "line": len(lines), "voice": voice})
    lines.append({"text": line, "voice": voice, "start": round(now, 3), "end": round(now + len(sound) / RATE, 3)})
    track += [sound, np.zeros(int(args.gap * RATE), dtype=np.float32)]
    now += (len(sound) + len(track[-1])) / RATE

voice = np.concatenate(track)
step = RATE // LEVELS
levels = np.array([np.sqrt(np.mean(voice[i:i + step] ** 2)) for i in range(0, len(voice), step)])
levels = np.clip(levels / max(1e-6, np.percentile(levels, 96)), 0, 1)
soundfile.write(args.folder / "voice.wav", voice, RATE)
(args.folder / "voice.json").write_text(json.dumps({"rate": LEVELS, "seconds": round(len(voice) / RATE, 3), "words": words, "lines": lines, "levels": [round(float(v), 2) for v in levels]}, ensure_ascii=False, indent=None))
print(f"{len(voice) / RATE:.1f} seconds, {len(words)} words, {len(words) / (len(voice) / RATE) * 60:.0f} words a minute")
