// Downloads one file and checks that it is exactly the one we tested. A download that was cut off goes on where it stopped.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { open } from 'node:fs/promises';
import path from 'node:path';

const fail = (code, message) => Object.assign(new Error(message), { code });

async function sumOf(file) {
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

// In: { url, to, bytes, sha256, onBytes(how many are there), signal }
// Error codes: OFFLINE, WRONG_FILE, NO_ROOM
export async function fetchFile({ url, to, bytes, sha256, onBytes, signal }) {
  if (fs.existsSync(to)) return onBytes?.(bytes);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  const part = `${to}.part`;
  let have = fs.existsSync(part) ? fs.statSync(part).size : 0;
  if (have > bytes) have = 0;
  if (have < bytes) {
    let answer;
    try {
      answer = await fetch(url, { signal, headers: have ? { range: `bytes=${have}-` } : {} });
    } catch (error) {
      signal?.throwIfAborted();
      throw fail('OFFLINE', `Could not reach ${new URL(url).host}: ${error.message}`);
    }
    if (!answer.ok) throw fail('OFFLINE', `${new URL(url).host} answered ${answer.status}`);
    if (answer.status !== 206) have = 0; // it sends the whole file again
    const file = await open(part, have ? 'a' : 'w');
    try {
      for await (const chunk of answer.body) {
        await file.write(chunk);
        onBytes?.((have += chunk.length));
      }
    } catch (error) {
      signal?.throwIfAborted();
      if (error.code === 'ENOSPC') throw fail('NO_ROOM', 'The disk is full');
      throw fail('OFFLINE', `The download stopped: ${error.message}`);
    } finally {
      await file.close();
    }
  }
  if ((await sumOf(part)) !== sha256) {
    fs.rmSync(part);
    throw fail('WRONG_FILE', `${path.basename(to)} is not the file that we tested`);
  }
  fs.renameSync(part, to);
}
