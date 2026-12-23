# Recipe

Where the numbers come from: **(m)** follows what we measured on the cover pictures of public posts by eight creators of this style, in December 2026. **(s)** from a source in `kit.json`. **(o)** our own choice, tried in the examples. Positions are pixels in a picture of 1080 by 1920.

## 1. The idea

One film, one thing that changes. It has to be true and easy to see: a line becomes a flower, a full phone becomes empty.

- Length: 9 to 25 seconds (o).
- 5 to 8 sentences, each 3 to 9 words. The voice says about 2.5 words a second (s).
- The first picture already shows the finished thing or the problem. No title card, no greeting (o).
- Give every sentence one key phrase, and only one. It gets the second colour.
- The last picture may be the same as the first one. Then the film runs in a circle without a visible cut.

## 2. The looks

| Look | Ground | Letters | Key words | Captions |
| --- | --- | --- | --- | --- |
| `emerald` | deep green `#0E4A38` to `#041510`, light from above | Lora, 80 | gold `#FFD27A` | top, 19% (m) |
| `night` | navy `#152C54` to `#050A17`, fine stars, grain | Marcellus, 74 | pale gold `#F2D58A` | top, 19% (m) |
| `gold` | warm black `#17140C` | Cormorant Garamond, 78 | gold, slanted | below, 74% (m) |
| `dots` | black paper, the glow falls apart into dots 9 pixels wide | Poppins | yellow, bold | below, 74% (m) |
| `app-demo` | near-black with a faint grid | Figtree | blue selection box with two handles | top, 18% (m) |
| `phone-3d` | dark blue-gray | Figtree, 72 | yellow | top, 13% (o) |
| `big-words` | ink, paper or blue | Figtree, as large as the picture allows | yellow | the words are the picture |

One light colour and one key colour per film. A third colour only means something: red is wrong, green is done.

## 3. Lines and glow

- Line: 6 pixels in `emerald`, 4 in the other looks (o).
- Glow: the same picture at a quarter of the size, blurred twice (2 and about 11 pixels there, so 8 and 44 in the film) and added on top (o). The line stays sharp.
- A drawn line has a point of light at its tip.
- Keep the drawing inside 840 by 840. Its middle is at 56% of the height when captions are on top, at 44% when they are below.

## 4. Motion

- Something comes in: fast at the start, soft at the end, 300 to 500 milliseconds. It leaves in 200 to 300 (s).
- Rows come one after the other, 40 to 80 milliseconds apart (s). The phone uses 60.
- A line draws itself as long as its sentence lasts. `even: true` keeps the speed the same, for counting.
- Never let two things start in the same moment. `wait` moves the second one by 0.2 to 0.4 seconds.
- Nothing stands completely still: the phone sways 3 degrees, dust moves 4 to 14 pixels a second (o).
- The cursor is five times as large as a real one, so a phone screen shows it (o).

## 5. Cuts

In `glow-lines`, `app-demo` and `phone-3d` there are none. Things keep their `id`, and every sentence changes what is already there. In `big-words` a new plate comes with every phrase, after one to two seconds.

## 6. Captions

- At most 8 words in two lines. A word appears when it is said, in 0.2 seconds.
- 72 to 80 pixels. Nothing below 26 pixels except a source.
- Keep 40 pixels free at the sides, 150 at the top and 360 at the bottom, where the apps put their buttons. `make.mjs` looks at 40 moments and names every word that touches another word or leaves this frame.

## 7. Sound

- Voice: Kokoro on your computer. `am_fenrir` is a man, `bf_emma` a woman. Speed 0.95 for quiet films, 1.05 for apps.
- Music: made by `engine/sound/bed.mjs`, so it belongs to nobody else. `glow` is wide and slow, `thin` is almost silent, `steady` has a beat. It goes down when the voice speaks.
- One small sound for each new thing. The film ends near -15 LUFS, measured on our examples.

## Verses of the Quran

These rules are not a matter of taste.

1. Take the Arabic text and the translation from a checked source. `engine/verses/get.mjs` takes the text of the Tanzil Project through alquran.cloud and compares its letters and vowels with api.quran.com.
2. An AI never writes, completes, shortens or changes a verse, and never translates one. Do not type it either.
3. Name the source on the screen: chapter and verse, translator, tanzil.net. The style does this.
4. No music and no sound effects in a film with a verse or a recitation. The kit switches them off.
5. A computer voice does not recite. Use a recording of a person, with permission. Put it in the project folder and write its name in `film.json`: `"recitation": "recording.mp3"`. The times go into `voice/timing.json`.
6. The verse stands whole. Lines and light stay outside it, and no effect moves its letters.
7. Do not add a claim that the verse "proves" something. If you explain it, name who explains it.
8. Before you publish, read the verse once on quran.com, and let somebody who knows the text look at the film.

The translation in the example is by Pickthall, 1930. Many newer ones belong to a publisher: ask first. For the first verse of chapters 95 and 97 the two sources write the opening words differently, so the program stops there. That is on purpose.
