#!/usr/bin/env python3
"""Speaks the lines of a film and writes down when each part is said.

  python3 tools/voice.py examples/<film>/film.json

Reads the "line" of every shot. Writes out/voice.wav (as long as the film) and out/voice.json (the times for the
captions) beside film.json. A "|" in a line starts a new caption. Words between * and * get the second colour.

The voice is Kokoro, an open model (Apache 2.0) that runs on your computer:  pip install -r tools/requirements.txt
Without it the script uses the voice of the system: "say" on a Mac, "espeak-ng" on Linux.
You can also record the lines yourself: see "Your own voice" in README.md.
"""
import json
import re
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

RATE = 48000
KOKORO = {"bella": "af_bella", "heart": "af_heart", "emma": "bf_emma", "fenrir": "am_fenrir", "michael": "am_michael", "george": "bm_george"}


def parts_of(line):
    """The captions of one line: text to show and text to say."""
    return [(p.strip(), re.sub(r"\*", "", p).strip()) for p in line.split("|") if p.strip()]


def resample(audio, rate):
    if rate == RATE:
        return audio
    n = int(round(len(audio) * RATE / rate))
    return np.interp(np.linspace(0, len(audio) - 1, n), np.arange(len(audio)), audio).astype(np.float32)


def trim(audio, floor=0.006):
    """Cuts the silence at both ends, so that a line starts when we say it starts."""
    loud = np.nonzero(np.abs(audio) > floor)[0]
    if not len(loud):
        return audio, 0
    first = max(0, loud[0] - int(0.02 * RATE))
    return audio[first : loud[-1] + int(0.12 * RATE)], first


class Kokoro:
    name = "Kokoro"

    def __init__(self, voice):
        from kokoro import KPipeline

        self.voice = KOKORO.get(voice, voice)
        self.pipe = KPipeline(lang_code=self.voice[0], repo_id="hexgrad/Kokoro-82M")

    def say(self, parts, speed):
        text = " ".join(say for _, say in parts)
        audio, words, offset = [], [], 0.0
        for result in self.pipe(text, voice=self.voice, speed=speed):
            chunk = np.asarray(result.audio, dtype=np.float32)
            words += [(t.text, offset + t.start_ts, offset + t.end_ts) for t in (result.tokens or []) if t.start_ts is not None and re.search(r"\w", t.text)]
            audio.append(chunk)
            offset += len(chunk) / 24000
        return resample(np.concatenate(audio), 24000), words


class System:
    def __init__(self, voice):
        self.tool = next((t for t in ("say", "espeak-ng", "espeak") if shutil.which(t)), None)
        if not self.tool:
            sys.exit("No voice found. Run: pip install -r tools/requirements.txt")
        self.name = self.tool
        self.voice = voice

    def say(self, parts, speed):
        text = " ".join(say for _, say in parts)
        with tempfile.TemporaryDirectory() as folder:
            path = str(Path(folder) / "line.wav")
            words = str(int(165 * speed))
            if self.tool == "say":
                known = subprocess.run(["say", "-v", "?"], capture_output=True, text=True).stdout
                chosen = ["-v", self.voice] if re.search(rf"^{re.escape(self.voice)}\s", known, re.M) else []
                subprocess.run(["say", *chosen, "-r", words, "-o", path, f"--data-format=LEI16@{RATE}", "--", text], check=True)
            else:
                subprocess.run([self.tool, "-s", words, "-w", path, "--", text], check=True)
            with wave.open(path) as w:
                audio = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768
                return resample(audio, w.getframerate()), []


def split_times(parts, words, length):
    """When each caption starts and ends, from the times of the words, or from the number of letters."""
    counts = [len(re.findall(r"[\w'’-]+", say)) for _, say in parts]
    if words and len(words) == sum(counts):
        out, i = [], 0
        for n in counts:
            out.append((words[i][1], words[i + n - 1][2]))
            i += n
        return out
    letters = np.cumsum([0] + [len(say) + 3 for _, say in parts]) / sum(len(say) + 3 for _, say in parts)
    return [(a * length, b * length) for a, b in zip(letters, letters[1:])]


def main():
    path = Path(sys.argv[1])
    film = json.loads(path.read_text(encoding="utf-8"))
    out = path.parent / "out"
    out.mkdir(exist_ok=True)
    settings = film.get("voice", {})
    speed = settings.get("speed", 0.92)
    try:
        voice = Kokoro(settings.get("name", "bella"))
    except Exception as problem:  # not installed, or a version that doesn't fit
        print(f"Kokoro doesn't work here, so this is the voice of the system. {type(problem).__name__}: {problem}")
        voice = System(settings.get("name", ""))
    total = sum(s["seconds"] for s in film["shots"])
    track = np.zeros(int(total * RATE), np.float32)
    captions, start, short = [], 0.0, []
    for number, shot in enumerate(film["shots"], 1):
        if shot.get("line"):
            parts = parts_of(shot["line"])
            audio, words = voice.say(parts, speed)
            audio, cut = trim(audio)
            at = start + shot.get("after", 0.6)
            length = len(audio) / RATE
            for (show, _), (a, b) in zip(parts, split_times(parts, [(w, a - cut / RATE, b - cut / RATE) for w, a, b in words], length)):
                captions.append({"text": show, "start": round(at + max(0, a), 3), "end": round(at + b, 3), "shot": number})
            i = int(at * RATE)
            piece = audio[: max(0, len(track) - i)]
            track[i : i + len(piece)] += piece
            left = start + shot["seconds"] - (at + length)
            print(f"shot {number}: {length:.1f} s of voice, {left:.1f} s left after it")
            if left < 0.4:
                short.append(f"Shot {number} is too short. Make it at least {shot.get('after', 0.6) + length + 0.6:.1f} s, or cut words.")
        start += shot["seconds"]
    peak = float(np.abs(track).max()) or 1.0
    with wave.open(str(out / "voice.wav"), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(RATE)
        w.writeframes((track / peak * 0.8 * 32767).astype("<i2").tobytes())
    said = sum(len(re.findall(r"[\w'’-]+", c["text"])) for c in captions)
    (out / "voice.json").write_text(json.dumps({"voice": voice.name, "captions": captions}, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"{voice.name}: {said} words in a film of {total:.0f} s")
    print("\n".join(short) if short else "Every line fits its shot.")


if __name__ == "__main__":
    main()
