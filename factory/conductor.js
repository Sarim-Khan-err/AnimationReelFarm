// The only file that knows the stations of the factory. It hands each one just the data it needs.
// Until measure, group and describe exist, categories and styles come from factory/by-hand/.
// Runs by itself before dev and build, and writes public/catalog/.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { idOf } from '../schemas/id.js';
import { kitOf } from './kit.js';
import { publish } from './publish/index.js';

const root = path.resolve(import.meta.dirname, '..');
const HAND = path.join(import.meta.dirname, 'by-hand');
const RELEASE = { number: 1, at: '2026-12-23T10:00:00Z' }; // a fixed time, so the same input gives the same files

const read = (...names) => JSON.parse(fs.readFileSync(path.join(HAND, ...names), 'utf8'));
const bytes = (...names) => fs.readFileSync(path.join(...names));
const smallOf = (file) => file.replace(/\.webp$/, '-small.webp'); // scripts/build-art.mjs makes it
const byHand = (name) => ({
  category: read(name, 'category.json'),
  style: read(name, 'style.json'),
  art: read(name, 'art.json')
    .filter(({ path: file }) => fs.existsSync(path.join(HAND, name, file)))
    .map(({ path: file, video, shows, width, height }) => ({
      path: file,
      shows,
      width,
      height,
      from: 'our_reel',
      data: bytes(HAND, name, file),
      film: video && { path: video, data: bytes(HAND, name, video) },
      small: { path: smallOf(file), data: bytes(HAND, name, smallOf(file)) },
    })),
  kit: kitOf(path.join(HAND, name)),
  samples: 0, // fetching brings these
});
// Until fetching exists, creators.json holds the accounts that people picked and sorted by hand. read is the day they
// looked. An account in more than one category counts the same in each.
function pickedByHand(idByName) {
  const { read: day, creators } = JSON.parse(bytes(import.meta.dirname, 'creators.json'));
  // The platform does not let other pages show every profile. framed: false says that somebody has seen an empty frame.
  return creators
    .filter(({ framed }) => framed !== false)
    .map(({ places, framed, ...about }) => ({
      ...about,
      read: day,
      id: idOf('profile', [about.platform, about.handle]),
      url: `https://www.instagram.com/${about.handle}/`,
      places: places.map((name) => ({ category: idByName[name], share: 1 / places.length, confidence: 1 })),
    }));
}

export function makeCatalog() {
  const names = fs.readdirSync(HAND, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  const found = Object.fromEntries(names.map(({ name }) => [name, byHand(name)]));
  const idByName = Object.fromEntries(Object.entries(found).map(([name, { category }]) => [name, category.id]));
  return publish({
    ...RELEASE,
    categories: Object.values(found),
    profiles: pickedByHand(idByName),
    hash: (data) => createHash('sha256').update(data).digest('hex'),
    idOf,
  });
}

export function writeCatalog(dir) {
  const home = path.join(dir, 'catalog');
  fs.rmSync(home, { recursive: true, force: true });
  for (const { path: name, data } of makeCatalog()) {
    const file = path.join(home, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeCatalog(path.join(root, 'public'));
}
