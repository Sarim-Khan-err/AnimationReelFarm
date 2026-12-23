# How the clay style is made

Numbers marked **(m)** are measured on the example films of this kit. **(s)** comes from a source, listed at the end. All others are our own choice after comparing pictures.

## 1. What makes people believe it is clay

In this order. If time is short, do the first five.

1. The surface is never clean: fingerprints, small dents, tool lines.
2. Nothing is exactly the same twice: bricks, letters, left and right eye.
3. 12 poses a second. Not 30.
4. The set is small: shallow focus, a big soft lamp close by.
5. Parts are pieces that somebody put on: eyebrows, lids, moustache, buttons.
6. Mouths are swapped, not bent.
7. The surface moves a little on every pose, and the lamp flickers a little.

## 2. The story

- 50 to 60 words for 20 to 25 seconds. The example has 58 words in 23.1 seconds, 151 words a minute (m). Leave pauses: the eyes do the acting there.
- One person with one odd job, habit or problem. Two people at most.
- Five parts:

| Part | Seconds | Example |
|---|---|---|
| The odd fact | 0 to 4 | Before alarm clocks, you could pay a person to wake you up. |
| Who it is | 4 to 9 | He was called the knocker-upper. He walked through the dark streets with a pea shooter. |
| Show it | 9 to 12 | Tick. Tick. Tick. |
| The question | 12 to 17 | So who woke the knocker-upper? |
| The dry answer | 17 to 23 | Nobody. Many of them slept all day, and got up at four in the afternoon. |

- The narrator is dry and calm. The joke is in the face, after the sentence.
- Check every fact in two places and write the links in `SOURCES.md`. Write "many" when the source says many, not "all".

## 3. The shots

- A new shot every 2 to 3.8 seconds. The example has 8 shots, 2.9 seconds on average (m).
- Cut 0.1 to 0.25 seconds before the word that starts the new thought.
- Four kinds of shot are enough:

| Shot | Camera distance (one unit is one head) | Use it for |
|---|---|---|
| Chest up | 5.0 to 6.0, lens 30 degrees | most of the film |
| Face | 3.1 to 3.6, lens 28 degrees | the question, the punch line |
| Through a window or over a shoulder | 5.2 to 5.7 | seeing what somebody else does to him |
| In bed or at a table | 5.6 to 6.0, room for a title above | the first shot |

- The camera moves in by 5 to 14 percent of its distance in each shot, slowly, and stops softly. It never flies.
- Show the action, then hold the face for at least 0.6 seconds.

## 4. The person

One unit is the height of the head. All of this is in `character({...})`.

| Part | Size | Why |
|---|---|---|
| Head | an egg, 1.1 high, 0.75 wide, two balls melted together | a long face shows tiredness |
| Eyes | radius 0.19, so both eyes together are almost as wide as the head | the whole feeling is here |
| Pupils | 0.3 of the eye, black, a little flat | small pupils look surprised and tired at the same time |
| Upper lids | half a ball over each eye, 0.55 open when calm | 1 is wide awake, 0 is asleep |
| Bags | a soft roll under each eye | age and character |
| Eyebrows | thick strips with tool lines, put on from outside | they carry the second half of the feeling |
| Nose | 0.115, three balls melted together, a warmer colour than the face | |
| Mouths | six separate pieces: shut, small, open, wide, round, grin | swapped on twos |
| Hands | four short fat fingers | |

Let the pupils look in slightly different directions (`cross` 0.05 to 0.12). Both exactly in the middle looks like a doll.

To make a new person, change in this order: `long` and `wide` (0.85 to 1.15), `nose` (0.8 to 1.3), hat, moustache or beard, `skinColour`, coat, scarf. Keep each person in few strong colours, and give two people in one film different hats.

## 5. The surface

`FINISH` in `engine/clay/clay.js`:

| Setting | Value | What it does |
|---|---|---|
| `prints` | 0.75 | how deep the fingerprints are |
| `scale` | 3.4 | their size: one print is about as wide as a nose |
| `shine` | 0.3 | a weak shine, only where a thumb rubbed |
| `wax` | 0.35 | light goes a little into the clay |
| `boil` | 0.0035 | how far the surface moves from pose to pose |
| `tint` | 0.9 | darker and lighter spots in the colour |

- `lumps` (0.7 to 2.2) are wide bumps. `dents` (1 to 24) are pressed places. Faces: 1 and 3. Walls: 2 and 24.
- Tool lines: `combed(shape, direction, { every: 0.045, deep: 0.012 })`. Use them for hair, brows, scarves, wood, pots. The lines run along the thing: round a pot, down a beard.
- Edges are always round, 0.02 to 0.05. A sharp edge is never clay.
- Colour: no pure white, black or grey. Mix a little of the skin colour into everything.

## 6. The letters

- Titan One, made fatter by 0.045, with a rolled edge. Each letter is its own piece, turned by up to 4 degrees.
- Two lines at most, 6 to 14 letters in a line, at the top, light blue `#A9DDF2` or yellow.
- They fall in one after the other, one letter each pose: down, flat (0.82), up (1.06), still.
- The title stays for the first shot only.

## 7. The set

Three layers: something near and soft (a sill, a blanket), the person, something far and soft (houses, a wall with shelves). Build only what the camera sees, about 3 units wide.

- Every brick, board and stone is a separate lump with its own colour, up to a quarter lighter or darker than the others.
- Far houses stand 5 to 7 units behind the person.
- Use one light thing in the back: a lit window, a moon, a candle. It makes the set deep.

## 8. The light

| Lamp | Day | Night |
|---|---|---|
| Main lamp, from the side and above | `#FFE3B0`, 3.1 | `#FFC98A`, 2.5 |
| Fill from everywhere | `#FFF4E2`, 1.35 | `#A3B4EA`, 1.9 |
| From behind | `#FFF0CF`, 1.4 | `#9FBCFF`, 2.6 |

- The main lamp has a soft shadow. It stands about 45 degrees to the side and 30 to 40 degrees above the eyes.
- It flickers by 1.6 percent on every pose, candles and lit windows by 8 percent. The source uses 1 to 2 percent and 10 percent (s1).
- Night is blue, not dark. The face must be readable on a phone in the sun.

## 9. The lens

`meta.lens`: `open` 0.05, `most` 0.011 (the largest blur is 1.1 percent of the picture height). For a face from close by: 0.07 and 0.015. Focus on the eyes, not on the nose. Edges of the picture are 26 percent darker.

## 10. The motion

- 12 poses a second, each one shown for two or three pictures (s1).
- Never slide from pose to pose. Write poses with times: `steps(t, [[0, -0.28], [1.25, 0.26]])`. Two or three poses between, then hold.
- A held pose lasts 4 to 8 poses (s1). In a hold, only the breath moves: 1.2 percent up and down.
- Blink: half, shut, half, one pose each. Every 1 to 2.5 seconds, always when the head turns.
- A landing or a shock: flat 0.93, tall 1.04, normal. For a big shock 1.12, 0.93, 1.03, 1 (s1 gives 12 to 18 percent flat and 8 to 15 percent tall).
- A step takes 6 poses. The body goes up by 0.08 and leans to the side by 2.5 degrees.
- Talking: the mouth follows the loudness of the voice and stays for two poses.
- Eyes move first, the head follows two poses later, the body last.

## 11. The captions

Titan One, 88 pixels, yellow `#FFD84A` with a dark brown edge. The word that is spoken is cream `#FFF6DC`. One to three words, at most 17 letters, at 77.5 percent of the height. They appear with the voice: 86 percent, 105 percent, 100 percent in three pictures. Captions are not clay and run at 30 pictures a second, so they stay easy to read.

## 12. The sound

- Voice first: a dry British voice, Kokoro `bm_george`, speed 1.
- One small sound for each thing that touches something: a click for the pea, a chime for the coin, a pop for a letter.
- Quiet music at 13 percent, 9 decibels lower while somebody talks.
- The finished sound has about -14 LUFS (m: -14.3 and -14.8 in the two examples).
- Best improvement: record your own sounds. Tap a cup, press real clay, put a coin on a table. Save them as WAV files in the folder `sounds` of the story and use the file name as `sfx`.

## 13. Check before you publish

- Look at `--sheet 12`: can you tell the story without sound?
- Is every caption away from the mouth and the hands?
- Stop the film anywhere: can you see fingerprints on the face?
- Is anything perfectly straight, perfectly round or perfectly still? Change it.

## Sources

- (s1) [blender-claymation-skill](https://github.com/angrypenguinpng/blender-claymation-skill), MIT: numbers for poses, flicker, squash and light. It is for Blender. We use the numbers, not the code.
- [claymation](https://github.com/fournarin/claymation), MIT: the sculptor of this kit.
- [Luma: 3D claymation prompts](https://lumalabs.ai/news/3d-claymation-ai-prompts) and [Opus: claymation](https://www.opus.pro/blog/claymation-ai): words that work for way 2.
- [lemo-animi](https://github.com/lemomo-ai/lemo-animi): another clay engine to look at. Its licence forbids commercial use, so nothing of it is in this kit.
