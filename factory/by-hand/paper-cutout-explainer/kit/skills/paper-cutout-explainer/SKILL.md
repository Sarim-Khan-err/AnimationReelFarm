---
name: paper-cutout-explainer
description: Makes a vertical paper cutout explainer video (20 to 40 s, 1080x1920 MP4) from a topic, with torn paper, shadows, jointed puppets and museum pictures that are free to use. Use it when somebody wants a paper, collage, cutout, stop-motion or Vox-like explainer.
---

# Paper cutout explainer

Work in the folder of the kit, the one with `engine/`, `examples/` and `RECIPE.md`. Read `RECIPE.md` once before you start. For a religious topic, part 10 of it comes before everything else here.

## Steps

1. **Topic to facts.** Find a source for every fact and keep the links. If it isn't sure, the script says "probably".
2. **Script.** Copy `examples/clockwise` to `examples/<name>` and delete `voice.mp3`, `timing.json` and `pictures` in the copy. Write `script.json`. Show the script and the sources to the person and wait for a yes. Never write or change a verse: ask the person for the text and its source.
3. **Voice.** `node engine/voice/voice.mjs examples/<name>` writes `voice.wav` and `timing.json` with the second of every word. If the person records the voice, use `node engine/voice/own-voice.mjs examples/<name> <recording>`.
4. **Pictures.** `node engine/tools/pictures.mjs "<words>"` lists museum pictures under CC0. Take one or two: `--take met:8026 examples/<name>`. Open each file and look at it: is it what the title says, and is nobody on it who must not be shown? For pictures from other places follow part 6 of `RECIPE.md`.
5. **Scenes.** Choose one row of the table in part 9 of `RECIPE.md`. Rewrite `index.html` and keep its structure: pieces, puppets with their cues, then `show({ scenes, sounds })`. Every piece lands on a word: `put(t, when('line id', 'word'))`.
6. **Look at frames.** `node engine/make.mjs examples/<name> --look <times>` with two times for each scene: when the first piece lands, and at the end. Open every picture. Repair and look again.
7. **Render.** `node engine/make.mjs examples/<name>`, then `node engine/core/render/readcheck.mjs examples/<name>/index.html --aspect 9:16`. It has to say `"passed": true`.
8. Give the person the MP4, the script, the list of sources, the picture credits for the description, and what you did not check.

## The parts

```js
const hill = cut(smooth([[-100, 1400], [500, 1320], [1180, 1390], [1180, 2000], [-100, 2000]]), { colour: PAPER.ochre, seed: 4 });
hill.draw(c, { lift: 2 }); // x, y, turn, scale, flip, lift 0 to 4, alpha
const card = cut(rect(-235, -235, 470, 470), { colour: PAPER.white, seed: 5, print: (c) => c.drawImage(photo(img, 430, 430), -215, -215, 430, 430) });
const p = put(t, when('before', 'time')); if (p.on) card.draw(c, { x: 700, y: 900, scale: p.scale, turn: p.turn, lift: p.lift });
tape(c, x, y, 130, -0.5); pin(c, x, y, 14);
const lamp = await thing('lamp'); lamp.draw(c, { x: 800, y: 700, size: 260, lift: 2 }); // the names are in engine/third_party/collage-motion/objects
const nora = puppet({ skin: '#c48e64', top: PAPER.orange, legs: PAPER.navy, style: 'long', scale: 1.12, seed: 1 }, [{ t: 0, x: 200 }, { t: 1, walk: 500, for: 1.2 }, { t: 2.4, pose: 'point', feel: 'happy', look: [1, 0] }]);
nora.draw(c, t, voice, 1590); // the last number is the ground
```

- Make pieces once, outside of `draw`. A piece that is cut again in every frame makes the render very slow.
- Give every piece its own `seed`, or two edges are the same.
- A puppet with `scale: 1` is about 640 px high. `style`: short, long, bun, or null for no hair. `hat`: cap, turban, scarf, with `hatColour`. `beard` and `robe` are colours. `drop: 700` lets it fall into the picture.
- A scene with `cut: 'cut'` changes without a tear.
- `look: { none: true }` in `show()` turns the captions off, if you write the text yourself.

## Look at every frame for this

- Every edge is rough, every shadow falls to the lower right, no colour is flat.
- The captions cover no face and no object, and no piece covers a number or a label that people have to read.
- The picture and the voice say the same. Check directions, numbers and maps twice.
- Every picture is in `pictures/credits.json`.
