# Prompts

The code way needs only the first two. We wrote these prompts for this kit. We did not run them on a paid service.

## The script

> Explain how [a toaster] works to somebody who is 12. Give me: the question in at most 6 words. Then 4 steps. Each step is one cause and its result, at most 2 short sentences of at most 18 letters each, and names one part that can be drawn. Then the answer in at most 5 words: the one thing that surprises people. List each fact with a page where I can check it. If you are not sure, say so.

> Here are the 4 steps: [steps]. For each one write: which part moves, from where to where, what stops it, what sound it makes, and one number for a display. Say which moment is the hit. Only one step can have it.

## A list of ideas

> 20 questions that start with "How does a", "Why do you" or "What happens if". Only things that people touched this week. Leave out everything where the answer is "electronics". Sort them: first the ones where something moves, jumps, falls or breaks.

## A picture (image model), if you don't draw in code

> Pixel art, [a cat that sleeps on a warm router], seen from the side, 135 by 240 pixels made larger, every pixel a clean square of the same size. 24 colours. 3 or 4 steps for each material, dither only where two steps meet. Dark brown outline, 1 pixel. Plain background in one colour. No text, no smooth gradients, no blur, no mixed pixel sizes.

Then repair the grid and the palette with the two commands in RECIPE.md, part 9.

## The next picture of the same thing

> The same picture, the same grid, the same 24 colours, the same place. Change only [the tail: it points up]. All other pixels stay as they are.

Two to four pictures like this are one short movement. Show each one for 0.1 to 0.2 seconds. This looks more like a game than a video from an AI model, which moves things between the pixels.

## Repair

| You see | Write or do |
| --- | --- |
| Pixels of different sizes | `ppa` finds the grid. Or ask for a smaller size |
| Dirty single pixels | "Remove single pixels. Each area of colour has at least 3 pixels" |
| Too many colours | `to_pixels.py --palette kitchen --dither 0` |
| Text with wrong letters | Leave it out and write it with `S.say` |
