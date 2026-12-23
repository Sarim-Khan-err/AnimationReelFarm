---
name: stickman-explainer
description: Makes a vertical stickman explainer video (15 to 30 s, 1080x1920 MP4) from a topic, with a hand-drawn line that shakes and objects that draw themselves. Use it when somebody wants a stick figure, doodle, whiteboard or sketch explainer.
---

# Stickman explainer

Work in the folder of the kit, the one with `engine/`, `examples/` and `RECIPE.md`. Read `RECIPE.md` once before you start.

## Steps

1. **Topic to facts.** Find a source for every fact and keep the links. If studies disagree, the script says "may".
2. **Script.** Copy `examples/wrinkles` to `examples/<name>` and delete `voice.mp3` and `timing.json` in the copy. Write `script.json`. Show the script and the sources to the person and wait for a yes.
3. **Voice.** `node engine/voice/voice.mjs examples/<name>` writes `voice.wav` and `timing.json` with the second of every word. If the person records the voice, use `node engine/voice/own-voice.mjs examples/<name> <recording>`.
4. **Page.** Choose one row of the table in part 5 of `RECIPE.md` and keep it.
5. **Drawings.** Rewrite `index.html`. Keep its structure: drawings of this video, figures with their cues, then `show({ page, shots, sounds })`. Every drawing starts on a word: `grow(t, when('line id', 'word'), seconds)`.
6. **Look at frames.** `node engine/make.mjs examples/<name> --look <times>` with two times for each shot: in the middle of a drawing, and when it is done. Open every picture. Repair and look again.
7. **Render.** `node engine/make.mjs examples/<name>`, then `node engine/core/render/readcheck.mjs examples/<name>/index.html --aspect 9:16`. It has to say `"passed": true`.
8. Give the person the MP4, the script, the list of sources, and what you did not check.

## The parts

```js
draw(c, curve([[0, 0], [80, -40], [160, 0]]), { width: 9, k: grow(t, 2), fill: '#7fb9dc', seed: 4 });
draw(c, new Ink().moveTo(0, 0).lineTo(0, 200).quadraticCurveTo(40, 260, 90, 200), { ink: '#cf3032' });
draw(c, new Ink('M-40,0 L40,0 L0,60 Z'), { fill: '#f0b93a', hatch: { colour: '#b98a1e' } });
prop(c, 'umbrella', { x: 800, y: 760, size: 260, k: grow(t, when('rain', 'umbrella')), colour: '#cf3032' });
circle(c, x, y, 90, 80, k); cross(c, x, y, 100, k); arrow(c, [x1, y1], [x2, y2], k); word(stage, 'pore', x, y, { size: 78 });
const hero = figure({ extra: 'scarf', scale: 1.25 }, [{ t: 0, x: 300, pose: 'think' }, { t: 2, walk: 700, for: 1.2 }, { t: 3.4, pose: 'point', feel: 'happy', look: [1, 0] }]);
hero.draw(c, t, voice, 1440); // the last number is the ground
```

- Give every shape its own `seed`, or lines shake in step and look like a machine.
- A figure with `scale: 1` is about 530 px high. `appear: 0.6` lets it draw itself. `name` has to be the `who` of the script if more than one person speaks.
- `extra`: scarf, cap, bun, hair, glasses, one or a list, or your own function. `eyes`: dots or round. `body`: a colour gives it a shirt.
- An unknown name in `prop()` prints the list of all objects.

## Look at every frame for this

- Half of the page is empty. Drawings are between 480 and 1500 px, captions above them.
- The line is wobbly but the shape is clear. If a small shape falls apart, lower `shake`.
- No red mark covers a face.
- No bars or curves that suggest numbers you don't have.
