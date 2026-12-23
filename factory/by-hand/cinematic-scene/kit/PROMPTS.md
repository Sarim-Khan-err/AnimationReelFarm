# Way 2: AI pictures and clips

Use this when a person, a landscape or a large place must be in the picture. We did not run a paid model for this kit. The method comes from the guides of the model makers and from open projects (see [kit.json](kit.json)). The finishing step is tested with real clips.

## Work like a director

A model gives you what you describe. So decide first, then write.

1. **Story in one sentence.** What changes between the first and the last picture?
2. **Shot list.** 4 to 6 shots. For each one: size, lens, what happens, where the light comes from, one camera move, how it ends.
3. **Light plan.** One lamp or the sun, one direction, for the whole film. Write it once and copy the words.
4. **Master pictures.** One of each person and one of each place, without the story.
5. **Stills.** The first picture of every shot. Lay them side by side. Same light? Same place? Does the size change at each cut? Repair it here, where it costs little.
6. **Clips.** The still is the first frame. The prompt says only what moves.
7. **Choose.** Plan 5 clips for each one that you keep.
8. **Finish** with `voice.py` and `finish.py` as in the [README](README.md). Use `"look": "film"`. The same colour, glow and grain on every clip hides the small differences between them.

`python3 tools/prompts.py examples/my-film/prompts.json` writes all prompts for steps 4 to 6 and checks them. Start from `examples/it-went-cold/prompts.json`.

## A still

```text
[Size and lens]. [What the picture shows at the start]. [Person, word for word from the sheet]. [Place, word for word]. [Light: from where, how hard, which colour]. [Film block].
```

The film block, the same in every prompt:

```text
Realistic film picture, 35 mm film grain, soft contrast, one strong window light and a dark room, thin haze, warm highlights and cool shadows, shallow depth of field.
```

For landscapes:

```text
Realistic film picture, low sun close to the horizon, long shadows, dust in the air, one small person for scale, two main colours, 35 mm film grain.
```

For a painted portrait beside old blue tiles:

```text
Oil painting on canvas with visible brush strokes, dark brown background, warm light from the upper left on the face, deep shadows, fine cracks in the varnish. An invented person.
```

Put such a picture on paper with `"frame": "paper"` and the caption style `paper`. Paint invented people, not a living person.

## A clip

```text
[One action, seen from outside]. [What moves in the air]. [One camera move and its speed]. [The light, same words as in the still]. At the end: [the last picture].
```

Example:

```text
The patch of window light slides to the right across the table and leaves the cup. The last thin steam fades. The camera pulls back very slowly. Late sun, darker and more orange towards the end. At the end: the cup stands in the dark and the light lies beside it.
```

## Words that a model understands

| You want | Write |
|---|---|
| calm | "the camera pushes in very slowly" or "the camera stands still" |
| size, awe | "very wide shot, the person is small in the lower third" |
| closeness | "close-up, 85 mm lens, only the eyes are sharp" |
| weight | "low angle, the camera is at knee height" |
| old memory | "late sun from behind, dust in the light, soft edges" |
| cold, danger | "one blue light from the side, the other half of the face is black" |

## Continuity

- Copy the sheet of the person, the place and the light word for word. A model has no memory.
- Keep the screen direction: who walks to the right in shot 1 also walks to the right in shot 2.
- For one longer move, use the last frame of a clip as the first frame of the next one, and set `"join": "continue"` in `prompts.json`.
- Show a face for 3 to 5 seconds, a landscape for 8 seconds or more.

## What wastes money

- Two camera moves in one prompt.
- Words for feelings: "epic", "emotional", "sad". Write what one can see.
- "No text, no people." Models often draw the thing you forbid. Write "an empty beach".
- Names of directors, films, brands or real people.
- Too much for the time. One clear action needs about 4 to 5 seconds.
- Text in the picture. Add it later as a caption.

## Which model

| Model | Length of a clip | Good to know |
|---|---|---|
| Seedance 2.5 | up to 30 s | takes many reference pictures. A rough 3D clip can show it the camera move |
| Kling 3 | 3 to 15 s | up to 6 shots in one clip, each with its own label |
| Veo 3.1 | 4, 6 or 8 s | 9:16, first and last frame, can make sound |

These numbers are from the guides of the makers. They change, so look again before you spend money. The app of this site makes clips of 3 to 12 seconds, and `"model": "any"` in `prompts.json` keeps you inside that.

A good trick: render a shot in the beam room (way 1) and use it as the camera reference for a model that takes video. Then you decide the move, and the model paints the place.
