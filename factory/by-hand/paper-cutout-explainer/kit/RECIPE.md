# How to make a paper cutout explainer

Numbers marked (choice) are what we settled on after looking at frames. Numbers marked (measured) come from our own render. The rest names its source.

## 1. The script

- 20 to 40 seconds, 45 to 90 words. The example has 65 words in 27 seconds (measured).
- One question about something old that people still use, or a place, or a person from history.
- One idea in a sentence, at most 12 words. Every line names a thing that can be cut out of paper.
- Order: question, how it was before, what happened in two or three steps, what we have from it today, one last turn.
- Check every fact and keep the link. If historians are not sure, say "probably". The example does, because nobody wrote down why the first clock makers chose this direction.

## 2. The paper

This is the whole style. `paper.js` does it, and these are the numbers:

- **Torn edge** for large things: hills, sheets, photos, hair, captions. It has a rim of white core up to 11 px wide, wider on the side that was pulled up (choice). Never the same width all around, or it looks like a sticker.
- **Scissors edge** for small things: hands, arrows, objects. Long flat cuts, rim 3.5 px (choice).
- **Grain and fibres** on every piece, also on the white rim. Never a flat colour.
- **Light from the upper left.** Every shadow falls to the lower right, also when the piece turns.
- **The shadow tells the height.** How far it falls in the first three rows is taken from [collage-motion](https://github.com/eydrenn/collage-motion). How soft and how dark it is, and the last row, are our choice:

| `lift`                       | Right | Down  | Soft  | Dark |
| ---------------------------- | ----- | ----- | ----- | ---- |
| 1, glued on                  | 2 px  | 3 px  | 3 px  | 40%  |
| 2, lies on top               | 4 px  | 7 px  | 8 px  | 40%  |
| 3, stands away from the page | 8 px  | 14 px | 17 px | 36%  |
| 4, in the hand               | 16 px | 28 px | 32 px | 30%  |

- **Colours:** one large sheet for each scene, and at most four more colours on it. Take them from `palette.json`: 27 paper colours that fit together. Muted ones look old, bright ones look like school.

## 3. The movement

- **12 poses a second** in a video of 30. That is what the [After Effects lesson from Envato](https://photography.tutsplus.com/articles/collage-animation-in-after-effects--cms-93666) sets, and it is most of the paper feeling. `show()` does it for you.
- Every new pose sits a hair beside the last one: about 0.8 px and 0.3 degrees (choice). More looks nervous.
- A piece **falls onto the page** in 0.42 seconds: it starts 35% larger with a wide shadow, goes a little too far, settles (choice).
- Move fast, then stand still. Terry Gilliam, who made films from cut paper, [says](https://www.openculture.com/2014/07/terry-gilliam-reveals-the-secrets-of-monty-python-animations.html) that soft and graceful movement hardly works with paper, and quick, sudden movement does. Write for that.
- Things that hang swing around their pin and calm down: `swing()`.
- No blur, no glow, no fade, no zoom. Paper can't do that.

## 4. The tear between scenes

- The old scene is torn from top to bottom. Both halves turn 7 to 9 degrees and leave to the sides in 0.55 seconds, slowly at first (choice). The [lesson from Noble Desktop](https://www.nobledesktop.com/learn/after-effects/paper-rip-transition) turns the halves by 6 and 9 degrees.
- The white core of the tear is 20 px wide. The new scene is already there, under it.
- The sound of the tear starts 0.05 seconds before the picture.
- Tear only when the place or the time changes. In the example that is every 3 to 7 seconds. For a smaller change, let a new piece land on the page, or use `cut: 'cut'`.

## 5. The puppet

- Pieces: head, hair, hat, two brows, nose, one of six mouths, body, and two pieces for each arm and leg. They hang on brass pins at the shoulders, elbows, hips and knees.
- A mouth is a new piece of paper, not a mouth that bends. It changes with the sound of the voice.
- A puppet can't bend its back. It walks by rocking, with small hops.
- It points at the thing the voice speaks about, and looks at it.
- For somebody who only tells the story, one puppet is enough. Two that talk need a `name` each, and the same names as `who` in the script.
- Design your own puppets. Don't copy those of a creator you like.

## 6. Old pictures

A real old picture makes a paper video believable. `photo()` prints it in two colours with fine dots, so that pictures from different places fit together. `halftone()` makes large dots, for a background.

**Where to look:**

| Archive                                                                           | What it has            | Rights                                                                                       |
| --------------------------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------- |
| [The Metropolitan Museum of Art](https://metmuseum.github.io/)                     | Objects, art, maps     | Only those marked public domain. They are CC0. Our tool looks for the mark                    |
| [Cleveland Museum of Art](https://openaccess-api.clevelandart.org/)               | Art, objects           | Only those marked CC0. Our tool looks for the mark                                           |
| [Library of Congress, Free to Use](https://www.loc.gov/free-to-use/)              | Photos, posters, maps  | Read the rights statement of each collection. "No known restrictions" is not a guarantee      |

More places that people use: Smithsonian Open Access, Rijksmuseum, NASA, Biodiversity Heritage Library, Wikimedia Commons. We did not test them for this kit. Check every picture there yourself.

**How to check a picture:**

1. Open the page of the picture in the archive. Not a search result, not a copy on a picture site.
2. The page has to say CC0 or public domain, for the work **and** for the photo of it. Old thing, new photo: the photo can still belong to somebody.
3. "Non-commercial", "editorial use" or no word at all: don't use it.
4. Old is not enough. Every country counts the years differently.
5. Be careful with people who are alive or have family alive, and with logos.
6. Keep the link, the licence and the day. The tool writes them into `pictures/credits.json`. Name the source in the description, also when the licence doesn't ask for it.
7. Tell the truth about it. Write on the label what it is and from when. Don't show a sundial from 1800 as if it was from Rome.

**To cut an object out of its photo,** give `cut()` its outline as points, as `oldClock` in the example. About 30 points are enough, because scissors aren't exact either.

## 7. Captions

- Gabarito 800, 82 px, dark ink on a torn strip of old paper, 4 words, at 320 px from the top. The spoken word gets a piece of yellow paper behind it (choice).
- Every strip lies a little crooked, about 1 degree at most. More is hard to read.
- For a calm video: no strip, white or gold text on a dark sheet, one sentence at a time. See `examples/looks`.
- The lowest fifth of the frame stays free, because the apps put their buttons there.

## 8. Sound

- Paper sounds for what paper does: `tear`, `slide`, `drop`, `strip`, `pop`, `rise`, `hop`. One for each piece that lands, quiet: 0.4 to 0.6.
- Quiet music, or none.

## 9. Which look for which video

| You want                                   | Take                                                                              |
| ------------------------------------------ | --------------------------------------------------------------------------------- |
| A question from daily life or history      | One colour sheet for each scene, a puppet, one old picture. The example           |
| A place, a route, a war, a city            | A beige map, a road that grows, photos with tape, labels                          |
| A quiet or religious text                  | One colour in five tones, layers that move slowly, lamps, no people. No tear       |

Slow layers: the far one moves 2 px a second, the near one 9 px (choice).

## 10. Religious topics

For videos about the Quran, the hadith and stories from Islam:

1. **Name the source of every verse and every story**, on the screen and in the description: surah and number of the verse ("Quran 94:5"), or the collection and the number of the hadith. If you can't name it, leave it out.
2. **Never let an AI write, shorten, translate or change a verse.** Copy the Arabic letter by letter from [Tanzil](https://tanzil.net) (its [licence](https://tanzil.net/docs/Text_License) allows copies, not changes, and asks you to name it with a link) and take a published translation with the name of the translator. Compare it once more with the source after the render.
3. **Don't show prophets.** No face, no body, no shadow, no puppet without a face, no voice of an actor. The same goes for angels, and for the companions if you want to be safe. Show the place, the sky, objects, or a light.
4. Don't tear a sheet with a verse on it, and don't cut a verse into words that fly around. No puppet speaks a verse. No jokes, no pop sounds and no music under a recitation.
5. Old pictures from museums can show prophets. Look closely before you take one.
6. Ask somebody with knowledge to read the script before you post it.

## 11. Other tools

- If you have one finished picture and want its parts to move, use [paper-cutout-layered-animation-skill](https://github.com/majiabin2020/paper-cutout-layered-animation-skill) (MIT). It leads an agent from a picture to layers and to a video. Its instructions are in Chinese. We read it and did not run it.
- [vox-director](https://github.com/Alisa0808/vox-director) (MIT) makes collage videos with AI pictures. It needs a paid key, so it is not our first choice.

## 12. Before you post

- Stop the video anywhere: is every edge rough, and does every shadow fall to the lower right?
- Can you read the captions on a phone at arm's length?
- Is every picture in `credits.json`, and named in the description?
- `node engine/core/render/readcheck.mjs examples/my-video/index.html --aspect 9:16` checks that no text is cut or covered.
