---
name: toy-world-explainer
description: Makes a vertical 3D video (15 to 40 s, 1080x1920 MP4) in a small toy town with round-eyed clay people, mud-brick houses, soft light and tilt-shift. Use it when somebody asks for a toy world, a miniature town, a diorama story or little 3D people who explain something.
---

# Toy world explainer

Work in the folder of the kit, the one with `engine/`, `examples/` and `RECIPE.md`. Read `RECIPE.md` and `examples/cool-town/scene.js` once before you start.

## Steps

1. **Facts.** Find a source for every fact and keep the links in `sources` of `story.json`. For religious topics follow part 8 of `RECIPE.md`.
2. **Script.** Copy `examples/cool-town` to `examples/<name>`. Delete `voice.wav`, `timing.json` and `out/` in the copy. Write `story.json`: 60 to 85 words, one line for one shot, one word in `mark`. Show script and sources to the person and wait for a yes.
3. **Cast.** One hero with one colour. Two or three others in other colours. Don't copy the figures of a channel.
4. **Scene.** Write `scene.js`: build everything once at the top, then return one entry for each shot id.
5. **Sheet.** In `engine/`: `node studio/make.mjs ../examples/<name> --sheet`. Open the sheet and check the list below. Repair, look again. Expect three to five rounds. Use `--sheet --shot <id>` for one shot and `--still <second>` for a sharp picture.
6. **Render.** `node studio/make.mjs ../examples/<name>`. Then look at frames around every cut. Check the text: `PYTHON=.venv/bin/python node core/render/readcheck.mjs ../examples/<name>/index.html --aspect 9:16` has to say `"passed": true`.
7. Give the person the MP4, the script, the sources, and what you did not check.

## One shot

```js
relax: {
  show: [day, home, hero.root],            // whole objects. Everything else is hidden
  look: 'toy-day',                         // from looks.js. grade: { exposure: 1.1 } changes single values
  enter() { setCut([0, 0, 1], 0.9); },     // once, at the start: opens the house. Every shot begins without a cut
  frame({ t, d, u, at }) {                 // t: seconds in the shot, d: its length, u: 0..1, at('word'): when the word is said
    hero.root.position.set(0.3, 0.12, 0.3);
    hero.set({ smile: 1, brow: 0.7, look: [0, 0.2], left: [0.36, 0.9, 0.14], blink: 0 });
    return {
      from: [0.1, 1.05, 2.6], to: [0.3, 0.9, 0.2], fov: 34,
      size: 2.6,                           // radius around `to` that gets light and shadow. Too small: flat areas
      blur: 0.03,                          // opening of the lens: 0.03 for a person, 0.3 for a town
      tilt: { blur: 7, at: 0.5, band: 0.25 },
    };
  },
},
```

`frame` runs up to 32 times for one picture, for motion blur. It must depend only on its input: no counters, no `Math.random()`, no `Date`. Use `dice(seed)` at the top for random places.

`left` and `right` are places for the hands, in the space of the person: x to the person's left side (right in the picture), y up, z forward. Arms are 36 cm long.

## Making things

- `clay('#colour')` is the material, `dress(mesh, material)` puts it on a mesh with shadows and cut faces.
- `block(w, h, d, { r, amount })` is a box with round edges, `orb(r)` a ball, `turned([[radius, height], ...])` a pot or dome, `stick(r, h)` a rod.
- Only closed shapes can be cut. People are never cut.
- To put a thing into a hand: `hero.hold.right.add(fan)`.

## Check every sheet

- The first picture already shows a person with a problem or a movement.
- Faces are visible and not covered by the caption or a hat. Eyes look at the thing the voice names.
- Nobody stands in a wall, no feet in the air, nothing black.
- The town shot has a narrow sharp band, and the hero or a bright colour is in it.
- Two shots after each other look different.
