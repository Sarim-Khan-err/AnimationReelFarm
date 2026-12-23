# Recipe

Where the numbers come from: **(m)** follows what we measured on the cover pictures of public posts by creators of this style, in December 2026. **(s)** from a source in `kit.json`. **(o)** our own choice, tried in the examples. Positions are pixels in a picture of 1080 by 1920.

## 1. The idea

One surprising, true sentence. "Eight circles draw a heart." "Hungary makes more than a quarter of its electricity from sunlight."

- Length: 15 to 35 seconds (o).
- 5 to 9 sentences, each 3 to 10 words. The voice says about 2.5 words a second (s).
- The first two seconds show the answer in motion. The explanation follows. In the heart film the whole machine runs once, then it starts again with one circle.
- Add one thing per sentence. Never two.
- End with the general rule, and only here with the formula.

**Check it.** Work out every number with a small program, or name its source on the screen. For an algorithm, run the code and copy its steps. Our first version of the search example was wrong, and only running the code showed it.

## 2. The picture

| Style | Ground | Letters | Colours |
| --- | --- | --- | --- |
| `manim`, `thin-lines` | `#15171C`, or gray `#333333` (m) | those of printed formulas | blue `#58C4DD` (m), yellow `#FFD35C`, mint, red |
| `moving-chart` | `#1A1F27` (m) | Space Grotesk (m) | year `#F2B33D`, one colour per bar |
| `diagram-and-code` | black (m) | Lato and JetBrains Mono | blue for now, green for found, yellow |
| `round-spheres` | navy, nearly black (m) | Lato | gold numbers (m), one colour for all spheres |

- The drawing fills 80% of the width (m) and sits between 15% and 62% of the height. Captions are below it, at 75%.
- Blue is the machine. Yellow is what you should look at. White is everything else.
- Lines: 5 pixels for helping lines, 8 for the line that matters (m).
- Light around a line: the same line 16 times, each wider and nearly clear (2.6%). Only the line that matters gets it (o).

## 3. Motion

- A shape comes in 0.4 to 0.8 seconds, a line draws itself in 1 to 5.
- Things that turn never stop or jump between two sentences. Use one number that goes on counting.
- Even speed for machines and time. Soft start and end for everything else.
- In 3D the camera goes round by 5 degrees a second (o), and faster when a sentence changes the view.

## 4. Charts

- Hold the first picture 1 to 1.5 seconds, give every year 0.3 to 0.6 seconds, and hold the last picture 2 to 3 seconds (s).
- **Every year stands still for half of its time, with the exact numbers of the source.** The bars glide only in between. So nobody sees a number that no source gives, except in the short glide.
- 6 to 10 bars. Two bars change places only when the lower one is clearly ahead, by 0.8% of the longest bar, so equal bars don't tremble (o). When a year stands still, the order is exact.
- The scale starts at 0.
- On the screen, all the time: what is measured, in which unit, which countries are left out, the source and its year.
- A country without a number for a year leaves the chart. It never keeps an old number.
- Tell a story of who leads. Look for it in the data first: list the first place of every year.

## 5. Manim for a phone

- Picture 1080 by 1920, frame 9 by 16 units. So one unit is 120 pixels. `reel.py` sets this.
- `Scene` parts follow the voice: `with self.part(2):` starts when sentence 2 starts and waits until it ends.
- `words()` and `formula()` take their size in pixels and write with Typst. In formulas Typst wants a space between letters: `e^(2 pi i n t)`.
- A thing that draws itself new in every frame (an updater that rebuilds) leaves a copy behind in plain Manim. `Reel` prevents this.
- Large formulas: 76 to 84 pixels. Captions: 78.

## 6. Captions

- At most 8 words in two lines, one key phrase in yellow. A word appears when it is said.
- Nothing below 26 pixels.
- Keep 40 pixels free at the sides, 150 at the top and 360 at the bottom, where the apps put their buttons. For the browser styles `make.mjs` looks at 40 moments and names every word that touches another word or leaves this frame. For Manim it cannot, so look at one picture per sentence.

## 7. Sound

- Voice: Kokoro on your computer. `bf_emma` is a woman, `am_fenrir` a man. Speed 0.95 to 1.
- Music: made by `engine/sound/bed.mjs`. `thin` for mathematics, `steady` for charts and code. It goes down when the voice speaks.
- A tick for every year, a soft bell when somebody new leads. The film ends near -15 LUFS, measured on our examples.
