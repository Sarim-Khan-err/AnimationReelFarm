// Copies the open source parts we reuse into vendor/, at fixed versions.
// Usage: npm run get-sources
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const collage = 'skills/collage-motion/';
const name = 'collage-motion';
const url = 'https://github.com/eydrenn/collage-motion';
const commit = '4f55b2297d34e6ec2acc8744e2f0be4116259ef3';
const art =
  'banknote bar-chart bed bell bookshelf browser building calendar chair clock cloud coin desk door drop envelope fire heart keyboard lamp laptop lightbulb magnifier monitor moon mouse mug padlock phone picture plant plug rocket router server speech-bubble star sun tree trophy window';
const sounds = 'drop hop pop rise slide strip tear';
const copy = [
  ['LICENSE', 'LICENSE'],
  ...[
    ...['svg', 'paper', 'text', 'generate', 'character', 'background'].map((f) => `scripts/lib/${f}.mjs`),
    'kit/palette.json',
    'kit/metrics.json',
    ...art.split(' ').map((f) => `assets/src/${f}.svg`),
    ...sounds.split(' ').map((f) => `kit/sounds/${f}.wav`),
  ].map((file) => [collage + file, file]),
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `${name}-`));
const git = (...args) => execFileSync('git', ['-C', tmp, ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
console.log(`Getting ${name} at ${commit.slice(0, 7)}`);
git('init', '-q');
git('fetch', '-q', '--depth', '1', url, commit);
git('checkout', '-q', 'FETCH_HEAD');

const dest = path.join(root, 'vendor', name);
fs.rmSync(dest, { recursive: true, force: true });
for (const [from, to] of copy) {
  const target = path.join(dest, to);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(path.join(tmp, from), target, { recursive: true });
}
fs.writeFileSync(path.join(dest, 'SOURCE.txt'), `${url}\ncommit ${commit}\nFiles copied without changes.\n`);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('Done. The copied files are in vendor/ and should be committed.');
