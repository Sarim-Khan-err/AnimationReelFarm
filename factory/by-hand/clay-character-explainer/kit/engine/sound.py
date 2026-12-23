# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy"]
# ///
"""Mixes the voice, small sounds and quiet music into sound.wav, at -14 LUFS.

  node engine/render.mjs examples/knocker-upper --sounds     (writes sounds.json from the story)
  uv run engine/sound.py examples/knocker-upper
  uv run engine/sound.py examples/knocker-upper --music minimal_pad --music-gain 0.1

The sounds and the music are made by code (engine/core/audio), so there is nothing to license.
Own recordings: put WAV files in the folder "sounds" next to the story and name one as the sfx, such as "tick.wav".
"""
import argparse
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "core" / "audio"))
import mix_master  # noqa: E402

args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument("folder", type=pathlib.Path)
args.add_argument("--music", default="bento_warm", help="editorial_pulse, minimal_pad, docu_drone, bento_warm or none")
args.add_argument("--music-gain", type=float, default=0.13)
args = args.parse_args()

planned = args.folder / "sounds.json"
if planned.exists():
    plan = json.loads(planned.read_text())
else:  # the way with AI clips: only the voice and the music
    plan = {"seconds": json.loads((args.folder / "voice.json").read_text())["seconds"], "sounds": []}
made = mix_master.synth_sfx
own = args.folder / "sounds"


def sfx(name, **how):
    """A WAV file of the story when there is one, otherwise a sound made by code."""
    if name.endswith(".wav"):
        return mix_master.read_wav_stereo(str(own / name))
    return made(name, **how)


mix_master.synth_sfx = sfx
print(mix_master.build_master_mix(plan["seconds"], str(args.folder / "sound.wav"), args.music, args.music_gain, plan["sounds"], str(args.folder / "voice.wav"), voice_offset=0.0))
