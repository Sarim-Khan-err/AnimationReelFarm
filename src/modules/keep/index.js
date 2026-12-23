// Job: remember what someone saved and opened. It stays in this browser and goes nowhere else.
// An item is { kind: 'category' or 'creator', id, name, colours }.
// toggle(item) => is it saved now   isSaved(item)   saved() => [item]   opened(item)   recent() => [item], the latest first
const KEYS = { saved: 'pedia.saved', recent: 'pedia.recent' };
const MOST = { saved: 500, recent: 8 };

const isItem = (item) =>
  ['category', 'creator'].includes(item?.kind) &&
  /^[a-z]{2}_[a-z2-7]{26}$/.test(item.id) &&
  typeof item.name === 'string' &&
  Array.isArray(item.colours) &&
  item.colours.every((colour) => /^#[0-9A-F]{6}$/.test(colour));

function read(list) {
  try {
    const items = JSON.parse(localStorage.getItem(KEYS[list]));
    return Array.isArray(items) ? items.filter(isItem) : [];
  } catch {
    return []; // storage is off, or something else wrote there
  }
}
function write(list, items) {
  try {
    localStorage.setItem(KEYS[list], JSON.stringify(items.slice(0, MOST[list])));
    return true;
  } catch {
    return false;
  }
}
const small = ({ kind, id, name, colours }) => ({ kind, id, name, colours });
const without = (list, { id }) => read(list).filter((item) => item.id !== id);

export const saved = () => read('saved');
export const recent = () => read('recent');
export const isSaved = ({ id }) => saved().some((item) => item.id === id);
export function toggle(item) {
  const was = isSaved(item);
  const worked = write('saved', was ? without('saved', item) : [small(item), ...saved()]);
  return worked ? !was : was;
}
export const opened = (item) => write('recent', [small(item), ...without('recent', item)]);
