# Prompts for "The human alarm clock"

Made by `engine/ai.mjs prompts` from film.json. Change film.json, not this file.

## 1. The people: one approved picture each

Make 4 of each and choose one. Save it as `<name>-front.png`. All other pictures are made from this one, never from each other.

**Alf, front**

```text
A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. One character alone: a tall egg-shaped clay head on a small body, two very big cream eyeballs with small black bead pupils, thick upper lids that are half shut, a clay roll under each eye, thick brown eyebrows with tool lines, a big pink-orange nose, a brown moustache in three strands, a flat brown cap with a short brim, a red scarf wound in ridges, a blue-grey coat with two flat lapels and two buttons. The whole figure from head to foot, seen from the front, arms a little away from the body, mouth shut, calm. Plain light grey background, soft even light, 9:16. No text, no letters, no logo, no watermark.
```

**Alf, close up (give the model Alf-front.png)**

```text
Image 1 is the approved character. The same character, only the head and shoulders, seen from the front, calm, plain light grey background, soft even light. Keep the shape of the head, the eyes, the colours, the clothes and the material exactly as in Image 1. Change nothing else. No text, no letters, no logo, no watermark.
```

**Alf, from the side (give the model Alf-front.png)**

```text
Image 1 is the approved character. The same character, the whole figure, turned three quarters to the right, plain light grey background, soft even light. Keep the shape of the head, the eyes, the colours, the clothes and the material exactly as in Image 1. Change nothing else. No text, no letters, no logo, no watermark.
```

**Ned, front**

```text
A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. One character alone: a wide egg-shaped clay head on a small body, two very big cream eyeballs with small black bead pupils, thick upper lids, light brown eyebrows, a round pink nose, no beard, a long blue night cap that falls to the right and ends in a cream ball, a cream night shirt. The whole figure from head to foot, seen from the front, arms a little away from the body, mouth shut, calm. Plain light grey background, soft even light, 9:16. No text, no letters, no logo, no watermark.
```

**Ned, close up (give the model Ned-front.png)**

```text
Image 1 is the approved character. The same character, only the head and shoulders, seen from the front, calm, plain light grey background, soft even light. Keep the shape of the head, the eyes, the colours, the clothes and the material exactly as in Image 1. Change nothing else. No text, no letters, no logo, no watermark.
```

**Ned, from the side (give the model Ned-front.png)**

```text
Image 1 is the approved character. The same character, the whole figure, turned three quarters to the right, plain light grey background, soft even light. Keep the shape of the head, the eyes, the colours, the clothes and the material exactly as in Image 1. Change nothing else. No text, no letters, no logo, no watermark.
```

## 2. The places: one empty picture each

**bedroom**

```text
A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. An empty set without any character: a small bedroom at night, blue-grey striped clay wall, a wooden headboard, a big cream pillow, a patchwork blanket in red, yellow, green and purple, a candle at the right edge. Vertical 9:16, free space in the middle for a character. No text, no letters, no logo, no watermark.
```

**street**

```text
A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. An empty set without any character: a narrow street at night, two brick houses made of single clay bricks, some windows with warm yellow light, round cobbles, a street lamp, a pale moon. Vertical 9:16, free space in the middle for a character. No text, no letters, no logo, no watermark.
```

**window**

```text
A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. An empty set without any character: a brick wall seen from outside, one white window frame in the middle, red curtains and warm light behind it, a small flower pot on the sill at the right. Vertical 9:16, free space in the middle for a character. No text, no letters, no logo, no watermark.
```

## 3. One picture for the start of every shot

Give the model the images in the order that the prompt names. Make 2 to 4, choose one, save it as `shot-01.png` and so on.

**Shot 01**

```text
Image 1 is Ned (Ned-front.png). Image 2 is the place (bedroom.png). Make one vertical 9:16 picture. Head and chest of Ned in the bed, seen from the foot of the bed at eye level, empty wall above his cap for a title. Ned is a wide egg-shaped clay head on a small body, two very big cream eyeballs with small black bead pupils, thick upper lids, light brown eyebrows, a round pink nose, no beard, a long blue night cap that falls to the right and ends in a cream ball, a cream night shirt. The place: a small bedroom at night, blue-grey striped clay wall, a wooden headboard, a big cream pillow, a patchwork blanket in red, yellow, green and purple, a candle at the right edge. A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. Keep every character exactly as in its image: head, eyes, colours, clothes, material. No text, no letters, no logo, no watermark.
```

**Shot 02**

```text
Image 1 is Alf (Alf-front.png). Image 2 is the place (street.png). Make one vertical 9:16 picture. Head and chest of Alf in the middle of the street, eye level, a thin wooden tube in his right hand. Alf is a tall egg-shaped clay head on a small body, two very big cream eyeballs with small black bead pupils, thick upper lids that are half shut, a clay roll under each eye, thick brown eyebrows with tool lines, a big pink-orange nose, a brown moustache in three strands, a flat brown cap with a short brim, a red scarf wound in ridges, a blue-grey coat with two flat lapels and two buttons. The place: a narrow street at night, two brick houses made of single clay bricks, some windows with warm yellow light, round cobbles, a street lamp, a pale moon. A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. Keep every character exactly as in its image: head, eyes, colours, clothes, material. No text, no letters, no logo, no watermark.
```

**Shot 03**

```text
Image 1 is Ned (Ned-front.png). Image 2 is the place (window.png). Make one vertical 9:16 picture. Head and chest of Ned behind the glass of the window, his head leaning to one side, eyes shut. Ned is a wide egg-shaped clay head on a small body, two very big cream eyeballs with small black bead pupils, thick upper lids, light brown eyebrows, a round pink nose, no beard, a long blue night cap that falls to the right and ends in a cream ball, a cream night shirt. The place: a brick wall seen from outside, one white window frame in the middle, red curtains and warm light behind it, a small flower pot on the sill at the right. A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. Keep every character exactly as in its image: head, eyes, colours, clothes, material. No text, no letters, no logo, no watermark.
```

**Shot 04**

```text
Image 1 is Alf (Alf-front.png). Image 2 is the place (street.png). Make one vertical 9:16 picture. Close shot of the face of Alf, he looks straight at us. Alf is a tall egg-shaped clay head on a small body, two very big cream eyeballs with small black bead pupils, thick upper lids that are half shut, a clay roll under each eye, thick brown eyebrows with tool lines, a big pink-orange nose, a brown moustache in three strands, a flat brown cap with a short brim, a red scarf wound in ridges, a blue-grey coat with two flat lapels and two buttons. The place: a narrow street at night, two brick houses made of single clay bricks, some windows with warm yellow light, round cobbles, a street lamp, a pale moon. A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. Keep every character exactly as in its image: head, eyes, colours, clothes, material. No text, no letters, no logo, no watermark.
```

## 4. The clips

Way A: the model takes the picture of the shot as its **first frame**. Way B: the model takes **reference images** (then give it the front and close up pictures of each person and the place, and no first frame). Many models do one or the other, not both.

### Shot 01: 5 seconds, save as clips/01.mp4

**Way A, first frame**

```text
The camera stands on a tripod and moves in by a very small step. Ned sleeps. His chest rises and falls twice, his mouth opens a little when he breathes out. Nobody speaks, the mouths stay shut. Ned stays the same from the first to the last frame: wide clay head, very big eyes, long blue night cap with a cream ball, cream night shirt. Stop-motion animation on twos, 12 poses a second: short clear moves, then a held pose of 4 to 8 frames, a blink of 2 poses, the clay surface shimmers a little from pose to pose. No motion blur, no morphing, no smooth floating. Sound: slow breathing, a clock far away. No music. No subtitles. No text, no letters, no logo, no watermark.
```

**Way B, references (Ned-front.png, Ned-close.png, bedroom.png)**

```text
Image 1 and Image 2 are Ned: wide clay head, very big eyes, long blue night cap with a cream ball, cream night shirt. Image 3 is the place. Head and chest of Ned in the bed, seen from the foot of the bed at eye level, empty wall above his cap for a title. The camera stands on a tripod and moves in by a very small step. Ned sleeps. His chest rises and falls twice, his mouth opens a little when he breathes out. Nobody speaks, the mouths stay shut. A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. Stop-motion animation on twos, 12 poses a second: short clear moves, then a held pose of 4 to 8 frames, a blink of 2 poses, the clay surface shimmers a little from pose to pose. No motion blur, no morphing, no smooth floating. Sound: slow breathing, a clock far away. No music. No subtitles. No text, no letters, no logo, no watermark.
```

### Shot 02: 6 seconds, save as clips/02.mp4

**Way A, first frame**

```text
The camera stands still on a tripod. Alf looks to the left, holds, looks to the right, holds, then lifts the tube to his mouth and blows once. Nobody speaks, the mouths stay shut. Alf stays the same from the first to the last frame: egg-shaped clay head, very big half-shut eyes, brown moustache, flat brown cap, red scarf, blue-grey coat. Stop-motion animation on twos, 12 poses a second: short clear moves, then a held pose of 4 to 8 frames, a blink of 2 poses, the clay surface shimmers a little from pose to pose. No motion blur, no morphing, no smooth floating. Sound: wind, one short puff of air. No music. No subtitles. No text, no letters, no logo, no watermark.
```

**Way B, references (Alf-front.png, Alf-close.png, street.png)**

```text
Image 1 and Image 2 are Alf: egg-shaped clay head, very big half-shut eyes, brown moustache, flat brown cap, red scarf, blue-grey coat. Image 3 is the place. Head and chest of Alf in the middle of the street, eye level, a thin wooden tube in his right hand. The camera stands still on a tripod. Alf looks to the left, holds, looks to the right, holds, then lifts the tube to his mouth and blows once. Nobody speaks, the mouths stay shut. A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. Stop-motion animation on twos, 12 poses a second: short clear moves, then a held pose of 4 to 8 frames, a blink of 2 poses, the clay surface shimmers a little from pose to pose. No motion blur, no morphing, no smooth floating. Sound: wind, one short puff of air. No music. No subtitles. No text, no letters, no logo, no watermark.
```

### Shot 03: 5 seconds, save as clips/03.mp4

**Way A, first frame**

```text
The camera stands still on a tripod. Three green peas hit the glass, one after the other. After the third one Ned opens his eyes very wide and lifts his eyebrows. Nobody speaks, the mouths stay shut. Ned stays the same from the first to the last frame: wide clay head, very big eyes, long blue night cap with a cream ball, cream night shirt. Stop-motion animation on twos, 12 poses a second: short clear moves, then a held pose of 4 to 8 frames, a blink of 2 poses, the clay surface shimmers a little from pose to pose. No motion blur, no morphing, no smooth floating. Sound: three small clicks on glass. No music. No subtitles. No text, no letters, no logo, no watermark.
```

**Way B, references (Ned-front.png, Ned-close.png, window.png)**

```text
Image 1 and Image 2 are Ned: wide clay head, very big eyes, long blue night cap with a cream ball, cream night shirt. Image 3 is the place. Head and chest of Ned behind the glass of the window, his head leaning to one side, eyes shut. The camera stands still on a tripod. Three green peas hit the glass, one after the other. After the third one Ned opens his eyes very wide and lifts his eyebrows. Nobody speaks, the mouths stay shut. A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. Stop-motion animation on twos, 12 poses a second: short clear moves, then a held pose of 4 to 8 frames, a blink of 2 poses, the clay surface shimmers a little from pose to pose. No motion blur, no morphing, no smooth floating. Sound: three small clicks on glass. No music. No subtitles. No text, no letters, no logo, no watermark.
```

### Shot 04: 5 seconds, save as clips/04.mp4

**Way A, first frame**

```text
The camera moves in slowly from the chest to the eyes. Alf lifts one eyebrow, holds, then blinks once. Alf says in a dry, quiet old British voice: "So who woke the knocker-upper?" Nobody else speaks. Alf stays the same from the first to the last frame: egg-shaped clay head, very big half-shut eyes, brown moustache, flat brown cap, red scarf, blue-grey coat. Stop-motion animation on twos, 12 poses a second: short clear moves, then a held pose of 4 to 8 frames, a blink of 2 poses, the clay surface shimmers a little from pose to pose. No motion blur, no morphing, no smooth floating. Sound: wind. No music. No subtitles. No text, no letters, no logo, no watermark.
```

**Way B, references (Alf-front.png, Alf-close.png, street.png)**

```text
Image 1 and Image 2 are Alf: egg-shaped clay head, very big half-shut eyes, brown moustache, flat brown cap, red scarf, blue-grey coat. Image 3 is the place. Close shot of the face of Alf, he looks straight at us. The camera moves in slowly from the chest to the eyes. Alf lifts one eyebrow, holds, then blinks once. Alf says in a dry, quiet old British voice: "So who woke the knocker-upper?" Nobody else speaks. A frame of a handmade stop-motion film, photographed with a real camera: sculpted modelling clay, matt surface with fingerprints, small dents and tool marks, slightly uneven edges, one soft warm lamp from the upper left, a real miniature set a few centimetres deep, 50 mm lens, only the face in focus. Not a smooth 3D render, no plastic shine. Stop-motion animation on twos, 12 poses a second: short clear moves, then a held pose of 4 to 8 frames, a blink of 2 poses, the clay surface shimmers a little from pose to pose. No motion blur, no morphing, no smooth floating. Sound: wind. No music. No subtitles. No text, no letters, no logo, no watermark.
```
