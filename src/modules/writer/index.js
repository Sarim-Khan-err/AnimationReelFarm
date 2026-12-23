// Job: help someone turn an idea into a script.
// requestText    In: { topic }        Out: the request to paste into any AI chat
// cleanAnswer    In: an AI's answer   Out: plain sentences, one line for each line of the answer, at most 4,000 letters
// writeScript    In: { topic, service: 'browser' | 'computer' | 'openrouter' | 'deepseek', key, onProgress, signal }   Out: a clean script
// pickPictures   In: { lines, names, service, key, signal }   Out: up to two of the names for each line
// browserAi      Out: 'available', 'downloadable' or 'unavailable'
// computerAi     Out: { state: 'ready' | 'missing' | 'none', mb } for the writer on this computer, or null without its helper
// connect, finishConnect   the way to OpenRouter's page and back, see openrouter.js
// Error codes: WRITER_KEY, NO_BALANCE, BUSY, OFFLINE, TOO_SLOW, NO_ANSWER, NOT_CONNECTED,
// and from the writer on this computer: HELPER_CLOSED, WRITER_FAILED, WRONG_FILE, NO_ROOM
import { fail } from './chat.js';
import { picturesText, readPictures } from './choose.js';
import { cleanAnswer } from './clean.js';
import * as computer from './computer.js';
import * as deepseek from './deepseek.js';
import * as browser from './on-device.js';
import * as openrouter from './openrouter.js';
import { requestText } from './request.js';
export { computerAi } from './computer.js';
export { browserAi } from './on-device.js';
export { connect, finishConnect } from './openrouter.js';
export { cleanAnswer, requestText };

const SERVICES = { browser, computer, openrouter, deepseek };

export async function writeScript({ topic, service, key, onProgress, signal }) {
  const answer = await SERVICES[service].ask({ text: requestText({ topic }), key, onProgress, signal });
  const script = cleanAnswer(answer);
  if (!script) throw fail('NO_ANSWER');
  return script;
}

export async function pickPictures({ lines, names, service, key, signal }) {
  const answer = await SERVICES[service].ask({ text: picturesText({ lines, names }), key, signal });
  return readPictures({ answer, lines, names });
}
