# Prompts

For any AI that writes text. The pictures come from the kit and from museums, not from an AI.

## The script

```text
Write the script for a paper cutout video of 20 to 40 seconds about this question: [QUESTION]

Rules:
- 45 to 90 words, one voice. One idea in a sentence. No sentence longer than 12 words. Words that a ten year old knows.
- Order: the question. How it was before. What happened, in two or three steps. What we have from it today. One last turn.
- Every line names a thing, a place or a person that can be cut out of paper.
- Before the script, list every fact with a link to the museum, study or book it comes from. If historians are not sure, write "probably" in the script. If you find no source, leave the fact out.
- Don't write, shorten, translate or change verses of the Quran, hadith or other scripture. Where one belongs, write [VERSE: surah and number] and I will put it in from the source.

Answer with the list of facts and then with JSON in this form:
{ "title": "", "voice": "af_bella", "speed": 1.03, "start": 0.6, "gap": 0.3, "end": 1.2,
  "lines": [ { "id": "ask", "say": "", "after": 0.45 }, { "id": "before", "say": "" } ] }
"after" is a pause in seconds. Use it before the place or the time changes.
```

## The scenes

```text
Here is a script with its times (timing.json). Plan the scenes of a paper cutout video.
For every scene write: the colour of the large sheet. The pieces on it, from the far one to the near one, with torn or
scissors edge. Which piece lands on which word. What the puppet does: a pose (stand, point, up, wave, shrug, think, hold,
work, shade, scared, cheer, sad) and a feeling (calm, happy, sad, doubt, shocked, angry, worried, asleep).
Which old picture would help, in two or three words I can search for in a museum, with the time it should be from.
Rules: a new scene only when the place or the time changes. At most five colours in a scene. One piece lands at a time,
at least every 2 seconds. No prophets, no angels, no real people who are alive.

[PASTE timing.json]
```
