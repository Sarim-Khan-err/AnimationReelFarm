# How to make a stickman explainer

Numbers marked (choice) are what we settled on after looking at frames. Numbers marked (measured) come from our own render. The rest names its source.

## 1. The script

- 15 to 30 seconds, 40 to 70 words. The example has 67 words in 27 seconds (measured).
- One question about something that everybody has seen on their own body, at home or in the sky.
- One idea in a sentence, at most 12 words. Every line names something you can draw with ten strokes.
- Order: question, the wrong idea with a cross through it, what really happens in two or three steps, what it is good for, one thing the viewer can try.
- Check every fact. The study behind the example says that water in the sweat pores starts it, that small blood vessels get narrower, and that wrinkled fingers need less grip force on a wet object. Another study found no help at all with wet things. So the script says that the folds *may* work like the grooves in a tyre.
- **Don't draw a chart without numbers.** Two bars, one twice as long, say "twice as much". If you don't know the numbers, show it with a face.

## 2. The line

This is the whole style. `ink.js` does it, and these are the numbers:

- **Eight drawings a second** in a video of 30. That is the speed that the [PremiumBeat lesson](https://www.premiumbeat.com/blog/how-to-create-line-boil-animations) ends up with, and it names 4 and 12 as the calm and the nervous version in [another one](https://www.premiumbeat.com/blog/wiggle-text-line-boil).
- **Four different tracings,** then the first one comes back. Also from that lesson: one drawing and three copies by hand.
- The line moves by about 2.6 px, slowly along its length, one wave every 46 px. Small shapes such as eyes move 1.2 px, or the face falls apart (choice).
- Width 9 to 11 px in black `#191919`. Each line is drawn twice, the second one half as wide and a little beside the first. So it gets thick and thin like a pen (choice).
- Colour sits 4 px beside its outline, as in a cheap print (choice). One colour for each object.
- The figure gets 12 drawings a second, so that a walk is still easy to read. The paper and its squares never shake: only the ink does.

## 3. Objects that draw themselves

- An object takes 0.4 to 0.8 seconds. Start it 0.1 seconds before its word, so that it is there when the word ends.
- Outline first, colour at the end: it comes in during the last quarter.
- One object at a time, at the height of the head, on the side to which the figure looks.
- A cross, a circle or an arrow in red `#CF3032` is quicker: 0.35 seconds. Not more than one of them on the page.
- Use `prop()` for the 202 objects. Draw the one thing that your video is about yourself, large, as the hand and the skin in the example.

## 4. The figure

- Head 156 px across, body and limbs in one line, small open hands. Arms and legs have elbows and knees (choice).
- Two dots for eyes. They are enough: brows, lids and the mouth do the rest.
- One thing in colour, here the red scarf. It makes a figure out of ten lines into somebody. It also shows speed, because it flies behind.
- A foot on the ground goes back as fast as the body goes forward, so it doesn't skate.
- The figure reacts to the drawing: it looks at it, points at it, falls into it.

## 5. The page

| You want                                    | Take                                                                              |
| ------------------------------------------- | --------------------------------------------------------------------------------- |
| Calm, for "why does ..." questions          | `squared()`, dots for eyes, scarf. The example                                    |
| Two people who talk, jokes, history         | `room()` and `strip()`, `eyes: 'round'`, a shirt with `body: '#6fa8dc'`           |
| Loud and fast, a host who shouts            | `night()` and `grid()`, a white panel, red title, yellow captions, your own host  |

- Leave more than half of the page empty. Drawings live between 480 and 1500 px. The lowest fifth stays free, because the apps put their buttons there.
- Between two shots the old drawing stays for 0.3 seconds as faint pencil, as if it was rubbed out. No slides, no fades.
- The camera never moves. If you want to go closer, draw it larger.
- Design your own host. Don't copy the face of a creator you like.

## 6. Captions

- Handwriting, 100 px, black, no outline. A word fades in when it is spoken and is red while it is spoken. Up to 5 words.
- High in the frame, at 330 px. On the black page they are yellow and sit under the panel.

## 7. Sound

- A pencil scratch when something draws itself, paper when the shot changes, a small pop for a surprise.
- Quiet music, or none.

## 8. Other tools

- For real pencil drawings by a child or by you that should walk, use [AnimatedDrawings](https://github.com/facebookresearch/AnimatedDrawings) (MIT). It is archived, needs Python 3.8 and one picture at a time. We did not try it.
- If you work in React, [sketchling](https://github.com/AnayGarodia/sketchling) and [claude-stickman-shorts](https://github.com/SyedBahjat/claude-stickman-shorts) (both MIT) do the same kind of line there.

## 9. Religious topics

Name the source of every verse and every story. Never let an AI write, shorten or change a verse: copy it from a source such as [Tanzil](https://tanzil.net). Don't draw prophets, not even as a stick figure.

## 10. Before you post

- Stop the video anywhere: is the drawing clear without the voice?
- Can you read the captions on a phone at arm's length?
- `node engine/core/render/readcheck.mjs examples/my-video/index.html --aspect 9:16` checks that no text is cut or covered.
