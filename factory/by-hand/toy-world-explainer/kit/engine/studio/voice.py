#!/usr/bin/env python3
"""Speaks story.json and writes voice.wav and timing.json (when every shot starts and every word is said).

  python voice.py path/to/project                  Kokoro, a free voice that runs on your computer (Apache 2.0)
  python voice.py path/to/project --own            your own recordings: project/takes/01.wav, 02.wav, ... one per shot
  python voice.py path/to/project --silent         no voice, only the timing, at 2.8 words a second
"""
import argparse, json, os, re, sys
import numpy as np

RATE = 24000
GAP = 0.09    # seconds of quiet between two shots. The narrator hardly breathes.
TAIL = 0.45   # after the last word


def trim(a, floor=0.012):
    loud = np.flatnonzero(np.abs(a) > floor)
    if not len(loud): return a, 0.0
    start = max(0, loud[0] - int(0.02 * RATE))
    return a[start : loud[-1] + int(0.05 * RATE)], start / RATE


def spread(words, seconds):
    """Word times from the length of the words, when the voice does not report them."""
    weight = [len(re.sub(r"\W", "", w)) + 1.5 + (2.5 if re.search(r"[.,!?;:]$", w) else 0) for w in words]
    edge = np.cumsum([0] + weight) / sum(weight) * seconds
    return [{"text": w, "start": float(edge[i]), "end": float(edge[i + 1])} for i, w in enumerate(words)]


def kokoro(lines, voice, speed):
    import warnings; warnings.filterwarnings("ignore")
    from kokoro import KPipeline
    pipe = KPipeline(lang_code=voice[0], repo_id="hexgrad/Kokoro-82M")
    for line in lines:
        sound, heard, at = [], [], 0.0
        for r in pipe(line, voice=voice, speed=speed):
            for k in r.tokens or []:
                if k.start_ts is None or not re.search(r"\w", k.text):
                    if heard and not re.search(r"\w", k.text): heard[-1]["text"] += k.text
                    continue
                if heard and not heard[-1].pop("space", True): heard[-1].update(text=heard[-1]["text"] + k.text, end=at + (k.end_ts or k.start_ts), space=bool(k.whitespace))
                else: heard.append({"text": k.text, "start": at + k.start_ts, "end": at + (k.end_ts or k.start_ts), "space": bool(k.whitespace)})
            a = r.audio.numpy(); sound.append(a); at += len(a) / RATE
        a, cut = trim(np.concatenate(sound))
        words = line.split()
        if len(heard) == len(words):  # keep the spelling of the script
            words = [{"text": w, "start": max(0, h["start"] - cut), "end": max(0, h["end"] - cut)} for w, h in zip(words, heard)]
        else: words = spread(words, len(a) / RATE)
        yield a, words


def own(lines, folder):
    import soundfile
    from scipy.signal import resample_poly
    for i, line in enumerate(lines, 1):
        a, rate = soundfile.read(os.path.join(folder, "takes", f"{i:02d}.wav"), always_2d=True)
        a = a.mean(1).astype(np.float32)
        if rate != RATE: a = resample_poly(a, RATE, rate).astype(np.float32)
        a, _ = trim(a)
        yield a, spread(line.split(), len(a) / RATE)


def silent(lines):
    for line in lines:
        n = len(line.split()) / 2.8
        yield np.zeros(int(n * RATE), np.float32), spread(line.split(), n)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("project"); p.add_argument("--own", action="store_true"); p.add_argument("--silent", action="store_true")
    o = p.parse_args()
    story = json.load(open(os.path.join(o.project, "story.json"), encoding="utf-8"))
    lines = [s["say"] for s in story["shots"]]
    takes = own(lines, o.project) if o.own else silent(lines) if o.silent else kokoro(lines, story.get("voice", "am_fenrir"), story.get("speed", 0.92))
    sound, shots, t = [], [], 0.0
    for shot, (a, words) in zip(story["shots"], takes):
        hold = float(shot.get("hold", 0))  # extra seconds after the words, for a picture that needs time
        lead = float(shot.get("lead", 0))  # seconds of picture before the words
        length = lead + len(a) / RATE + hold
        for w in words: w["start"] = round(w["start"] + t + lead, 3); w["end"] = round(w["end"] + t + lead, 3)
        shots.append({"start": round(t, 3), "end": round(t + length + GAP, 3), "words": words})
        sound += [np.zeros(int(lead * RATE), np.float32), a.astype(np.float32), np.zeros(int((hold + GAP) * RATE), np.float32)]
        t += length + GAP
    shots[-1]["end"] = round(shots[-1]["end"] + TAIL, 3)
    sound.append(np.zeros(int(TAIL * RATE), np.float32))
    a = np.concatenate(sound)
    from scipy.io import wavfile
    wavfile.write(os.path.join(o.project, "voice.wav"), RATE, (np.clip(a / max(1e-6, np.abs(a).max()) * 0.9, -1, 1) * 32767).astype(np.int16))
    json.dump({"duration": round(len(a) / RATE, 3), "shots": shots}, open(os.path.join(o.project, "timing.json"), "w"), indent=1)
    n = sum(len(l.split()) for l in lines)
    print(f"{n} words in {len(a) / RATE:.1f} s: {n / (len(a) / RATE):.2f} words a second. Aim for 2.6 to 3.")
    for s, k in zip(story["shots"], shots): print(f"  {k['start']:6.2f}  {k['end'] - k['start']:.2f} s  {s['id']}: {s['say']}")


if __name__ == "__main__": main()
