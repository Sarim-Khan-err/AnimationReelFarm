// Finds old pictures that everybody may use, in two museums that mark the rights of every picture in their data:
// The Metropolitan Museum of Art and the Cleveland Museum of Art. Only pictures under CC0 are shown. No key, no account.
//   node engine/tools/pictures.mjs "sundial"                                  a list with links to look at
//   node engine/tools/pictures.mjs --take met:188853 examples/my-video        saves it, and writes pictures/credits.json
import fs from 'node:fs';
import path from 'node:path';

const MET = 'https://collectionapi.metmuseum.org/public/collection', CMA = 'https://openaccess-api.clevelandart.org/api/artworks';
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`); return r.json(); };

async function met(id) {
  const o = await get(`${MET}/v1/objects/${id}`);
  // Both have to be true: the work is in the public domain, and the museum gives a picture of it
  if (o.isPublicDomain !== true || !o.primaryImageSmall) return null;
  return { id: `met:${id}`, title: o.title, by: o.artistDisplayName || o.culture || 'unknown', made: o.objectDate, page: o.objectURL, file: o.primaryImageSmall, licence: 'CC0 1.0', from: 'The Metropolitan Museum of Art', credit: o.creditLine };
}
const cma = (o) => (o.share_license_status === 'CC0' && o.images?.web ? { id: `cma:${o.id}`, title: o.title, by: o.creators?.[0]?.description || o.culture?.[0] || 'unknown', made: o.creation_date, page: o.url, file: o.images.web.url, licence: 'CC0 1.0', from: 'The Cleveland Museum of Art', credit: o.creditline } : null);

async function find(words) {
  const q = encodeURIComponent(words), out = [];
  const lists = await Promise.allSettled([
    get(`${MET}/v1.1/search?q=${q}&hasImages=true&limit=24`).then(async (r) => { for (const id of (r.objectIDs ?? []).slice(0, 24)) { const p = await met(id).catch(() => null); if (p) out.push(p); if (out.length >= 10) break; } }),
    get(`${CMA}/?q=${q}&cc0=1&has_image=1&limit=10`).then((r) => out.push(...r.data.map(cma).filter(Boolean))),
  ]);
  for (const l of lists) if (l.status === 'rejected') console.error(`Not reached: ${l.reason.message}`);
  return out;
}

const args = process.argv.slice(2);
if (args[0] === '--take') {
  const [museum, id] = (args[1] ?? '').split(':'), folder = args[2]; if (!id || !folder) { console.error('Usage: node engine/tools/pictures.mjs --take met:188853 <folder of the video>'); process.exit(1); }
  const p = museum === 'met' ? await met(id) : cma((await get(`${CMA}/${id}`)).data); if (!p) throw new Error('This picture is not free for everybody, or it has no file. Take another one.');
  const reply = await fetch(p.file); if (!reply.ok || !/^image\/jpeg/.test(reply.headers.get('content-type') ?? '')) throw new Error(`The museum did not send a picture (${reply.status})`);
  const to = path.join(folder, 'pictures'), name = `${museum}-${id}.jpg`, list = path.join(to, 'credits.json'); fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(path.join(to, name), Buffer.from(await reply.arrayBuffer()));
  const all = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : {}; all[name] = { ...p, taken: new Date().toISOString().slice(0, 10) }; fs.writeFileSync(list, JSON.stringify(all, null, 2) + '\n');
  console.log(`${path.join(to, name)}\nFor the description of the video: "${p.title}", ${p.by}, ${p.made}. ${p.from}, ${p.licence}. ${p.page}`);
} else if (args[0]) for (const p of await find(args.join(' '))) console.log(`${p.id}  ${p.title}, ${p.made} (${p.by})\n    ${p.page}\n    ${p.file}`);
else console.error('Usage: node engine/tools/pictures.mjs "what you look for"');
