// The only file that knows the stations of the factory. It hands each one just the data it needs.
// Until measure, group and describe exist, categories and styles come from factory/by-hand/.
// Runs by itself before dev and build, and writes public/catalog/.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { idOf } from '../schemas/id.js';
import { publish } from './publish/index.js';

const root = path.resolve(import.meta.dirname, '..');
const HAND = path.join(import.meta.dirname, 'by-hand');
const RELEASE = { number: 1, at: '2026-12-23T10:00:00Z' }; // a fixed time, so the same input gives the same files

const read = (...names) => JSON.parse(fs.readFileSync(path.join(HAND, ...names), 'utf8'));
const byHand = (name) => ({
  category: read(name, 'category.json'),
  style: read(name, 'style.json'),
  screenshots: read(name, 'screenshots.json').map((shot) => ({
    ...shot,
    data: fs.readFileSync(path.join(HAND, name, shot.path)),
  })),
  samples: 0, // fetching brings these
});
// Until fetching brings real creators, invented ones show how the pages look. Every page marks them as samples.
const invented = (idByName) =>
  JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'samples.json'), 'utf8')).map(({ places, ...about }) => ({
    ...about,
    id: idOf('profile', [about.platform, about.handle]),
    url: `https://example.com/${about.handle}`,
    sample: true,
    links: [],
    places: Object.entries(places).map(([name, share]) => ({ category: idByName[name], share, confidence: 1 })),
  }));

export function makeCatalog() {
  const names = fs.readdirSync(HAND, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  const found = Object.fromEntries(names.map(({ name }) => [name, byHand(name)]));
  const idByName = Object.fromEntries(Object.entries(found).map(([name, { category }]) => [name, category.id]));
  return publish({
    ...RELEASE,
    categories: Object.values(found),
    profiles: invented(idByName),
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
