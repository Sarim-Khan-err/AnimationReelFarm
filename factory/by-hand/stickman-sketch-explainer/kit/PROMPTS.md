# Prompts

For any AI that writes text. The drawings need no AI for pictures.

## The script

```text
Write the script for a stickman video of 15 to 30 seconds about this question: [QUESTION]

Rules:
- 40 to 70 words, one voice. One idea in a sentence. No sentence longer than 12 words. Words that a ten year old knows.
- Order: the question. The wrong idea that most people have. What really happens, in two or three steps. What it is good for. One thing the viewer can try.
- Every line names something that can be drawn with ten strokes.
- Before the script, list every fact with a link to the study or the institution it comes from. If studies disagree, say so and write "may" in the script. If you find no source, leave the fact out.
- Don't write, shorten or translate verses of the Quran or other scripture.

Answer with the list of facts and then with JSON in this form:
{ "title": "", "voice": "am_fenrir", "speed": 1.05, "start": 0.7, "gap": 0.26, "end": 1.2,
  "lines": [ { "id": "ask", "say": "", "after": 0.35 }, { "id": "not", "say": "" } ] }
"after" is a pause in seconds. Use it where the viewer has to look at a drawing.
```

## The drawings

```text
Here is a script with its times (timing.json). Plan the drawings of a stickman video on squared paper.
For every line write: what is drawn, large, and on which word it starts. What the stick figure does: a pose
(stand, point, up, wave, shrug, think, hips, hold, reach, cheer, scared, sad, explain, look, run) and a feeling
(calm, happy, sad, shocked, angry, doubt, bored, worried, asleep). At most one red mark: a cross, a circle or an arrow.
Rules: one new object at a time, more than half of the page stays empty, a new page every 3 to 5 seconds. Something on
the page changes at least every 1.5 seconds. No bars or curves unless a source gives the numbers.

[PASTE timing.json]
```
