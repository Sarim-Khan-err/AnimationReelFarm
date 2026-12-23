# How this style is made

What is measured has a source. "Our choice" means that we tried it and liked it.

## 1. Why it looks like a toy

- **You look down from high up**, and only a narrow band is sharp. We see small things with such a shallow focus, so the brain reads the town as a model. That trick is called [miniature faking](https://en.wikipedia.org/wiki/Miniature_faking). It also needs strong light and clear colours.
- **Everything is a bit too thick and a bit too round.** No sharp edge, no thin line. Edges have a radius of 7 to 13 cm on a house of 2 m.
- **Everything is a little uneven,** as if somebody had pressed it by hand: bumps of 1 to 3 cm on walls, under 1 cm on faces.
- **Matte.** Roughness 0.82. Only eyes shine.

The numbers are our choice.

## 2. The people

- Three heads tall. The head is 40 cm wide on a body of 1.15 m.
- White eyes that stand out of the face, black pupils, a small round nose, short thick brows. The mouth can stay hidden behind a beard: the brows and the eyes do the acting.
- Hands and feet are balls. One colour for the clothes, one belt or scarf as an accent.
- They blink every three seconds, bob when they walk, and look at the thing the voice talks about.
- Give each person one colour and keep it for the whole video. Viewers know people by colour.

```js
const potter = figure({ clothes: '#e8743b', hat: 'turban', beard: '#4a3022', belt: '#2f8f9d' });
potter.set({ walk: t * 1.8, look: [0.4, 0], brow: 0.6, smile: 1, right: [-0.3, 0.9, 0.2] });
```

`hat`: turban, cap, scarf, hair, bun, straw, none. `child: true` makes a child, `robe: false` gives trousers.

## 3. The places

Sand coloured walls in five close tones, white frames, and doors in one strong colour: blue, red, green or yellow. The sky is plain. Use the strong colours only for doors, cloth and people, then the eye finds them.

```js
const place = town({ seed: 11, rows: 9, width: 2.5, depth: 4 });   // another seed, another town
const home = house({ w: 2.3, h: 2.2, roof: 'dome', awning: '#2f8f9d', seed: 3 });
```

For another place, change the colours first: white walls and blue doors make an island town, red brick and grey ground a northern one (`house({ colour, paint })`, `land({ ground, sky, hills })`).

## 4. The camera

| Shot | Height and lens | Sharp band |
| --- | --- | --- |
| The town | 14 to 18 m up, 13 to 17 m away, 36 degrees | `tilt: { blur: 15, band: 0.12 }`, lens 0.3 m |
| A person | Eye height or a little below, 2 to 3 m away | `tilt: { blur: 7, band: 0.25 }`, lens 0.03 to 0.05 m |
| Inside a house | Front wall gone, 5 m away, 43 degrees | `tilt: { blur: 5, band: 0.3 }` |

The camera always moves, slowly: 10 to 20 % closer in a shot, or a small arc. A new place or size for every line.

## 5. Light

- **Day:** warm sun from the upper left, soft blue light from everywhere else. The shadows stay bright.
- **Evening:** low orange sun, for the last line.
- **Night:** deep blue. Change from day to night inside one shot when time matters.

## 6. The story

The channels of this style tell short stories with one thought at the end. A shape that works for facts:

1. A question, or a person with a problem. The person already sweats, digs or runs in the first picture.
2. The answer in one simple sentence.
3. Two or three things that show how, each in a new place.
4. The best one, with the inside open.
5. The person is happy.
6. One surprising fact or the thought to take home.

The example: 75 words, 8 shots, 24 seconds. Shots of 1.8 to 4.5 seconds. Every line names something you can see.

## 7. Captions and sound

- White, black edge, 88 px, up to four words, two thirds down. **One yellow word** in a line: the one you would say louder.
- A calm voice, 3 words a second. Light music. A soft pop when something appears, a whoosh on the wind and on the cuts.

## 8. Religious topics

Many videos of this style tell stories from Islam. If you do that:

- Name the source of every verse and every story: surah and verse, or the collection and the number of the hadith. If you can't name it, leave it out.
- Never let an AI write, shorten or translate a verse. Copy it from a published source and name it.
- Don't show prophets: no face, no body, no voice. Show the place, the sky, objects, or other people.
- No music and no sound effects under a recitation. Let somebody with knowledge read the script.

## 9. Before you post

- Watch it once without sound: is the story clear?
- Watch it once on a phone at arm's length: can you read every caption?
- Look at the pictures around every cut: nobody stands in a wall, nothing floats.
- Use your own people and colours. Don't rebuild the figures of a channel you like.
