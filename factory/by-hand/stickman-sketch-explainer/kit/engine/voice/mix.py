"""Mixes the voice, the sounds and the music of one video to -14 LUFS.

    python engine/voice/mix.py < job.json

make.mjs calls this. job: {"duration", "out", "voice", "events", "music", "own_music", "folder"}
A sound with "file" is a sound file in the project's own folder. All others are made by the shared engine.
Your own music (music.mp3 or music.wav in the project's folder) replaces the made one, and goes down 11 dB under the voice.
"""
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "core", "audio"))
import numpy as np  # noqa: E402
from mix_master import SR, build_master_mix, compute_ducking_envelope, read_wav_stereo, write_wav_stereo  # noqa: E402

job = json.load(sys.stdin)
total = int(job["duration"] * SR)
bed = np.zeros((total, 2))


def put(clip, at, gain):
    start = max(0, int(at * SR))
    count = min(len(clip), total - start)
    if count > 0:
        bed[start:start + count] += clip[:count] * gain


voice = read_wav_stereo(job["voice"]) if job.get("voice") else None
made = []
for event in job["events"]:
    if event.get("file"):
        put(read_wav_stereo(os.path.join(job["folder"], event["file"])), event["t"], event.get("gain", 0.7))
    else:
        made.append(event)
if job.get("own_music"):
    tune = read_wav_stereo(job["own_music"])
    tune = np.tile(tune, (int(np.ceil(total / len(tune))), 1))[:total]
    tune *= 0.16 / (np.sqrt(np.mean(tune**2)) + 1e-9)
    fade = int(min(1.2, job["duration"] / 4) * SR)
    tune[-fade:] *= np.linspace(1, 0, fade)[:, None]
    if voice is not None:
        tune *= compute_ducking_envelope(voice, total, duck_db=-11.0)[:, None]
    bed += tune * 0.5
if voice is not None:
    put(voice, 0, 0.95)

part = job["out"] + ".part.wav"
write_wav_stereo(part, bed / max(1.0, float(np.max(np.abs(bed))) / 0.95))
try:
    music = "none" if job.get("own_music") else job.get("music") or "none"
    # The shared mixer adds the made music and the made sounds, and sets the loudness.
    result = build_master_mix(job["duration"] - 0.6, job["out"], bgm_style=music, bgm_gain=job.get("music_gain", 0.2),
                              events=made, voice_path=part, voice_offset=0.0)
finally:
    os.unlink(part)
# Cut to the exact length of the picture
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", job["out"], "-t", str(job["duration"]), job["out"] + ".cut.wav"], check=True)
os.replace(job["out"] + ".cut.wav", job["out"])
print(json.dumps({"sounds": result["sfxCount"] + len(job["events"]) - len(made), "music": "own" if job.get("own_music") else music}))
