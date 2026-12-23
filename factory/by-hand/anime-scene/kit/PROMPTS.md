# Way 2: AI pictures and clips

Use this when the town does not have what your story needs. We did not run a paid model for this kit. The method comes from the guides of the model makers and from open projects (see [kit.json](kit.json)). The finishing step is tested with real clips.

## The rule about names

Do not write the name of a studio, a director, an artist, a film, a show or a character. It points at somebody's work, and many models refuse it. Say what the eye sees: line, colour, light, brush. `tools/prompts.py` warns you about names.

## The steps

1. Write `prompts.json`. Start from `examples/ten-seconds-late/prompts.json`.
2. Run `python3 tools/prompts.py examples/my-film/prompts.json`. It checks the list and writes `out/prompts.md` with every prompt.
3. Make one **master picture** for each person: whole body, from behind, and the head, on light grey.
4. Make one master picture for each place, without people.
5. For each shot make a **still**, with the master pictures as references. Change it until it is right. A still costs much less than a clip.
6. Make the clip with the still as its first frame. The clip prompt describes only movement, light and the end.
7. Look with the list at the end of `out/prompts.md`. Repair one thing at a time.
8. Save the clips in `out/clips/`, set `"look": "anime"` in `film.json`, and run `voice.py` and `finish.py` as in the [README](README.md).

## The style block

It stands in every prompt with the same words. Change it once for your film, then never again.

```text
2D hand-drawn anime look: thin, even, dark violet outlines, flat cel shading with two tones and one hard shadow edge, soft painted background like gouache, bright saturated sky, warm light and blue-violet shadows, light film grain.
```

Other blocks to choose from:

```text
Night: 2D hand-drawn anime look, rough inky outlines that change in width, steel-blue rain, black shapes with one thin rim of light, small orange sparks, wet ground that mirrors the light.
```

```text
Soft: 2D hand-drawn anime look, thin brown outlines, pale watercolour background with visible paper, two-tone shading, large empty white areas, morning light.
```

## How a character stays the same

- Write a **sheet** with 6 fixed things: hair, eyes, top, bottom, shoes, one object. One strong colour that nobody else wears.
- Copy the sheet word for word into every still. Never write "the same girl as before". The model has no memory.
- Use the master picture as a reference in every shot. For most models one picture of the head and one of the whole body work better than a page with many views. Newer models can also take a page with views.
- When the master picture is a photo, turn it into the drawn look first. A photo as a reference pulls the clip back to a photo.
- Show her from behind or small when you can. There is less that can change.

## A clip prompt

One action, one camera move, one thing that the wind moves, and an end.

```text
[Action: what the person does, in one sentence]
[Air: what moves in the wind]
[Camera: one move, how slow]
[Light: the same words as in the still]
At the end: [what the last picture shows]
```

Example:

```text
A cream train with a pink stripe passes from left to right behind the barrier. Mina stands and watches it. The wind of the train lifts her hair and skirt, and petals fly after it. The camera pushes in very slowly, about one step in five seconds. Early afternoon in summer, high sun from the left, a tall white cloud in a deep blue sky. At the end: the last carriage has left the picture and her hair falls back.
```

- Write what happens, not what somebody feels. "She lowers her head", not "she is sad".
- Write what is there. Models often draw the thing that you forbid.
- Leave words out of the picture. The captions come later.
- Ask for 1 or 2 seconds more than you need, and cut in `film.json` with `from` and `seconds`.

## Movement on twos

Video models move everything on every picture. You can ask for "the figure moves in steps, 12 drawings a second, the camera moves smoothly", but the answer is not reliable. Do not lower the frame rate of the whole clip, because then the camera also jumps. If a clip looks too smooth, take shots where the person stands and only wind, light and camera move.

## Which model

| Model | Length of a clip | Good to know |
|---|---|---|
| Seedance 2.5 | up to 30 s | takes many reference pictures and times in whole seconds |
| Kling 3 | 3 to 15 s | up to 6 shots in one clip, each with its own label |
| Veo 3.1 | 4, 6 or 8 s | 9:16, first and last frame, can make sound |
| AniSora 3.2 (open) | short clips | made for anime, runs on your own graphics card. V3.1 needs 12 GB of memory. The licence is Apache 2.0 with extra rules, read it before you sell a film |

These numbers are from the guides of the makers. They change, so look again before you spend money. The app of this site makes clips of 3 to 12 seconds, and `"model": "any"` in `prompts.json` keeps you inside that.

## A longer clip from two short ones

Take the last frame of clip 1 as the first frame of clip 2. Write the end of clip 1 as the start of clip 2, with the same words, and set `"join": "continue"`. `prompts.py` checks that both texts are the same.
