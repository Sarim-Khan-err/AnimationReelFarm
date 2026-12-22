// Puts the parts of HeadTTS that run in the background into public/headtts/. Runs by itself before dev and build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const from = path.join(root, 'node_modules/@met4citizen/headtts');
export function copyVoice(dir) {
  const to = path.join(dir, 'headtts');
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(path.join(to, 'dictionaries'), { recursive: true });
  fs.cpSync(path.join(from, 'modules'), path.join(to, 'modules'), {
    recursive: true,
    filter: (f) => !/headtts-node|build-en-us/.test(f),
  });
  fs.copyFileSync(path.join(from, 'dictionaries/en-us.txt'), path.join(to, 'dictionaries/en-us.txt'));
  fs.copyFileSync(path.join(from, 'LICENSE'), path.join(to, 'LICENSE'));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  copyVoice(path.join(root, 'public'));
}
