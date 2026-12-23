# How the retro 3D look is made

Numbers marked **(measured)** come from the public covers and posts of the creators in this category, December 2026. **(source)** means a page in `kit.json` says it. **(ours)** is our own choice.

## 1. Pick one of the two forms

**Choose.** A question, four things in a grid, then each one alone with what it gives and what it costs. People answer in the comments with a number.

**Feel like.** One sentence, "what ... must feel like", over a slow walk. No story, no lesson. The place does the work.

## 2. The script

Choose:

- Title: "Choose a ..." and one or two words. At most 18 letters in a line.
- Each thing: a name, a gift, a catch. At most 27 letters in a line, at most two lines each (ours).
- The gift is something everybody wants. The catch comes from the same idea: coffee, "You are never tired again.", "You also never dream again."
- Mix the catches: one sad, one funny, one that is almost fine. If one thing is clearly the best, nobody discusses.
- Length: the creator's videos are 109 and 116 seconds long (measured). Our example is 28.4 seconds: 3.6 for the title, 5.4 for each thing, 3.2 for the end (ours). For the long form, make `each` 25 and give each thing four or five sentences.

Feel like: one sentence in small letters, in the first shot only. Three shots of 4.6 seconds (ours).

## 3. The PS1 picture

This is what the machine did, and what `psx.js` does.

| What you see | Why | Number |
| --- | --- | --- |
| Large pixels | A TV picture of 256 to 640 by 240 or 480 (source) | We draw 360 x 640 and show every pixel 3 times larger. That is close to the covers (measured) |
| Corners jump | The graphics chip takes whole pixel positions only (source) | `snap: 1`. Set 2 for more jumping |
| Textures bend | It blends texture places straight across the screen, without depth (source) | `affine: 1`. Large flat faces bend most, so cut a floor into 6 x 6 pieces or more |
| Hard texture pixels | It has no texture filter (source) | Textures of 32 to 128 pixels, 16 colours |
| A 4 x 4 pattern in the colours | 24-bit colour plus a small table, cut to 5 bits for each of red, green and blue (source) | Table: -4 0 -3 1 / 2 -2 3 -1 / -3 1 -4 0 / 3 -1 2 -2 |
| Few steps of light | The covers show about 16 steps for each colour, not 32 (measured) | `levels: 16`. The real chip: 32 |
| Light by corner or by face | The maths chip has three lamps and one colour for the shadow side (source) | At most 3 `lamps` |
| Fog | It mixes a far colour in by depth, at each corner (source) | Near 12, far 27 in the curtain room (ours) |
| Glass, steam, shadow | Four ways to mix: half, add, subtract, a quarter (source) | `mode: "half"`, `"add"`, `"quarter"` |

Text and flat pictures were never dithered on the real chip (source). That is why the title is clean and the room is not.

**Models.** 10 to 12 sides for large round things (measured on the capsules), 8 for small parts (ours). Flat faces: every face has one light. A bright line at the edge where the light hits. The whole breakfast scene has 4,974 triangles.

**Rooms.** Dark, simple, a little wrong: no door, no lamp to be seen.

| Room | Colours |
| --- | --- |
| `curtain` | Dark red cloth, a floor with a pattern, warm light from the front |
| `fog` | Night blue, a checkered floor that ends in fog |
| `stars` | Black with single white pixels |

**Layout** in parts of the picture (measured, then rounded):

- Title: middle, 0.18 to 0.22 from the top. Bold letters without serifs, cream, with a hard black shadow, 7 px right and down.
- Things: two columns at 0.275 and 0.725, two rows at 0.385 and 0.66.
- Numbers 01 to 04: small, under each thing, at 0.51 and 0.79.

**Motion.** Everything turns at the same speed, about one turn in 4.7 seconds (ours), and floats a little up and down. One thing comes to the front in 0.5 seconds, the others sink. No camera move. The turns end where they started, so the video loops.

## 4. The PS2 picture

The next machine is softer. Corners don't jump and textures don't bend.

| What | Number |
| --- | --- |
| Size | Real games: around 640 x 448, shown in half pictures (source). Here 432 x 768, scaled up soft |
| Textures | 64 to 256 px, painted, soft |
| Leaves and flowers | Flat cards with cut-out edges. 24 to 40 cards make a tree |
| Light | One sun, sky light from above, warm light from the ground, all at the corners |
| Air | Fog in the colour of the low sky. It starts at 16 to 26 metres |
| Old TV | A little of the last frame stays (0.16), a small glow (0.2) |

**The walk.** Eye height 1.6 m. Speed 0.7 metres a second: slower than a real walk. The head goes up and down 1.6 cm. The camera looks 14 metres ahead. Lens: 56 to 62 degrees, upright.

**The place.** One path in, one tall thing far away (our lighthouse), something near on both sides, somebody who does something small: walks away, hangs up the washing, fishes. Nobody looks at the camera.

**The light tells the time.** Morning, afternoon, evening: one shot each.

**The text.** Small letters, a wide pixel font, white with a hard black shadow, in the middle of the picture (measured).

## 5. Cuts

Choose: no cuts, only movement. Feel like: hard cuts, no fades.

## 6. Sound

`sound.py` makes everything from waves, at 22,050 Hz with one shared echo.

- Choose: a low pad with two chords. A click when the cursor moves, three rising bells when a thing opens, two low notes one half step apart when the catch comes.
- Feel like: waves, gulls, a soft harp. No clicks. The creator uses film music. Don't use it: you don't have the rights. Put in a piece that you may use.
- Level: -14 LUFS, set by `make.mjs`.

## 7. VHS, only sometimes

`console: { vhs: 0.5 }` adds colour that runs to the side, lines, noise and a torn edge at the bottom. For fear and old memories. Not for the clean "choose" look. For stronger tape faults, put the finished video through [VHS Productions](https://github.com/dmitrykurash/vhs-productions) (MIT, in the browser).

## 8. The second way: AI video

The creator of the "feel like" videos names an AI video service in the posts (measured). Use this way for large landscapes with many details that you can't build in code. [PROMPTS.md](PROMPTS.md) has the prompts. AI clips are too sharp and too smooth, so finish them:

```sh
python3 engine/tools/ps1_clip.py clip.mp4 --out finished.mp4 --grid 360x640 --fps 15
```

Use code when the same thing has to look the same in each video, when you want exact text, or when you don't want to pay for each try.

## 9. Before you publish

- Look at the video on a phone, at arm's length. Can you read the catch?
- Stop at any frame. Do you see the pattern of the dither? If not, a scale step made it soft. Only use sizes that fit 1080 x 1920 a whole number of times.
- No real game names, logos, characters or menus. The look is free, the games are not.
