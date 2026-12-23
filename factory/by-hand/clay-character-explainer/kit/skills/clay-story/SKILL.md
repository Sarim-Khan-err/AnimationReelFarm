---
name: clay-story
description: Makes a vertical stop-motion film with clay characters, from an idea to a finished MP4 with voice, captions and sound. Use it when somebody wants a clay, claymation, plasticine or puppet style short, or wants to change one made with this kit.
---

# Clay story

You make a vertical film (1080 x 1920) of 8 to 30 seconds with people of clay. Work in the folder of the kit. Read `RECIPE.md` before you write a story: it has the numbers.

## Before you start

Run `node --version` (20 or newer), `ffmpeg -version` and `uv --version`. If `engine/node_modules` is missing, run `npm install` in `engine`.

Choose the way:

- **Code** (free, normal choice): one or two people from the chest up who look, wait, talk and react.
- **AI clips**: animals, crowds, walking through places. Follow `PROMPTS.md` and use `engine/ai.mjs`. You write `film.json` and the prompts; the person makes the clips with their own account. Never enter an account, a key or a payment.

## 1. The story

1. Ask for the subject if there is none. One question is enough.
2. Write 50 to 60 words for 20 to 25 seconds, with the five parts of the recipe. One sentence per line in `examples/<name>/words.txt`. Pauses: `[0.5]`. Another voice: `[bm_lewis]` at the start of the line.
3. True story: check each fact in two sources and write `examples/<name>/SOURCES.md`. Take out what you cannot check. Invented story: say so in the first line of `words.txt`.
4. Show the text to the person and wait for a yes. A change is cheap now and expensive later.

## 2. The voice

```bash
uv run engine/voice.py examples/<name>
```

It prints the length and the words per minute. Aim for 140 to 160. `voice.json` has every word with its start and end. All cuts use it, so never write a time by hand when a word can give it.

## 3. The story file

Start from a copy of `examples/potter/story.js` (one set, two people). `examples/knocker-upper/story.js` shows walking, throwing things, a window, a bed and day and night.

```js
export const meta = { captions: 'clay', lens: { bright: 1.15, rich: 0.96, open: 0.05, most: 0.011, dark: 0.28, shade: 0.85 } };
export async function build({ THREE, scene, at, line, loud }) {
  // at('word', 2) = start of the second time this word is said. line(3) = { start, end } of line 4. loud(t) = 0..1
  return {
    seconds,                                          // the end of the film
    sounds: [{ t: 1.2, sfx: 'pop', gain: 0.4 }],
    each(pose, now) { /* boil, flicker, put every person back to rest */ },
    shots: [{ from: 0, sets: [group], focus: [0, 0.5, 0.35],
      camera: { at: [x, y, z], look: [x, y, z], fov: 30, to: { at, look } },
      pose(t, k, now) { /* t: seconds in this shot, k: 0..1, now: seconds in the film */ } }],
  };
}
```

People: `character({ long, wide, nose, skinColour, brow, moustache, beard, coat, shirt, scarf, hair, hairStyle: 'short' | 'sides' | 'bun', hat: { kind: 'cap' | 'night' | 'wrap', colour } })`.

| Call | What it does |
|---|---|
| `p.look(x, y, cross)` | where the eyes look, -1 to 1. `cross` 0.05 to 0.12 |
| `p.lids(open)` | 0 shut, 0.55 calm, 1 awake |
| `p.lids(p.blink(t, 0.55, [0.7, 2.1]))` | the same with blinks at these seconds |
| `p.brow(up, tilt, odd)` | up 0.05 is a lot. tilt + is worried, - is angry. odd lifts one |
| `p.mouth('round')`, `p.talk(loud(now), pose)` | a fixed mouth, or a mouth that follows the voice |
| `p.grab(0, [x, y, z])` | puts a hand at a point. 0 is his right hand |
| `p.squash(0.93)` | flat; 1.05 is tall |
| `p.head.rotation.set(x, y, z)` | turns the head, up to 0.3 |

Things: `make(shape, [x0, y0, z0, x1, y1, z1], colour, { seed, detail, lumps, dents })` with shapes from `sd` and `op` (sphere, ellipsoid, capsule, box, torus, cylinder, coil; blend, carve, union, intersect). The bounds must hold the whole shape with 0.03 to spare, or it is cut off flat. Sets: `bricks`, `cobbles`, `house`, `windowFrame`, `lampPost`, `bed`, `wallpaper`, `candle`, `curtain`, `coin`, `sky`, `moon`, `lamps`.

Rules for motion: use `steps(t, [[0, a], [0.5, b]])`, never a smooth slide. Eyes first, head two poses later. Move, then hold for 4 to 8 poses.

One person can stand in several sets. Add the person to the set of the shot at the start of `pose`, as the examples do.

## 4. Look, change, look again

```bash
node engine/render.mjs examples/<name> --sheet 12 --out sheet.png
node engine/render.mjs examples/<name> --still 3.2 --out still.png
```

Open the pictures. Check, and correct what is wrong:

- The story is clear without sound.
- Heads and hats are whole. Nothing pokes through a face, a lid or a coat.
- The hand touches the thing it holds.
- No caption covers a mouth or a hand. No title covers a hat.
- The face is the brightest and sharpest part.
- Fingerprints are visible on the face in a still picture.
- At a cut, the size of the face or the place changes. If neither changes, take out the cut.

Then look at one still for every shot in full size.

## 5. Sound and film

```bash
node engine/render.mjs examples/<name> --sounds
uv run engine/sound.py examples/<name>
node engine/render.mjs examples/<name> --out <name>.mp4
```

Sounds: click, pop, whoosh, chime, impact, stomp, riser, sub_drop, typewriter, marker. A file `sounds/tick.wav` in the story is `sfx: 'tick.wav'`. Music: `--music bento_warm | minimal_pad | docu_drone | editorial_pulse | none`.

Take four pictures out of the finished file with ffmpeg and look at them. Then tell the person where the file is, how long it is, which facts have which source, and what you did not check. You cannot hear the film. Say so and ask them to listen once.

## Never

- Show a real living person, or a brand, or a character that belongs to somebody.
- Copy a character of a creator. Make new people in the same kind of clay.
- Use somebody's voice without a clear yes from that person.
- Say that a story is true when it is invented.
