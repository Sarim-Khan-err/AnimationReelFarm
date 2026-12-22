// OpenRouter, with the person's free account. They say yes on its own page and come back with a code that works once.
// Two secrets wait in this tab meanwhile. The verifier proves that we asked. The state shows that the code is for us.
import { chat, fail, post } from './chat.js';

const HOME = 'https://openrouter.ai';
const WAITING = 'arf-openrouter';
const METHOD = 'S256';

export const ask = ({ text, key, signal }) =>
  chat({ address: `${HOME}/api/v1/chat/completions`, key, body: { model: 'openrouter/free' }, text, signal });

// In: { back }, the address of this page   Out: the address to send the person to
export async function connect({ back }) {
  const [verifier, state] = [secret(), secret()];
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  sessionStorage.setItem(WAITING, JSON.stringify({ verifier, state }));
  const asked = { callback_url: back, code_challenge: base64url(hash), code_challenge_method: METHOD, state };
  return `${HOME}/auth?${new URLSearchParams(asked)}`;
}

// In: { url }, the address the person came back to   Out: the key, or null when they came back without a yes
export async function finishConnect({ url }) {
  const saved = sessionStorage.getItem(WAITING);
  sessionStorage.removeItem(WAITING);
  const { code, state, error } = Object.fromEntries(new URL(url).searchParams);
  if (!code && (!error || error === 'access_denied')) return null;
  let waiting;
  try {
    waiting = JSON.parse(saved);
  } catch {
    throw fail('NOT_CONNECTED');
  }
  if (!code || !state || state !== waiting?.state || !waiting.verifier) throw fail('NOT_CONNECTED');
  const body = { code, code_verifier: waiting.verifier, code_challenge_method: METHOD };
  const answer = await post({ address: `${HOME}/api/v1/auth/keys`, body }).catch((cause) => {
    throw cause.code === 'WRITER_KEY' ? fail('NOT_CONNECTED') : cause; // it was the code that was refused
  });
  if (typeof answer?.key !== 'string' || !answer.key.trim()) throw fail('NOT_CONNECTED');
  return answer.key;
}

const secret = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const base64url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
