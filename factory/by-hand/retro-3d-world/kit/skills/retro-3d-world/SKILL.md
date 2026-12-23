---
name: retro-3d-world
description: Makes finished vertical videos (1080x1920 MP4) that look like PlayStation 1 or PlayStation 2 games, drawn by code. Two forms - "Choose a ..." with four turning things that each have a gift and a catch, and "what ... must feel like" with a slow walk through a quiet place. Use when somebody asks for PS1, PS2, low poly, retro 3D, liminal or old video game worlds.
---

# Retro 3D world

Work in the kit folder (the one with `RECIPE.md` and `engine/`). Read `RECIPE.md` once before you start. All numbers are there.

## 1. Choose the form

- The person names a group of things (plants, keys, planets, jobs): **choose**.
- The person names a place or a feeling: **feel like**.
- They have AI clips already: only run `engine/tools/ps1_clip.py`.

Don't ask more than one question. If the topic is clear, start.

## 2. Write the text first, and show it

Choose: a title, four names, four gifts, four catches, a last question. Check each line: at most 27 letters in a line, at most two lines. The catch must come from the same idea as the gift. Feel like: one sentence of at most 40 letters, and three shots with a time of day each.

## 3. Build

1. Copy the nearest example: `cp -R examples/choose-a-breakfast examples/<name>` or `examples/a-quiet-harbour`.
2. **Choose:** write one builder for each thing in `props.js`. A builder gets `(root, look)`, adds meshes to `root`, and may return `(t, alone) => {}` for movement. Fit it into a ball of 1.1 around the middle. Use `lathe` with 8 to 12 sides for round things, `sheet` for flat things, `tex` for textures of 32 to 64 pixels. One clear colour for each thing, and all four different.
3. **Feel like:** change `height`, `path` and `shore` (the land), then what stands on it, then `DAYS` (the light), then the camera in `pose`. Parts are in `engine/retro3d/world.js`. The sea is always at height 0.
4. Make every movement from `t` only. Never use `Math.random()` or the clock: use `hash` or `rng`. The frames are drawn one by one.

## 4. Look, then repair

```sh
node engine/tools/make.mjs examples/<name> --sheet 1,6,8,14,20 --out look.png
```

Open `look.png` and check, in this order:

1. Can you name each thing in one second, without the text? If not, make the outline simpler and larger. Don't add details.
2. Does a thing touch the title, a number or the edge? Make it smaller (`size` in the item).
3. Is it too dark or too bright? Change the lamps. Keep the brightest face under white, or the dither disappears.
4. Are the four things equally large to the eye?
5. Feel like: is something near, something in the middle and something far away in each shot?

Repeat until all are yes. Three rounds are normal.

## 5. Check and render

```sh
node engine/core/render/readcheck.mjs examples/<name>/index.html --aspect 9:16
node engine/tools/make.mjs examples/<name> --out <name>.mp4 --mood menu
```

Take three frames out of the finished MP4 with ffmpeg and look at them. Then say what you made, how long it is, and what you did not check.

## Never

- Names, characters, logos, menus or sounds of real games.
- The words or models of a creator. Take the form, write your own things.
- Blur, round shadows, smooth gradients, bloom on the PS1 picture.
- A size that does not fit 1080 x 1920 a whole number of times.
