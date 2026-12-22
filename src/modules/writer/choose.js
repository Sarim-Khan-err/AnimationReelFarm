// The question about pictures, and reading what the AI answers. Only names from the list can come out of it.
import { fail } from './chat.js';

export const picturesText = ({ lines, names }) =>
  `Here are the lines of a short video. For each line, choose one or two pictures that show what the line is about.
Use only names from this list: ${names.join(', ')}.
Reply with JSON only: one list of names for each line, in order, such as [["coffee"],["brain","flask"]].
The lines:
${lines.map((line, i) => `${i + 1}. ${line}`).join('\n')}`;

export function readPictures({ answer, lines, names }) {
  const known = new Set(names);
  let rows;
  try {
    rows = JSON.parse(answer.slice(answer.indexOf('['), answer.lastIndexOf(']') + 1));
  } catch {
    throw fail('NO_ANSWER');
  }
  if (rows.length !== lines.length) throw fail('NO_ANSWER');
  return rows.map((row) => [...new Set([row].flat())].filter((name) => known.has(name)).slice(0, 2));
}
