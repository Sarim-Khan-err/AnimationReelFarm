---
name: cartoon-story
description: Makes a vertical 3D cartoon film with characters who show feelings, from an idea to a finished MP4 with voice, captions and sound. Use it when somebody wants a 3D character story, a glossy toy style short, a picture-book style short or a faceless desert story, or wants to change one made with this kit.
---

# Cartoon story

You make a vertical film (1080 x 1920) of 7 to 35 seconds. Work in the folder of the kit. Read `RECIPE.md` before you write a story: it has the numbers.

## Before you start

Run `node --version` (20 or newer), `ffmpeg -version` and `uv --version`. If `engine/node_modules` is missing, run `npm install` in `engine`.

Choose the look: `night` (glossy, dark, glowing faces), `story` (picture book with lines) or `desert` (people without a face). Then choose the way:

- **Code** (free, normal choice): one or two characters in rooms or simple places.
- **AI clips**: crowds, animals, nature, action. Follow `PROMPTS.md` and use `engine/ai.mjs`. You write `film.json` and the prompts; the person makes the clips with their own account. Never enter an account, a key or a payment.

## 1. The story

1. Ask for the subject if there is none. One question is enough.
2. Write 40 to 60 words with the five parts of the recipe. One sentence per line in `examples/<name>/words.txt`. Pauses: `[0.5]`. A character who speaks: `[am_puck]` at the start of the line.
3. True story: check each fact in two sources and write `examples/<name>/SOURCES.md`. Take out what you cannot check. Say it when studies do not agree.
4. A story from Islam: follow "Stories from Islam" in `RECIPE.md` without exception. No prophet in any form. Ask the person for the exact source, or give the link and ask them to open it. Never write a verse or a hadith from memory.
5. Show the text to the person and wait for a yes. A change is cheap now and expensive later.

## 2. The voice

```bash
uv run engine/voice.py examples/<name> --voice am_fenrir --speed 0.9
```

`voice.json` has every word with its start and end. All cuts and moves use it, so never write a time by hand when a word can give it.

## 3. The story file

Start from the example with your look: `forgot` (night, two rooms, walking, a thing that shuts), `not-afraid` (story, one room), `well` (desert, robes, a thing that moves).

```js
export const meta = { captions: 'night', lens: { bright: 1.12, open: 0.035, most: 0.009, glow: 0.5, dark: 0.42 } };
export async function build({ THREE, scene, renderer, at, line, loud }) {
  // at('word', 2) = start of the second time this word is said. line(3) = { start, end } of line 4. loud(t) = 0..1
  useLook('night');                                   // before anything is made
  const he = person({ skin: 0x2b3473, hair: 0x14121c, hairStyle: 'spikes', top: 0xff8a3c, face: 'glow' });
  scene.add(he.root);
  return {
    seconds,
    sounds: [{ t: 1.2, sfx: 'pop', gain: 0.4 }],
    each(pose, now, shot) { he.rest(); },             // always first: back to standing
    shots: [{ from: 0, focus: [0, 1.4, 0.3],
      camera: { at: [0, 1.3, 6.4], look: [0, 1.25, 0], fov: 30, to: { at: [0, 1.3, 5.9], look: [0, 1.27, 0] } },
      pose(t, k, now) { /* t: seconds in this shot, k: 0..1, now: seconds in the film */ } }],
  };
}
```

People: `person({ skin, hair, hairStyle: 'spikes' | 'bob' | 'bun' | 'cap' | 'scarf', top, trousers, shoes, wear: 'hoodie' | 'shirt' | 'dress' | 'robe', face: 'glow' | 'dots' | 'big' | null })`.

| Call | What it does |
|---|---|
| `he.alive(t)` | breath and sway. In every shot |
| `he.walk(steps)` | legs, arms and body for this number of steps. Move `he.root.position` by 0.47 for each step |
| `he.feel(now, [[0, 'calm'], [at('why'), 'confused', { x: 0.5 }]], { loud, blinks: [1.2] })` | the face. `x`, `y`: where the eyes look |
| `he.reach(0, [x, y, z], { hand: 'fist' })` | puts a hand at a point of the world. 0 is his right hand |
| `he.head.rotation.set(x, y, z)` | turns the head. Also `chest`, `hips`, `arms[i].shoulder`, `arms[i].elbow`, `legs[i].hip`, `legs[i].knee` |
| `he.arms[0].hand('point')` | open, fist or point |
| `he.squash(0.92)` | flat; 1.06 is tall |

Things: `form(shape, bounds, colour)` for smooth shapes from `sd` and `op`, `block(w, h, d, colour)`, `ball(r, colour)`, `rod(r, h, colour)`, `at(object, x, y, z, turn)`. Ready ones in `things.js`: sofa, cushion, floorLamp, plant, shelf, clock, fridge, counter, pendant, kettle, scissors, thought, burst, card (a picture drawn with canvas).

Build only what the camera sees. Turn a fact into a thing that changes: a page, a lamp, a door.

## 4. Look, change, look again

```bash
node engine/render.mjs examples/<name> --sheet 12 --out sheet.png
node engine/render.mjs examples/<name> --still 3.2 --out still.png
```

Open the pictures. Check, and correct what is wrong:

- The story is clear without sound, and every face shows the right feeling.
- Hair and head are whole, except in a wanted close shot.
- Nothing pokes through clothes. The hand touches the thing it holds.
- Feet are on the floor. The person does not slide while walking.
- No caption covers a mouth, a hand or the thing the story is about.
- The brightest thing in the picture is the important one.
- At a cut, the size of the person or the place changes.

Then look at one still for every shot in full size.

## 5. Sound and film

```bash
node engine/render.mjs examples/<name> --sounds
uv run engine/sound.py examples/<name> --music minimal_pad
node engine/render.mjs examples/<name> --out <name>.mp4
```

Sounds: click, pop, whoosh, chime, impact, stomp, riser, sub_drop, paper_flip, typewriter, marker. A file `sounds/door.wav` in the story is `sfx: 'door.wav'`. Music: `bento_warm`, `minimal_pad`, `docu_drone`, `editorial_pulse` or `none`.

Take four pictures out of the finished file with ffmpeg and look at them. Then tell the person where the file is, how long it is, which facts have which source, and what you did not check. You cannot hear the film. Say so and ask them to listen once.

## Never

- Use a character, a logo or a brand of somebody else, from a game, a film or a creator.
- Show a prophet, or invent words for a holy text.
- Use somebody's voice without a clear yes from that person.
- Say that a story is true when it is invented.
