# How to make a cartoon explainer

Numbers marked (measured) come from videos in this category or from our own render. Numbers marked (choice) are what we settled on after looking at frames. The rest names its source.

## 1. The script

- 15 to 25 seconds, 40 to 60 words. Around 150 words a minute with pauses. The example has 48 words in 22 seconds (measured).
- One question that a child could ask, about something everybody has seen or felt.
- One idea in a sentence, at most 12 words, and something to draw in every line.
- Let the characters ask and answer. The narrator only says what they can't.
- Order: question, what happens, who it happens to, a surprise, what nobody knows, a question to the viewer.
- Check every fact in a source before you write it. If studies disagree, say "may". In the example, 21 of 29 dogs yawned back in one test, but later tests found less. So the line says that dogs *may* catch a yawn.

## 2. The cast

- Two people are enough. Give each one a clear shape and a clear colour: here orange with a big head of curls, and green with a bun. You should know them from their outline alone.
- The head is about a third of the height, 262 of 720 units (choice). The eyes are big, white and touch each other. The pupils are small, 30% of the eye.
- One outline colour for everything that acts: dark brown `#3A2015`, 9 px (choice). Black looks harder and is right for the look with thin limbs.
- **The background has no outline.** This one rule makes the character stand out.
- Objects that somebody touches have the outline of the characters. Objects that are only there belong to the background.

## 3. The shots

| Second       | Shot                                                                           |
| ------------ | ------------------------------------------------------------------------------ |
| 0 to 4       | Both characters, feet visible. Something happens before anybody speaks         |
| 4 to 9       | Close to one face. The camera moves in at the word that matters                |
| 9 to 12.5    | Two comic panels slide in, one for each word                                   |
| 12.5 to 16   | A new character walks in                                                       |
| 16 to 18.5   | Back to both. A shrug and a question mark                                      |
| 18.5 to 22   | One character asks the viewer. The others come in and stare                    |

- A new shot every 3 to 4 seconds, and inside a shot something new every 1 to 1.5 seconds: a pose, a look, an object, a camera move.
- The first half second must already move. The example opens in the middle of a yawn.
- The camera is still, or it makes one move of about half a second. A very slow push, 3% in 4 seconds, keeps a still shot alive (choice).

## 4. The joints

`rig.js` does all of this. Read it when you want to change it.

- The hips carry everything: spine, neck and head go up from there, arms from the shoulders, legs from the hips. Elbows and knees are worked out from where the hand or the foot should be.
- **Walk:** one step cycle covers 250 units. Each foot stands for 58% of the cycle and goes back exactly as fast as the body goes forward, so it doesn't skate. Then it lifts 46 units and swings. The hips are lowest just after a foot lands and highest when the legs pass, 9 units up and down. Arms swing against the legs. Lean 4 degrees. A calm walk is 330 units a second. (All choices. The order of the poses, contact, passing, contact, passing, is the one that every walk lesson teaches.)
- **Poses overshoot** by a little and settle in 0.3 seconds. A pose that stops dead looks like a machine.
- **Drawings:** characters get 15 new drawings a second, the camera and the captions get 30. This is what animators call "on twos".
- Ears and long hair follow late, by the speed of the body.

## 5. The face

- **Blink** every 2 to 6 seconds, 0.2 seconds long, and sometimes twice (choice).
- **Eyes move before the head, the head before the hand.** Look first, then point: about 0.1 seconds between them.
- **Mouths:** nine shapes with the letters A to H and X, the same ones that Rhubarb Lip Sync and TV cartoons use. A is closed for P, B and M. G is the teeth on the lip for F and V. If only two are right, make it these two.
- The mouth runs 0.04 seconds ahead of the sound, and changes shape in 0.055 seconds (choice). Exactly on the sound looks late.
- A feeling is brows and lids first, mouth second. Change it on the word that causes it.

## 6. Captions

- Up to 4 words, 92 px, heavy and round, white with a dark outline of 20 px. The spoken word is yellow `#FFD84D`.
- High in the frame, at 330 px. The faces start below 480 px. Keep the lowest fifth free of text, because the apps put their buttons there.

## 7. Sound

- Start with the voice. Leave 0.7 seconds without words where a face has to act, for example the yawn.
- A soft whoosh on every cut, a pop when something appears. Not more than one sound every second.
- Music stays under the voice. The mix comes out near -14 LUFS (measured: -14.8).

## 8. Which look for which video

| You want                                                  | Take                                                                    |
| --------------------------------------------------------- | ----------------------------------------------------------------------- |
| Street stories, animals, jokes with painted backgrounds   | `street()` or `room()` with `LOOKS.painted`, as in `examples/yawn`      |
| Numbers and habits, flat shapes, islands that float       | `LOOKS.flat`, characters with `line: 0`, `counter()`                    |
| Two people who talk, white heads, thin limbs              | `LOOKS.strip`, characters with `head: 'ball', limbs: 'thin'`            |
| Organs and cells that talk                                | `LOOKS.template`, `kind: 'mascot'`, shapes heart, brain, drop, cell, bean |
| History, maps, calm religious stories                     | `parchment()` with `LOOKS.paper`, few colours, thin brown lines         |

All five are in the two examples.

**If you need another tool:** for two people who fight, hug or shake hands in side view, use [CharAI](https://github.com/riponcm/CharAI) (Apache 2.0). It has 60 full-body actions and its own script language. We read its code and did not make a video with it.

**For Urdu, Arabic and Persian:** pass `rtl: true` in the caption look, and load a font for the script, for example Noto Nastaliq Urdu or Noto Naskh Arabic (both OFL). Record the voice yourself: the made voice speaks English only.

## 9. Religious topics

For videos about the Quran, the hadith and stories from Islam:

1. **Name the source of every verse and every story**, on the screen and in the description: surah and number of the verse ("Quran 94:5"), or the collection and the number of the hadith. If you can't name it, leave it out.
2. **Never let an AI write, shorten, translate or change a verse.** Copy the Arabic letter by letter from [Tanzil](https://tanzil.net) (its licence allows copies, not changes, and asks you to name it with a link) and take a published translation with the name of the translator. Compare it once more with the source after the render.
3. **Don't show prophets.** No face, no body, no shadow, no voice of an actor. The same goes for angels and for the companions if you want to be safe. Show the place, the sky, objects, hands of ordinary people, or a light.
4. Don't put a verse into the mouth of a cartoon character, and no jokes, no pop sounds and no music under a recitation.
5. Ask somebody with knowledge to read the script before you post it.

## 10. Before you post

- Watch it once without sound: is the story still clear?
- Watch it once on a phone at arm's length: can you read every caption?
- Go through single frames of every cut: `--look` with the second before and after.
- `node engine/core/render/readcheck.mjs examples/my-video/index.html --aspect 9:16` checks that no text is cut or covered.
