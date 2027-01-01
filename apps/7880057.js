'use strict';
/* The entity behind a name: what an AI model names in an answer or in a ranking, and what it read about (Distill). What Mench is, in full:
   https://mench.com/about

   A name is looked for in one order, and nobody makes a second entity for what has one:
     1  what the intent that asks references itself
     2  an entity that goes by the same letters and digits, whatever their case and spacing: OpenAI is Open AI
     3  the same without its maker: Apple iPhone 16 is iPhone 16, and Pixel 9 Pro XL is not Pixel 9 Pro
     4  what an entity is called beside its own name (@AlsoCalled): NYC is New York City
     5  a handle an entity had before: it was renamed, or another was merged into it. So merging Chatbot Arena into Arena says that they are one
     6  a new one, made under what it is

   What it may be is the list @EntityKinds: a person, a place, a thing, a word. The value of the link that places a kind there says how it is made:
     by hand   only by a member who ticks it. No AI model makes a person, and an answer references none
     own       a name is looked for among these alone. A word offered as a name is not the thing of that name: Canon as a word is no camera maker

   Not found by a name, whoever asks: a photo of a closed intent, a text or a menu of the site (`quiet`), and what a connection brought in. Nor, where
   no person chooses among what is found (settle): a person, a part of the site, a file.

   An entity is open to everyone, so what a limited intent asks about is only looked for, and none is made of it (`make`). */
const mench = require('../interactions');
const { made } = require('../memory'), entities = require('../entities'), facts = require('./5736774.facts'), { mergedInto } = require('./7688806');
const { plain, key, handleFor } = require('./5710276');
const born = require('../born');

const { INCLUDE, ENTITY, ACTIVE, HUMANS, EMAIL, PHONE, INTENT } = require('../ids');
const N = Number;
const LIST = 'EntityKinds', HAND = 'by hand', OWN = 'own';
const PEOPLE = [ACTIVE, HUMANS, EMAIL, PHONE];                      // who stands under one of these is a person: @ActiveMembers, @ActiveHumans, and whoever has an email address or a phone number
const MOST = require('../numbers')({ hour: 'EntitiesFromAIAnHour', names: 'NamesLookedUpAtOnce', name: 'CharactersInANameLookedUp', about: 'CharactersAboutANewEntity' });

// what two names of one thing share. A name written in other letters than a to z is compared as it is written
const same = name => key(name) || String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();
// the ways a name may be written: as it is, and with and without its maker in front
function waysOf({ name, maker = '' }) {
  const n = plain(name, MOST.name), m = plain(maker, MOST.name), out = [n], low = n.toLowerCase();
  if (m && low.startsWith(m.toLowerCase() + ' ')) out.push(n.slice(m.length + 1).trim()); else if (m && same(m) !== same(n)) out.push(m + ' ' + n);
  return [...new Set(out)].filter(x => same(x).length > 1);
}

/* q: a read. quiet(alias, me): in SQL, what a search keeps out. page(alias): in SQL, is it a page inside a website? Such a one is the thing of its name only where the intent references it, or it stands under a kind too. imported(handle): did a connection bring it in? parts(ids): which of these are
   parts of the site. files(ids): which are photos, videos and files. freeHandle(run, name): a handle nobody has */
module.exports = ({ q, quiet = () => '', page = () => 'false', imported = () => false, parts = async () => new Set(), files = async () => new Set(), freeHandle }) => {
  const recent = require('../often')(() => MOST.hour);
  // What an entity may be, as Mench lists it: [{ id, born, handle, name, cover, about, hand, own }]
  const kinds = () => made('the kinds of entity', async () => {
    const top = (await entities.named(q, [LIST]))[LIST.toLowerCase()];
    return top ? (await entities.under(q, top.id)).map(k => ({ id: k.id, born: k.born, handle: k.handle, name: k.name, cover: k.cover, about: k.about, hand: k.value === HAND, own: k.value === OWN })) : [];
  });
  const kindOf = (said, list) => list.find(k => said && same(k.name) === same(said)) || null;      // the one a model said it is, by its name

  /* The entities each name may be of, the likeliest first: [[{ id, handle, name, cover, says, named, person, kind }]], in the order of `names`, each
     { name, maker, handle }. `asked`: the intents whose own references come first (named), found by `handle` too; `me`: who asks */
  async function found(names, { me = null, asked = [], run = q } = {}) {
    const list = names.slice(0, MOST.names).map(x => ({ by: x.handle ? same(x.handle) : '', ways: waysOf(x).map(w => ({ low: w.toLowerCase(), key: same(w) })) })), all = list.flatMap(x => x.ways); if (!all.length) return names.map(() => []);
    const has = await kinds(), args = [[...PEOPLE, ...has.filter(k => k.hand).map(k => k.id)], has.map(k => k.id)];
    const FIELDS = `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, left(split_part(coalesce(u.bio, ''), E'\\n', 1), 160) AS says,
      (SELECT count(*) FROM (SELECT 1 FROM mench.active_links r WHERE r.entity_in = u.id AND r.intent_in IS NOT NULL AND r.entity_out IS NULL LIMIT 99) x)::int AS intents,
      EXISTS (SELECT 1 FROM mench.active_links p WHERE p.entity_out = u.id AND p.entity_in = ANY($1::bigint[]) AND p.intent_in IS NULL AND p.intent_out IS NULL) AS person,
      (SELECT p.entity_in FROM mench.active_links p WHERE p.entity_out = u.id AND p.entity_in = ANY($2::bigint[]) AND p.entity_type = ${INCLUDE} AND p.intent_in IS NULL AND p.intent_out IS NULL ORDER BY p.id LIMIT 1) AS kind, ${page('u')} AS page`;
    const read = async (from, more, named = false) => (await run(`SELECT ${FIELDS} FROM ${from}${quiet('u', me)}`, [...args, ...more])).filter(r => named || (!imported(r.handle) && !(r.page && !r.kind))).map(r => ({ id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, says: r.says, named, person: !!r.person, kind: N(r.kind) || 0, intents: N(r.intents) }));
    const own = asked.length ? await read(`mench.active_entities u WHERE u.id IN (SELECT l.entity_in FROM mench.active_links l WHERE l.intent_in = ANY($3::bigint[]) AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL)`, [asked.map(N)], true) : [], seen = new Set(own.map(u => u.id));
    const met = (await read(`(SELECT DISTINCT e.id FROM unnest($3::text[], $4::text[]) AS n(name, handle) CROSS JOIN LATERAL (SELECT a.id FROM mench.active_entities a WHERE lower(coalesce(a.name, '')) = n.name UNION SELECT b.id FROM mench.active_entities b WHERE lower(b.handle) = n.handle) e LIMIT 600) f
      JOIN mench.active_entities u ON u.id = f.id WHERE true`, [all.map(w => w.low), all.map(w => w.key)])).filter(u => !seen.has(u.id)).sort((a, b) => (b.kind ? 1 : 0) - (a.kind ? 1 : 0) || b.intents - a.intents || a.id - b.id), known = [...own, ...met];
    const out = list.map(x => { const hits = own.filter(u => x.by && same(u.handle) === x.by); for (const w of x.ways) for (const u of known) if (!hits.includes(u) && (same(u.name) === w.key || same(u.handle) === w.key)) hits.push(u); return hits.sort((a, b) => (b.named ? 1 : 0) - (a.named ? 1 : 0)); });
    // what goes by it beside its own name, where nothing is called so: NYC is New York City
    const no = list.filter((x, i) => !out[i].length).flatMap(x => x.ways.map(w => w.low)), by = no.length ? await facts.called(run, no) : [];
    if (by.length) { const them = new Map((await read(`mench.active_entities u WHERE u.id = ANY($3::bigint[])`, [by.map(x => x.id)])).map(u => [u.id, u])); list.forEach((x, i) => { if (!out[i].length) for (const b of by) { const u = x.ways.some(w => w.low === b.says.toLowerCase()) && them.get(b.id); if (u) out[i].push(u); } }); }
    // a name no entity goes by today: the handle of one that was renamed since, or was merged into another
    const lost = [...new Set(list.flatMap((x, i) => (out[i].length ? [] : x.ways.map(w => w.key))))];
    const was = (lost.length ? await mench.interactions(run, { entity_type: [INTENT, ENTITY], entity_in: mench.SOME, entity_out: mench.NONE, if: `lower(left(split_part(c.value, E'\\n', 1), 130)) = ANY(:x::text[]) AND c.entity_type = ${ENTITY}`, given: { x: lost.map(k => '@' + k) } }, `DISTINCT c.entity_in AS id, lower(substr(split_part(c.value, E'\\n', 1), 2)) AS handle`, '', 200) : []).map(r => ({ id: N(r.id), handle: r.handle }));
    if (was.length) {
      const into = await mergedInto(run, was.map(r => r.id)).catch(() => new Map()), now = new Map((await read(`mench.active_entities u WHERE u.id = ANY($3::bigint[])`, [[...new Set(was.map(r => into.get(r.id) || r.id))]])).map(u => [u.id, u]));
      list.forEach((x, i) => { if (!out[i].length) for (const w of x.ways) for (const r of was) { const u = r.handle === w.key && now.get(into.get(r.id) || r.id); if (u && !out[i].includes(u)) out[i].push(u); } });
    }
    return names.map((x, i) => out[i] || []);
  }

  /* The one of them each name is taken to be of where nobody chooses: [the entity, or null, or false], in the order of `names`, each { name, maker,
     handle, kind }. false: it has one, which what an AI model says does not reference: somebody, a part of the site, one of `never`. null: it has none.
       fine     parts of the site that may be referenced all the same: an AI model
       people   somebody may be too: 'named', where the intent references them itself (a ranking), or 'any', where its writer still chooses (a draft)
       hand     a kind that is only made by hand is made too: its member ticked this very name (Snap) */
  async function pick(names, { me = null, asked = [], never = new Set(), fine = async () => new Set(), people = '', hand = false, run = q } = {}) {
    const list = await kinds(), hits = await found(names, { me, asked, run }), ids = [...new Set(hits.flat().map(u => u.id))], [part, file, ok] = await Promise.all([parts(ids), files(ids), fine(ids)]);
    return names.map((x, i) => {
      const kind = kindOf(x.kind, list), of = hits[i].filter(u => !file.has(u.id) && (kind && kind.own ? u.kind === kind.id : !list.some(k => k.own && k.id === u.kind)) && !(people === 'named' && u.person && !u.named));
      const u = of.find(u => !never.has(u.id) && (!part.has(u.id) || ok.has(u.id)) && (!u.person || people)); return u && u === of.find(u => !part.has(u.id) || ok.has(u.id)) ? u : of.length || (kind && kind.hand && !hand) ? false : null; });
  }

  /* Each name as an entity: the one it has, or a new one. `names`: [{ name, maker, handle, kind, is, find }]; `find`: only looked for. Back comes, for
     each, { id, handle, name, made } or null; and `full` on the list where the member had as many made as an hour allows. As pick() has it, and
       by       who writes a new one: the version that named it      make     may one be made at all? (not of a limited intent)
       under    where a new one stands on a Mench that lists no kinds */
  async function settle(run, site, { by, me, names, make = true, under = 0, ...how }) {
    const list = await kinds(), got = await pick(names, { me, ...how, run }), plainly = list.filter(k => !k.hand && !k.own).pop(), out = [], fresh = new Map();
    for (const [i, x] of names.entries()) {
      const kind = kindOf(x.kind, list) || plainly || null, name = plain(x.name, MOST.name), k = (kind && kind.own ? kind.id + ' ' : '') + same(name), had = got[i] || fresh.get(k), place = kind ? kind.id : under;
      if (had) { out.push({ id: had.id, handle: had.handle, name: had.name, made: false }); continue; }
      if (got[i] === false || !make || x.find || !place || same(name).length < 2) { out.push(null); continue; }
      if (!recent(me.id)) { out.push(null); out.full = true; continue; }
      const want = handleFor(name) || (kind ? kind.handle : name), about = plain(x.is, MOST.about); let handle = await freeHandle(run, want);
      if (kind && (born.kept(handle) || (kind.own && handle.toLowerCase() !== want.toLowerCase()))) handle = await freeHandle(run, kind.handle + want);      // (a handle the site keeps for itself is not taken, and a word whose handle is the thing's says that it is a word)
      const add = async (type, value, from = null, to = null) => await mench.write(run, N(site.id), by, type, { entity_in: from, entity_out: to, value });
      const id = await add(ENTITY, '@' + handle + '\n' + (kind ? kind.cover : '') + '\n' + name + (about ? '\n' + about : '')); await add(INCLUDE, null, place, id);
      fresh.set(k, { id, handle, name }); out.push({ id, handle, name, made: true });
    }
    return out;
  }
  /* In SQL, whether an entity was made by an AI model and no person has used it since: an intent of theirs names it. Such a one comes last where a
     person chooses an entity by its first letters. `says`: the values of the line that says who asked, which only an answer has */
  const unused = async (u, says) => { const of = (await kinds()).filter(k => !k.hand).map(k => k.id), list = v => `'{${[...v].map(x => '"' + String(x).replace(/["\\{}']/g, '') + '"').join(',')}}'`;
    return !of.length ? '' : `(EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_out = ${u}.id AND k.entity_in = ANY(${list(of)}::bigint[]) AND k.entity_type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL)
      AND NOT EXISTS (SELECT 1 FROM mench.active_links h WHERE h.entity_out = ${u}.entity_creator AND h.entity_in = ANY(${list(PEOPLE)}::bigint[]) AND h.intent_in IS NULL AND h.intent_out IS NULL)
      AND NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.entity_in = ${u}.id AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL AND NOT EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = r.intent_in AND a.entity_in IS NOT NULL AND a.entity_out IS NULL AND a.value = ANY(${list(says)}::text[]))))`; };
  return { kinds, found, pick, settle, unused };
};
Object.assign(module.exports, { LIST, HAND, OWN, MOST, same, waysOf });
