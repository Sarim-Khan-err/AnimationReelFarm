// An AI that writes scripts on this computer. It is free, and the words stay here.
// It is a small open model and the program that runs it, both named with their checksums in parts.json. They are
// downloaded once. The program starts with the first script, only listens to this computer, and stops when it has had
// nothing to do for a while.
import { execFile, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { promisify } from 'node:util';
import { fetchFile } from './fetch.mjs';
import { homeOf } from './home.mjs';
import PARTS from './parts.json' with { type: 'json' };

const REST = 5 * 60_000; // milliseconds without a question until it gives the memory back
const START = 120_000; // a slow disk needs a while to read the model
const ANSWER = 240_000;
const LONGEST = 700; // tokens in an answer. A script has about 150
const fail = (code, message = code) => Object.assign(new Error(message), { code });

const freePort = () =>
  new Promise((resolve, reject) => {
    const probe = net.createServer().once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

// system: such as darwin-arm64   parts: only the tests bring their own
export function createWriter({ home = homeOf(), system = `${process.platform}-${process.arch}`, parts = PARTS } = {}) {
  const { engine, model } = parts;
  const build = engine.files[system];
  const folder = path.join(home, 'writer');
  const modelFile = path.join(folder, model.file);
  const programs = path.join(folder, build?.file.replace(/\.(tar\.gz|zip)$/, '') ?? 'none');
  const program = system.startsWith('win32') ? 'llama-server.exe' : 'llama-server';
  let running; // the promise of { address, key, child }
  let getting; // the download that is on its way
  let rest;

  // The archive has the program in a folder of its own, or not, depending on the system.
  function findProgram() {
    if (!fs.existsSync(programs)) return null;
    const found = fs.readdirSync(programs, { recursive: true }).find((name) => path.basename(name) === program);
    return found ? path.join(programs, found) : null;
  }
  const has = () => Boolean(build && fs.existsSync(modelFile) && findProgram());
  const total = build ? build.bytes + model.bytes : 0;

  async function download({ onProgress }) {
    const archive = path.join(folder, build.file);
    const seen = [0, 0];
    const tell = (index) => (bytes) => {
      seen[index] = bytes;
      onProgress((seen[0] + seen[1]) / total);
    };
    if (!findProgram()) {
      await fetchFile({ ...build, url: engine.from + build.file, to: archive, onBytes: tell(0) });
      const fresh = `${programs}.new`;
      fs.rmSync(fresh, { recursive: true, force: true });
      fs.mkdirSync(fresh, { recursive: true });
      // Windows has a tar of its own that also opens ZIP files. Another one, from Git, can be first in the PATH.
      const tar = system.startsWith('win32') ? path.join(process.env.SystemRoot, 'System32/tar.exe') : 'tar';
      await promisify(execFile)(tar, ['-xf', archive, '-C', fresh]);
      fs.rmSync(programs, { recursive: true, force: true });
      fs.renameSync(fresh, programs);
      fs.rmSync(archive);
    }
    tell(0)(build.bytes);
    await fetchFile({ ...model, url: model.from + model.file, to: modelFile, onBytes: tell(1) });
  }

  async function start({ onEnd }) {
    const port = await freePort();
    const key = randomBytes(24).toString('hex'); // so that no other page on this computer can use it
    const file = findProgram();
    const talk = ['--host', '127.0.0.1', '--port', port, '--offline', '--no-webui'];
    // It also gives the memory back by itself, in case this helper was ended without a chance to stop it.
    const args = ['-m', modelFile, ...talk, '-c', 4096, '-np', 1, '--jinja', '--sleep-idle-seconds', (2 * REST) / 1000];
    const child = spawn(file, args.map(String), {
      cwd: path.dirname(file),
      env: { ...process.env, LLAMA_API_KEY: key },
      stdio: 'ignore',
      windowsHide: true,
    });
    let ended = false;
    const gone = () => {
      ended = true;
      onEnd();
    };
    child.once('error', gone).once('exit', gone);
    const leave = () => child.kill();
    process.once('exit', leave);
    child.once('exit', () => process.off('exit', leave));
    const address = `http://127.0.0.1:${port}`;
    for (const late = Date.now() + START; Date.now() < late && !ended; await new Promise((r) => setTimeout(r, 200))) {
      const ok = await fetch(`${address}/health`, { signal: AbortSignal.timeout(2000) }).then(
        (answer) => answer.ok,
        () => false,
      );
      if (ok) return { address, key, child };
    }
    child.kill();
    throw fail('WRITER_FAILED', 'The writer did not start');
  }

  function begin() {
    const mine = start({ onEnd: () => running === mine && (running = undefined) });
    return (running = mine);
  }
  function stop() {
    clearTimeout(rest);
    running?.then(
      ({ child }) => child.kill(),
      () => {},
    );
    running = undefined;
  }

  return {
    stop,
    // state: 'ready', 'missing' (it still has to be downloaded) or 'none' (it does not run on this computer)
    status: () => ({ state: !build ? 'none' : has() ? 'ready' : 'missing', mb: Math.round(total / 1e6) }),
    // Everybody who asks during a download waits for the same one.
    async get({ onProgress = () => {} } = {}) {
      if (!build) throw fail('WRITER_NONE');
      if (has()) return;
      getting ??= { listeners: new Set() };
      const { listeners } = getting;
      listeners.add(onProgress);
      getting.done ??= download({ onProgress: (k) => listeners.forEach((tell) => tell(k)) }).finally(() => {
        getting = undefined;
      });
      try {
        await getting.done;
      } finally {
        listeners.delete(onProgress);
      }
    },
    async ask({ text, signal }) {
      clearTimeout(rest);
      const { address, key } = await (running ?? begin());
      try {
        const answer = await fetch(`${address}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
          body: JSON.stringify({
            messages: [{ role: 'user', content: text }],
            max_tokens: LONGEST,
            temperature: 0.4,
            chat_template_kwargs: { enable_thinking: false },
          }),
          signal: AbortSignal.any([AbortSignal.timeout(ANSWER), ...(signal ? [signal] : [])]),
        });
        if (!answer.ok) throw fail('WRITER_FAILED', `The writer answered ${answer.status}`);
        return (await answer.json()).choices[0].message.content;
      } finally {
        clearTimeout(rest);
        rest = setTimeout(stop, REST);
        rest.unref();
      }
    },
  };
}
