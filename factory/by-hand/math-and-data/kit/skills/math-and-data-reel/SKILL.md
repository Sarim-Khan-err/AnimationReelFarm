---
name: math-and-data-reel
description: Makes a vertical video (1080x1920) that explains mathematics, an algorithm or real data with this kit - Manim Community for animated mathematics, and browser styles for bar races, line charts, code and 3D spheres. Use it when somebody wants such a video, or wants to change a film.json or film.py of this kit.
---

# From an idea to a finished film

Work in this order. Look at pictures before every long render.

1. **Choose the way.** Formulas, shapes that change, a proof: `manim`. Numbers over the years: `moving-chart`. Dots, circles or a curve, without Python: `thin-lines`. An algorithm: `diagram-and-code`. Spheres: `round-spheres`.
2. **Check the fact first.** Work it out with a small program. For data, get it with its source. If you cannot check it, take another idea.
3. **Write the sentences** by RECIPE.md, part 1.
4. **Copy the nearest example folder** and change `film.json` (and `film.py` for Manim).
5. **Look:** `node engine/make.mjs <folder> --stills 1,5,9,13`. Open the pictures in `<folder>/out`, one per sentence. Repair.
6. **Render:** `node engine/make.mjs <folder>`. Open three frames of `out/video.mp4` again, and compare every number with step 2.

## film.json

```json
{ "title": "...", "style": "thin-lines", "voice": "bf_emma", "speed": 1, "music": "thin",
  "scenes": [ { "say": "Start with *one circle*.", "seconds": 3, "pause": 0.5 } ] }
```

`*stars*` mark the key words. `aloud` is another text for the voice. `seconds` is the shortest time of the scene, `pause` is silence after it. `colours` changes colours of the style.

**moving-chart.** `chart`: `kind` (`race`, `lines` or `swarm`), `file`, `from`, `to`, `bars`, `digits`, `title`, `subtitle`, `codes` (only these countries), `names`. For `swarm`, `root: true` gives small values more room. `source` is the line on the screen. A scene has `to` (a whole year: how far it goes) and `mark` (countries that stay bright). Write the source exactly as `owid.mjs` prints it, or shorter with the same names.

**thin-lines.** A scene has `draw`: a list of things with `id`, `shape`, `x`, `y` (from the middle, down is plus), `size`, `wait`, `over`, `even`, `from`, `colour` (`blue`, `yellow`, `mint`, `red`, `violet`, `ink`, `quiet`). A later scene names only what changes, `hide` takes things away. Shapes:
`circles` (`terms`: a list of [speed, right, up], or `d` and `count`; `turn` 1 is once round), `dots` (`layers`, `most`, `gap`, `form` square or triangle), `axes`, `curve` (`fn`: "a*sin(x)", with `a` and `b` that later scenes change), `path` (`d`, `fill`), `circle`, `arrow` (`x2`, `y2`), `formula` ("1 + 3 = *2^{2}*"), `number` (`value`).

**diagram-and-code.** `heading`, `subtitle`, `chips`, `code` (lines), `comment` (how a comment starts, `#` or `//`). A scene has `cells`, `pointers`, `lit`, `off`, `values`, `line`, `answer`. What a scene does not name stays. Run the code with a `print` in every round and copy the steps from there.

**round-spheres.** `first` (spheres along the bottom edge). A scene has `layers`, `way` (`box` or `gaps`), `turn`, `tilt`, `near`, `lit`, `number`, `label`.

## film.py for Manim

```python
from reel import *

class Film(Reel):
    def construct(self):
        ring = Circle(2.4, color=BLUE_LINE).move_to(MIDDLE)
        with self.part(0):                       # sentence 0 of film.json
            self.play(Create(ring), run_time=1)
        with self.part(1):
            law = formula("a^2 + b^2 = c^2", 84).move_to(DOWN * 2.7)
            self.play(Write(law), run_time=self.left(0.6))   # 60% of the time that is left
```

- The captions come by themselves. Do not draw them.
- The frame is 9 wide and 16 high. The drawing belongs between y = 5.3 and y = -3.3. Captions stand at y = -4.1.
- `glow(line)` puts light around a line. `source("...")` writes a source at the bottom.
- `self.second_of(i, "word")` gives the second in which a word is said.
- `MathTex` and `Tex` need LaTeX. Use `formula()` and `words()`.
- The API is explained in `third_party/manim_skill/manimce-best-practices/SKILL.md`. Read the rule file for what you need, for example `rules/updaters.md`. Do not mix in code for ManimGL (`from manimlib import *`).

## Do not

- Show a number that you did not work out or that has no source.
- Use pictures, characters or names of a creator, or say that a video is by somebody else.
- Cut the scale of a bar chart, or leave out countries without saying so.
