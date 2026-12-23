---
name: anime-scene
description: Makes a short vertical anime scene with a painted sky, clean lines, wind and a calm voice, from an idea to a finished 9:16 MP4. Use it when somebody asks for an anime video, a painted sky scene, or a quiet story in anime style. Works with code (free) or with clips from an AI video model.
---

# Anime scene

Read `RECIPE.md` in the kit folder first. It has the numbers. Work from the kit folder.

## 1. Idea and words

1. Ask for the topic if you do not have it. Find one small moment inside it that most people know.
2. Write 4 or 5 lines, 25 to 35 words together. First line under 8 words. One smell or sound. One shot without words. The last line keeps the moment.
3. Show the lines to the person before you build pictures. Change them until the person says yes.

## 2. Choose the way

- The story fits into a small town with a train, streets, a river path, trees, rain: use the code way.
- It needs another place, a fight, a face or several characters: use the AI way. Read `PROMPTS.md`. Tell the person what the clips will cost, and wait for a yes before you spend anything.

## 3a. Code way

1. Copy `examples/ten-seconds-late` to `examples/<name>`.
2. Write `shots.js`. Take camera places from the table in `RECIPE.md`. Keep the upper third calm, the captions stand there.
3. Run `node tools/render.mjs examples/<name> --still <one second in each shot>`. Open every picture. Check:
   - the person is whole, stands on the ground, and nothing covers her head
   - one bright thing in the sky, and the ground darker than the sky
   - no camera inside a wall or under the road
   - a train, when the words speak of one (see the town clock in `RECIPE.md`)
4. Change `shots.js` until each picture is good alone. Then render all: `node tools/render.mjs examples/<name>`.

## 3b. AI way

1. Write `prompts.json`, run `python3 tools/prompts.py examples/<name>/prompts.json`, and repair everything it reports.
2. Make master pictures, then stills, then clips. Look at each result before the next step.
3. Save the clips in `examples/<name>/out/clips/`. Set `"look": "anime"` in `film.json`.

Never write names of studios, artists, films or characters in a prompt.

## 4. Finish

1. `python3 tools/voice.py examples/<name>/film.json`. If a shot is too short, make it longer in both `shots.js` and `film.json`, and render that shot again with `--shots <number>`.
2. `python3 tools/finish.py examples/<name>/film.json`.
3. Take a picture from each shot of `out/final.mp4` (`ffmpeg -ss 3 -i final.mp4 -frames:v 1 a.png`) and look at them. Check that each caption is easy to read, that it hides nothing important, and that the last line stays long enough.
4. Repair every note that the scripts print, or tell the person why you leave it.

## 5. Hand over

Give the path of `out/final.mp4`, its length, and what you made with which tool. Say honestly what you did not check, for example that you cannot hear the sound.
