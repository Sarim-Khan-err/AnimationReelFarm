# Way 2: 3D cartoons with AI pictures and clips

You make pictures and clips in a tool such as ImagineArt. This kit writes the prompts, puts the clips together and adds the voice, the captions and the sound.

Nobody has tested these prompts with a paid model yet. The rules in them come from the guides of the model makers and from two open projects, listed at the end. The joining script is tested.

## The order

Do not start with a video. A clip can only be as steady as the pictures you give it.

| Step | Make | How many tries |
|---|---|---|
| 1 | each character, whole figure, from the front, on plain grey | 4, choose 1 |
| 2 | the same character close up and from the side, made from picture 1 | 2 each |
| 3 | each place, empty | 2 each |
| 4 | the first picture of every shot, made from the character and the place. In a row, these pictures are your storyboard | 2 to 4 each |
| 5 | the clip of every shot | 2 or 3 each |

Look at all pictures of step 4 in a row before you pay for clips. If the story is not clear there, no clip will help.

## The commands

1. Copy `examples/ai-doorway` to `examples/my-film` and write your characters, places and shots in `film.json`.
2. Write all prompts:

   ```bash
   node engine/ai.mjs prompts examples/my-film
   ```

   They are in `examples/my-film/prompts.md`, in the order of the table.
3. Make the pictures and clips with your tool. Save the clips under the names in `film.json`, such as `clips/01.mp4`.
4. Make the voice, the sound and the film:

   ```bash
   uv run engine/voice.py examples/my-film --voice am_fenrir --speed 0.9
   uv run engine/sound.py examples/my-film --music minimal_pad
   node engine/ai.mjs join examples/my-film
   ```

   The result is `examples/my-film/film.mp4`. If the characters speak in the clips, add `--clip-sound`, and leave their lines out of `words.txt`.

In `film.json`, `captions` is `night`, `story` or `desert`. `from` and `to` choose the best part of a clip. Without them, the script leaves out the first picture and the last six, because joins are weak there.

## The same character in every shot

This is the hardest part of way 2. Do all eight.

1. **One description, the same letters.** Never "the boy" here and "a young kid" there. `ai.mjs` copies the text from `film.json` into every prompt. It has a long form (`look`) for pictures and a short form (`short`) for clips.
2. **One approved picture.** Make every other picture from this one, never from the last picture you made. Small mistakes add up in a chain.
3. **Say what each picture is.** "Image 1 is Milo. Image 2 is the kitchen." Then say what must stay: head, eyes, colours, clothes, material.
4. **Few and strong features.** Shape of the head, hair, eyes, one bright piece of clothing, shoes. If a feature is not in the text, the model invents it again in every shot.
5. **Separate pictures, not one sheet.** You may draw a sheet with all sides for yourself. For the video model, use the front picture and the close up. The guide of Seedance says that a page with three views confuses it.
6. **One change at a time.** If a picture is nearly right, ask for one change and write "Change nothing else."
7. **Lock things and places too.** The lamp, the rug and the scissors need a fixed description as well.
8. **Look at two pictures of every second** and compare with the approved picture: hair, eyes, number of fingers, colours, strings of the hoodie. If one is wrong, make the clip again.

A "seed" number does not keep a character the same.

## The style texts

Use one for the whole film. Copy it into `style` in `film.json`.

**night**

```text
A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours.
```

**story**

```text
A picture-book frame made with 3D models: soft flat light in three steps, thin dark blue outlines, big simple shapes, a head as large as the body, dark oval eyes with two white lights in them, pink cheeks, a painted night-blue background with visible brush strokes.
```

**desert**

```text
A quiet 3D frame with soft matt figures in long cloth robes, no facial features at all, only smooth shadow under the head cloth, a small town of mud brick, low golden sun from behind, warm brown sky, fine dust in the air, long shadows, much empty space in the upper third.
```

Do not write the name of a studio, a film, a game or a creator. Describe the light, the material and the shapes. This gives a clearer picture, and it is your own style.

## A prompt for one clip

One camera move, one action, one sound. In this order:

```text
[Camera] The camera moves in slowly to his face.
[Action] Milo looks to the left, then to the right, then lifts both hands with open palms.
[Speech] Milo says in a young, puzzled voice: "Why am I here?" Nobody else speaks.
[Same character] Milo stays the same from the first to the last frame: deep-blue round head, nine black hair spikes, glowing cream oval eyes, orange hoodie with two cream strings, dark blue trousers, cream shoes.
[Motion] Smooth 3D animation with clear poses: a small move back before every big move, a small bounce after it, breathing all the time, a blink every 2 to 3 seconds.
[Sound] A fridge hums. No music.
[Never] No subtitles, no text, no logo.
```

- Write a feeling as something you can see. Not "he is sad" but "his shoulders sink, his mouth turns down, he blinks once".
- The first word of the action is a movement. A clip that starts with a still person feels slow.
- The narrator is never part of a clip. The narrator comes from `voice.py`, so the voice is the same in the whole film.
- If a clip is nearly right, change one or two sentences, not the whole prompt.

## First frame or reference images

| Way | You give | Take it when |
|---|---|---|
| A, first frame | the finished picture of the shot | the character stays in the same place. The safest way |
| A2, first and last frame | two finished pictures | something changes: he sits down, a door opens |
| B, references | the pictures of the character and the place | he walks or turns, or the camera goes round him |

Many models allow only one of these in a clip.

| Model family | What its guide says |
|---|---|
| Veo 3.1 | clips of 4, 6 or 8 seconds; first and last frame; speech in quotes; `SFX:` for sounds; times such as `[00:00-00:02]` |
| Kling 3.0 | 3 to 15 seconds, up to 6 shots in one clip, written as `[Shot 1: ...]`; characters are saved as "elements"; name who speaks |
| Seedance 2.0 | say what each picture is: `Image 1 is Milo`; at most 4 characters; 2 or 3 fixed features each; one camera move for each shot |

ImagineArt has several picture and video models and the list changes. Look in the app which of them are there now, how long a clip can be and what it costs.

## The prompt for the story

```text
Write a narration for a vertical film of 15 to 25 seconds, at most 60 words, in simple English. Say "you".
Subject: [a small thing that happens to everybody, with a reason that surprises].
One sentence per line. Line 1: what you do. Line 2: what goes wrong. Then one line that the character says, at most 5 words.
Then the reason, as something one can see and touch, not as a term. Then what you try, and why it does not work.
Under the text, list every fact with a link to a source that I can open, and say if scientists do not agree. If you are not sure of a fact, leave it out.
```

Then ask for the shots:

```text
Make a shot list for this narration. A new shot every 2 to 4 seconds.
For each shot: the words it covers, the place, whole figure, knees or face, one camera move or none, one action, the feeling at the start and at the end, one sound.
One character and at most two places. Every shot needs a different size of the character than the shot before.
```

## Stories from Islam

Read "Stories from Islam" in [RECIPE.md](RECIPE.md) first. Never ask a model for a picture of a prophet, not from behind and not as light or shadow. Add this to `style` for every picture and clip:

```text
All persons are ordinary people without facial features. No prophet, no angel, no holy person, no figure made of light, no writing.
```

AI models write Arabic letters wrong. Never let one draw a verse or a holy name. Put the words on the film as captions, copied from a page that you checked, and write the source under them.

## Sources

- [Guide for Veo 3.1](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1) and [guide for Nano Banana](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana), Google
- [Kling 3.0, several shots in one clip](https://kling.ai/blog/kling-video-3-multi-shot-guide)
- [Prompt guide for Seedance 2.0](https://docs.byteplus.com/docs/en/modelark/seedance-2-0-prompt-guide.md), BytePlus
- [Models in ImagineArt](https://docs.imagine.art/workflows/ai-models.md)
- [bang-film](https://github.com/bangtutorial/bang-film), MIT: fixed text for each character, things and places
- [Scenario skills](https://github.com/scenario-labs/skills), MIT: one approved picture, no chains, checking for changes
- [Kapwing: a film from a storyboard](https://www.kapwing.com/resources/how-to-make-a-full-ai-video-from-a-storyboard-seedance-2-5/)
