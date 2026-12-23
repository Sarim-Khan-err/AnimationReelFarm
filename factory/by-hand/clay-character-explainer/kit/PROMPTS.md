# Way 2: clay with AI pictures and clips

You make pictures and clips in a tool such as ImagineArt. This kit writes the prompts, puts the clips together, sets them to 12 poses a second and adds the voice, the captions and the sound.

Nobody has tested these prompts with a paid model yet. The rules in them come from the guides of the model makers, listed at the end. The joining script is tested.

## The order

Do not start with a video. Start with one approved picture of each person.

| Step | Make | How many tries |
|---|---|---|
| 1 | each person, whole figure, from the front, on plain grey | 4, choose 1 |
| 2 | the same person close up and from the side, made from picture 1 | 2 each |
| 3 | each place, empty | 2 each |
| 4 | the first picture of every shot, made from the person and the place | 2 to 4 each |
| 5 | the clip of every shot | 2 or 3 each |

## The commands

1. Copy `examples/ai-knocker-upper` to `examples/my-film` and write your people, places and shots in `film.json`.
2. Write all prompts:

   ```bash
   node engine/ai.mjs prompts examples/my-film
   ```

   They are in `examples/my-film/prompts.md`, in the order of the table.
3. Make the pictures and clips with your tool. Save the clips under the names in `film.json`, such as `clips/01.mp4`.
4. Make the voice, the sound and the film:

   ```bash
   uv run engine/voice.py examples/my-film
   uv run engine/sound.py examples/my-film
   node engine/ai.mjs join examples/my-film --twos
   ```

   The result is `examples/my-film/film.mp4`. `--twos` shows 12 poses a second. `--clip-sound` keeps the sound of the clips under the voice.

In `film.json`, `from` and `to` choose the best part of a clip. Without them, the script leaves out the first picture and the last six, because joins are weak there.

## The same person in every shot

1. **One description, the same letters.** Never write "the man" in one prompt and "the old guard" in the next. `ai.mjs` copies the text from `film.json` into every prompt.
2. **One approved picture.** Make every other picture from this one, not from the last picture you made. Small mistakes add up in a chain.
3. **Few and strong features.** Five things you can see from far away: shape of the head, eyes, hat, moustache, one bright piece of clothing.
4. **Separate pictures, not one sheet.** Several guides say a page with three views confuses a video model. Give it the front picture and the close up.
5. **One person per clip** where the story allows it. Two people in one clip change more often.
6. **Lock things too.** The tube, the bed and the window need a fixed description as well.
7. **Look at two pictures of every second** and compare eyes, hat, colours and hands with the approved picture. If one is wrong, make the clip again. Do not repair it with more words.
8. A "seed" number does not keep a person the same.

## The words that make clay

The style text of the example, for every picture:

```text
A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine.
```

And for every clip:

```text
Stop-motion animation on twos, 12 poses a second: short clear moves, then a held pose of 4 to 8 frames, a blink of 2 poses, the clay surface shimmers a little from pose to pose. No motion blur, no morphing, no smooth floating.
```

- Name the material and two or three marks on it: fingerprints, dents, tool lines. A long list makes the picture dirty.
- Name one real lamp and where it stands.
- Say how big the set is. "A few centimetres deep" gives a small set and a soft background.
- Video models like smooth motion and often ignore "12 poses a second". `--twos` fixes this after the clip is made.

## A prompt for one clip

One camera move, one action, one sound. In this order:

```text
[Camera] The camera stands still on a tripod.
[Action] Alf looks to the left, holds, looks to the right, holds, then lifts the tube to his mouth and blows once.
[Speech] Nobody speaks, the mouths stay shut.
[Same person] Alf stays the same from the first to the last frame: egg-shaped clay head, very big half-shut eyes, brown moustache, flat brown cap, red scarf, blue-grey coat.
[Motion] Stop-motion animation on twos, ...
[Sound] Wind, one short puff of air. No music.
[Never] No subtitles, no text, no logo.
```

If somebody speaks in the clip, write who, how and the exact words: `Alf says in a dry, quiet old British voice: "So who woke the knocker-upper?" Nobody else speaks.` The narrator is never part of a clip. The narrator comes from `voice.py`.

## First frame or reference images

| Way | You give | Take it when |
|---|---|---|
| A, first frame | the finished picture of the shot | the picture must look exactly like this. Best for this style |
| B, references | the pictures of the person and the place | the person walks, turns or changes the place |

Many models allow only one of the two in a clip.

| Model family | What its guide says |
|---|---|
| Veo 3.1 | clips of 4, 6 or 8 seconds; first and last frame; speech in quotes; `SFX:` for sounds |
| Kling 3.0 | 3 to 15 seconds, up to 6 shots in one clip, written as `[Shot 1: ...]`; people are saved as "elements" |
| Seedance 2.0 | say what each picture is: `Image 1 is Alf`; at most 4 people; 2 or 3 fixed features each; a head picture and a whole figure work better than a sheet |

ImagineArt has several video models and the list changes. Look in the app which of them are there now, and what they cost.

## The prompt for the story

```text
Write a narration for a vertical film of 20 to 25 seconds, 50 to 60 words, in simple English.
Subject: [an odd job, habit or event that really existed].
One sentence per line. The first sentence is the odd fact, at most 13 words.
Then: who it was, how it worked, one moment that we can show without words, a question that the viewer now has, and a dry, true answer.
The narrator is calm and never says that something is funny or amazing.
Under the text, list every fact with a link to a source that I can open. If you are not sure of a fact, leave it out.
```

Then ask for the shots:

```text
Make a shot list for this narration. 7 to 9 shots, each 2 to 4 seconds.
For each shot: the words it covers, who we see, the place, chest up or face, one camera move or none, one action, one sound.
At most two people and three places in the whole film. End each action with a look that lasts half a second.
```

## Sources

- [Guide for Veo 3.1](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1) and [guide for Nano Banana](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana), Google
- [Kling 3.0, several shots in one clip](https://kling.ai/blog/kling-video-3-multi-shot-guide)
- [Prompt guide for Seedance 2.0](https://docs.byteplus.com/docs/en/modelark/seedance-2-0-prompt-guide.md), BytePlus
- [Models in ImagineArt](https://docs.imagine.art/workflows/ai-models.md)
- [bang-film](https://github.com/bangtutorial/bang-film) and [Scenario skills](https://github.com/scenario-labs/skills), both MIT: keeping a character the same
- [Luma: claymation prompts](https://lumalabs.ai/news/3d-claymation-ai-prompts), [Opus: claymation](https://www.opus.pro/blog/claymation-ai)
