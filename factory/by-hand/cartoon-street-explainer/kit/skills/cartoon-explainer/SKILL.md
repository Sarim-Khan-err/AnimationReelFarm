---
name: cartoon-explainer
description: Makes a vertical cartoon explainer video (15 to 25 s, 1080x1920 MP4) from a topic, with characters that walk, talk and react. Use it when somebody wants a 2D cartoon with outlined characters, a talking mascot or a flat explainer.
---

# Cartoon explainer

Work in the folder of the kit, the one with `engine/`, `examples/` and `RECIPE.md`. Read `RECIPE.md` once before you start.

## Steps

1. **Topic to facts.** Find a source for every fact and keep the links. If studies disagree, the script says "may". For Islamic topics follow part 9 of `RECIPE.md`: name the source of every verse and story, copy verses from Tanzil letter by letter and never write or change one yourself, and don't show prophets.
2. **Script.** Copy `examples/yawn` to `examples/<name>` and delete `voice.mp3` and `timing.json` in the copy. Write `script.json`: 40 to 60 words, one idea in a sentence. Show the script and the sources to the person and wait for a yes.
3. **Voice.** `node engine/voice/voice.mjs examples/<name>` writes `voice.wav` and `timing.json`. Read `timing.json`: it has the second of every word. If the person records the voice, use `node engine/voice/own-voice.mjs examples/<name> <recording>`.
4. **Look.** Choose one row of the table in part 8 of `RECIPE.md`. Stay with it for the whole video.
5. **Shots.** Rewrite `index.html`. Keep its structure: the cast at the top, one block of actors for each shot, then `show({ shots, sounds })`. Times come from words, `when('line id', 'word')`, never from numbers you guess.
6. **Look at frames.** `node engine/make.mjs examples/<name> --look <times>` with two times for each shot: just after the cut, and at the most important word. Open every picture and check the list below. Repair and look again. Expect two or three rounds.
7. **Render.** `node engine/make.mjs examples/<name>`, then `node engine/core/render/readcheck.mjs examples/<name>/index.html --aspect 9:16`. It has to say `"passed": true`.
8. Give the person the MP4, the script, the list of sources, and what you did not check.

## Actors

```js
const omar = actor({ name: 'omar', kind: 'person', skin: '#c98d63', hair: { style: 'curly', colour: '#33221c' }, top: '#e2703a', outfit: 'hoodie', legs: '#39506b', seed: 2, scale: 1 }, [
  { t: 0, x: 300, pose: 'stand', feel: 'calm', look: [1, 0] },
  { t: when('ask', 'why'), pose: 'shrug', feel: 'doubt' },
  { t: 3, walk: 800, for: 1.4 },
  { t: 5, feel: 'yawn', mouth: ['YAWN', 1.2] },
]);
omar.draw(c, t, voice, ground);
```

- `name` must be the `who` of the script. Then the mouth moves with the voice.
- `kind`: person, dog, mascot. `head`: person, ball, dog, cat. `hair.style`: short, curly, bun, long, scarf, bald. `outfit`: hoodie, stripes, coat, apron, scarf. `limbs`: full, thin. Mascot `shape`: heart, drop, brain, cell, bean.
- An action: `x` (stand here), `walk` + `for`, `back` (walk backwards), `dir` (1 looks right, -1 left), `turn` (0 looks at us, 1 to the side), `pose`, `feel`, `look` [-1..1, -1..1], `mouth`, `jump` (height), `squash`, `hold: (c) => prop(c, 'coffee', {...})`, `hidden`, `over` (seconds for the change).
- A person with `scale: 1` is about 700 px high. `x` is the middle, `ground` is where the feet are.
- Names of objects: an unknown name in `prop()` prints the whole list.

## Look at every frame for this

- Nothing is empty: no black edge, no missing face, no character outside the frame by accident.
- Heads are below the captions. Hands don't cover the face of somebody else.
- You see who speaks: that mouth moves, and the others look at them.
- The pose can be read as a shadow. If not, move the arm away from the body.
- Something important is never in the lowest fifth.
