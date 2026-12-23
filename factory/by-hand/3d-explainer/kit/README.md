# 3D cutaway explainer kit

Makes vertical videos that open a body, a machine or an everyday object and show how it works: a question, a new shot every 2 to 4 seconds, two or three words on the screen. You write the script and the shots. The kit speaks the text, moves the camera on the words, cuts the models open, and renders an MP4 of 1080 x 1920 at 30 frames a second. No key, no account.

There are two ways:

- **In the browser (start here).** Minutes from script to video. A frame takes about 0.1 seconds on an Apple M4 Pro.
- **In Blender, for the best picture.** Real light through skin and tissue. See [Blender](#blender-the-slow-and-best-way).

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
node studio/make.mjs ../examples/hiccup --sheet     # three pictures of every shot on one sheet
node studio/make.mjs ../examples/hiccup             # the whole video
```

The video is `examples/hiccup/out/hiccup.mp4`, 25 seconds. `examples/lock` is a second one: a door lock, cut open, with pins that follow the key.

## Make your own

1. Copy a folder: `examples/hiccup` for the body, `examples/lock` for a machine. Give `"id"` in `story.json` a new name.
2. Write the lines in `story.json`: one line is one shot. [PROMPTS.md](PROMPTS.md) has a prompt, [RECIPE.md](RECIPE.md) has the rules.
3. Write in `scene.js` what every shot shows. Movements start on words: `t - at('slam')` is 0 when the voice says "slam".
4. Look at the sheet, repair, look again: `--sheet`, `--sheet --shot nerve`, or one full picture with `--still 12.4`.
5. Render. If you stop it, the same command goes on where it stopped. After a repair, `--shot nerve` makes only that shot again.

**Your own voice, in any language:** record one file for every shot, `takes/01.wav`, `takes/02.wav`, and run with `--own`. **More organs:** [engine/models/README.md](engine/models/README.md).

With an AI agent: point it at [skills/3d-cutaway-explainer/SKILL.md](skills/3d-cutaway-explainer/SKILL.md) and give it a question.

## What is inside

| File | What it does |
| --- | --- |
| `engine/studio/soft.js` | The picture: soft shadows, light in the creases, depth of field, motion blur |
| `engine/studio/materials.js` | Skin, lung, muscle, bone, steel, brass and more, the clean cut, the see-through body |
| `engine/studio/models.js` | Loads organs, makes them bend, poses a person and moves the face |
| `engine/studio/looks.js` | Nine looks: bright room, inside the body, navy, black and brass, sunset, show room, three toy looks |
| `engine/studio/sets.js`, `props.js` | Rooms, air and blood that flow, nerves, arrows, labels, pipes, springs |
| `engine/studio/film.js`, `make.mjs`, `voice.py` | Shots, cuts and captions, the maker, the voice |
| `engine/models/` | A dressed man with face shapes and 15 organs |
| `engine/styles/` | Six other 3D styles of the shared engine, ready to change |
| `blender/` | The Blender way |

The six styles are finished pages. Render one like this: `node core/render/render-video.mjs styles/machine-cutaway-3d/index.html --aspect 9:16 --out bulldozer.mp4`. They have no voice.

## Blender, the slow and best way

[Blender](https://www.blender.org) 4.4 or newer. It uses the same models:

```bash
cd blender
npm install --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
node pack.mjs --unpack ../engine/models plain
blender -b --python cutaway.py -- --out out --frames 1        # one picture
blender -b --python cutaway.py -- --out out --seconds 3       # a whole shot
```

On an Apple M4 Pro, one frame of 720 x 1280 takes about 25 seconds. Use this way for one or two important shots, not for all.

`make_person.py` makes other people, women too: age, build, skin, hair and clothes. To let an AI agent build scenes in Blender, use [blender-skills](https://github.com/arjun988/blender-skills) or [claude-blender-skills](https://github.com/mromidev/claude-blender-skills), both MIT.

## Licences

Videos made with this kit may earn money. The organs are CC BY 4.0: copy the two credit lines from [engine/models/README.md](engine/models/README.md) into the description of your video. The man is CC0. The caption font is OFL.
