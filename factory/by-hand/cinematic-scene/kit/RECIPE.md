# How a cinematic scene is made

In the order of the work. "Our choice" means that we tried it and liked it. All other numbers have a source at the end.

## 1. Words

- Take one thing that stands for the whole story: a cup, a key, a chess piece, an old column.
- The first line is the end of the story, in two or three words. "It went cold."
- 25 to 35 words for 27 seconds. The example has 30.
- One thought in each shot, at most three short lines. The most important words are gold.
- Stop one sentence early. The last line gives something to do or to think, and explains nothing.

## 2. Shots

| Shot | Seconds | What it does in the example |
|---|---|---|
| 1 | 5 | the thing, alone in the light |
| 2 | 5 | close, only one edge is sharp |
| 3 | 5 | something comes in: the phone |
| 4 | 7 | the change, told by the light alone |
| 5 | 5 | the same picture, new light |

- Change the size of the picture by a clear step at every cut: middle, close, middle, wide, middle. When the size stays the same, move the camera by at least 30 degrees around the subject.
- Every shot has one action, one camera move and one thing that moves in the air. Not more.
- Repeat the picture of shot 1 at the end, with one difference. The viewer finds the difference alone.

## 3. Light

One strong lamp makes the picture. All other light is only there so that you still see something.

- The lamp stands **behind** the thing and to the side, high. In the example: 2 m to the left, 1.7 m up, 1.6 m behind. The front lies in shadow, the edges shine, and steam and dust glow. With the lamp in front, all of this disappears.
- The fill light is weak and a little blue. In dark film scenes the lit side is at least 8 times (3 stops) brighter than the dark side.
- The lamp shines through a shape, called a cookie. `window` gives a cross of shadow on the table, `blind` gives lines, `leaves` gives a morning, `door` gives a thin strip, `round` gives a stage.
- Colours of the lamp: morning `#ffe9c4`, day through a window `#ffdca8`, late sun `#ffc98a`, moon `#cfdcff`.
- **Let the light act.** In shot 4 the patch of light walks 56 cm across the table in 7 seconds and leaves the cup. No object moves.

## 4. Air

A beam is visible only when something floats in it.

- Haze: 0.002 to 0.003 (our choice). Above 0.006 the picture gets flat and grey.
- Smoke at the floor (`wisps`): 0.01 to 0.02, for a dark hall. Zero in a kitchen.
- Dust: 0.5 to 0.8. The points shine only inside the beam and most when the lamp is behind them.
- Steam is not a cloud. It is made of thin sheets that fold. `fade: [0.8, 0]` lets it die during the shot.

## 5. Surfaces

- No surface has one flat colour. Each mixes two colours and is more or less shiny from place to place.
- The table mirrors the thing on it, softly. This one effect does most to make the picture look real.
- Dark floors and dark walls. The thing is the brightest large shape in the picture.

## 6. Camera

- 50 mm for a whole thing, 85 mm for close pictures. Close pictures are taken from farther away with a longer lens, not from near with a short one.
- The camera goes on a small arc around the thing: 6 to 16 degrees in 5 seconds. A slow orbit in the sources is about 7 degrees a second, and here half of that and less feels calm (our choice).
- When it moves forward, 0.05 to 0.15 m a second for a room. For a small thing on a table use 1 to 2 cm a second.
- One move for each shot. A second one may have 10 to 30% of the strength of the first.
- Slow in, slow out: 15 to 30% of the time at each end. The kit uses 20%.
- When you turn the camera over a landscape, let a point need at least 7 seconds from one side of the picture to the other. Faster looks shaky.
- Camera 6 to 17 degrees above the table. From straight in front a cup has no surface, from high above it has no edge of light.
- Focus on the edge that is nearest. `blur` is the radius of the lens in units of 10 cm: 0.12 to 0.17.

## 7. Why every picture is made 32 times

The code draws each picture 32 times. Each time the lens, the lamp and the clock move a very small step, and the soft light comes from another direction. The average has real depth of field, soft shadows, soft light from all sides and motion blur for half of the time between two pictures, as in a film camera with an open shutter of 180 degrees.

## 8. Colour and film

`finish.py` does this in a fixed order, for code, AI clips and free footage:

1. Colour table: contrast 1.12, black at 2%, white at 96%, shadows a little blue, lights a little yellow, 10% less colour. `gold` and `cold` change these.
2. Halation: a red-orange glow around bright edges. On real film, light goes through the film, comes back from the layer behind it and marks mostly the red layer. Strength 0.3.
3. Bloom: a wide white glow, 0.1.
4. Darker corners: 24%.
5. Grain: strongest in the middle tones, a new pattern on every picture. Strength 0.3.
6. Captions come after the grain, so they stay clean.

The numbers of these looks are our choice.

## 9. The frame

- `full` is best on a phone.
- Real cinema bars (2.39 to 1) leave a strip only 452 pixels high on a vertical video. Use them for a wide picture that needs it. For most films a `ratio` of 0.8 gives the feeling of bars and keeps a large picture.
- Free footage is mostly wide and 1920 x 1080. With `ratio` 0.8 it must grow by 1.25, with a full frame by 1.78. Then it looks soft.

## 10. Captions

- Top left, from 15% of the height, 7.5% from the side. The thing stands below the middle, so words and thing never touch.
- `clean`: Manrope bold, size 70, white, gold `#f2c879` for the key words, soft shadow.
- `cinema`: Gelasio, size 66, for quiet nature films.
- Captions of one shot stand under each other and leave together.

## 11. Voice and sound

- A low, calm voice at 0.86 of the normal speed. It starts 0.7 to 1.9 seconds after the cut.
- After the last word leave at least 2 seconds of picture.
- Three layers of sound: a room (very quiet), one sound from the picture (a clock, the phone), and a slow piano or drone. The rest goes down by 7 dB while somebody speaks. In the finished example the voice is then 22 dB louder than the rest (measured).

## The shot list

One entry of `shots.js`. One unit is 10 cm. Angles are in degrees. A pair `[a, b]` goes from a to b during the shot.

```js
{
  name: '4-light-leaves', seconds: 7,
  room: { floor: 'wood', wall: { away: 14, look: 'plaster' } },
  things: [{ what: 'cup', at: [0, 0, 0], turn: -60, size: 1, fade: [0.8, 0] }],
  key: { from: [-20, 15, -14], to: [[-0.2, 0.6, 0], [5.4, 0.6, -2.6]], cookie: 'window', spread: 11, power: [6.5, 5], color: '#ffc98a', soft: 0.5 },
  fill: { power: 0.045, color: '#7f98d0' },
  air: { haze: 0.0028, wisps: 0, dust: 0.8 },
  camera: { around: [10, 0], up: 7, far: [11.5, 13], to: [0, 2.3, 0], lens: 50, blur: 0.12, focus: [0, 0.6, 0] },
  exposure: 1,
}
```

- `things`: `cup`, `column`, `bottle`, `king`, `candle`, `book`, `phone`, `block`. `phone` has `ring` (the second when it lights up) and `label`. `candle` has `lit` and `height`.
- `floor` and `look`: `wood`, `blackWood`, `darkStone`, `stone`, `plaster`, `steel`, `brass`, `cloth`, `paper`.
- `key.from` and `key.to`: the lamp and the point it shines at. `spread` is half of its angle. `soft` is the size of the lamp: larger makes softer shadows. `flicker` 0.05 to 0.2 for firelight.
- `camera.around`: 0 is in front, 90 is on the right side. `up` is the height as an angle, `far` the distance, `to` the point in the middle of the picture. Raise `to` and the thing goes down in the picture.
- Leave `focus` out and the middle point is sharp.
- `shine`: how much glass, metal and glaze mirror the room. 0.55 is normal.

`engine/styles/beam-room/demo` has three more shots to copy: a column in gold light, a brown bottle with smoke, a chess king by a blind and a candle.

New objects: write a function in `objects.js`. Most round things are one line that turns around the middle (`lathe`). Free models under CC0 from Poly Haven also work with the Three.js GLTF loader, but the kit has no code for that yet.

## A different film: old cases and documents

For true stories with maps, papers and evidence boards, use [cinematic-skill](https://github.com/Moh4696/cinematic-skill) (MIT). It draws such films with Python and Skia. We read its code and did not run it.

## Where the numbers come from

- 8 to 1 light: StudioBinder, lighting ratios.
- 7 seconds for one picture width: RED, camera panning speed.
- Creep, orbit, second move, slow ends, 30 degrees, longer lens for close pictures: ai-filmmaking-camera-control by Sirio Berati.
- Glow by a sharp and a soft layer, red halation: Animation Obsessive, Dangerous Light.
- One action, one camera move and one thing in the air for each shot, and an end for each action: DirectorSKILL.

The addresses are in [kit.json](kit.json).
