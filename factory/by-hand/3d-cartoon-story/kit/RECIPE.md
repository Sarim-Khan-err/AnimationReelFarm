# How a 3D cartoon story is made

Numbers marked **(m)** are measured on the example films of this kit. **(s)** comes from a source, listed at the end. All others are our own choice after comparing pictures.

## 1. Choose the look first

One film has one look. The look decides the voice, the captions and the end.

| | `night` | `story` | `desert` |
|---|---|---|---|
| Surface | glossy toy | flat, three steps of light | matt cloth and sand |
| Lines | none | dark blue, 0.013 of a unit | none |
| Face | glows, no pupils | dark eyes with two lights, pink cheeks | none |
| Voice | "you", close, a bit fast | a narrator with a smile | calm, slow |
| Captions | capitals, white and yellow, 75.5% down | round white letters, 77.5% down | thin tall letters, cream and gold, 16.5% from the top |
| End | a payoff that hurts a little | a small joke | one sentence to remember |

## 2. The story

- 15 to 35 seconds is enough for one idea. Channels of this kind also make 31 to 78 seconds, half of them longer than 60 (s1).
- Speed: `night` 186 words a minute, `desert` 134 (m). The source has up to 220 (s1).
- One character, one wish, one problem.
- Five parts:

| Part | What it does | Example `forgot` |
|---|---|---|
| Hook, 0 to 3 s | something everybody has done | You get up to fetch something. You walk into the kitchen. |
| Problem | the character feels it | Why am I here? |
| Reason | the fact, as a picture | Your brain treats a new room like a new chapter. |
| Try | the character does the obvious thing | So you go back to remember. |
| Turn | it does not end as expected | Nothing. In the tests, going back did not help. |

- Turn each fact into a thing that the character can touch. "The brain closes the old event" is a book that shuts.
- The character speaks at most two short lines. The narrator does the rest.
- A fact needs a source. If scientists do not agree, say "in the tests" or "in one study". Write the links in `SOURCES.md`.

### Stories from Islam

Look `desert` fits them. These rules are strict:

- Do not show prophets or messengers. No face, no figure from behind, no shadow, no light in the shape of a person, no voice of an actor. Dar al-Ifta in Egypt says this for every kind of picture (s2). Its text also names the ten companions who were promised paradise and the family of the Prophet.
- Show the place and the effect: the door, the road, the well, the people who listen. The narrator says who speaks.
- People without a face are the normal choice for all other persons in this look. They do not make it allowed to show a prophet.
- Name the source in the film or in the text under it: the chapter and verse of the Quran, or the collection, the number and the grade of the hadith and who graded it.
- Open the page yourself, for example on sunnah.com or quran.com, and compare the words. Never take a hadith or a verse from an AI model.
- Do not add speech or events that are not in the source. If something is your own picture, say so.
- Let a person with knowledge check it before you publish.

The example `well` is an invented story without religion, because of the last two rules.

## 3. The shots

- `night`: a new shot every 1.4 to 4.3 seconds, 2.1 on average (m). `story` and `desert`: every 3 to 4 seconds. One source has 2 to 4 seconds (s3).
- A long shot needs a change inside it: a page turns, a book shuts, a lamp goes out.
- Change the size of the person at every cut: whole figure, from the knees, face.
- Lens 30 degrees. Distance (a person is 2 units high): whole figure 5.8 to 6.9, from the knees 3.7 to 4.6, face 3.5 to 3.9, from behind over a thing 42 degrees.
- The camera moves in by 5 to 20 percent of its distance, slowly. When a person walks, it moves with him.
- The eyes are in the upper half. Nothing important is in the lowest quarter, the right 16 percent and the top 8 percent: the buttons of the apps are there (s4).
- Things appear 0 to 0.1 seconds before their word (s1).

## 4. The character

A person is 2 units high. The head is 0.83, a little less than half.

- The bigger the head, the easier the feeling reads on a phone.
- The eyes are ovals, upright, a third of the height of the face. Eyes low on the head look younger.
- Each person needs one shape that you know as a shadow: spikes, a bun, a cap, a scarf.
- Three colours for each person: skin, top, trousers. The top is the strongest colour in the picture and does not appear in the room.
- Hands are mittens with short fingers. They have three forms: open, fist, point.
- In the look `night`, the skin is dark blue or violet, so the glowing eyes and mouth are the brightest thing in the picture.

### Feelings

`face.js` has twelve: calm, happy, smile, proud, idea, shocked, confused, blank, tired, sad, worried, angry. One is a row of numbers, so you can mix your own.

- A feeling changes in 4 pictures and goes a little too far first.
- Change the face first, then the head 2 to 3 pictures later, then the hands.
- Every feeling stays for at least 0.7 seconds.
- Blinks: 2 pictures down, 1 shut, 3 up, every 1.5 to 3 seconds. Hide a change of the face in a blink. Source: 4 pictures, every 0.5 to 2.3 seconds (s1).
- No blink in `shocked` and `idea`.

## 5. Movement

30 pictures a second, unlike clay.

- Before a big move, a small move the other way: 3 to 4 pictures.
- After it, 6 to 10 percent too far and back.
- A step takes 0.27 to 0.33 seconds. The body goes up and down by 0.045, the head follows a little later.
- Nobody is ever still: breath of 1.2 percent, the head sways by 1 degree (`alive`).
- A shock: 0.9 flat, 1.08 tall, normal, in 8 pictures.

## 6. The light

| | `night` | `story` | `desert` |
|---|---|---|---|
| Main lamp | warm `#FFCF9C`, 2.5, left above | `#FFE9D2`, 2.7 | low sun `#FFD9A0`, 3.3, from behind left |
| Fill | violet `#9B86FF`, 0.85 | `#C9D2FF`, 1.9 | `#FFDCB0`, 1.55 |
| From behind | pink `#FF3FAE`, 5, and blue `#6F7BFF`, 3.4 | none | `#FFC27A`, 1.6 |
| In the picture | a lamp that is on, a window, a round pink rug | a painted wall, a moon | dust, far houses in haze |

- `night`: the light from behind is twice as strong as the main lamp. It draws the edge of the head. Give each room its own two colours: living room violet and pink, kitchen turquoise and blue.
- Shiny things need something to mirror. `mirror()` builds four or five soft panels round the scene.
- The main lamp follows the person (`follow(x)`), so the face has the same light everywhere.

## 7. The lens

| `meta.lens` | `night` | `story` | `desert` |
|---|---|---|---|
| `open` (how fast it gets soft) | 0.035 | 0.014 | 0.03 |
| `most` (largest blur, part of the height) | 0.009 | 0.003 | 0.008 |
| `glow` | 0.5 | 0.25 | 0.35 |
| `dark` (edges of the picture) | 0.42 | 0.22 | 0.35 |
| `grain` | 0.02 | 0.015 | 0.03 |

Focus on the face, not on the middle of the body.

## 8. The captions

| Look | Font, size | Words at a time |
|---|---|---|
| `night` | Anton, 104, black edge | 1 to 3 |
| `story` | Fredoka bold, 94, dark blue edge | 1 to 3 |
| `desert` | Instrument Serif, 124, soft shadow | 1 to 4 |

- The spoken word has the second colour.
- A group appears with its first word: 86 percent, 105 percent, 100 percent in three pictures. A source has 85, 106, 100 in five (s4).
- A group never crosses the end of a sentence.

## 9. The sound

- Voice first. `am_fenrir` at 0.9 for the narrator, `am_puck` for the character.
- One small sound for each thing that happens: a pop for an idea, a page, a low drop when the book shuts, soft clicks for steps.
- Music at 13 percent, 9 decibels lower while somebody talks. `minimal_pad` for `night` and `desert`, `bento_warm` for `story`.
- Half a second of quiet before the last line does more than any sound.
- The finished sound has about -14 LUFS (m: -14.3 to -14.9 in the three examples).

## 10. Check before you publish

- `--sheet 12`: can you tell the story without sound?
- Cover the captions: does every face show the right feeling?
- Is the person whole, or cut on purpose at the chest or the knees?
- Do hands touch the things they hold?
- Is one thing in each picture clearly the brightest?

## Sources

- (s1) [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts), MIT: length, speed, blinks and camera of finished shorts. We use the numbers. Its example pictures belong to other people.
- (s2) [Dar al-Ifta al-Misriyyah, Depicting the prophets and messengers in movies](https://www.dar-alifta.org/en/fatwa/details/10769/depicting-the-prophets-and-messengers-in-movies)
- (s3) [claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills), MIT: length of shots, a person whose arms bend by themselves.
- (s4) [roblox-reels-skill](https://github.com/playlikemen/roblox-reels-skill), MIT: captions and the free area of the picture. Do not use game brands or their figures without the right to do so.
- [claymation](https://github.com/fournarin/claymation), MIT: the sculptor for the shapes.
- [Three.js documents, MeshToonMaterial](https://threejs.org/docs/) and [a talk about outlines](https://discourse.threejs.org/t/how-to-create-this-smooth-cartoon-style-with-outlines-in-three-js/60862): the look `story`.
