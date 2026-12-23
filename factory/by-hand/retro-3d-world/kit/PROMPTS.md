# Prompts for the AI way

For the "feel like" videos. They work without the name of a game or a studio: names bring in things that you may not use. Replace the words in [brackets]. We wrote these prompts from the look, and did not run them on a paid service.

## The script

> Write 10 ideas for "what [a place] must feel like". Each place is quiet and a little out of time. For each one give: one tall thing far away, one thing close on the left, one close on the right, one person who does something small, the time of day, the weather. No names from films or games.

> Write a "Choose a [thing]" video. Four options. Each has a name of at most two words, a gift of at most seven words that everybody would like, and a catch of at most seven words that comes from the same idea. No option may be clearly the best. Say which one most people will choose, and make its catch a little worse.

## The first picture of each shot (image model, 9:16)

> A frame from a 3D video game of the year 2002, seen at eye height. [A narrow path of earth leads down to a small harbour with thatched cottages on the left and a wooden fence on the right. A red and white lighthouse stands far away.] Low number of polygons: straight edges on round things. Leaves and grass are flat cards with cut-out edges. Painted textures of 128 pixels, a little blurred. Simple light at the corners, no real shadows, a soft dark spot under each person. Blue haze hides the distance. Low resolution. No text, no game menu, no logo.

Do not write "retro" or "nostalgic" alone: the model then makes a new picture with grain. Say what is simple: edges, leaves, textures, light.

## The movement (image to video, 5 seconds)

> The camera moves forward slowly at walking speed, at eye height, with a very small up and down movement. The person in the distance keeps walking away. Grass moves in the wind in short, repeated movements. Nothing changes its form. The polygons and the flat leaf cards stay as they are. No cut, no zoom, no turn.

## The next shot in the same world

Use the last frame or the first picture as the reference and change one thing only:

> The same place, the same textures and the same low number of polygons, [now seen from the end of the wooden pier, looking back at the cottages], [late afternoon, warm low sun]. The same person in the yellow jumper.

## Repair

| You see | Write or do |
| --- | --- |
| Too smooth, like a new game | "Fewer polygons. The roof is one flat face. Hands have no fingers." |
| Real shadows and reflections | "No cast shadows. No reflections except the flat water." |
| Leaves melt while the camera moves | Make the clip shorter (3 seconds) and the camera slower |
| Text in the picture | Remove it and add your own text later |
| Still too clean | `python3 engine/tools/ps1_clip.py clip.mp4 --out finished.mp4 --fps 15` |
