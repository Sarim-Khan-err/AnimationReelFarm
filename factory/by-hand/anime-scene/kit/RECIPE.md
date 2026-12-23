# How an anime scene is made

In the order of the work. "Our choice" means that we tried it and liked it. All other numbers have a source at the end.

## 1. Words

- One small moment that everybody knows: a missed train, rain on the way home, the last day of a holiday. Not a plot.
- 25 to 35 words for 25 seconds. The example has 32 words in 26 seconds.
- Speak as "I". The first line says what happened, in under 8 words.
- Name one smell or one sound. "The river smelled of rain and warm stone."
- One shot has no words. Put it before the last line.
- The last line turns the small thing into something kept. "Now I miss that train every Friday."

## 2. Shots

Five shots in 26 seconds: 5, 5, 6, 4 and 6 seconds. A quiet scene needs 4 to 6 seconds for each shot, because the viewer looks around in the picture.

| Shot | Size | Job |
|---|---|---|
| 1 | wide, from behind | where we are and what goes wrong |
| 2 | wide, person walks away | the decision |
| 3 | full, person smaller | the good part begins |
| 4 | nothing but sky, leaves, water or hands | breathe, no words |
| 5 | very wide, sky two thirds | the last line |

- Show the person from behind. A viewer sees himself there, and a back is easier to draw well than a face.
- Sky takes half to two thirds of the picture. The ground is darker than the sky.
- One bright thing for each sky: a cloud tower, a low sun or one shooting star. Not two.
- Let the time of day move forward: day, late sun, dusk. The change of light tells that time passes.

## 3. The sky

A painted summer cloud is a pile of balls, and `clouds.js` builds it that way. Large balls first, then two rounds of smaller ones on their edges (0.36 to 0.6 of the size), more on top than below. The underside is nearly flat.

- Four flat colours for each cloud, with a hard step between them: light, half light, shade, deep shade. The steps are at 0.36, 0.55 and 0.735 of the light (our choice).
- The shade is blue or violet, never grey. The light side is a little yellow.
- Clouds far away lose strength: their foot sinks into the colour of the horizon.
- The sky itself has three colours from the horizon up. By day: `#d3ebf7`, `#4d9be8`, `#1d5fc9`.
- At dusk the order from the bottom is yellow or orange, red, pink, violet, blue.
- Clouds drift 0.12 degrees a second. You feel it more than you see it.

All looks are in `engine/styles/anime-town/looks.js`: `day`, `gold`, `dusk`, `rain`, `night`.

| Look | Sun, direction and height | Sun and shade colour | Use |
|---|---|---|---|
| `day` | 205, 48 degrees | `#fff4e2`, `#a9b8f2` | the start, big clouds |
| `gold` | 98, 13 degrees | `#ffc27a`, `#9a9fe0` | long shadows, light shafts |
| `dusk` | 84, 3.5 degrees | `#ff9a6c`, `#7b7fd6` | the last line, first stars |
| `rain` | 150, 40 degrees | `#9db4e6`, `#5a6ba8` | night rain, lamps in wet air |
| `night` | 150, 38 degrees | `#a9c0ff`, `#4656a8` | stars |

## 4. Shade and line

- Cel shading: a surface is either in the light or in the shade, with one thin half tone between them. The light goes through a ramp of 0, 0.42, 0.8 and 1.0 with hard steps. In Three.js this is `MeshToonMaterial` with a gradient texture and `NearestFilter`.
- The line is a darker and cooler version of the colour below it, mixed with 40% dark violet `#2a2344`. A black line looks cheap on a soft background.
- A line stands where the depth jumps or where the surface turns by more than about 45 degrees. It fades out between 35 and 190 metres, so far things look painted.
- On a phone the line needs about 1.5 pixels at 1080 x 1920.
- Shadows get about 10% more blue, lights a little more yellow. Saturation is 1.1 (our choice).

## 5. Glow and light shafts

In hand-painted films, light glow came from exposing the film more than once: a sharp pass, then a soft one. The code does the same. It takes the bright parts, blurs them small and wide, and adds both.

Light shafts are the bright sky near the sun, smeared away from the sun. They only show when leaves or roofs cover part of the sky. Strength 0.35 by day, 0.9 in late sun.

## 6. Movement

Drawn people do not move on every picture. This is the most important number of the style.

| | Drawings each second, at 24 pictures |
|---|---|
| on ones | 24: camera, light, rain, fast effects |
| on twos | 12: normal movement |
| on threes | 8: calm movement |
| hold | 0: a pause that gives weight |

At 30 pictures a second the kit changes the pose of a person 10 times a second, every third picture (our choice, close to threes). The camera, clouds, petals and water move on every picture. If everything moves on ones it looks like a game. If the camera also moves on threes it looks broken.

- Wind is one wave for all things. Hair, skirt, branches and petals read the same gust.
- Petals: many small and far, a few large and near. Never let a large petal cross the head of the person in the middle of a line.
- A walk: 0.56 m for a step, 1 m a second.

## 7. Camera

- One slow move in each shot, or none. The example creeps 0.6 m in 5 seconds, which is 0.12 m a second. 0.05 to 0.15 m a second is a creep.
- Slow in and slow out: a quarter of the time at each end.
- When a person walks away, follow more slowly than she walks. She gets smaller and the world larger.
- Hip height (1.2 to 1.3 m) with a view of 10 to 14 degrees up gives a large sky.
- View angle 55 to 58 degrees, top to bottom.

## 8. Cuts, words and sound

- Hard cuts between places. One melt of 0.6 seconds before the last shot, to say that hours have passed.
- Captions stand in the sky, from 13% of the height. The app covers the top 10% and the bottom 20%. Size 76, white, slanted, with a dark violet edge of 5 pixels, so they also work on a white cloud. Important words in `#ffdcae`.
- The first caption stays when the second one comes. Both leave together.
- The voice starts 0.5 to 1.2 seconds after the cut. The picture comes first.
- Sound comes from the place: train, bell, steps, river, crickets. A soft piano lies behind it. The rest goes down by 7 dB while somebody speaks. In the finished example the voice is then 17 dB louder than the rest (measured).

## The shot list

One entry of `shots.js`. Distances are in metres, angles in degrees.

```js
{
  name: '1-crossing', seconds: 5,
  look: 'day',                     // day, gold, dusk, rain, night
  sky: { sun: [96, 52] },          // changes single values of the look (optional)
  town: 20.4,                      // the second on the clock of the town. Trains depend on it
  wind: 1.3,                       // 1 = normal
  clouds: [{ kind: 'tower', at: [6, 1], size: [36, 30] }],
  hero: { at: [-11.6, -32.2], facing: 4, pose: 'stand', look: [6, -4] },
  from: { at: [-11.3, 1.25, -27.4], yaw: 4, pitch: 14, fov: 58 },
  to: { at: [-11.3, 1.3, -28.0] },
}
```

- Directions: 0 is north, 90 west, 180 south, -90 east. `pitch` is up.
- `clouds`: `kind` is `tower`, `tower2`, `bank` or `small`. `at` is the direction and the height of the foot. Far clouds first, 7 at most. `flip` turns one round, `haze` (0 to 1) fades it.
- `hero`: `pose` is `stand` or `walk`. She cannot sit. `speed` is in metres a second. Leave `hero` out for a shot without her. Her clothes and hair are in `SHEET` in `hero.js`.
- `star`: one shooting star, `{ at, angle, from, seconds }`.
- The town clock runs for 120 seconds and starts again. A train passes the crossing from second 20 to 26 and from 52 to 59.

Good places for the camera:

| Place | Camera at | Looks |
|---|---|---|
| Level crossing | -11.3, 1.25, -27.4 | 4, up 14 |
| Road to the river | -11.7, 1.2, -58.4 | 1, up 13 |
| Path under the trees | 1, 4.4, -92.4 | 94, up 9 |
| Up into the branches | -17.8, 3.6, -92.6 | 94, up 44 |
| River and open sky | -12, 4.95, -88.6 | 0, up 11 |
| Shopping street | 0.2, 1.9, 32 | -4, up 6 |
| Platform | 20, 2.9, -37.6 | 95, up 4. Give `hero` the height `y: 1.25` there |

## The second look: night rain in a wide picture

Some anime pages show a wide picture between black bars: blue rain, dark figures, one warm or red light. `engine/styles/anime-town/demo` has two such shots at 1920 x 1080. In `film.json` set `"frame": "bars"`, `"ratio": 1.78`, and put the captions in the `bar`. For fights and other characters use [PROMPTS.md](PROMPTS.md), because the town has only quiet people.

## Where the numbers come from

- Ones, twos, threes and holds: Wave Motion Cannon, An Introduction to Framerate Modulation. The rule "people on twos, camera and light on ones" is also in vocaloid-style-mv-pipeline.
- Glow by more than one exposure: Animation Obsessive, Dangerous Light.
- Blue and violet cloud shade, yellow light, order of the sunset colours, weaker colours far away: Clip Studio Tips, sky painting.
- Speed of a creep, slow ends: ai-filmmaking-camera-control by Sirio Berati.
- Ramp of the shading, lines from depth and surface: the code of sakuragaoka-station.

The addresses are in [kit.json](kit.json).
