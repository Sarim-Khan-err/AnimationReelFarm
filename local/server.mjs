#!/usr/bin/env node
// Serves the local edition on this computer. Its headers let the voice use several processor threads.
// If the free Voicebox app is open, its voices appear in the voice menu.
//
//   GET  /local/status  => { voices: [{ id, name, language }] }
//   POST /local/voice   { text, voice } => WAV audio. 502 when Voicebox is closed, else Voicebox's own number and reason
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.md': 'text/plain; charset=utf-8',
  '.mjs': 'text/javascript',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.zip': 'application/zip',
};
const HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
  'X-Content-Type-Options': 'nosniff',
};
const HOME = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
const MAX_BODY = 20_000;

async function voices(voicebox) {
  try {
    const answer = await fetch(`${voicebox}/v1/audio/voices`, { signal: AbortSignal.timeout(1500) });
    if (!answer.ok) return [];
    const all = (await answer.json()).data.map(({ id, name, language }) => ({ id, name, language }));
    const english = (voice) => /^en\b/i.test(voice.language);
    return [...all.filter(english), ...all.filter((voice) => !english(voice))];
  } catch {
    return []; // Voicebox is not open. The page simply shows its own voices.
  }
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > MAX_BODY) throw new Error('too long');
  }
  return JSON.parse(body);
}

export function createServer({ folder, voicebox = 'http://127.0.0.1:17493' }) {
  const send = (res, status, type, body, more) => {
    res.writeHead(status, { ...HEADERS, 'Content-Type': type, ...more });
    res.end(body);
  };
  const json = (res, status, value) => send(res, status, TYPES['.json'], JSON.stringify(value));

  return http.createServer(async (req, res) => {
    // Only pages from this computer may use it. Other websites are refused.
    const { host = '', origin } = req.headers;
    if (!HOME.test(host) || (origin && origin !== `http://${host}`)) return json(res, 403, { error: 'not allowed' });

    const [pathname] = req.url.split('?');
    if (req.method === 'GET' && pathname === '/local/status') return json(res, 200, { voices: await voices(voicebox) });

    if (req.method === 'POST' && pathname === '/local/voice') {
      try {
        const { text, voice } = (await readJson(req)) ?? {}; // null is JSON too
        if (typeof text !== 'string' || !text.trim() || typeof voice !== 'string') throw new Error('bad request');
        const answer = await fetch(`${voicebox}/v1/audio/speech`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'tts-1', voice, input: text, response_format: 'wav' }),
        });
        if (!answer.ok) {
          const reason = (await answer.json().catch(() => null))?.error?.message; // such as a voice that is not downloaded
          return json(res, answer.status, { error: reason ?? 'Voicebox could not make this voice' });
        }
        return send(res, 200, 'audio/wav', Buffer.from(await answer.arrayBuffer()));
      } catch (error) {
        const offline = error instanceof TypeError;
        return json(res, offline ? 502 : 400, { error: offline ? 'Voicebox is not open' : 'bad request' });
      }
    }

    if (req.method !== 'GET') return json(res, 405, { error: 'not allowed' });
    let file;
    try {
      file = path.join(folder, decodeURIComponent(pathname), pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(folder + path.sep) || !fs.statSync(file).isFile()) throw new Error('not found');
    } catch (error) {
      const bad = error instanceof URIError;
      return json(res, bad ? 400 : 404, { error: bad ? 'bad address' : 'not found' });
    }
    const type = TYPES[path.extname(file)] || 'application/octet-stream';
    const body = fs.readFileSync(file);
    // Safari plays a sound only when it can ask for a part of the file.
    const [, from, to] = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range) ?? [];
    const last = Math.min(Number(to || Infinity), body.length - 1);
    if (!from || from > last) return send(res, 200, type, body, { 'Accept-Ranges': 'bytes' });
    const range = { 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${Number(from)}-${last}/${body.length}` };
    send(res, 206, type, body.subarray(Number(from), last + 1), range);
  });
}

function openBrowser(url) {
  const windows = process.platform === 'win32';
  const [command, args] = windows
    ? ['cmd', ['/c', 'start', '', url]]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]];
  // Detached, so that a browser started here stays open when this helper stops. On Windows that is already so, and
  // detached would only flash a second black window.
  spawn(command, args, { stdio: 'ignore', detached: !windows })
    .on('error', () => {})
    .unref();
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const folder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
  if (!fs.existsSync(path.join(folder, 'index.html'))) {
    console.error('The page is not built yet. Run: npm run build');
    process.exit(1);
  }
  const server = createServer({ folder });
  let port = 4321;
  server.on('error', (error) => {
    // Windows answers EACCES for the addresses that it keeps for itself.
    if (['EADDRINUSE', 'EACCES'].includes(error.code) && port < 4330) server.listen(++port, '127.0.0.1');
    else throw error;
  });
  server.on('listening', () => {
    const url = `http://localhost:${port}/`;
    console.log(`AnimationReelFarm is open at ${url}\nClose this window to stop it.`);
    if (!process.env.NO_OPEN) openBrowser(url);
  });
  server.listen(port, '127.0.0.1');
}
