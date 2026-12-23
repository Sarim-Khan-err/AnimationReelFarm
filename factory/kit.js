// Job: collect the kit of a category, which is the working folder behind its style. See KITS.md
// In:  the folder of the category   Out: [{ path, data }], sorted by path. Empty when it has no kit yet
// kit.json names folders of factory/shared/. They go into engine/, and a file of the kit itself wins over a shared one.
import fs from 'node:fs';
import path from 'node:path';

const SHARED = path.join(import.meta.dirname, 'shared');
const filesIn = (dir, into = '') =>
  fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== '.DS_Store')
    .map((entry) => path.join(entry.parentPath, entry.name))
    .map((file) => [into + path.relative(dir, file).split(path.sep).join('/'), file]);

export function kitOf(folder) {
  const home = path.join(folder, 'kit');
  if (!fs.existsSync(path.join(home, 'kit.json'))) return [];
  const { shared } = JSON.parse(fs.readFileSync(path.join(home, 'kit.json'), 'utf8'));
  const files = new Map([...shared.flatMap((name) => filesIn(path.join(SHARED, name), 'engine/')), ...filesIn(home)]);
  return [...files]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([name, file]) => ({ path: name, data: fs.readFileSync(file) }));
}
