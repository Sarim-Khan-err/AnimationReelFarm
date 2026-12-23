# Pixel game explainers

Make vertical videos (1080 x 1920) that explain something as if it were an old game: "How does a toaster pop?", "Why do you get goosebumps?". Every pixel is drawn by code from a palette of 20 to 32 colours. No account, no key, no pictures by others.

| You want | Grid | Example |
| --- | --- | --- |
| A machine that opens up, with a sign and a game screen on top | 270 x 480, each pixel 4 x 4 | `examples/how-does-a-toaster-pop` |
| One big part of the body, few colours | 135 x 240, each pixel 8 x 8 | `examples/why-you-get-goosebumps` |
| A picture made of letters, with its own code below | 135 x 162 letters | `examples/rain-in-letters` |

Start with the first one. It has all the parts of the style.

## Install

You need Node.js 20.11 or newer, Google Chrome, ffmpeg and Python 3.10 or newer.

```sh
cd engine && npm install && cd ..
python3 -m pip install numpy pillow
```

No Chrome? Run `npx playwright-core install chromium` inside `engine`. The letter videos need only Python and ffmpeg.

## From an idea to a video

```sh
# 1. copy the example that is nearest to your idea
cp -R examples/how-does-a-toaster-pop examples/my-video
# 2. write the story in scene.js, draw your thing in toaster.js (give it a new name)
# 3. look at some moments before you render. This takes a few seconds
node engine/tools/make.mjs examples/my-video --sheet 0,5,12,18,21 --out look.png
# 4. is every text inside the picture, and does nothing overlap?
node engine/core/render/readcheck.mjs examples/my-video/index.html --aspect 9:16
# 5. the finished video, with music and sounds
node engine/tools/make.mjs examples/my-video --out my-video.mp4 --tune bright
```

Your own voice: record it, then add `--voice me.wav`. The music gets quieter while you speak.

A video made of letters:

```sh
python3 engine/ascii/ascii_video.py examples/rain-in-letters/rain.py --sheet 1,5,9 --out look.png
python3 engine/tools/chip.py --plan examples/rain-in-letters/sound.json --tune calm --out rain.wav
python3 engine/ascii/ascii_video.py examples/rain-in-letters/rain.py --seconds 12 --sound rain.wav --out rain.mp4
```

## With an AI agent

Copy `skills/pixel-game-explainer` into the skills folder of your agent (`~/.claude/skills/` for Claude Code), open this folder and write, for example: "Make a pixel explainer: how does a zip work?"

## What is in the folder

| Path | What it does |
| --- | --- |
| [RECIPE.md](RECIPE.md) | How the look is made, with all numbers |
| [PROMPTS.md](PROMPTS.md) | Prompts for the script, and for AI pictures if you use them |
| `engine/pixel/pixel.js` | The screen: palette, shapes, dither, outlines, layers, text without soft edges |
| `engine/pixel/motion.js` | Poses, hit-stop, screen shake, flying bits, cuts |
| `engine/pixel/hud.js` | Sign, pill, display, bar, label with a line, text box, caption |
| `engine/pixel/palettes.js` | Our own 32 colours, the PICO-8 palette, and a loader for `.hex` files |
| `engine/ascii/ascii_video.py` | Pictures made of letters, with the code window |
| `engine/tools/chip.py` | Music and sounds of an 8-bit console, made from nothing |
| `engine/tools/to_pixels.py` | Puts any clip or picture on the grid with a palette |
| `engine/fonts/` | Five free fonts (SIL Open Font License) |

The rest of `engine/` is the shared engine that takes the pictures, one frame at a time.
