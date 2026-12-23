---
name: cinematic-scene
description: Makes a short vertical film that looks like a real film picture, with one object, a strong beam of light, slow camera and a calm narrator, from an idea to a finished 9:16 MP4. Use it when somebody asks for a cinematic video, a calm story with a narrator, or a graded film from free footage. Works with code (free), AI clips or CC0 footage.
---

# Cinematic scene

Read `RECIPE.md` in the kit folder first. It has the numbers. Work from the kit folder.

## 1. Idea and words

1. Ask for the topic if you do not have it. Find one thing that stands for it, and what changes with this thing.
2. Write 4 or 5 lines, 25 to 35 words together. The first line is the end of the story in two or three words. The last line stops one sentence early.
3. Facts about history, health or religion need a source. Give it to the person with the lines.
4. Show the lines before you build pictures. Change them until the person says yes.

## 2. Choose the way

- One object, a table, a dark hall: the code way. The objects are in the list in `RECIPE.md`. You can build a new round object with `lathe` in `engine/styles/beam-room/objects.js`.
- A person or a landscape: the AI way. Read `PROMPTS.md`. Tell the person what the clips will cost, and wait for a yes before you spend anything.
- Sky, sea, sun, moon, earth: free footage with `tools/fetch_footage.py`. Open the page of each clip and check who filmed it.

## 3a. Code way

1. Copy `examples/it-went-cold` to `examples/<name>`.
2. Write `shots.js`. Lamp behind the thing. One camera move. Thing below the middle, free space at the top left for the words.
3. Run `node tools/render.mjs examples/<name> --still <one second in each shot>`. Open every picture. Check:
   - you see the thing at once, and its edge shines
   - the beam is visible and the picture is not grey (too much haze) and not white (too much power)
   - the upper left is calm enough for words
   - nothing floats above the table or sinks into it
4. Change `shots.js` until each picture is good alone. Then render all: `node tools/render.mjs examples/<name>`.

## 3b. AI way

1. Write `prompts.json`, run `python3 tools/prompts.py examples/<name>/prompts.json`, and repair everything it reports.
2. Make master pictures, then stills, then clips. Look at each result before the next step.
3. Save the clips in `examples/<name>/out/clips/`.

## 3c. Free footage

1. Search, open the pages, and fetch with `get`. Keep `footage/credits.md`.
2. Take pictures from the clip with ffmpeg to find the best seconds. Set `from`, `seconds`, `speed` and `focus`.
3. Wide clips: `"frame": "bars"`, `"ratio": 0.8`.

## 4. Finish

1. `python3 tools/voice.py examples/<name>/film.json`. If a shot is too short, make it longer in both `shots.js` and `film.json`, and render that shot again with `--shots <number>`.
2. `python3 tools/finish.py examples/<name>/film.json`.
3. Take a picture from each shot of `out/final.mp4` (`ffmpeg -ss 3 -i final.mp4 -frames:v 1 a.png`) and look at them. Check that each caption is easy to read and does not touch the thing.
4. Repair every note that the scripts print, or tell the person why you leave it.

## 5. Hand over

Give the path of `out/final.mp4`, its length, and what you made with which tool. For free footage add `credits.md`. Say honestly what you did not check, for example that you cannot hear the sound.
