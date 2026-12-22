// Builds src/modules/pictures/pictures.json from Tabler outline icons (MIT).
// Each picture: name => { d: [svg paths], tags: [search words] }
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const T = fileURLToPath(new URL('../node_modules/@tabler/icons/', import.meta.url));
const OUT = fileURLToPath(new URL('../src/modules/pictures/pictures.json', import.meta.url));
const meta = JSON.parse(fs.readFileSync(T + 'icons.json'));
const nodes = JSON.parse(fs.readFileSync(T + 'tabler-nodes-outline.json'));
const skip =
  /(-off|-x|-plus|-minus|-check|-cog|-code|-dollar|-down|-up|-exclamation|-pin|-question|-search|-share|-star|-pause|-cancel|-bolt|-edit|-spark|-heart)$/;
const badCat =
  /^(Brand|Letters|Numbers|Arrows|Text|Math|Logic|Design|Shapes|Version control|Development|Database|Extensions|Charts|System|Badges|Gender|Symbols|Zodiac|Currencies|Photography|Computers|Laundry|Mood|Document|Communication)$/i;
const keep = new Set(
  'brain heart star bulb clock hourglass book books pencil pencil mail phone message photo camera coin coins device-laptop device-mobile device-desktop robot battery calendar lock key shield flag target bell puzzle chart-line trending-up mood-happy mood-sad flame snowflake'.split(
    ' ',
  ),
);
const out = {};
let cats = {};
for (const [n, m] of Object.entries(meta)) {
  if (!nodes[n] || !m.styles?.outline) continue;
  cats[m.category] = (cats[m.category] || 0) + 1;
  if (!keep.has(n) && (badCat.test(m.category || '') || skip.test(n) || /\d$/.test(n) || !m.category)) continue;
  out[n] = { d: nodes[n].filter((x) => x[0] === 'path').map((x) => x[1].d), tags: m.tags.map(String) };
}
// Our own outline for the eight-armed model in Toy and Clay.
out.octopus = {
  tags: ['octopus', 'octopuses', 'octopi', 'tentacles'],
  d: [
    'M5 12c-1-6 2-10 7-10s8 4 7 10c0 3 3 4 3 1',
    'M5 12c0 3-3 4-3 1M7 14c0 5-5 6-5 3M17 14c0 5 5 6 5 3',
    'M9 15c0 6-4 7-4 5M15 15c0 6 4 7 4 5M11 16l-1 6M13 16l1 6',
    'M9 9v1M15 9v1M11 12q1 1 2 0',
  ],
};
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(cats, Object.keys(out).length, fs.statSync(OUT).size);
