# Prompts

For any AI that writes text or code. The pictures are made by code, so there are no picture prompts.

## The script

```text
Write the script of a 20 to 30 second vertical video about: [TOPIC]
It plays in a small toy town with a few ordinary people.

- 60 to 85 words. 6 to 9 lines. One line is one shot of 2 to 4 seconds.
- Line 1 is a question or a person with a problem. No greeting.
- Then the answer in one simple sentence, two or three things that show how, and the best one last.
- End with one surprising fact, or with one thought to take home.
- Every line names a thing or an action that can be shown with toy people, houses and simple objects.
- Words that a ten year old knows. No sentence longer than 14 words.
- First list every fact with a link to its source. If you find no source, leave it out.
- Don't write, shorten or translate verses of scripture. If one belongs in the video, write [VERSE: chapter:number] and I will put it in.

Answer with the list of facts and then with JSON:
{ "id": "short-name", "title": "", "look": "toy-day", "voice": "af_bella", "speed": 0.84, "music": "bento_warm",
  "captions": { "size": 88, "most": 4, "letters": 20, "at": 0.665 }, "sources": [],
  "shots": [ { "id": "hot", "say": "", "mark": ["one word"], "sfx": [["pop", "word"]] } ] }
"mark" is the yellow word. "sfx" plays a sound on a word of that line. Sounds: pop, whoosh, click, chime, riser, sub_drop, stamp.
```

## The shot list

```text
Here is story.json: [PASTE]
For every shot write one line: the place, who is there and in which colour, what they do and on which word, where the camera is.
- Two shots after each other must differ in place or size: town from above, person, detail, inside a house.
- The hero has one colour and is in at least half of the shots.
- Only use what toys.js can build. Say which new objects are needed, made of balls, blocks with round edges and turned shapes.
```

## A new toy

```text
Add [OBJECT] to scene.js, made of orb, block, turned and stick from toys.js.
- Thick and round. No part thinner than 2 cm, no sharp edge.
- Two or three colours, matte: clay('#colour').
- A person is 1.15 tall. Give the object the size that fits, a little too big.
```
