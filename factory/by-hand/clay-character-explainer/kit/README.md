# Clay characters

This kit makes short vertical films that look like handmade stop motion: people of clay with very big, tired eyes, small sets of clay bricks and boards, and thick letters of clay. They act out a short true or funny story. You get an MP4, 1080 x 1920, 30 pictures a second, with voice, captions and sound.

There are two ways.

| | Way 1: code | Way 2: AI pictures and clips |
|---|---|---|
| Pictures from | sculpted shapes in Three.js, in this kit | an image model and a video model, for example in ImagineArt |
| Cost | free | the credits of your account |
| The same person in every shot | always | needs one approved picture and one fixed description |
| Best for | one or two people who talk, wait, look and react | crowds, animals, walking through a place, hands that do difficult things |
| Start with | the steps below | [PROMPTS.md](PROMPTS.md) |

Way 1 looks closest from the chest up. That is also how this kind of video is framed.

## What to install

- Node.js 20 or newer
- Google Chrome
- ffmpeg (Mac: `brew install ffmpeg`, Windows: `winget install ffmpeg`, Linux: `apt install ffmpeg`)
- uv, which runs the Python scripts and gets what they need: https://docs.astral.sh/uv/

```bash
cd engine && npm install && cd ..
```

Run all commands in the folder of this kit.

## Make the example

"The human alarm clock" is 23 seconds long. The voice is already in the folder, so you only need three commands:

```bash
node engine/render.mjs examples/knocker-upper --sounds
uv run engine/sound.py examples/knocker-upper
node engine/render.mjs examples/knocker-upper --out film.mp4
```

On an Apple computer the last command takes less than a minute. `examples/potter` is the short example: 9 seconds, one set, two people who talk.

## Make your own

1. Copy `examples/potter` and give it a new name, such as `examples/my-story`.
2. Write the story in `words.txt`, one sentence in each line. `[0.5]` is a pause of half a second. `[bm_lewis]` at the start of a line is another voice.
3. Make the voice. This also writes down when every word is said:

   ```bash
   uv run engine/voice.py examples/my-story
   ```

   The first run downloads PyTorch and the voice model (about 330 MB). The voice then runs on your computer.
4. Change the people, the place and the shots in `story.js`. [RECIPE.md](RECIPE.md) has every number.
5. Look at the film before you render it:

   ```bash
   node engine/render.mjs examples/my-story --sheet 12 --out sheet.png
   node engine/render.mjs examples/my-story --still 3.2 --out still.png
   node engine/render.mjs examples/my-story --play
   ```

   `--play` prints an address for your browser. Space starts and stops the film.
6. Run the three commands from above with your folder.

You can also give this folder to an AI agent such as Claude Code and tell it your story. Its instructions are in [skills/clay-story/SKILL.md](skills/clay-story/SKILL.md).

## Your own voice or another voice

- `uv run engine/voice.py examples/my-story --voice bm_daniel --speed 1.05` uses another voice of Kokoro. Names that start with `b` are British, `a` is American, `m` in second place is a man, `f` a woman.
- Your own recording: save it as `voice.wav` in the folder of the story. The film also needs `voice.json` with the time of every word. The easy way: let `voice.py` make both, then speak along with that file and replace only `voice.wav`.

## What is in the folder

| Folder | What it does |
|---|---|
| `engine/clay/clay.js` | the surface of the clay, tool lines, thick letters |
| `engine/clay/character.js` | the people: face, eyes, mouths, arms, clothes, hats |
| `engine/clay/sets.js` | lamps, sky, bricks, cobbles, houses, windows, a bed, a candle |
| `engine/film/` | the player, the camera lens, the captions |
| `engine/render.mjs`, `voice.py`, `sound.py` | picture, voice, sound |
| `engine/ai.mjs` | way 2: writes the prompts, joins your clips |
| `examples/` | two films in code, one film for way 2 |

## Problems

- **A Python script seems to hang the first time**: it is getting its packages. The first run took about two minutes here, the next one two seconds.
- **"The voice never says ..."**: `story.js` waits for a word that is not in `words.txt`. Use a word that is there.
- **The picture is black or very slow**: Chrome has no graphics card to use. Add `--sharp 1` to the command. The picture is then a little rougher.
- **A person looks smooth, like plastic**: see "The surface" in the recipe.

## Licences

The clay sculptor is `third_party/claymation` by Narinthon Yangngam (MIT). The renderer and the sound tools are from explainer-video (MIT, see `engine/LICENSE`). The font Titan One has the Open Font License. The example people are our own.
