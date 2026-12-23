# Cartoon explainer kit

Makes vertical cartoon videos: outlined characters with joints who walk, talk, blink and react, on painted streets and in painted rooms. You write a script and a list of actions. The kit makes the voice, moves the mouths, sets the captions and renders an MP4 of 1080 x 1920 at 30 frames a second. No drawing, no key, no account.

## Install once

You need [Node.js 22](https://nodejs.org), [Python 3.10 or newer](https://www.python.org/downloads/), [ffmpeg](https://ffmpeg.org/download.html) and Google Chrome.

```bash
cd engine && npm install && npm install --prefix voice && cd ..
pip install numpy scipy pillow
```

If Python complains, make an environment first: `python3 -m venv .venv && source .venv/bin/activate`.

## Make the example

```bash
node engine/make.mjs examples/yawn
```

The video is `examples/yawn/video.mp4`: 22 seconds, made in about half a minute. The voice for it is included. When you change `script.json`, the voice is made again. The first time, that downloads a model of about 94 MB.

## Make your own

1. Copy `examples/yawn` to `examples/my-video`.
2. Write your lines in `script.json`. [PROMPTS.md](PROMPTS.md) has a prompt for that, [RECIPE.md](RECIPE.md) has the rules.
3. Change the cast and the shots in `index.html`. Every action has a time, and the time comes from a word: `when('dog', 'yawn')`.
4. Look at single moments while you work: `node engine/make.mjs examples/my-video --look 1,4.5,9`.
5. Render: `node engine/make.mjs examples/my-video`.

**Your own voice, in any language:** record the lines exactly as they are written, then run `node engine/make.mjs examples/my-video --own recording.wav`. The kit finds the words in it. **Your own music:** put `music.mp3` in the folder of the video. It goes quiet when somebody speaks.

With an AI agent: point it at [skills/cartoon-explainer/SKILL.md](skills/cartoon-explainer/SKILL.md) and give it a topic.

## What is inside

| File                         | What it does                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `engine/cartoon/rig.js`      | People, dogs and mascots with joints: walk, 14 poses, jumps, gaze                  |
| `engine/cartoon/face.js`     | Eyes, lids, brows, 10 feelings, 11 mouths, blinks                                  |
| `engine/cartoon/sets.js`     | A street by day or night, a room, aged paper                                       |
| `engine/cartoon/looks.js`    | Other pages: white title strip, black template, flat shapes, aged paper            |
| `engine/cartoon/props.js`    | About 200 objects in the same outline                                              |
| `engine/cartoon/captions.js` | Captions that follow the voice. Right to left works too                            |
| `engine/voice/`              | The voice, your own recording, the sound mix                                       |
| `examples/yawn`              | A finished video                                                                   |
| `examples/looks`             | Four other looks, to copy from. Render it with `--silent`                          |

`engine/core/` is the shared engine that draws, records and checks. Everything here may be used in videos that earn money. The licences are in `engine/third_party/`, `engine/fonts/` and `engine/LICENSE`.
