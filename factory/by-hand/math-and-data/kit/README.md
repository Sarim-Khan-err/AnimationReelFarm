# Mathematics and data that move

This kit turns an idea into a finished vertical video: 1080 by 1920, 30 frames a second, with a voice, captions, music and sounds. Your computer does everything. No account, no key, no cost.

There are two ways.

| Way | What it is good at | You install |
| --- | --- | --- |
| **Manim** (the main way) | Mathematics: formulas, circles, graphs, shapes that turn into other shapes. You or your agent write Python | Node, ffmpeg, uv, Cairo |
| **Styles in the browser** | Charts with real data, code, spheres in 3D, simple mathematics. You change one text file, `film.json` | Node, ffmpeg |

Take the second way for every chart, and when you want a film without writing code.

| Style | What it makes | Example |
| --- | --- | --- |
| `manim` | Thin lines, formulas, a camera | `examples/circles-draw-a-heart` |
| `moving-chart` | Bar races, lines that draw themselves, flags on a scale. The source is always on the screen | `examples/power-from-the-sun` |
| `thin-lines` | Circles, curves, dots and formulas without Python | `examples/odd-numbers` |
| `diagram-and-code` | A row of boxes with pointers, and the line of code that runs | `examples/guess-the-number` |
| `round-spheres` | Shining spheres in 3D, stacked by a rule | `examples/stack-of-oranges` |

Four more styles are finished pages that you change by hand: `algorithm-manim-canvas` (shortest paths), `engineering-force-diagram`, `intuitive-3d-physics`, `blackhole-glsl`.

## Install

1. [Node](https://nodejs.org) 20 or newer, [ffmpeg](https://ffmpeg.org/download.html), and Chrome (or once: `npx playwright-core install chromium`).
2. In this folder:

```bash
cd engine && npm install && cd ..
```

The first film loads the voice once, about 90 MB. The browser styles work now.

3. For Manim: [uv](https://docs.astral.sh/uv), and on a Mac `brew install cairo pkgconf` (on Debian or Ubuntu `sudo apt install libcairo2-dev pkg-config python3-dev build-essential`). Then:

```bash
bash engine/manim/setup.sh
```

LaTeX is not needed. Manim 0.22 writes formulas with Typst, and Typst comes with it.

## Make a film

```bash
node engine/make.mjs examples/circles-draw-a-heart --stills 2,14,24   # look at three moments first
node engine/make.mjs examples/circles-draw-a-heart                    # the film: out/video.mp4 in the example
```

Copy an example folder, change it, and run it again. `--draft` renders at half the size. `--no-voice` leaves the voice out.

With an agent: give it this folder and say "Read skills/math-and-data-reel/SKILL.md and make a film about ...".

## Your own numbers

```bash
node engine/data/owid.mjs share-electricity-solar my-film/data.json --from 2008 --to 2025 --large electricity-generation:20
```

This takes the numbers of a chart of [Our World in Data](https://ourworldindata.org) and prints the source that has to be on the screen. The first word is the last part of the chart's address. For other numbers write `data.json` in the same form:

```json
{ "source": "Who published it, and when", "unit": "%", "countries": { "ITA": { "name": "Italy", "values": { "2024": 1.5, "2025": 2 } } } }
```

## A finished page

```bash
cd engine && node core/render/render-video.mjs blackhole-glsl --aspect 9:16 --out blackhole.mp4
```

These films have no sound. Words and times are in the style's `demo/index.html`.

## Licences

Our own files: use them as you like. `engine/core` and the four finished pages: MIT. Letters in `engine/fonts`: OFL and MIT, the texts lie beside them. Flags: flag-icons, MIT. Voice: Kokoro, Apache 2.0. Manim: MIT. `third_party`: MIT. Numbers in the solar example: Ember and others, through Our World in Data, CC BY 4.0.
