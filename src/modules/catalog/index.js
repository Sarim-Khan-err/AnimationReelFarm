// Job: read the directory. It is a folder of plain files, and every address follows from an ID.
// openFront      In: { base, signal }              Out: { counts, categories, creators, videos }   the best of the directory
// openCategory   In: { base, id, signal }          Out: { category, counts, creators, videos, more, page, files, zip, style }
//                Without an id it opens the first category. Each of the files has its url, and so has zip. Art that moves has the url of its film too
// openCreators   In: { base, id, page, signal }    Out: { creators, more, page }   the next page of accounts
// openCreator    In: { base, id, signal }          Out: { profile, categories, videos, files, zip, style }
// openGuide      In: { url, signal }               Out: the text of one file
// Fails with the code NOT_FOUND or OFFLINE.
const ID = /^[a-z]{2}_[a-z2-7]{26}$/;
const FILE = /^([a-z0-9][a-z0-9-]*\/)?[A-Za-z0-9][A-Za-z0-9._-]*$/;

const fail = (code) => Object.assign(new Error(`Catalog: ${code}`), { code });
const folder = (id) => `${id.slice(3, 5)}/${id.slice(5, 7)}/${id}`;

// Shelves and the release change. Packs never do, because a changed pack gets another ID.
async function get(url, { signal, fresh } = {}) {
  let answer;
  try {
    answer = await fetch(url, { signal, cache: fresh ? 'no-cache' : 'default' });
  } catch (error) {
    throw signal?.aborted ? error : fail('OFFLINE');
  }
  if (!answer.ok) throw fail(answer.status === 404 ? 'NOT_FOUND' : 'OFFLINE');
  return answer.text();
}
async function record(kind, url, options) {
  const text = await get(url, options);
  let value;
  try {
    value = JSON.parse(text); // some hosts answer a missing file with their front page
  } catch {
    throw fail('NOT_FOUND');
  }
  if (value?.schema !== `${kind}/1`) throw fail('NOT_FOUND');
  return value;
}

const shelf = ({ base, id, page, signal }) =>
  record('shelf', `${base}catalog/shelves/${folder(id)}/${page}.json`, { signal, fresh: true });

export async function openCreators({ base, id, page, signal }) {
  if (!ID.test(id)) throw fail('NOT_FOUND');
  const { profiles, more } = await shelf({ base, id, page, signal });
  return { creators: profiles, more, page };
}

const packAt = (base, id) => `${base}catalog/packs/${folder(id)}/`;
export async function openFront({ base, signal }) {
  const {
    counts,
    categories,
    creators,
    videos = [],
  } = await record('front', `${base}catalog/front.json`, { signal, fresh: true });
  const withPictures = ({ art = [], ...category }) => {
    const at = (path) => packAt(base, category.pack) + path;
    return {
      ...category,
      art: art
        .filter(({ path, film = path, small = path }) => [path, film, small].every((name) => FILE.test(name)))
        .map(({ path, film, small = path, ...about }) => ({
          ...about,
          url: at(path),
          film: film && at(film),
          small: at(small),
        })),
    };
  };
  return { counts, categories: categories.map(withPictures), creators, videos };
}

async function openPack({ base, id, signal }) {
  const home = packAt(base, id);
  const [pack, style] = await Promise.all([
    record('pack', `${home}pack.json`, { signal }),
    record('style', `${home}style.json`, { signal }),
  ]);
  const placed = (file) => ({
    ...file,
    url: home + file.path,
    ...(file.film && { film: home + file.film }),
  });
  return { files: pack.files.filter((file) => FILE.test(file.path)).map(placed), zip: placed(pack.zip), style };
}

export async function openCategory({ base, id, signal }) {
  const wanted = id ?? (await record('release', `${base}catalog/release.json`, { signal, fresh: true })).top[0];
  if (!ID.test(wanted)) throw fail('NOT_FOUND');
  const { category, counts, profiles, videos = [], more } = await shelf({ base, id: wanted, page: 0, signal });
  const pack = await openPack({ base, id: category.pack, signal });
  return { category, counts, creators: profiles, videos, more, page: 0, ...pack };
}

export async function openCreator({ base, id, signal }) {
  if (!ID.test(id ?? '')) throw fail('NOT_FOUND');
  const card = await record('card', `${base}catalog/cards/${folder(id)}.json`, { signal, fresh: true });
  const { profile, categories, videos } = card;
  return {
    profile,
    categories,
    videos,
    ...(await openPack({ base, id: card.pack.id, signal })),
  };
}

export const openGuide = ({ url, signal }) => get(url, { signal });
