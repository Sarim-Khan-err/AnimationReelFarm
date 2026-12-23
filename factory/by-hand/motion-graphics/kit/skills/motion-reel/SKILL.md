---
name: motion-reel
description: Makes a vertical motion graphics video (1080x1920) from an idea with this kit - glowing lines, app and product motion, a phone in 3D, big moving words, or a verse of the Quran from a checked source. Use it when somebody wants such a video, or wants to change a film.json.
---

# From an idea to a finished film

Work in this order. Look at pictures before every long render.

1. **Choose the style.** An idea, a number, a pattern: `glow-lines`. Software: `app-demo`. A phone app: `phone-3d`. A short saying: `big-words`. A verse: `glow-lines` with `verse`.
2. **Write the sentences** by RECIPE.md, part 1. Check every fact and every number. A number without a source does not go on the screen, or it is marked as an example.
3. **Copy the nearest example folder**, for instance `examples/one-line-flower`, and change its `film.json`.
4. **Look:** `node engine/make.mjs <folder> --stills 1,4,8,12`. Open the pictures in `<folder>/out`. The command also lists words that touch each other. Repair until it says "No words touch each other or leave the picture."
5. **Render:** `node engine/make.mjs <folder>`. Open three frames of `out/video.mp4` again.

## film.json

```json
{
  "title": "A flower from one line",
  "style": "glow-lines", "look": "emerald",
  "voice": "am_fenrir", "speed": 0.95, "music": "glow",
  "scenes": [
    { "say": "Use *one line*.", "seconds": 3, "pause": 0.3,
      "draw": [{ "id": "flower", "shape": "fold", "folds": 12, "draw": 0.1, "over": 1.2 }] },
    { "say": "Then *turn* it.", "draw": [{ "id": "flower", "turn": 60 }], "hide": ["other"] }
  ]
}
```

- `*stars*` mark the key words. `aloud` is another text for the voice, for example "three hundred" for 300. `seconds` is the shortest time of the scene, `pause` is silence after it.
- A thing keeps its `id` through the film. A later scene names only what changes. The rest stays.
- For every thing: `x`, `y` (from the middle, down is plus), `size`, `turn`, `alpha`, `colour`, `width`, `wait` (seconds), `over` (seconds), `even`, `from` (values at the start), `sound` (`tick`, `pop`, `click`, `shimmer`, `whoosh`, `hit` or `false`).
- `draw` goes from 0 to 1 and says how much of a line is there.
- `colours` in the film changes a colour of the look. `words_at` moves the captions (0.19 is 19% of the height).

**glow-lines, shapes:** `fold` (folds, skip, open, heart), `circle` (count, lit, every, mark), `star` (points, skip), `path` (d: an SVG path in a box of 1000 by 1000), `line` (x2, y2), `grid` (count, across), `sparks` (text made of light), `number` (value), `word` (text), `orb` (round, go).
Colours: `gold`, `white`, `silver`, `teal`, `ink`.

**app-demo, shapes:** `window` (title, rows, on, and to take row 4 away: `"from": { "gone": 4 }, "gone": 4, "less": 1`), `code` (lines, mark), `counter` (value, of, before, after, label), `cursor` (press), `screen` (glow, side), `card` (icon, text, note), `button` (text, press).

**phone-3d:** `screens` holds the screens: `{ "picture": "home.png" }` from the project folder (720 by 1520 fits), or `title`, `under`, `rows`, `button`. A scene has `screen`, `done` (rows with a tick), `turn`, `tilt`, `roll`, `near` (12 is close, 18 is far), `up`.

**big-words:** a scene has `say`, and may have `move` (`rise`, `slam`, `slide`, `stretch`) and `swap` (changed colours). Two to four words a plate.

A new shape is one function in `shapes.js` or `parts.js` of the style. Every frame must depend only on the time `t`: no random numbers without a seed, no clock.

## A verse of the Quran

Follow RECIPE.md, "Verses of the Quran", without exception.

- Never write, complete, correct or translate a verse yourself, not even a short one you know. Run `node engine/verses/get.mjs <chapter:verse> <folder>`.
- If it stops, tell the person what it says. Do not go round it and do not edit `verses.json`.
- The scene is `{ "verse": "16:68", "seconds": 11 }`, without `say`. Give long verses about one second for every two words.
- Ask the person which verse they want. Do not choose one to support a claim.

## Do not

- Use names, logos, figures or pictures of a creator or a brand.
- Say that a video is by somebody else.
- Make a fake screen of a real app. Draw your own.

More about timing: `third_party/motion-skills/animation-principles/SKILL.md`. Its examples use other tools. Take the numbers, not the commands.
