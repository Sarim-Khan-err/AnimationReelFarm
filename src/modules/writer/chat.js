// One question to an online AI. Everything that goes wrong becomes an error with a short code.
// What the service said about it is never passed on, because it can hold a part of the key.
const LONGEST_WAIT = 60_000; // milliseconds
const CODES = { 401: 'WRITER_KEY', 403: 'WRITER_KEY', 402: 'NO_BALANCE' };

export const fail = (code) => Object.assign(new Error(`The writer stopped: ${code}`), { code });
const failWith = (status) => fail(CODES[status] ?? 'BUSY');

// Gives work() a signal that also ends when there is no answer in time.
export async function inTime(work, signal) {
  const late = new AbortController();
  const timer = setTimeout(() => late.abort(fail('TOO_SLOW')), LONGEST_WAIT);
  try {
    return await work(signal ? AbortSignal.any([signal, late.signal]) : late.signal);
  } finally {
    clearTimeout(timer);
  }
}

export const post = ({ address, key, body, signal }) =>
  inTime(async (signal) => {
    let response;
    try {
      response = await fetch(address, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(key && { authorization: `Bearer ${key}` }) },
        body: JSON.stringify(body),
        signal,
      });
      if (response.ok) return await response.json();
    } catch (error) {
      signal.throwIfAborted(); // the person stopped, or it took too long
      throw fail(error instanceof SyntaxError ? 'NO_ANSWER' : 'OFFLINE');
    }
    throw failWith(response.status);
  }, signal);

export async function chat({ address, key, body, text, signal }) {
  if (typeof key !== 'string' || !/^[\x21-\x7E]+$/.test(key)) throw fail('WRITER_KEY');
  const messages = [{ role: 'user', content: text }];
  const answer = await post({ address, key, body: { ...body, messages }, signal });
  const first = answer?.choices?.[0];
  const error = answer?.error ?? first?.error; // a service can also fail after it said that all is well
  if (error) throw failWith(error.code);
  if (typeof first?.message?.content !== 'string' || first.message.content.includes(key)) throw fail('NO_ANSWER');
  return first.message.content.replace(/^[\s\S]*<\/think>/i, ''); // some free AIs think aloud first
}
