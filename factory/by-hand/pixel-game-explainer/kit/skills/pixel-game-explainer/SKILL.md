---
name: pixel-game-explainer
description: Makes finished vertical videos (1080x1920 MP4) that explain how a thing works, or what happens if, as pixel art in the style of an old game, drawn by code with a small palette, console sounds and captions. Also makes ASCII videos with the code shown below the picture. Use for pixel art explainers, 8-bit or 16-bit science videos, "how does a ... work", "why do you ...", and videos made of letters.
---

# Pixel game explainer

Work in the kit folder (the one with `RECIPE.md` and `engine/`). Read `RECIPE.md` once before you start. All numbers are there.

## 1. Choose the form

- A machine or a tool: 270 x 480, copy `examples/how-does-a-toaster-pop`.
- The body or nature close up: 135 x 240, copy `examples/why-you-get-goosebumps`.
- "ASCII", "made of letters", "show the code": copy `examples/rain-in-letters`.
- They have a clip or a picture: use `engine/tools/to_pixels.py` and stop there.

## 2. Facts, then the script

Find the real cause on two pages that you can open. Write 4 or 5 lines, at most two lines of 18 letters on screen each. Mark the one moment that is the hit. Show the script with the pages before you draw, if somebody is there to read it. A wrong order of cause and result is the most common mistake: check what must happen first.

## 3. Draw

1. Choose the palette first: a ramp for each material (`palettes.js`), then give numbers, never colour codes.
2. Draw the thing from shapes in its own file, one function for each part, back to front. Each function gets the state (`at`, `heat`, `magnet`) and draws it. It does not know the time.
3. In `scene.js` turn time into state. Use `steps(time, 15)`, and `stops` for the hit.
4. Moving things: their own `Pixels` layer, then `stamp` with `outline`.
5. Text only with `S.say`, or the parts in `hud.js`. Then the text check knows about it.
6. Never use `Math.random()` or the clock: use `hash`. The frames are drawn one by one.

## 4. Look, then repair

```sh
node engine/tools/make.mjs examples/<name> --sheet 0,4,8,12,16,20 --out look.png
```

Open `look.png` and check, in this order:

1. The first frame: does something already move, and can you read the question?
2. Cover the text. Can you still see which part does the work?
3. Do the parts look like the real ones? Look at a photo if you are not sure.
4. Does a flying thing cross the caption or the sign? Make the jump smaller.
5. Is there an area with noise where it should be calm? Lower the last number in `ramp`.
6. Is a word too wide? `sign` makes it smaller by itself, captions don't.

Repeat until all are yes. Three rounds are normal.

## 5. Check and render

```sh
node engine/core/render/readcheck.mjs examples/<name>/index.html --aspect 9:16
node engine/tools/make.mjs examples/<name> --out <name>.mp4 --tune bright
```

Take three frames out of the finished MP4 with ffmpeg and look at them. Then say what you made, how long it is, where the facts come from, and what you did not check.

For letters: a scene file has `draw(p, t)` and `status(t)`. Paint from back to front with `p.paint(mask, colour, letters, value)`. Keep lines under 71 letters, because people read them in the video.

## Never

- Characters, sounds or fonts from real games.
- The drawings or words of a creator. Take the form, write your own things.
- Two pixel sizes in one picture, soft edges, smooth zooms, colours that are not in the palette.
