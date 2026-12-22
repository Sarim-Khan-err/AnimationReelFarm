// The AI that is built into Chrome. It is free, and nothing leaves the computer.
import { fail, inTime } from './chat.js';

const ENGLISH = [{ type: 'text', languages: ['en'] }];
const TALK = { expectedInputs: ENGLISH, expectedOutputs: ENGLISH };

// 'available', 'downloadable' (the browser fetches its AI first) or 'unavailable'
export async function browserAi() {
  try {
    const state = await LanguageModel.availability(TALK);
    return state === 'available' || state === 'downloadable' ? state : 'unavailable';
  } catch {
    return 'unavailable'; // most browsers do not have it
  }
}

// onProgress hears how far the download is, from 0 to 1. The download itself may take as long as it needs.
export async function ask({ text, onProgress, signal }) {
  let session;
  try {
    const monitor = (news) => news.addEventListener('downloadprogress', (e) => onProgress?.(e.loaded));
    session = await LanguageModel.create({ ...TALK, signal, monitor });
    return await inTime((signal) => session.prompt(text, { signal }), signal);
  } catch (error) {
    signal?.throwIfAborted();
    throw typeof error.code === 'string' ? error : fail('NO_ANSWER'); // the browser's own errors have numbers
  } finally {
    session?.destroy();
  }
}
