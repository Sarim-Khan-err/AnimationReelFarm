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
  accounts: [], // fetching brings these
  samples: 0,
});

export function makeCatalog() {
  const names = fs.readdirSync(HAND, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  return publish({
    ...RELEASE,
    categories: names.map(({ name }) => byHand(name)),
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
