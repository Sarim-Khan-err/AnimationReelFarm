# How the pixel explainer look is made

Numbers marked **(measured)** come from the public covers and posts of the creators in this category, December 2026. **(source)** means a page in `kit.json` says it. **(ours)** is our own choice.

## 1. The script

- One question about a thing that everybody knows. "How does a ... work?", "Why do you ...?", "What happens if ...?"
- 25 to 37 seconds (measured on five videos). Our examples are 23 and 14 seconds.
- Five steps: the question while something already moves, open the thing, two or three causes in a row, the hit, the answer in at most five words.
- One sentence for each picture, at most two lines of 18 letters (ours). Each picture stays for 2 to 5 seconds.
- End on something that people repeat to others: "No motor. One spring."
- Check each fact on two pages before you draw it. If a number is only an example, say so.

## 2. The grid

Choose one grid and use it for everything: drawing, text, frames and movement.

| Grid | Larger by | Used for |
| --- | --- | --- |
| 135 x 240 | 8 | The body style (measured) |
| 180 x 320 | 6 | Between the two: figures and landscapes (ours) |
| 270 x 480 | 4 | Machines with many parts (measured) |
| 360 x 640 | 3 | The finest one we saw (measured) |

Only sizes that fit 1080 x 1920 a whole number of times. Make it larger without smoothing. An even factor (4, 6, 8) also keeps the colours sharp in the MP4, because video stores colour in blocks of 2 x 2.

Never mix two pixel sizes in one picture, and never turn or scale the finished picture.

## 3. The colours

- 16 to 32 colours for the whole video. The toaster uses 32, the skin 20.
- Build them in ramps: 4 to 7 steps from dark to light for each material. In each ramp turn the hue a little: shadows to blue or purple, lights to yellow (source).
- 3 or 4 steps are enough for one surface (measured).
- Dither only where two steps meet (measured on the body style): `ramp(list, value, 0.35)`. Use 0.6 to 0.9 for metal, air and glow.
- A dark outline, 1 pixel, around each thing (measured). Not pure black: ours is `#161226`.
- One warm colour for what matters. Everything else is quieter.

**Palettes by others.** The PICO-8 palette is free (CC0) and in the kit. Lospec lists thousands more. It gives no licence for all of them together, so open the page of the palette, read it, and name its author. Download the `.hex` file there and use `fromHex`.

## 4. The game screen (270 x 480, in art pixels)

| Part | Place and size |
| --- | --- |
| Sign | From y 38, 218 wide, 118 high. Cream face, black and yellow edge. Slab letters: first line 20 px, the noun 34 px in orange-red |
| Pill on the left | y 44. Says how time runs: `INSIDE`, `24 X FASTER`, `SLOW MOTION` |
| Display on the right | y 40. One number that changes |
| Caption | Lines at y 92 and 119, 32 px, white with a dark outline |
| The thing | y 190 to 392, in the middle |
| Labels | A white plate with a line to the part. At most one at a time |
| Bottom | Below y 440 only table or floor: apps put their buttons there |

The sign with the noun in another colour, the pill, the number and the striped edge are what makes it look like this category (measured). Give the edge or the sign the form of your topic.

**Fonts** (all free): Alfa Slab One for the sign, VT323 at 32 px for captions, Silkscreen at 16 px for labels, Press Start 2P at 8 or 16 px for numbers and for all text on the 135 grid. The code draws them small and makes each pixel on or off. VT323 below 32 px fills up in m and w.

## 5. Movement

- 15 poses a second for machines, 10 for the body (ours). Both fit into 30 frames. 12 does not: some poses stay for 2 frames and some for 3.
- A run in 8 pictures: 80 thousandths of a second for each. In 4 pictures: 160 (source). 6 pictures is a good start.
- Move in whole pixels only.
- Draw a moving thing on its own layer, then put the layer down (`stamp`). The dither then moves with the thing.
- **A hit** has four parts: silence before it, the picture stops for 0.2 seconds, then it shakes 6 pixels for 0.3 seconds, then small bits fly. A small click: 2 pixels for 0.12 seconds (all ours).
- Before a thing jumps it goes the other way or waits. After it lands it swings a little.

## 6. Cuts

- Open the thing with a bright line that moves over it in 0.8 seconds. Better than a cut: people see that it is the same thing.
- `dissolve`: the picture goes away in the 4 x 4 pattern. `iris`: a circle closes.
- No fades, no blur, no zoom.

## 7. Sound

`chip.py` has the voices of an 8-bit console: two pulse waves, one stepped triangle for the bass, one noise, and 16 steps of volume. Your scene gives the times:

```js
events: [{ t: 5.5, sfx: "clack" }, { t: 13.8, sfx: "silence", time: 3.2 }, { t: 17, sfx: "boing" }]
```

- One sound for one action, always the same one.
- Stop the music one to three seconds before the hit.
- Level: -14 LUFS, set by `make.mjs`.
- In a browser, [ZzFX](https://github.com/KilledByAPixel/ZzFX) (MIT) does the same for single sounds.

## 8. Pictures made of letters

One creator in this category works like this: the picture on top, the Python code that makes it below.

- 135 x 162 letters of 8 x 8 pixels, 1080 x 1296 in all. The code window has the last 624 pixels (measured, about).
- From empty to full: `" .:-=+*#%@"` (source). For things with a clear surface choose the letter by hand: `=` for wood, `/` for rain, `#` for glass.
- Each letter has its colour, with 45 percent of the same colour behind it (ours). Less looks sharper on a computer and too dark on a phone.
- One clear colour for the main thing. Ours: a red umbrella in a blue night.
- A small line on top with the time, one at the bottom with numbers from the scene.
- The code in the window is the real file. It scrolls from the first to the last line in the length of the video. Keep lines under 71 letters.
- 10 to 15 seconds, no words needed.

## 9. The second way: AI pictures

Use it for people, animals and landscapes that are too hard to draw in code. An AI picture only looks like pixel art: its pixels have different sizes and thousands of colours. Repair it in two steps.

```sh
python3 -m pip install proper-pixel-art
ppa picture.png -o small.png -c 32
python3 engine/tools/to_pixels.py small.png --out finished.png --palette kitchen --dither 0
```

The first tool finds the real grid. We tried it on a blurred copy of our own frame: it found 271 x 469, the truth was 270 x 480. So lines can move by some pixels. Look at each result. For a normal film clip skip the first step and use `--palette auto:24 --dither 0.4`.

Other free tools (all MIT): [pixelfx](https://github.com/patch-gg/pixelfx) for fire, smoke and explosions as code, [pixelcore](https://github.com/xikhar/pixelcore) for landscapes with real light, [ascii-diorama](https://github.com/JDhruv14/ascii-diorama) for 3D worlds made of letters.

## 10. Before you publish

- Make the frame as large as you can and look at one edge. Is every step one full pixel?
- Look at it on a phone. Can you read the smallest label?
- Turn the sound off. Is the story still clear?
- Stop at the hit. Does this one frame make somebody curious? Use it as the cover.
- No characters, sounds or fonts from real games.
