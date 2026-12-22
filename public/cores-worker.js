// Adds two headers to our own page, so that the browser lets the voice use several processor cores.
// GitHub Pages cannot send them. This file keeps nothing, changes nothing else and never looks at other addresses.
const HEADERS = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless' };

addEventListener('install', () => self.skipWaiting());
addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
addEventListener('fetch', (event) => {
  const { request } = event;
  const ours = new URL(request.url).origin === self.location.origin;
  if (!ours || (request.mode !== 'navigate' && request.destination !== 'worker')) return;
  event.respondWith(fetch(request).then(withHeaders));
});

function withHeaders(answer) {
  if (!answer.ok) return answer; // also a redirect, which must stay as it is
  const headers = new Headers(answer.headers);
  for (const [name, value] of Object.entries(HEADERS)) headers.set(name, value);
  return new Response(answer.body, { status: answer.status, statusText: answer.statusText, headers });
}
