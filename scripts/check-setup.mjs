// Runs the one command from the website on this computer, checks what it did and takes it away again.
// It changes the desktop and the bar at the bottom for a moment, so it only runs on a computer that is thrown away.
//   node scripts/check-setup.mjs <folder with the .tar.gz and SHA256SUMS> [--writer]
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

assert(process.env.CI, 'This changes the desktop. It only runs on GitHub.');
const [folder, ...flags] = process.argv.slice(2);
const withWriter = flags.includes('--writer');
const windows = process.platform === 'win32';
const APP = 'http://localhost:4321/';

// GitHub Pages sends a .ps1 without a type for text, and so does this.
const site = http.createServer((req, res) => {
  const name = path.basename(req.url);
  const file = [path.resolve(folder, name), path.resolve('public', name)].find(fs.existsSync);
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((done) => site.listen(0, '127.0.0.1', done));
const from = `http://127.0.0.1:${site.address().port}`;

const more = withWriter ? '' : '--no-writer';
const [program, args] = windows
  ? ['powershell.exe', ['-NoProfile', '-Command', `irm ${from}/install.ps1 | iex`]]
  : ['sh', ['-c', `curl -fsSL ${from}/install.sh | sh -s -- ${more}`]];
const env = { ...process.env, CREATIVEFARMPEDIA_FROM: from, CREATIVEFARMPEDIA_OPTIONS: more, NO_OPEN: '1' };
const run = (program, args) =>
  new Promise((done, failed) =>
    spawn(program, args, { env, stdio: ['ignore', 'inherit', 'inherit'] })
      .once('error', failed)
      .once('exit', (code) => (code ? failed(new Error(`${program} ended with ${code}`)) : done())),
  );
const isUp = () =>
  fetch(`${APP}local/status`).then(
    (answer) => answer.json(),
    () => null,
  );
await run(program, args);

const home = os.homedir();
const desktop = windows
  ? execFileSync('powershell.exe', ['-NoProfile', '-Command', "[Environment]::GetFolderPath('Desktop')"], {
      encoding: 'utf8',
    }).trim()
  : path.join(home, 'Desktop');
const shortcut = {
  win32: path.join(desktop, 'CreativeFarmPedia.lnk'),
  darwin: path.join(desktop, 'CreativeFarmPedia'),
  linux: path.join(home, '.local/share/applications/creativefarmpedia.desktop'),
}[process.platform];
assert(fs.existsSync(shortcut), shortcut);
const status = await isUp();
assert.equal(status?.app, 'creativefarmpedia');
assert.match(await (await fetch(APP)).text(), /CreativeFarmPedia/);

if (withWriter) {
  assert.equal(status.writer.state, 'ready');
  const began = Date.now();
  const body = JSON.stringify({ text: 'Write one short sentence about why bees matter.' });
  const lines = (await (await fetch(`${APP}local/write`, { method: 'POST', body })).text()).trim().split('\n');
  const { text, error } = JSON.parse(lines.at(-1));
  console.log(`The writer needed ${Math.round((Date.now() - began) / 1000)} seconds: ${text ?? error}`);
  assert(text?.length > 10, error);
}

// The shortcut starts the app again after it was closed.
await fetch(`${APP}local/stop`, { method: 'POST' });
for (let tries = 0; tries < 50 && (await isUp()); tries++) await new Promise((r) => setTimeout(r, 200));
assert.equal(await isUp(), null, 'It did not stop');
if (windows) await run('cmd.exe', ['/d', '/c', 'start', '', '/wait', shortcut]);
if (process.platform === 'darwin') await run('open', ['--env', 'NO_OPEN=1', shortcut]);
if (process.platform === 'linux') await run('sh', ['-c', /^Exec=(.*)$/m.exec(fs.readFileSync(shortcut, 'utf8'))[1]]);
for (let tries = 0; tries < 100 && !(await isUp()); tries++) await new Promise((r) => setTimeout(r, 200));
assert(await isUp(), 'The shortcut did not start the app');

if (windows)
  await run('cmd.exe', ['/d', '/c', path.join(process.env.LOCALAPPDATA, 'CreativeFarmPedia/remove.cmd')]).catch(
    () => {},
  );
else await run('sh', ['-c', `curl -fsSL ${from}/install.sh | sh -s -- --remove`]);
assert(!fs.existsSync(shortcut), 'The shortcut is still there');
assert.equal(await isUp(), null, 'It still runs');
site.close();
console.log('Set up, started, closed, opened from the shortcut and removed.');
