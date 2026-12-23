# Toy world kit

Makes vertical videos in a small town of soft, matte toys: people with round eyes, mud-brick houses, palms and market baskets, filmed like a miniature with a narrow sharp band. You write the script and the shots. The kit speaks the text, moves people and camera on the words, and renders an MP4 of 1080 x 1920 at 30 frames a second. Everything is built by code. No models to buy, no key, no account.

## Install once

You need [Node.js 22](https://nodejs.org), Python 3.10 to 3.12, [ffmpeg](https://ffmpeg.org/download.html) and Google Chrome.

```bash
cd engine
npm install
python3.12 -m venv .venv
.venv/bin/pip install -r studio/requirements.txt
```

The Python packages need about 1 GB. The voice model, about 330 MB, comes the first time you change a script.

## Make the example

```bash
node studio/make.mjs ../examples/cool-town --sheet     # three pictures of every shot on one sheet
node studio/make.mjs ../examples/cool-town             # the whole video
```

The video is `examples/cool-town/out/cool-town.mp4`: how towns stayed cool before electricity, 24 seconds. A frame takes about 0.2 seconds on an Apple M4 Pro, the whole video 2 to 3 minutes.

## Make your own

1. Copy `examples/cool-town` and give `"id"` in `story.json` a new name.
2. Write the lines in `story.json`: one line is one shot. `"mark"` names the yellow word. [PROMPTS.md](PROMPTS.md) has a prompt, [RECIPE.md](RECIPE.md) has the rules.
3. Write in `scene.js` who is where and what happens. Movements start on words: `t - at('wind')` is 0 when the voice says "wind".
4. Look at the sheet, repair, look again: `--sheet`, `--sheet --shot town`, or one full picture with `--still 4.2`.
5. Render. If you stop it, the same command goes on where it stopped. After a repair, `--shot town` makes only that shot again.

**Your own voice, in any language:** record one file for every shot, `takes/01.wav`, `takes/02.wav`, and run with `--own`.

With an AI agent: point it at [skills/toy-world-explainer/SKILL.md](skills/toy-world-explainer/SKILL.md) and give it a topic.

## What is inside

| File | What it does |
| --- | --- |
| `engine/studio/toys.js` | People, houses, wind towers, palms, pots, baskets, lamps, cloth, land and sky, a whole town |
| `engine/studio/looks.js` | `toy-day`, `toy-evening`, `toy-night` |
| `engine/studio/soft.js` | The picture: soft shadows, depth of field, tilt-shift, motion blur |
| `engine/studio/materials.js` | Matte clay and plastic, and the clean cut that opens a house |
| `engine/studio/props.js` | Wind and water that flow, arrows, labels |
| `engine/studio/film.js`, `make.mjs`, `voice.py` | Shots, cuts and captions, the maker, the voice |
| `examples/cool-town` | A finished video |

`engine/core/` is the shared engine that draws, records and checks. Everything here may be used in videos that earn money. The caption font is under the OFL, see `engine/studio/fonts/`.
