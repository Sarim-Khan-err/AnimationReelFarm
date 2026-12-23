# Retro 3D worlds

Make vertical videos (1080 x 1920) that look like they come from a PlayStation 1 or PlayStation 2. Everything is drawn by code on your computer. No account, no key, no footage.

| You want | Use | Example |
| --- | --- | --- |
| "Choose a ...": four things turn in a strange room, each one has a gift and a catch | `engine/retro3d/choose.js`, a real PS1 picture | `examples/choose-a-breakfast` |
| "What ... must feel like": a slow walk through a quiet place, one sentence on it | `engine/retro3d/world.js`, a PS2 picture | `examples/a-quiet-harbour` |
| The same walk, but made with an AI video model | [PROMPTS.md](PROMPTS.md) and `engine/tools/ps1_clip.py` | any clip |

Start with the first one. It is the shortest way to a finished video: four small models and eight short sentences.

## Install

You need Node.js 20.11 or newer, Google Chrome, ffmpeg and Python 3.10 or newer.

```sh
cd engine && npm install && cd ..
python3 -m pip install numpy pillow
```

No Chrome? Run `npx playwright-core install chromium` inside `engine`.

## From an idea to a video

```sh
# 1. copy the example
cp -R examples/choose-a-breakfast examples/my-video
# 2. change the text in index.html and the four models in props.js
# 3. look at some moments before you render. This takes a few seconds
node engine/tools/make.mjs examples/my-video --sheet 2,6,8,27 --out look.png
# 4. is every text inside the picture, and does nothing overlap?
node engine/core/render/readcheck.mjs examples/my-video/index.html --aspect 9:16
# 5. the finished video, with sound
node engine/tools/make.mjs examples/my-video --out my-video.mp4 --mood menu
```

A 28 second video took about a minute on our computer. For the walk, use `--mood harbour`.

Do you want a spoken text? Add `--voice am_fenrir` and run `python3 -m pip install kokoro-onnx soundfile` first. The voice is Kokoro-82M (Apache 2.0). It runs on your computer. The first time it downloads the model, about 115 MB. We did not run this step (see `tested` in kit.json).

## With an AI agent

Copy `skills/retro-3d-world` into the skills folder of your agent (`~/.claude/skills/` for Claude Code), open this folder and write, for example: "Make a choose video about houseplants."

## What is in the folder

| Path | What it does |
| --- | --- |
| [RECIPE.md](RECIPE.md) | How the look is made, with all numbers |
| `engine/retro3d/psx.js` | The PS1 picture: corners on whole pixels, bent textures, 3 lamps, fog, 15-bit colour, the dither of the real chip, VHS |
| `engine/retro3d/rooms.js` | Three rooms: `curtain`, `fog`, `stars` |
| `engine/retro3d/choose.js` | The whole "choose" video from a list of four things |
| `engine/retro3d/world.js` | Land, sea, sky, trees, cottages, a lighthouse, a pier, boats, flowers, gulls |
| `engine/retro3d/hud.js` | Text with a hard shadow, and the fonts |
| `engine/ps2kit/` | The PS2 picture, people and light, by Artem Novitckii (MIT) |
| `engine/tools/` | `make.mjs` (scene to video), `sound.py`, `voice.py`, `ps1_clip.py` |
| `engine/fonts/` | Four free fonts (SIL Open Font License) |

The rest of `engine/` is the shared engine that takes the pictures, one frame at a time.
