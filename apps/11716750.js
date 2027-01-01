// App 11716750 on mench.com: Link Map (@LinkMap). Who and what stands around an entity or an intent, and why each does. What Mench is, in full: https://mench.com/about
'use strict';
/* Everything on Mench is an entity, an intent or a link between them, so around anything stand the ends of its links. The page of an entity or an intent lists them, one kind after the other (apps/5736774.js, apps/5736771.js); this
   lays the first of every list around it, each with what its link says, and the links among them. Nothing is read here that those pages would not show the same reader: the lists are theirs, read by them, with who may see what.
   Which lists stand around an entity and which around an intent, and in which order, is Mench's to say: what stands under @ListsOfALinkMap. */
const mench = require('../interactions'), { MENTION, NEXT } = require('../ids');
const N = Number, MOST = require('../numbers')({ places: 'PlacesOnALinkMap', every: 'PlacesOfOneList' });

/** What is laid around it: so many of each list in turn that `most` stand there in all, so that a long list leaves room for a short one. @param {{ rows: any[] }[]} lists @param {number} most */
function shares(lists, most) {
  const take = lists.map(() => 0); let left = most;
  for (let moved = true; left > 0 && moved;) { moved = false; for (let i = 0; i < lists.length && left > 0; i++) if (take[i] < lists[i].rows.length) { take[i]++; left--; moved = true; } }
  return lists.map((l, i) => l.rows.slice(0, take[i]));
}
// what a link says as a reason. What goes on with a comma is the rest of a line that names several, and no reason
const reason = v => { const t = String(v || '').trim(); return /^[,;]/.test(t) ? '' : t; };
/** One line of a list as the map has it: what it is, and why it stands there, which is what its link says, or else what kind of link it is @param {any} r */
const placeOf = r => (r.hashtag && !r.handle
  ? { key: '#' + String(r.hashtag).toLowerCase(), tag: r.hashtag, name: r.title || '', by: r.author ? r.author.handle : undefined, cover: r.author ? r.author.cover || '' : '', why: reason(r.said || r.value), type: kind(r), time: r.time, locked: r.locked || undefined }
  : { key: '@' + String(r.handle).toLowerCase(), handle: r.handle, name: r.name || r.handle, cover: r.cover || '', why: reason(r.value), type: kind(r), time: r.time });
const kind = r => (r.type && r.type.name) || (r.via && r.via.name) || '';

/** @param {any} at what the server hands over: `read`: the page of an entity and that of an intent, `counts` and `inside`: how either is asked for its lists and how long each is, and an intent for itself alone, `listed`: the lists of a map, in their order, `tied`: which of several entities are tied (apps/5736774.js) */
module.exports = ({ q, read, counts, inside, listed, tied }) => {
  /** What stands around `of`, '@Handle' or '#Hashtag', for this reader: { ok, entity or intent, lists: [{ key, name, cover, about, count, places }], ties: [[key, key]] }. `only`: one list alone, which has the whole map then
   *  @param {any} site @param {any} me @param {string} of @param {string} [only] */
  async function around(site, me, of, only = '') {
    const entity = of.startsWith('@'), name = of.replace(/^[@#]/, ''), ask = entity ? read.entity : read.intent, glance = await ask(site, name, me, counts); if (!glance || glance.locked || glance.movedApp) return { ok: true, missing: of };
    if (glance.moved) return { ok: true, moved: (entity ? '@' : '') + glance.moved };
    const order = (await listed()).map(l => N(l.id)), all = glance.tabs.filter(t => order.includes(N(t.id)) && t.count !== 0).sort((a, b) => order.indexOf(N(a.id)) - order.indexOf(N(b.id))), one = only && all.find(t => t.key.toLowerCase() === only.toLowerCase());
    const got = await Promise.all(all.map(async t => { const r = one && t !== one ? null : await ask(site, name, me, t.key, null, null, { alone: true }), l = entity ? r : r && r.list; return { t, rows: l ? [...(l.intents || []), ...(l.rows || [])].filter(x => x.hashtag || x.handle).map(x => placeOf(x)) : [] }; }));
    // what stands in two lists stands once, in the first, and what is in the middle stands around nothing
    const seen = new Set([of.toLowerCase()]); for (const g of got) g.rows = g.rows.filter(r => !seen.has(r.key) && seen.add(r.key));
    const laid = shares(got, one ? MOST.every : MOST.places), places = laid.flat(); await called(places);
    const [u] = entity ? await mench.entities(q, { named: name }, 'handle, name, cover, bio') : [], p = entity ? null : ((await ask(site, name, me, inside)) || {}).card;
    return { ok: true, ...(u ? { entity: { handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.bio || '' } } : p ? { intent: { intent: p.hashtag, title: p.title || '#' + p.hashtag } } : { missing: of }), lists: got.map(({ t }, i) => ({ key: t.key, name: t.name, cover: t.cover, about: t.about, count: t.count, places: laid[i] })), ties: await among(places, me) };
  }
  // the entities a reason names, by the number each has or by its handle, are said as they are called today (named.js)
  async function called(places) {
    const NAMES = /(^|[\s(])@(\w+)/g, all = [...new Set(places.flatMap(p => [...p.why.matchAll(NAMES)].map(m => m[2])))], some = all.length ? places.filter(p => p.why.includes('@')) : []; if (!some.length) return; const ids = all.filter(h => /^\d+$/.test(h));
    const rows = (await Promise.all([ids.length ? mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : [], all.length > ids.length ? mench.entities(q, { named: all.filter(h => !ids.includes(h)) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []])).flat(), names = new Map(rows.flatMap(u => [[String(u.id), u.name], [u.handle.toLowerCase(), u.name]]));
    for (const p of some) p.why = p.why.replace(NAMES, (m, before, h) => before + (names.get(h.toLowerCase()) || '@' + h)).trim();
  }
  // The links among what stands around it: which of the intents reference which of the entities or lead to which intents, as their words show whoever reads them, and which of the entities are tied
  async function among(places, me) {
    const ents = places.filter(p => p.handle), ints = places.filter(p => p.tag && !p.locked), idOf = async (list, read$, by) => new Map((list.length ? await read$(q, { named: list.map(p => p[by]) }, by === 'tag' ? 'id, hashtag AS name' : 'id, handle AS name') : []).map(r => [N(r.id), (by === 'tag' ? '#' : '@') + String(r.name).toLowerCase()]));
    const [e, i] = await Promise.all([idOf(ents, mench.entities, 'handle'), idOf(ints, mench.intents, 'tag')]), out = new Map(), put = (a, b) => { if (a && b && a !== b) out.set([a, b].sort().join(' '), [a, b]); };
    if (i.size && e.size) for (const r of await mench.links(q, { intent_in: [...i.keys()], entity_in: [...e.keys()], entity_type: MENTION }, 'l.intent_in AS a, l.entity_in AS b')) put(i.get(N(r.a)), e.get(N(r.b)));
    if (i.size > 1) for (const r of await mench.links(q, { intent_in: [...i.keys()], intent_out: [...i.keys()], entity_type: NEXT }, 'l.intent_in AS a, l.intent_out AS b')) put(i.get(N(r.a)), i.get(N(r.b)));
    if (e.size > 1) for (const [a, b] of await tied([...e.keys()], me)) put(e.get(N(a)), e.get(N(b)));
    return [...out.values()];
  }
  return { around };
};
module.exports.pure = { shares, placeOf };
