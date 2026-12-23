# Prompts

For any AI that writes text. The kit itself needs no AI for the pictures.

## The script

```text
Write the script for a cartoon video of 15 to 25 seconds about this question: [QUESTION]

Characters: [NAME, one word about the character] and [NAME, one word]. A narrator says what they can't.

Rules:
- 40 to 60 words. One idea in a sentence. No sentence longer than 12 words. Words that a ten year old knows.
- Order: the question, asked by a character while it happens. What happens. Who it happens to. One surprise. What nobody knows yet, if that is true. A question to the viewer.
- Every line names something that can be drawn.
- Before the script, list every fact with a link to the study or the institution it comes from. If sources disagree, write "may" in the script. If you find no source, leave the fact out.
- Don't write, shorten or translate verses of the Quran or other scripture. If one belongs in the video, write [VERSE: surah:number] and I will put it in.

Answer with the list of facts and then with JSON in this form:
{ "title": "", "voice": "af_bella", "speed": 1.05, "start": 0.3, "gap": 0.28, "end": 1.1,
  "cast": { "name": { "voice": "am_fenrir" } },
  "lines": [ { "id": "ask", "who": "name", "say": "", "before": 1, "after": 0.5 }, { "id": "why", "say": "" } ] }
"before" and "after" are seconds of silence. Use them where a face has to act.
```

Voices that we tried: `af_bella` (calm woman), `bf_emma` (British woman), `am_fenrir` (man). More are in the [list of Kokoro voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md).

## The list of shots

```text
Here is a script with its times (timing.json) and the list of poses and feelings of my cartoon kit:
poses: stand, wave, point, up, shrug, hips, think, cover, stretch, cheer, recoil, slump, hold, explain
feelings: calm, happy, smug, bored, tired, shocked, worried, angry, doubt, yawn

Plan the shots. For each shot write: the second it starts (a cut every 3 to 4 seconds, on the first word of a line), who is in it and where, the camera (both characters / close to one face / panels), and every action with the word it happens on. Something new has to happen every 1 to 1.5 seconds. The listener reacts too: a look, a brow, a step back. The first action starts before the first word.

[PASTE timing.json]
```

## Check the finished video

```text
These are frames from my video, one every second, with the script. For each frame, say what a person who has the sound off would think is happening. Then name frames where text is cut, covered or hard to read, where something important is in the lowest fifth or at the right edge, and where nothing changed for more than 1.5 seconds.
```
