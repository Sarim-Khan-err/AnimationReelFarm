# Prompts for "Why am I here?"

Made by `engine/ai.mjs prompts` from film.json. Change film.json, not this file.

## 1. The people: one approved picture each

Make 4 of each and choose one. Save it as `<name>-front.png`. All other pictures are made from this one, never from each other.

**Milo, front**

```text
A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours. One character alone: a small toy-like boy about two heads tall, a big round head with smooth deep-blue skin, black hair in nine thick spikes, two upright oval cream eyes without pupils that glow a little, a short cream line as mouth, soft pink cheeks, an orange hoodie with two cream strings and one front pocket, dark blue trousers, round cream shoes. The whole figure from head to foot, seen from the front, arms a little away from the body, mouth shut, calm. Instead of a set: a plain light grey background. 9:16. No text, no letters, no logo, no watermark.
```

**Milo, close up (give the model Milo-front.png)**

```text
Image 1 is the approved character. The same character, only the head and shoulders, seen from the front, calm, plain light grey background, soft even light. Keep the shape of the head, the eyes, the colours, the clothes and the material exactly as in Image 1. Change nothing else. No text, no letters, no logo, no watermark.
```

**Milo, from the side (give the model Milo-front.png)**

```text
Image 1 is the approved character. The same character, the whole figure, turned three quarters to the right, plain light grey background, soft even light. Keep the shape of the head, the eyes, the colours, the clothes and the material exactly as in Image 1. Change nothing else. No text, no letters, no logo, no watermark.
```

## 2. The places: one empty picture each

**living-room**

```text
A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours. An empty set without any character: a purple living room at night, a violet sofa with one yellow and one pink cushion, a floor lamp with warm light at the left, a shelf with coloured books, a window with a dark city at the right, a round pink rug on a wooden floor. Vertical 9:16, free space in the middle for a character. No text, no letters, no logo, no watermark.
```

**kitchen**

```text
A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours. An empty set without any character: a turquoise kitchen at night, dark green cupboards with a cream top, a red kettle, a yellow ceiling lamp, a wall clock with a pink rim, a floor of white and turquoise tiles. Vertical 9:16, free space in the middle for a character. No text, no letters, no logo, no watermark.
```

## 3. One picture for the start of every shot

Give the model the images in the order that the prompt names. Make 2 to 4, choose one, save it as `shot-01.png` and so on.

**Shot 01**

```text
Image 1 is Milo (Milo-front.png). Image 2 is the place (living-room.png). Make one vertical 9:16 picture. The whole figure of Milo in front of the sofa, eye level, free space above his head. Milo is a small toy-like boy about two heads tall, a big round head with smooth deep-blue skin, black hair in nine thick spikes, two upright oval cream eyes without pupils that glow a little, a short cream line as mouth, soft pink cheeks, an orange hoodie with two cream strings and one front pocket, dark blue trousers, round cream shoes. The place: a purple living room at night, a violet sofa with one yellow and one pink cushion, a floor lamp with warm light at the left, a shelf with coloured books, a window with a dark city at the right, a round pink rug on a wooden floor. A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours. Keep every character exactly as in its image: head, eyes, colours, clothes, material. No text, no letters, no logo, no watermark.
```

**Shot 02**

```text
Image 1 is Milo (Milo-front.png). Image 2 is the place (kitchen.png). Make one vertical 9:16 picture. Milo from the knees up in the middle of the kitchen, eye level, arms down, empty look. Milo is a small toy-like boy about two heads tall, a big round head with smooth deep-blue skin, black hair in nine thick spikes, two upright oval cream eyes without pupils that glow a little, a short cream line as mouth, soft pink cheeks, an orange hoodie with two cream strings and one front pocket, dark blue trousers, round cream shoes. The place: a turquoise kitchen at night, dark green cupboards with a cream top, a red kettle, a yellow ceiling lamp, a wall clock with a pink rim, a floor of white and turquoise tiles. A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours. Keep every character exactly as in its image: head, eyes, colours, clothes, material. No text, no letters, no logo, no watermark.
```

**Shot 03**

```text
Image 1 is Milo (Milo-front.png). Image 2 is the place (living-room.png). Make one vertical 9:16 picture. Close shot of the face of Milo in the living room, eyes half shut. Milo is a small toy-like boy about two heads tall, a big round head with smooth deep-blue skin, black hair in nine thick spikes, two upright oval cream eyes without pupils that glow a little, a short cream line as mouth, soft pink cheeks, an orange hoodie with two cream strings and one front pocket, dark blue trousers, round cream shoes. The place: a purple living room at night, a violet sofa with one yellow and one pink cushion, a floor lamp with warm light at the left, a shelf with coloured books, a window with a dark city at the right, a round pink rug on a wooden floor. A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours. Keep every character exactly as in its image: head, eyes, colours, clothes, material. No text, no letters, no logo, no watermark.
```

## 4. The clips

Way A: the model takes the picture of the shot as its **first frame**. Way B: the model takes **reference images** (then give it the front and close up pictures of each person and the place, and no first frame). Many models do one or the other, not both.

### Shot 01: 5 seconds, save as clips/01.mp4

**Way A, first frame**

```text
The camera moves in slowly. Milo looks up, lifts one finger and smiles as if he had an idea, then turns to the right and walks out of the picture. Nobody speaks, the mouths stay shut. Milo stays the same from the first to the last frame: deep-blue round head, nine black hair spikes, glowing cream oval eyes, orange hoodie with two cream strings, dark blue trousers, cream shoes. Smooth 3D animation with clear poses: a small move back before every big move, a small bounce after it, breathing all the time, a blink every 2 to 3 seconds. Sound: soft steps on a rug. No music. No subtitles. No text, no letters, no logo, no watermark.
```

**Way B, references (Milo-front.png, Milo-close.png, living-room.png)**

```text
Image 1 and Image 2 are Milo: deep-blue round head, nine black hair spikes, glowing cream oval eyes, orange hoodie with two cream strings, dark blue trousers, cream shoes. Image 3 is the place. The whole figure of Milo in front of the sofa, eye level, free space above his head. The camera moves in slowly. Milo looks up, lifts one finger and smiles as if he had an idea, then turns to the right and walks out of the picture. Nobody speaks, the mouths stay shut. A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours. Smooth 3D animation with clear poses: a small move back before every big move, a small bounce after it, breathing all the time, a blink every 2 to 3 seconds. Sound: soft steps on a rug. No music. No subtitles. No text, no letters, no logo, no watermark.
```

### Shot 02: 5 seconds, save as clips/02.mp4

**Way A, first frame**

```text
The camera moves in slowly to his face. Milo looks to the left, then to the right, then lifts both hands with open palms. Milo says in a young, puzzled voice: "Why am I here?" Nobody else speaks. Milo stays the same from the first to the last frame: deep-blue round head, nine black hair spikes, glowing cream oval eyes, orange hoodie with two cream strings, dark blue trousers, cream shoes. Smooth 3D animation with clear poses: a small move back before every big move, a small bounce after it, breathing all the time, a blink every 2 to 3 seconds. Sound: a fridge hums. No music. No subtitles. No text, no letters, no logo, no watermark.
```

**Way B, references (Milo-front.png, Milo-close.png, kitchen.png)**

```text
Image 1 and Image 2 are Milo: deep-blue round head, nine black hair spikes, glowing cream oval eyes, orange hoodie with two cream strings, dark blue trousers, cream shoes. Image 3 is the place. Milo from the knees up in the middle of the kitchen, eye level, arms down, empty look. The camera moves in slowly to his face. Milo looks to the left, then to the right, then lifts both hands with open palms. Milo says in a young, puzzled voice: "Why am I here?" Nobody else speaks. A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours. Smooth 3D animation with clear poses: a small move back before every big move, a small bounce after it, breathing all the time, a blink every 2 to 3 seconds. Sound: a fridge hums. No music. No subtitles. No text, no letters, no logo, no watermark.
```

### Shot 03: 4 seconds, save as clips/03.mp4

**Way A, first frame**

```text
The camera stands still. Milo blinks once, his shoulders sink, his mouth turns down. Milo says in a young, flat voice: "Nothing." Nobody else speaks. Milo stays the same from the first to the last frame: deep-blue round head, nine black hair spikes, glowing cream oval eyes, orange hoodie with two cream strings, dark blue trousers, cream shoes. Smooth 3D animation with clear poses: a small move back before every big move, a small bounce after it, breathing all the time, a blink every 2 to 3 seconds. Sound: quiet room. No music. No subtitles. No text, no letters, no logo, no watermark.
```

**Way B, references (Milo-front.png, Milo-close.png, living-room.png)**

```text
Image 1 and Image 2 are Milo: deep-blue round head, nine black hair spikes, glowing cream oval eyes, orange hoodie with two cream strings, dark blue trousers, cream shoes. Image 3 is the place. Close shot of the face of Milo in the living room, eyes half shut. The camera stands still. Milo blinks once, his shoulders sink, his mouth turns down. Milo says in a young, flat voice: "Nothing." Nobody else speaks. A frame of a 3D animated short for cinema: glossy vinyl-toy characters with simple round shapes, soft skin shading, a dark room with one warm lamp and pink and turquoise neon light from behind, clear outline of light round the head, shallow depth of field, clean surfaces, rich colours. Smooth 3D animation with clear poses: a small move back before every big move, a small bounce after it, breathing all the time, a blink every 2 to 3 seconds. Sound: quiet room. No music. No subtitles. No text, no letters, no logo, no watermark.
```
