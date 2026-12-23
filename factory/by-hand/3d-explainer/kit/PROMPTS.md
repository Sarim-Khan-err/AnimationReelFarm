# Prompts

For any AI that writes text or code. The pictures are made by code, so there are no picture prompts.

## The script

```text
Write the script of a 25 to 35 second vertical video about this question: [QUESTION]

- 70 to 100 words. 8 to 11 lines. One line is one shot of 2 to 4 seconds.
- Line 1 is the question or the strange event itself. No greeting.
- Then: how it normally works. "But" something goes wrong. Two or three steps, each stronger than the last. "But" one last fact that nobody expects. Stop there.
- Every line names a thing that can be shown: a part, a movement, a number.
- Easy words. No sentence longer than 14 words. Explain at most one technical word.
- First list every fact with a link to a medical, scientific or official source. If you find no source, leave the fact out. If sources disagree, say "usually" or "about".

Answer with the list of facts and then with JSON:
{ "id": "short-name", "title": "", "look": "bright-room", "voice": "am_fenrir", "speed": 0.92, "music": "docu_drone", "sources": [],
  "shots": [ { "id": "hook", "say": "", "sfx": [["sub_drop", "word"]] } ] }
"sfx" plays a sound on a word of that line. Sounds: whoosh, pop, click, riser, sub_drop, chime, glitch, stamp.
```

## The shot list

```text
Here is story.json: [PASTE]
For every shot write one line: what we see, where the camera is and how it moves, what moves and on which word, which part is cut open.
- Two shots after each other must differ in place, size or angle.
- One movement in a shot. Say which word starts it.
- Only use parts from engine/models, or shapes that props.js can build. Say which organs are missing.
```

## A machine, cut open

```text
Build [OBJECT] in scene.js from box, rod, pipe and spring of props.js, ten times bigger than it is.
- First write the real sizes in millimetres and how the parts touch. Give the source.
- One function state({ ... }) puts every part in its place. Parts follow each other: a pin takes its height from the shape of the key, not from a separate animation.
- Cut through the middle with setCut. The housing is cut, the moving parts stay whole (cuttable: false).
- Empty space inside a solid is a closed mesh in `holes`.
```

## Check the pictures

```text
Here is the contact sheet. For every shot say:
1. Is the thing the voice names the biggest or brightest thing in the picture?
2. Is anything cut off, covered by the caption, floating, or black?
3. Is it correct? What would a doctor or an engineer say?
Then give the changes in scene.js.
```
