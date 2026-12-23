# Stickman explainer kit

Makes vertical videos with a stick figure and a line that shakes like real drawing. Objects draw themselves while the voice speaks. You write a script and a list of drawings. The kit makes the voice, moves the mouth, writes the captions by hand and renders an MP4 of 1080 x 1920 at 30 frames a second. No drawing tablet, no key, no account.

## Install once

You need [Node.js 22](https://nodejs.org), [Python 3.10 or newer](https://www.python.org/downloads/), [ffmpeg](https://ffmpeg.org/download.html) and Google Chrome.

```bash
cd engine && npm install && npm install --prefix voice && cd ..
pip install numpy scipy pillow
```

If Python complains, make an environment first: `python3 -m venv .venv && source .venv/bin/activate`.

## Make the example

```bash
node engine/make.mjs examples/wrinkles
```

The video is `examples/wrinkles/video.mp4`: 27 seconds, made in about half a minute. The voice for it is included. When you change `script.json`, the voice is made again. The first time, that downloads a model of about 94 MB.

## Make your own

1. Copy `examples/wrinkles` to `examples/my-video`.
2. Write your lines in `script.json`. [PROMPTS.md](PROMPTS.md) has a prompt for that, [RECIPE.md](RECIPE.md) has the rules.
3. Change the drawings in `index.html`. A drawing starts on a word: `k: grow(t, when('not', 'sponge'))`.
4. Look at single moments while you work: `node engine/make.mjs examples/my-video --look 1,4.5,9`.
5. Render: `node engine/make.mjs examples/my-video`.

**Your own voice, in any language:** record the lines exactly as they are written, then run `node engine/make.mjs examples/my-video --own recording.wav`. The kit finds the words in it. **Your own music:** put `music.mp3` in the folder of the video.

With an AI agent: point it at [skills/stickman-explainer/SKILL.md](skills/stickman-explainer/SKILL.md) and give it a topic.

## What is inside

| File                        | What it does                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------- |
| `engine/stickman/ink.js`    | The line: shaking, thick and thin, pencil shading, drawing itself                      |
| `engine/stickman/figure.js` | The figure: walk, 15 poses, 9 feelings, blinks, mouth, scarf, cap, shirt               |
| `engine/stickman/props.js`  | 202 objects that draw themselves                                                       |
| `engine/stickman/pages.js`  | Squared paper, black page with a grid, pastel room, title strip, arrows, crosses, circles |
| `engine/stickman/show.js`   | Shots, rubbed-out drawings between them, captions, sounds                              |
| `engine/voice/`             | The voice, your own recording, the sound mix                                           |
| `examples/wrinkles`         | A finished video on squared paper                                                      |
| `examples/looks`            | The room and the black page, to copy from. Render it with `--silent`                   |

`engine/core/` is the shared engine that records and checks. Everything here may be used in videos that earn money. The licences are in `engine/third_party/`, `engine/fonts/` and `engine/LICENSE`.
