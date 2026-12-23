# 3D cartoon stories

This kit makes short vertical films with 3D characters who feel something: they get an idea, forget it, worry, laugh. A narrator tells the story, or the characters speak. You get an MP4, 1080 x 1920, 30 pictures a second, with voice, captions and sound.

It has three looks:

| Look | Picture | Good for | Example |
|---|---|---|---|
| `night` | glossy toys in a dark room, pink and turquoise light from behind, faces that glow | facts about the mind and the body, "you" stories | `examples/forgot`, 17 s |
| `story` | a picture book: flat light, dark lines, big eyes | funny little stories, children, daily life | `examples/not-afraid`, 7 s |
| `desert` | soft figures without a face, low sun, dust | old stories, wisdom, history | `examples/well`, 10 s |

And there are two ways to make the pictures:

| | Way 1: code | Way 2: AI pictures and clips |
|---|---|---|
| Pictures from | Three.js, in this kit | an image model and a video model, for example in ImagineArt |
| Cost | free | the credits of your account |
| The same character in every shot | always | needs one approved picture and one fixed description |
| Best for | one or two characters, rooms, simple places | crowds, animals, nature, action, rich backgrounds |
| Start with | the steps below | [PROMPTS.md](PROMPTS.md) |

The creators of this kind of video mostly use way 2. Way 1 comes close in the look `night`, with simpler rooms and movements, and nothing changes from shot to shot.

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

The voice is already in the folder, so you only need three commands:

```bash
node engine/render.mjs examples/forgot --sounds
uv run engine/sound.py examples/forgot --music minimal_pad
node engine/render.mjs examples/forgot --out film.mp4
```

On an Apple computer the last command takes less than a minute.

## Make your own

1. Copy the example with the look you want and give it a new name, such as `examples/my-story`.
2. Write the story in `words.txt`, one sentence in each line. `[0.5]` is a pause of half a second. `[am_puck]` at the start of a line is another voice, for a character who speaks.
3. Make the voice. This also writes down when every word is said:

   ```bash
   uv run engine/voice.py examples/my-story --voice am_fenrir --speed 0.9
   ```

   The first run downloads PyTorch and the voice model (about 330 MB). The voice then runs on your computer.
4. Change the characters, the place and the shots in `story.js`. [RECIPE.md](RECIPE.md) has every number.
5. Look at the film before you render it:

   ```bash
   node engine/render.mjs examples/my-story --sheet 12 --out sheet.png
   node engine/render.mjs examples/my-story --still 3.2 --out still.png
   node engine/render.mjs examples/my-story --play
   ```

   `--play` prints an address for your browser. Space starts and stops the film.
6. Run the three commands from above with your folder.

You can also give this folder to an AI agent such as Claude Code and tell it your story. Its instructions are in [skills/cartoon-story/SKILL.md](skills/cartoon-story/SKILL.md).

## Your own voice or another voice

- The first letter of a Kokoro voice is the accent (`a` American, `b` British), the second is `m` for a man and `f` for a woman. Try `am_fenrir`, `am_puck`, `bm_george`, `bf_emma`, `af_heart`.
- Your own recording: save it as `voice.wav` in the folder of the story. The film also needs `voice.json` with the time of every word. The easy way: let `voice.py` make both, then speak along with that file and replace only `voice.wav`.

## What is in the folder

| Folder | What it does |
|---|---|
| `engine/cast/look.js` | the three looks: materials, lines, lamps, reflections |
| `engine/cast/person.js` | one person who can be anybody: hair, clothes, walking, hands |
| `engine/cast/face.js` | 12 feelings, blinking, talking |
| `engine/cast/things.js` | sofa, shelf, lamp, kitchen, plant, clock, thought bubble |
| `engine/film/` | the player, the camera lens, the captions |
| `engine/render.mjs`, `voice.py`, `sound.py` | picture, voice, sound |
| `engine/ai.mjs` | way 2: writes the prompts, joins your clips |
| `examples/` | three films in code, one film for way 2 |

## Problems

- **A Python script seems to hang the first time**: it is getting its packages. The first run took about two minutes here, the next one two seconds.
- **"The voice never says ..."**: `story.js` waits for a word that is not in `words.txt`. Use a word that is there.
- **The picture is black or very slow**: Chrome has no graphics card to use. Add `--sharp 1` to the command. The picture is then a little rougher.
- **A shape is cut off flat**: its bounds are too small. Make them 0.03 bigger than the shape on each side.

## Licences

The shapes are made with one file of `third_party/claymation` by Narinthon Yangngam (MIT). The renderer and the sound tools are from explainer-video (MIT, see `engine/LICENSE`). The fonts Anton, Fredoka and Instrument Serif have the Open Font License. The example characters and stories are our own.
