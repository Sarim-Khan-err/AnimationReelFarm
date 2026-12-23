---
name: 3d-cutaway-explainer
description: Makes a vertical 3D explainer video (15 to 40 s, 1080x1920 MP4) that opens a body, a machine or an everyday object and shows how it works. Use it when somebody asks for a 3D cutaway, an anatomy video, a "what happens inside" or "how does it work" short.
---

# 3D cutaway explainer

Work in the folder of the kit, the one with `engine/`, `examples/` and `RECIPE.md`. Read `RECIPE.md` and `examples/hiccup/scene.js` once. For a machine read `examples/lock/scene.js` too.

## Steps

1. **Facts.** Find a source for every fact, two for medical facts. Keep the links in `sources` of `story.json`.
2. **Script.** Copy the nearer example to `examples/<name>`. Delete `voice.wav`, `timing.json` and `out/` in the copy. Write `story.json`: 70 to 100 words, one line for one shot. Show script and sources to the person and wait for a yes.
3. **Parts.** List what every shot needs. Organs: `engine/models/README.md` says how to get more. Machines: build them from `props.js`.
4. **Scene.** Write `scene.js`: build everything once at the top, then return one entry for each shot id.
5. **Sheet.** In `engine/`: `node studio/make.mjs ../examples/<name> --sheet`. Open the sheet and check the list below. Repair, look again. Expect three to five rounds. Use `--sheet --shot <id>` for one shot and `--still <second>` for a sharp picture.
6. **Render.** `node studio/make.mjs ../examples/<name>`. Then look at frames around every hit and every cut. Check the text: `PYTHON=.venv/bin/python node core/render/readcheck.mjs ../examples/<name>/index.html --aspect 9:16` has to say `"passed": true`.
7. Give the person the MP4, the script, the sources, the credit lines for the models, and what you did not check.

## One shot

```js
rush: {
  show: [room, body, air],                 // whole objects. Everything else is hidden
  look: 'bright-room',                     // from looks.js. grade: { exposure: 1.2 } changes single values
  enter() { setCut([0, 0, 1], 0.05); },    // once, at the start. Every shot begins without a cut
  frame({ t, d, u, at }) {                 // t: seconds in the shot, d: its length, u: 0..1, at('word'): when the word is said
    air.at(t, smooth(0, 0.2, t - at('rushes')));
    return {
      from: [0.6, 1.5, 1.2], to: [0, 1.4, 0], fov: 30,   // camera, in metres
      size: 0.6,                           // radius around `to` that gets light and shadow. Too small: black areas
      focus: 1.3, blur: 0.004,             // distance of the sharp plane, opening of the lens in metres
      shake: 0.01 * Math.exp(-t * 8),
      over: (x, { project, stage }) => label(x, project, [0, 1.3, 0.1], 'Diaphragm', { show: 1, stage }),
    };
  },
},
```

`frame` runs up to 32 times for one picture, for motion blur. It must depend only on its input: no counters, no `Math.random()`, no `Date`.

## Cuts

- `dress(object, material)` gives a mesh its material and its cut face. A mesh with a material but without `dress` stays open when it is cut.
- Only closed shapes can be cut. For an open sheet, set `cuttable: false` or give it thickness.
- Empty space inside a solid: `dress(group, material, { holes: [closedMesh], holeMaterial })`. Holes must not overlap by more than a hair.
- A part inside another part needs a higher `order` in its material.
- People from `person()` are never cut. Use `ghost()` and put organs inside.

## Check every sheet

- The first picture already shows something happening.
- The thing the voice names is the biggest or the brightest.
- No caption covers it. Nothing is cut off, black, or in the air.
- Two shots after each other look different.
- Organs sit where they belong. Left and right are not swapped: the left lung is on the right side of a picture from the front.

## Limits

- No real people, brands, logos or characters. No frames from other videos.
- Don't call it medical advice.
- Hair, cloth and liquids are simple in the browser. When they carry the shot, use `blender/cutaway.py` as a start.
