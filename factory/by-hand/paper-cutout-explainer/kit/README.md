# Paper cutout explainer kit

Makes vertical videos that look like cut and torn paper under a camera: rough edges with a white core, grain, real shadows, puppets with brass pins, and old pictures from museums. You write a script and a list of scenes. The kit makes the voice, moves the puppets, sets the captions on paper strips and renders an MP4 of 1080 x 1920 at 30 frames a second. No key, no account.

## Install once

You need [Node.js 22](https://nodejs.org), [Python 3.10 or newer](https://www.python.org/downloads/), [ffmpeg](https://ffmpeg.org/download.html) and Google Chrome.

```bash
cd engine && npm install && npm install --prefix voice && cd ..
pip install numpy scipy pillow
```

If Python complains, make an environment first: `python3 -m venv .venv && source .venv/bin/activate`.

## Make the example

```bash
node engine/make.mjs examples/clockwise
```

The video is `examples/clockwise/video.mp4`: 27 seconds, made in about 40 seconds. The voice for it is included. When you change `script.json`, the voice is made again. The first time, that downloads a model of about 94 MB.

## Make your own

1. Copy `examples/clockwise` to `examples/my-video`.
2. Write your lines in `script.json`. [PROMPTS.md](PROMPTS.md) has a prompt for that, [RECIPE.md](RECIPE.md) has the rules.
3. Find old pictures: `node engine/tools/pictures.mjs "sundial"` lists pictures that are free for everybody. `node engine/tools/pictures.mjs --take met:8026 examples/my-video` saves one and writes down where it is from.
4. Change the scenes in `index.html`. A piece lands on a word: `put(t, when('before', 'time'))`.
5. Look at single moments while you work: `node engine/make.mjs examples/my-video --look 1,4.5,9`.
6. Render: `node engine/make.mjs examples/my-video`.

A video can only use files from its own folder and from `engine/`. So copy your pictures into the folder of the video.

**Your own voice, in any language:** record the lines exactly as they are written, then run `node engine/make.mjs examples/my-video --own recording.wav`. The kit finds the words in it. **Your own music:** put `music.mp3` in the folder of the video.

With an AI agent: point it at [skills/paper-cutout-explainer/SKILL.md](skills/paper-cutout-explainer/SKILL.md) and give it a topic.

## What is inside

| File                        | What it does                                                                        |
| --------------------------- | ----------------------------------------------------------------------------------- |
| `engine/paper/paper.js`     | Cuts and tears paper: edges, white core, grain, folds, shadows, old photos, tape, pins |
| `engine/paper/puppet.js`    | The puppet: 12 poses, 8 feelings, walk, blinks, mouths, hair, hats, scarf, beard, robe |
| `engine/paper/show.js`      | Scenes, the tear between them, 41 paper objects, caption strips, paper sounds        |
| `engine/tools/pictures.mjs` | Finds and saves museum pictures under CC0, with their credit                         |
| `engine/voice/`             | The voice, your own recording, the sound mix                                         |
| `examples/clockwise`        | A finished video                                                                     |
| `examples/looks`            | A calm city at night without people, and a map. Render it with `--silent`            |

`engine/core/` is the shared engine that records and checks. Everything here may be used in videos that earn money. The licences are in `engine/third_party/`, `engine/fonts/` and `engine/LICENSE`. The two museum pictures are CC0: see `pictures/credits.json` in each example.
