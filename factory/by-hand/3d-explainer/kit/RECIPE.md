# How this style is made

What is measured has a source. "Our choice" means that we tried it and liked it.

## 1. How the big channels work

- **Length.** 48 Shorts of the best known channel run 21 to 59 seconds, in the middle 34. [Townrule](https://townrule.com/guides/how-zack-d-films-makes-his-videos/) measured them.
- **Words.** Four scripts have 66, 94, 94 and 100 words. That is 2.6 to 3 words a second (same source).
- **Tools.** An animator of more than 100 of these videos [names](https://supersets.chrisreillyportfolio.com/zackdfilms.php) Blender as the main tool, Cascadeur for body movement, BlenderKit for models, EmberGen for smoke and liquid, After Effects for the edit, and a render farm. The team works with templates: one base file, one set of lights, parts that are used again.
- **People.** Job posts ask for [clips of 20 to 45 seconds, camera work, shaders and simulations](https://blenderartists.org/t/paid-3d-generalist-opportunity-1000-per-project-multiple-candidates-welcome/1595106).
- **Not public:** who speaks, how large the team is, and whether they use AI.

So the look is not a secret plug-in. It is many short shots, clean light and the same parts again and again. That is what this kit copies.

## 2. The script

1. **Line 1: the question or the strange event.** The thing already happens in the first half second. No greeting, no title.
2. **Lines 2 and 3: how it normally works.** One part, one name.
3. **"But":** something goes wrong.
4. **Two or three steps, each worse than the last.** Use a number if you have one.
5. **"But" again: one last fact nobody expects.** End there. No summary, no "follow for more".

Our example has 80 words and 9 shots in 25 seconds. Every line names something you can see. Every fact has a source in `story.json`. If sources disagree, say "about" or "usually".

## 3. The shots

- **2 to 4 seconds each.** The example: 2.2, 2.6, 2.2, 3.4, 3.1, 1.5, 3.1, 1.9 and 4.9.
- **A new shot is a new place, size or angle.** Go from the person to the organ, into the organ, and back to the face.
- **One movement in a shot**, and it starts on its word.
- **The camera never stands still.** It pushes in by 10 to 30 % during a shot. A slow arc shows depth.
- **On a hit, the camera shakes for about 0.3 seconds.** In code: `shake: 0.012 * Math.exp(-j * 8)`.

| Shot | How it is made |
| --- | --- |
| Person in a room | `person()`, `room()`, look `bright-room`. Focus on the eyes, wall soft |
| See-through body | `ghost(person)` with solid organs inside |
| Cutaway | `setCut([0, 0, 1], 0.055)` takes away everything in front of that plane. Cut faces are closed and get the `inside` colour |
| Inside a pipe or throat | Look `inside-body`, camera in the pipe, wall with `side: DoubleSide` |
| Something flows | `flow(points)`: many short streaks along a line |
| Signal in a nerve | `nerve(points)` |
| Machine | Cut through the middle. Pins, springs and the key get `cuttable: false`, so they stay whole |

## 4. Materials

- **Wet tissue:** roughness 0.30 to 0.36 with a clear coat of 0.55 to 0.8. Two reds in soft spots. Small bumps of about 1 mm.
- **Cut faces:** 20 to 40 % darker than the outside.
- **Skin:** roughness 0.52, nearly no coat, red light at the edge of shadows.
- **Bone:** warm white, never pure white. **Cartilage:** cool white. **Nerves:** yellow. **Veins:** blue.
- **Metal** needs something to reflect. The looks have bright panels around the scene for that.

All our choice, matched by eye.

## 5. Light

One warm lamp from the upper left, one weak cool light from behind, and soft light from everywhere. The wall is plain and light grey, so red organs stand out. For the see-through body, the edge is darker than the wall. Inside the body, everything around is dark red.

| Look | For |
| --- | --- |
| `bright-room` | Body and everyday life |
| `inside-body` | Inside organs |
| `navy-tech` | Gadgets, taken apart |
| `black-brass` | One machine on black |
| `sunset` | Cars and big machines outside |
| `showroom` | Furniture and wood |

## 6. Motion

- A jerk is fast: 0.03 to 0.06 seconds to the peak, then it falls back in about 0.4 seconds.
- Soft parts move after hard parts. In the example the heart follows the diaphragm.
- Motion blur is on: the shutter is open for half a frame. The kit draws 24 slightly different pictures and mixes them. This also gives soft shadows and depth of field.

## 7. Captions

Two or three words, white, black edge, 84 px, two thirds down (68.5 % of the height). They change with the voice. Labels only for a word that people don't know. All our choice, close to what the channels do.

## 8. Sound

Fast, calm narrator with almost no pause: 0.09 seconds between shots. Quiet, dark music. One sound for every hit and a soft whoosh on every cut. Write them in `story.json` as `[sound, word]`. The sounds you can use: whoosh, pop, click, keystroke, marker, riser, sub_drop, chime, radar_ping, paper_flip, data_tick, glitch, shutter, stamp.

## 9. Which way for which video

| You want | Use |
| --- | --- |
| A video today | The browser engine |
| Cells, chips, pipes, big machines | `engine/styles/`, change the page |
| Hair, cloth, liquids, skin close up | Blender, `cutaway.py` as a start |
| Smoke, fire, big simulations | Blender with EmberGen, by hand |

## 10. Before you post

- Two sources for every medical fact. A simple picture may leave things out, but it must not show something false.
- Nothing that looks like a real accident, a real person or a brand.
- No blood for shock. Platforms limit such videos.
- Watch it once without sound, once on a phone.
- Put the two credit lines for the organs into the description.
