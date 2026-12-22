// The trip to OpenRouter's page and back. This page is gone meanwhile, so the person's work waits in the tab.
// A key is never part of it.
const DRAFT = 'arf-draft';

export const pack = (work) => sessionStorage.setItem(DRAFT, JSON.stringify(work));

// Answers { work, url } once after a trip, or null. The code leaves the address bar at once, whoever put it there.
export function unpack() {
  const url = location.href;
  const clean = new URL(url);
  if (['code', 'error'].some((name) => clean.searchParams.has(name))) {
    for (const name of ['code', 'state', 'error', 'error_description']) clean.searchParams.delete(name);
    history.replaceState(null, '', clean);
  }
  try {
    const work = JSON.parse(sessionStorage.getItem(DRAFT));
    sessionStorage.removeItem(DRAFT);
    return work && { work, url };
  } catch {
    return null; // this browser keeps nothing for us, so there was no trip
  }
}
