// Turns the lines of a script into shots: what ImagineArt should show, and for how long.
// In:  { lines: [{ text, start, seconds }], title, style }
// Out: [{ start, seconds, prompt }]
const SHORTEST = 3; // seconds, the shortest and longest clips ImagineArt makes with our model
const LONGEST = 12;
const STYLE = {
  '3D cartoon': 'Charming 3D animated film style, soft light, rounded shapes, rich colors.',
  Claymation: 'Handmade claymation, visible fingerprints in the clay, miniature set, stop-motion feel.',
  Anime: 'Hand-drawn anime style, clean lines, painted background, warm light.',
  Cinematic: 'Cinematic live-action look, shallow depth of field, dramatic natural light.',
};
export const FILM_STYLES = Object.keys(STYLE);

export const lengthOf = (seconds) => Math.min(LONGEST, Math.max(SHORTEST, Math.ceil(seconds)));

export function planShots({ lines, title, style }) {
  const shots = [];
  const join = (shot, { text, seconds }) => {
    shot.seconds += seconds;
    shot.text += ` ${text}`;
  };
  for (const line of lines) {
    const last = shots.at(-1);
    if (last && last.seconds < SHORTEST) join(last, line);
    else shots.push({ ...line });
  }
  if (shots.length > 1 && shots.at(-1).seconds < SHORTEST) {
    const last = shots.pop();
    join(shots.at(-1), last);
  }
  return shots.flatMap(({ start, seconds, text }) => {
    const parts = Math.ceil(seconds / LONGEST);
    const each = seconds / parts;
    return Array.from({ length: parts }, (_, i) => ({
      start: start + i * each,
      seconds: each,
      prompt: describe({ text, title, style, part: parts > 1 ? `Show moment ${i + 1} of ${parts}. ` : '' }),
    }));
  });
}

const describe = ({ text, title, style, part }) =>
  `${STYLE[style]} Vertical shot, slow camera. Keep the same main character, colors and clothing throughout this story about "${title}". Show one clear action from this narration: "${text.slice(0, 900)}" ${part}No text, no captions, no logos.`;
