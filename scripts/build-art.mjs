// Makes the pictures and silent videos that stand for each category on the homepage and at the top of its page.
//   node scripts/build-art.mjs                 everything, about 15 minutes
//   node scripts/build-art.mjs watch dunes     only these
//   node scripts/build-art.mjs --small         only the small versions, from the pictures that are there
// art.json in each folder of factory/by-hand/ lists them. `drawing` is a file in scripts/art/, or a file in
// scripts/scenes/ with the number of its scene. Needs Chrome and a graphics card, because that is where the drawing runs.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const HAND = 'factory/by-hand';
const SAMPLES = 110;
const VIDEO = { fps: 24, seconds: 4.5, bitrate: 1_100_000, poster: 2.6 };
const SMALL = 112; // pixels, twice the largest place where the small version stands
const onlySmall = process.argv.includes('--small');
const only = process.argv.slice(2).filter((word) => !word.startsWith('--'));

const jobs = fs.readdirSync(HAND).flatMap((name) => {
  const list = path.join(HAND, name, 'art.json');
  if (!fs.existsSync(list)) return [];
  return JSON.parse(fs.readFileSync(list, 'utf8'))
    .filter(({ drawing }) => !only.length || only.some((word) => drawing === word || drawing.startsWith(`${word}#`)))
    .map((art) => ({ ...art, home: path.join(HAND, name) }));
});

const server = await createServer({ server: { port: 0, watch: null, hmr: false }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome' });

// Both run in the page.
async function still({ drawing, width, height, samples }) {
  const [{ trace }, scene] = await Promise.all([import('/scripts/art/trace.js'), import(`/scripts/art/${drawing}.js`)]);
  const canvas = scene.code
    ? await trace({ code: scene.code, width, height, samples, ...scene.set })
    : await scene.draw(width, height);
  const file = await canvas.convertToBlob({ type: 'image/webp', quality: 0.86 });
  return { picture: Array.from(new Uint8Array(await file.arrayBuffer())) };
}
async function moving({ drawing, width, height, about }) {
  globalThis.wordless = true;
  const [file, number] = drawing.split('#');
  const [{ scenes }, { W, H }] = await Promise.all([
    import(`/scripts/scenes/${file}.js`),
    import('/scripts/scenes/stage.js'),
  ]);
  const paint = scenes[number]();
  const pen = new OffscreenCanvas(W, H).getContext('2d', { alpha: false });
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingQuality = 'high';
  const frame = (seconds) => {
    paint(pen, seconds);
    ctx.drawImage(pen.canvas, 0, 0, W, (W * height) / width, 0, 0, width, height); // the top: words go at the bottom
  };
  frame(about.poster);
  const poster = await canvas.convertToBlob({ type: 'image/webp', quality: 0.86 });
  const bunny = await import('/@id/mediabunny');
  const target = new bunny.BufferTarget();
  const output = new bunny.Output({ format: new bunny.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const source = new bunny.CanvasSource(canvas, { codec: 'avc', bitrate: about.bitrate, keyFrameInterval: 10 });
  output.addVideoTrack(source, { frameRate: about.fps });
  await output.start();
  for (let i = 0; i < about.seconds * about.fps; i++) {
    frame(i / about.fps);
    await source.add(i / about.fps, 1 / about.fps);
  }
  await output.finalize();
  return {
    picture: Array.from(new Uint8Array(await poster.arrayBuffer())),
    video: Array.from(new Uint8Array(target.buffer)),
  };
}

// The small version is a square, cut from the same place as in src/shell.css (.thumb img).
const smallOf = (file) => file.replace(/\.webp$/, '-small.webp');
async function shrink({ address, side }) {
  const picture = await createImageBitmap(await (await fetch(address)).blob());
  const { width, height } = picture;
  const edge = Math.min(width, height);
  const canvas = new OffscreenCanvas(side, side);
  const pen = canvas.getContext('2d');
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, (width - edge) * 0.5, (height - edge) * 0.4, edge, edge, 0, 0, side, side);
  const file = await canvas.convertToBlob({ type: 'image/webp', quality: 0.8 });
  return Array.from(new Uint8Array(await file.arrayBuffer()));
}
async function small({ home, path: name }) {
  const page = await browser.newPage();
  const file = path.join(home, name);
  await page.goto(server.resolvedUrls.local[0] + 'looks-sheet.html');
  const bytes = await page.evaluate(shrink, { address: `/${file}?${Date.now()}`, side: SMALL });
  await page.close();
  fs.writeFileSync(smallOf(file), Buffer.from(bytes));
}

// The drawn ones go first and together. The traced ones need the whole graphics card, one at a time.
async function run({ home, ...art }) {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'looks-sheet.html');
  const started = Date.now();
  const made = art.video
    ? await page.evaluate(moving, { ...art, about: VIDEO })
    : await page.evaluate(still, { ...art, samples: art.samples ?? SAMPLES });
  await page.close();
  for (const [name, bytes] of [
    [art.path, made.picture],
    [art.video, made.video],
  ]) {
    if (!bytes) continue;
    const file = path.join(home, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(bytes));
    console.log(`${file}  ${Math.ceil(bytes.length / 1000)} KB  ${Math.round((Date.now() - started) / 1000)} s`);
  }
}
const isTraced = ({ drawing, video }) =>
  !video && fs.readFileSync(`scripts/art/${drawing}.js`, 'utf8').includes('export const code');
if (!onlySmall) {
  await Promise.all(jobs.filter((job) => !isTraced(job)).map(run));
  for (const job of jobs.filter(isTraced)) await run(job);
}
for (const job of jobs) await small(job);
await browser.close();
await server.close();
