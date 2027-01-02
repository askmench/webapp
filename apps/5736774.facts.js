// @ts-check
// App 5736774 on mench.com: Profile (@Profile). What anybody may read of an entity beside its name and its description: where it is, and the facts said of it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What is said of an entity stands on a link that places it under a field, as the value of that link, and most of it is for that entity itself and whoever may read private values: an address, a setting, what a connection
   brought in. What anybody may read stands under a field of the list @Facts: how many people live in a country, how large it is, when a company began. The page of an entity shows those under its description, in the
   order of that list, and an AI model is told them. What the list says of a field is what its numbers count: km², m.

   Another entity is no value. A fact that names one is a link between the two, an Include from the one it names to the one it is said of, and what it says is the field, by its number: Ottawa, Canada, "@8453202" (@Capital).
   So it is read from both ends: the page of Canada says that its capital is Ottawa, and that of Ottawa of what it is the capital. What a field is called there is the entity that stands both under it and in the list @FromTheOtherEnd: Capital Of.
   A field with none is read from one end alone: two countries both say that they border on each other. What is said of somebody who has an account is theirs, and no fact that anybody reads: it stands on the lists of their page,
   for whoever is told it there (spaces.js). Where a fact names several, each is a link of its own, in the order they were written. Its place under the one it names is
   how well known the one it is said of is, so of the ten thousand companies of a country the best known come first. It puts nobody into a group: who was born in a city reads nothing that is kept to its people (spaces.js).

   What it is called beside its own name is a fact too (@AlsoCalled), each name a link: a search, what is typed after an @ and a name in a text find it by that (called). And so is where it is on other networks
   (@AccountsElsewhere, which holds them in their order): a link from the network to it, whose value is the address. What a member says of their own accounts is said in the same way and is theirs. So the page shows
   those of a company, a team or a city, which everybody knows, and of nobody.

   Where an entity is, is said by a link of the type Locate Entity: Vancouver is in British Columbia, that in Canada, that on Earth. The page shows the last three of those. A home a connection brought in lies in its city by such a link
   too (apps/3900164.places.js), and that is told to those alone who read the connection: whoever asks here for a record of one asks for them.

     fields(q)      the fields of the list, in its order: [{ id, handle, name, holds: the type of its data, and what its numbers count, other: what it is called from the other end }]
     ties(q)        those that a link between two entities can say, by what it says: { by: Map('@8453202' → its field), is(l): SQL, that the link `l` is such a fact }
     above(q, id)   the numbers of what it lies in, the nearest first
     of(q, id)      { where: [{ handle, name, cover }], facts: [{ handle, name, holds, value, more: what else is said there, each by a link of its own, to: [{ handle, name, cover }], at: [{ handle, name, cover, href }], its accounts }], others: [{ id, name, n, to }] }. others: what is said of others and names it, by its field:
                    how many there are, and the best known of them. A fact of its own that names more than a page shows says how many too, with its number (n, id), and the best known of them
     some(q, ids)   the same of many at once, the first facts of each: Map(id → { where, facts })
     told(q, id)    the same as an AI model is told it: [{ field, value }]
     typed(q, …)    a fact as somebody types it on a link, in either way: Canada under @Capital, which says "@Ottawa", or under @Ottawa, which says "@Capital". Each it names, as it is kept: [whom it stands under, what it says,
                    its place there]. null where it names no entity
     kinds(q)       the lists of what everybody knows, those of @Encyclopedia: their numbers
     lists(q, apps) the same with their names, and with the apps of Mench and those it connects to beside them
     rank(q, u)     as SQL, how well known the entity `u` is, the smaller the better: its number on one of those lists, a million divided by how many Wikipedias write of it. Nothing for one that stands on none
     called(q, names, { begins })   what goes by one of these names beside its own, as the field @AlsoCalled says it: New York City is called NYC. [{ id, says, just: it is that very name, of: the number of the field }], the best known first; `begins`: by a name that begins so too, of the first of them */
const mench = require('../interactions'), entities = require('../entities'), spaces = require('../spaces'), { idsOf } = require('../born'), { made } = require('../memory');
const Sx = require('../say');
const { INCLUDE, LOCATE_ENTITY, ACTIVE, HUMANS, EMAIL, PHONE } = require('../ids'), /** @type {Record<number, string>} */ KIND = /** @type {any} */ (require('./4592')).KIND, { UNDER } = require('../listorder');
const N = Number, FAR = 8, CARD = `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover`, MOST = require('../numbers')({ named: 'NamesOfAFact', own: 'NamesOfItsOwnFact', called: 'NamesSuggestedWhileTyping', above: 'PlacesNamedAboveAnEntity' }), CALLED = 'AlsoCalled', ACCOUNTS = 'AccountsElsewhere', SOMEBODY = [ACTIVE, HUMANS, EMAIL, PHONE];      // (who stands under one of these has an account here, or a way to be reached)
const NAMES = "l.value ~ '^@[0-9]+$'";                      // (what a link says is an entity: said of every question for one, as it is of the index that answers them, active_links_said in db/schema.sql)
const card = (/** @type {any} */ u) => ({ handle: u.handle, name: u.name, cover: u.cover });
/* Its place among what everybody knows (rank); what has none comes last. A number below a thousand is only a place in a list that stands by name, as the countries do, and says nothing of how well known one is: of those, which come before
   all others, the one that most stands under is the first
   @param {any} u @returns {number} */
const BY_NAME = 1000, known = u => N(u.known) > BY_NAME ? N(u.known) : u.known ? 1 / (1 + N(u.has)) : Number.MAX_SAFE_INTEGER;

/** @param {Mench.Query} q @returns {Promise<{ id: number, handle: string, name: string, holds: string, other: string }[]>} */
const fields = q => made('the fields anybody may read', async () => {
  const at = await idsOf(q, ['Facts', 'FromTheOtherEnd']), [list, ends] = await Promise.all([at.facts, at.fromtheotherend].map(id => (id ? entities.under(q, N(id)) : []))), ids = list.map(f => f.id);
  const types = new Map((ids.length ? await mench.links(q, { entity_in: Object.keys(KIND).map(N), entity_out: ids, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out', 'l.id') : []).map(l => [N(l.entity_out), KIND[N(l.entity_in)]]));
  const other = new Map((ids.length && ends.length ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: ids, entity_out: ends.map(e => e.id), entity_type: INCLUDE, alone: true }, `l.entity_in AS field, ${CARD}`, 'l.id DESC') : []).map(l => [N(l.field), l.name]));
  return list.map(f => ({ id: f.id, handle: f.handle, name: f.name, holds: [types.get(f.id) || 'text', f.value].filter(Boolean).join(' '), other: other.get(f.id) || '' }));
});
/** @param {Mench.Query} q @returns {Promise<{ by: Map<string, any>, is: (l: string) => string }>} */
async function ties(q) {
  const by = new Map((await fields(q)).map(f => ['@' + f.id, f]));
  return { by, is: l => (by.size ? `(${l}.entity_type = ${INCLUDE} AND coalesce(${l}.value, '') = ANY('{${[...by.keys()].join(',')}}'::text[]))` : 'false') };
}

/* The accounts of an entity on the networks that stand under @AccountsElsewhere, in the order of that list: of what everybody knows, and of no person, whose accounts are their own to show
   @param {Mench.Query} q @param {number} id @returns {Promise<{ at: number, its: { handle: string, name: string, cover: string, href: string }[] }>} */
async function accounts(q, id) {
  const { at, list, people } = await made('the networks somebody may be on', async () => { const is = await idsOf(q, [ACCOUNTS, 'KnownPeople', 'Musicians']), at = N(is[ACCOUNTS.toLowerCase()]) || 0; return { at, list: at ? await entities.under(q, at) : [], people: [...SOMEBODY, N(is.knownpeople), N(is.musicians)].filter(Boolean) }; });
  if (!list.length) return { at, its: [] };
  const every = await kinds(q), [said, stands] = await Promise.all([mench.links(q, { entity_type: INCLUDE, alone: true, entity_out: id, entity_in: list.map(n => n.id), value: { like: 'https://%' } }, 'l.entity_in, l.value', 'l.id'), mench.links(q, { entity_type: INCLUDE, alone: true, entity_out: id, entity_in: [...every, ...people] }, 'l.entity_in')]), of = stands.map(l => N(l.entity_in));
  return { at, its: !of.some(x => every.includes(x)) || of.some(x => people.includes(x)) ? [] : list.flatMap(n => said.filter(l => N(l.entity_in) === n.id).map(l => ({ handle: n.handle, name: n.name, cover: n.cover, href: String(l.value) }))) };
}

/** Those of these who are somebody (spaces.js) @param {Mench.Query} q @param {number[]} ids @returns {Promise<Set<number>>} */
const folk = async (q, ids) => { const { folks } = spaces.held(); return new Set(ids.length && folks.length ? (await mench.links(q, { entity_out: ids, entity_in: folks, entity_type: INCLUDE, alone: true }, 'DISTINCT l.entity_out AS id')).map(l => N(l.id)) : []); };
// what an entity lies in, the nearest first: the nearest is what one link says of it, and the next is what that lies in
const ABOVE = `WITH RECURSIVE up(id, far) AS (SELECT $1::bigint, 0 UNION ALL SELECT x.entity_in, up.far + 1 FROM up JOIN LATERAL (SELECT l.entity_in FROM mench.active_links l WHERE l.entity_out = up.id AND l.entity_type = ${LOCATE_ENTITY} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id LIMIT 1) x ON true WHERE up.far < ${FAR})`;
/** @param {Mench.Query} q @param {number} id @returns {Promise<number[]>} */
const above = async (q, id) => (await q(`${ABOVE} SELECT id FROM up WHERE far > 0 AND id <> $1 ORDER BY far`, [id])).map(r => N(r.id));

/** @param {Mench.Query} q @param {number} id @returns {Promise<{ where: any[], facts: any[], others: any[] }>} */
async function of(q, id) {
  const { by } = await ties(q), list = [...by.values()], names = [...by.keys()], alone = { entity_type: INCLUDE, alone: true }, best = await rank(q, 'u'), theirs = (await folk(q, [id])).size > 0, OTHERS = `${NAMES} AND NOT ${spaces.SOMEBODY('l')}`;
  const [net, said, tied, named, up] = await Promise.all([accounts(q, id),
    list.length && !theirs ? mench.links(q, { ...alone, entity_out: id, entity_in: list.map(f => f.id), value: mench.SOME }, 'l.entity_in, l.value', 'l.id') : [],
    list.length && !theirs ? mench.links(q, { ...alone, with: { u: 'entity_in' }, entity_out: id, value: names }, `l.value, ${CARD}, ${best} AS known, u.stats->>'${INCLUDE}' AS has`, 'l.id') : [],
    list.length ? mench.links(q, { ...alone, entity_in: id, entity_out: mench.SOME, value: names, if: OTHERS, by: 'l.value' }, 'l.value, count(*) AS n') : [],
    theirs ? [] : q(`${ABOVE} SELECT u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM up JOIN mench.active_entities u ON u.id = up.id WHERE up.far > 0 AND up.id <> $1 ORDER BY up.far DESC`, [id])]);
  const others = (await Promise.all(named.map(l => ({ f: by.get(l.value), n: N(l.n) })).filter(x => x.f.other).sort((a, b) => list.indexOf(a.f) - list.indexOf(b.f))
    .map(async x => ({ id: x.f.id, name: x.f.other, n: x.n, to: (await mench.links(q, { ...alone, with: { u: 'entity_out' }, entity_in: id, value: '@' + x.f.id, if: OTHERS }, CARD, UNDER('l'), MOST.named)).map(card) })))).filter(x => x.to.length);
  const facts = list.flatMap(/** @returns {any[]} */ f => { const is = { handle: f.handle, name: f.name, holds: f.holds }; if (f.id === net.at) return net.its.length ? [{ ...is, value: '', at: net.its }] : []; const its = tied.filter(l => l.value === '@' + f.id), many = its.length > MOST.own, cut = many ? { id: f.id, n: its.length } : {}, to = (many ? its.sort((a, b) => known(a) - known(b)) : its).map(card);
    const [value, ...more] = said.filter(l => N(l.entity_in) === f.id).map(l => String(l.value)); return [...(value ? [{ ...is, value, ...(more.length ? { more } : {}) }] : []), ...(to.length ? [{ ...is, value: '', ...cut, to: to.slice(0, MOST.own) }] : [])]; });
  return { where: up.slice(-MOST.above).map(card), facts, others };
}

/* The same of many at once, as much of each as a slide has room for (apps/44172.js): where it is, and the first of its facts in the order of the list. What a fact names stands in the order it was said
   @param {Mench.Query} q @param {number[]} ids @param {{ most?: number, names?: number, but?: number[] }} [how] most: so many facts of each; names: so many of what one fact names, `n` says how many there are; but: fields that are left out
   @returns {Promise<Map<number, { where: any[], facts: any[] }>>} */
async function some(q, ids, { most = 6, names: few = 3, but = [] } = {}) {
  const out = new Map(ids.map(id => [N(id), { where: /** @type {any[]} */ ([]), facts: /** @type {any[]} */ ([]) }])), theirs = await folk(q, ids), rest = ids.filter(id => !theirs.has(N(id))); if (!rest.length) return out;
  const { by } = await ties(q), list = [...by.values()].filter(f => !but.includes(f.id)), alone = { entity_type: INCLUDE, alone: true, entity_out: rest };
  const [said, tied, up] = await Promise.all([
    list.length ? mench.links(q, { ...alone, entity_in: list.map(f => f.id), value: mench.SOME }, 'l.entity_out AS of, l.entity_in, l.value', 'l.id') : [],
    list.length ? mench.links(q, { ...alone, with: { u: 'entity_in' }, value: list.map(f => '@' + f.id) }, `l.entity_out AS of, l.value, ${CARD}`, 'l.id') : [],
    q(`WITH RECURSIVE up(root, id, far) AS (SELECT x, x, 0 FROM unnest($1::bigint[]) x UNION ALL SELECT up.root, x.entity_in, up.far + 1 FROM up JOIN LATERAL (SELECT l.entity_in FROM mench.active_links l WHERE l.entity_out = up.id AND l.entity_type = ${LOCATE_ENTITY} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id LIMIT 1) x ON true WHERE up.far < ${FAR})
      SELECT up.root, ${CARD} FROM up JOIN mench.active_entities u ON u.id = up.id WHERE up.far > 0 AND up.id <> up.root ORDER BY up.root, up.far DESC`, [rest])]);
  const of = (/** @type {any[]} */ rows, /** @type {string} */ k) => { const m = new Map(); for (const r of rows) { const id = N(r[k]); if (!m.has(id)) m.set(id, []); m.get(id).push(r); } return m; }, values = of(said, 'of'), ends = of(tied, 'of'), above = of(up, 'root');
  for (const [id, x] of out) {
    x.where = (above.get(id) || []).slice(-MOST.above).map(card);
    for (const f of list) {
      if (x.facts.length >= most) break; const is = { handle: f.handle, name: f.name, holds: f.holds }, its = (values.get(id) || []).filter((/** @type {any} */ l) => N(l.entity_in) === f.id).map((/** @type {any} */ l) => String(l.value)), to = (ends.get(id) || []).filter((/** @type {any} */ l) => l.value === '@' + f.id);
      if (its.length || to.length) x.facts.push({ ...is, value: its[0] || '', ...(its.length > 1 ? { more: its.slice(1, few) } : {}), ...(to.length ? { to: to.slice(0, few).map(card), ...(to.length > few ? { n: to.length } : {}) } : {}) });
    }
  }
  return out;
}

/** @param {Mench.Query} q @param {number} id */
async function told(q, id) {
  const { where, facts, others } = await of(q, id), [l] = where.length ? await mench.entities(q, { id: LOCATE_ENTITY }, `coalesce(nullif(name, ''), handle) AS name`) : [], names = (/** @type {any[]} */ to) => to.map(u => '@' + u.handle).join(', '), some = (/** @type {any} */ x) => (x.n > x.to.length ? Sx('SayAndMore1e7y', "{} and {} more", names(x.to), x.n - x.to.length) : names(x.to));
  return [...(l ? [{ field: String(l.name), value: names(where) }] : []), ...facts.map(f => ({ field: f.name, value: f.at ? f.at.map((/** @type {any} */ x) => x.href).join(' ') : f.to ? some(f) : [f.value, ...(f.more || [])].map(v => v + (f.holds.includes(' ') ? ' ' + f.holds.slice(f.holds.indexOf(' ') + 1) : '')).join(', ') })),
    ...others.map(o => ({ field: o.name, value: some(o) }))];
}

/** @param {Mench.Query} q @returns {Promise<number[]>} */
const kinds = q => made('the kinds of what everybody knows', async () => { const at = await idsOf(q, ['Encyclopedia']); return at.encyclopedia ? (await mench.links(q, { entity_in: N(at.encyclopedia), entity_type: INCLUDE, alone: true }, 'l.entity_out AS id', UNDER('l'))).map(r => N(r.id)) : []; });
/* The lists somebody can ask of or fill in: those of what everybody knows, the apps of Mench (`apps`, their list), and the apps it connects to, which stand in many groups and are one list here. `ids`: whom something stands under to be in it
   @param {Mench.Query} q @param {number} [apps] @returns {Promise<{ id: number, handle: string, name: string, cover: string, ids: number[] }[]>} */
const lists = (q, apps = 0) => made('the lists of things that say facts ' + apps, async () => {
  const at = await idsOf(q, ['Encyclopedia', 'ConnectorGroups', 'PMSImporter']), [all, groups, own] = await Promise.all([at.encyclopedia ? entities.under(q, N(at.encyclopedia)) : [], at.connectorgroups ? entities.under(q, N(at.connectorgroups)) : [], mench.entities(q, { id: [apps, N(at.pmsimporter) || 0].filter(Boolean) }, CARD)]);
  const one = (/** @type {number} */ id, /** @type {number[]} */ ids) => own.filter(u => N(u.id) === id && ids.length).map(u => ({ id, ...card(u), ids }));
  return [...one(apps, [apps]), ...one(N(at.pmsimporter) || 0, groups.map(g => g.id)), ...all.map(l => ({ id: l.id, handle: l.handle, name: l.name, cover: l.cover, ids: [l.id] }))];
});
/** @param {Mench.Query} q @param {string} u */
async function rank(q, u) {
  const lists = await kinds(q);
  return lists.length ? `(SELECT min(r.num) FROM mench.active_links r WHERE r.entity_out = ${u}.id AND r.entity_in = ANY('{${lists.join(',')}}'::bigint[]) AND r.entity_type = ${INCLUDE} AND r.num > 0 AND r.intent_in IS NULL AND r.intent_out IS NULL)` : 'NULL::bigint';
}
/** @param {Mench.Query} q @param {string[]} names @param {{ begins?: boolean }} [how] @returns {Promise<{ id: number, says: string, just: boolean, of: number }[]>} */
async function called(q, names, { begins = false } = {}) {
  const want = [...new Set(names.map(n => String(n ?? '').replace(/\s+/g, ' ').trim().toLowerCase()).filter(n => n.length > 1))], at = want.length ? N((await idsOf(q, [CALLED]))[CALLED.toLowerCase()]) : 0; if (!at) return [];
  const rows = await mench.links(q, { entity_in: at, entity_out: mench.SOME, entity_type: INCLUDE, alone: true, if: begins ? 'lower(l.value) LIKE :so' : 'lower(l.value) = ANY(:want::text[])', given: { want, so: want[0].replace(/[\\%_]/g, '\\$&') + '%' } },
    'l.entity_out AS id, l.value AS says, lower(l.value) = ANY(:want::text[]) AS just', '3 DESC, l.num, l.id', MOST.called * want.length);
  return rows.map(r => ({ id: N(r.id), says: String(r.says), just: !!r.just, of: at }));
}
/** @param {Mench.Query} q @param {number} upper whom the link places it under @param {any} value what the link says @param {number} lower whom it is said of @returns {Promise<[number, string, number | null][] | null>} */
async function typed(q, upper, value, lower) {
  const names = /^@\w+(\s+@\w+)*$/.test(String(value || '').trim()) ? [...new Set(String(value).toLowerCase().match(/\w+/g))] : [], { by } = names.length ? await ties(q) : { by: new Map() }; if (!by.size) return null;
  const found = await mench.entities(q, { if: '(u.id = ANY(:ids::bigint[]) OR lower(u.handle) = ANY(:names::text[]))', given: { ids: names.filter(n => /^\d{1,18}$/.test(n)), names } }, 'id, handle'), ids = names.map(n => N((found.find(u => String(u.id) === n || u.handle.toLowerCase() === n) || { id: 0 }).id)), field = '@' + upper;
  const all = /** @type {[number, string][]} */ (by.has(field) ? ids.map(id => [id, field]) : ids.length === 1 && by.has('@' + ids[0]) ? [[upper, '@' + ids[0]]] : []); if (!all.length || all.some(([id]) => !id || id === lower)) return null;
  const [known] = await mench.entities(q, { id: lower }, `${await rank(q, 'u')} AS num`); return all.map(([id, says]) => [id, says, known && N(known.num) || null]);
}
module.exports = { fields, some, ties, above, of, told, typed, kinds, lists, rank, called, NAMES, CALLED };
