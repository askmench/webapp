// @ts-check
// https://mench.com/@4341 Interactions
// Writing on Mench what the code needs and Mench does not hold yet (tray.js): entities, and where they stand. And
// taking off it the texts the site says no more (apps/3901966.js).
// What Mench is, in full: https://mench.com/about
'use strict';
const mench = require('./interactions');
const together = require('./together'), oneByOne = require('./onebyone');
const { idsOf, heard, OWNER, WRITTEN } = require('./born');
const { FOLLOW, BLOCK, ENTITY, INCLUDE, REMOVAL, INTENT, FOLLOWS, VIEWS, MENTIONS, IDEAS } = require('./ids');
const N = Number, low = h => String(h).toLowerCase();
const line = text => String(text || '').replace(/\s*\n\s*/g, ' ').trim();        // an entity is read line by line, so no part of it may hold a line break
// The handles of these that were ever written on Mench, whatever became of who held them: none is written again. With
// `again`, one whose entity has left Mench is: a text of the site that is said again
const HELD = again => `SELECT DISTINCT substr(n.line, 2) AS handle FROM ${WRITTEN('$1')}${again ? ' JOIN mench.active_entities u ON u.id = c.entity_in' : ''} WHERE c.entity_type = ${ENTITY} AND c.entity_in IS NOT NULL`;
// The placements of these that were ever made: the last time each was, and whether it stands now. `says`: each thing that was said there by itself
const EVER = (says = '') => `SELECT c.entity_in || ':' || c.entity_out${says} AS k, max(c.id) AS last, bool_or(l.id IS NOT NULL) AS live FROM mench.interactions c LEFT JOIN mench.active_links l ON l.id = c.id WHERE c.entity_type = $1 AND c.entity_in = ANY($2::bigint[]) AND c.entity_out = ANY($3::bigint[]) AND c.intent_in IS NULL AND c.intent_out IS NULL GROUP BY 1`;

/* entities   [{ handle, name, cover, bio, under: [[parent, place, value]], named }]: each written once, as `by` (the site itself where it names nobody), under those.
             `named`: the entity its name comes from (New: Intent), which it follows: a Follow whose value references @NamedAfter (listed.js)
   links     [[parent, child, place, value, by, since]]: each placed once; in the name of the site itself where the fifth is ''. `since`: the number of an interaction. Two that were
             placed before it, and taken apart, are placed again, once: for what comes back to a list it had left. In a list that says several things of one entity (onebyone.js) each of them is placed once
   changes   [{ handle, was, now, to, from }]: words of a name or a description that a change of the code makes untrue, said anew. Only where the entity
             still says them: what somebody changed on Mench since stands, and once it says the new ones there is nothing to do. `was` ending
             in … is those words and all that follows them. `to`: the handle it goes by from then on, where nobody has it, or where another of these gives it up. The old one leads to it. A line
             with that alone gives the new handle to what still goes by the one it was born with, or by `from`
   named     [[the entity a name comes from, the entity]]: two Mench holds, the second named after the first from now on, as `named` of a new one says. Once: what was undone since stays so
   apart     [[parent, child, type]]: two that a change of the code takes apart, where the one stands under the other still, or is tied to it by a link of that type (ids.js).
             Once: a pair that somebody parted, and placed again since, stays. And one that is merged into another by then (`merged`, as tray.js has it) is that other one, whose place nobody meant
   moved     [[parent, child, the place it had, the place it is to have, what the link says]]: one that stands at another place under the other from now on. Only where it stands at the place it had still: whoever moved it since is heard.
             With a fifth, the link says that from now on; the same place twice (null: none) says only that
   dry       nothing is written: the answer says `missing` where something of it would be. Mench holds the rest (apps/3904406.trayout.js)
   A parent or a child is the handle an entity was born with, or an id (one this Mench does not hold is passed over, and said). A handle Mench ever held is not written again, and
   a placement it ever held, even one taken back since, is not made again, so what is changed on Mench stands. Everything
   is looked up before Mench's one writer is locked, and nothing is locked where nothing is missing. */
/** @typedef {{ domain: number, creator?: number, by?: string, entities?: any[], links?: any[], changes?: { handle: string, was?: string, now?: string, to?: string, from?: string }[], named?: any[][], blocked?: any[][], apart?: any[][], moved?: any[][], merged?: any[][], again?: boolean, dry?: boolean, log?: (line: string) => void }} Wanted */
// (words that are added to, the new ones with the old ones in them, are added to where they stand first: one sentence of the privacy policy stood in two of its lines, and what was to follow it once followed it twice)
/** @param {string} text @param {{ was: string, now: string }} c */
const saidOver = (text, c) => { if (!c.was.endsWith('…')) return c.now.includes(c.was) ? text.replace(c.was, () => c.now) : text.split(c.was).join(c.now); const at = text.indexOf(c.was.slice(0, -1)); return at < 0 ? text : text.slice(0, at) + c.now; };
// Whether what a change adds to words stands in a text already, worded a little differently: somebody put it better on Mench since, the change itself was worded anew after it was laid, or a word in it goes by another name today ({a member}
// was a user). Laid once more it would stand there twice, as a line of the privacy policy did. Sentence by sentence, each with four of five words the same; a short one alone is alike by chance, and says nothing
const wordsOf = (/** @type {string} */ t) => new Set(t.toLowerCase().match(/[\p{L}\p{N}']+/gu) || []), sentences = (/** @type {string} */ t) => t.split(/(?<=[.!?:])\s+|\n+/).map(x => x.trim()).filter(Boolean), long = (/** @type {string} */ t) => wordsOf(t).size > 7;
const near = (/** @type {string} */ a, /** @type {string} */ b) => { const x = wordsOf(a), y = wordsOf(b); return a === b || (x.size > 7 && 5 * [...x].filter(w => y.has(w)).length >= 4 * Math.max(x.size, y.size)); };
/** @param {string} text @param {{ was: string, now: string }} c */
const nearly = (text, c) => { const added = sentences(c.now.split(c.was).join('\n')), has = sentences(text); return added.some(long) && added.every(x => has.some(y => near(x, y))); };
// whether words that were added stand already: as they were added, or as a later change of the same words (`after`) has made them since
/** @param {string} text @param {{ was: string, now: string }} c @param {{ was: string, now: string }[]} after */
const stands = (text, c, after) => c.now.includes(c.was) && (after.reduce((all, x) => [...all, saidOver(all[all.length - 1], x)], [c.now]).some(now => text.includes(now)) || nearly(text, c));
/** @param {string} text @param {{ was: string, now: string }} c @param {number} i @param {{ was: string, now: string }[]} all */
const anew = (text, c, i, all) => stands(text, c, all.slice(i + 1)) ? text : saidOver(text, c);
// Words of a description as a reader sees them: whoever they name goes by the name of today, whatever name they were typed with (mench.by_number, db/schema.sql). A description is looked through, and said
// anew, in such words alone: else what was added to one would not be found in it at the next start, and be added again
/** @param {Mench.Query} q @param {any[]} changes */
const asRead = async (q, changes) => { const at = changes.flatMap(c => ['was', 'now'].filter(k => /[@#][A-Za-z0-9]/.test(c[k] || '')).map(k => ({ c, k }))); if (!at.length) return changes;
  const rows = await q(`SELECT mench.by_name(mench.by_number(x.t)) AS t FROM unnest($1::text[]) WITH ORDINALITY AS x(t, i) ORDER BY x.i`, [at.map(x => x.c[x.k])]).catch(() => []), to = new Map(changes.map(c => [c, { ...c }]));
  at.forEach((x, i) => { if (rows[i] && typeof rows[i].t === 'string') to.get(x.c)[x.k] = rows[i].t; }); return [...to.values()]; };
/** @param {any} pool @param {Wanted} wanted */
async function put(pool, { domain, creator, by = OWNER, entities = [], links = [], changes: typed = [], named = [], blocked = [], apart: parts = [], moved = [], merged = [], again = false, dry = false, log = () => {} }) {
  if (!entities.length && !links.length && !typed.length && !named.length && !blocked.length && !parts.length && !moved.length) return { entities: 0, links: 0, changes: 0 };
  const types = newTypes({ entities, links }); if (types.length) throw new Error('a new type of link is not laid from here: ' + types.join(', '));
  const q = async (sql, args) => (await pool.query(sql, args)).rows, changes = await asRead(q, typed), says = v => typeof v === 'string' && v.startsWith('@@') ? (v.match(/@@\w+/g) || []).map(h => h.slice(2)) : [];
  const heldNow = async run => new Set(entities.length ? (await run(HELD(again), [[...new Set(entities.map(u => '@' + low(u.handle)))]])).map(r => r.handle) : []);
  const known = await idsOf(q, [...new Set([by, ...entities.flatMap(u => [u.handle, ...(u.named ? [u.named, 'NamedAfter'] : []), ...(u.under || []).flatMap(x => [x[0], ...says(x[2])])]), ...links.flatMap(x => [x[0], x[1], ...says(x[3])]), ...changes.map(c => c.handle), ...named.flat(), ...(named.length ? ['NamedAfter'] : []), ...[...blocked, ...parts, ...moved, ...merged].flatMap(x => [x[0], x[1]]), ...moved.flatMap(x => says(x[4]))].filter(h => h && typeof h === 'string'))]), ids = new Set((await mench.entities(q, { id: [...entities.flatMap(u => (u.under || []).map(x => x[0])), ...changes.map(c => c.handle), ...[...links, ...named, ...blocked, ...parts, ...moved, ...merged].flatMap(x => [x[0], x[1]])].filter(x => typeof x === 'number') }, 'id')).map(r => N(r.id))), idOf = r => typeof r === 'number' ? (ids.has(r) ? r : 0) : known[low(r)] || 0;
  const gone = new Set(merged.filter(x => idOf(x[0]) && idOf(x[0]) === idOf(x[1])).map(x => low(String(x[0])))), apart = parts.filter(x => !gone.has(low(String(x[0]))) && !gone.has(low(String(x[1]))));      // (whoever was merged into another is found as that one from then on)
  const each = links.length ? await oneByOne.lists(q) : new Set(), everOf = async (run, pairs) => { const out = new Map(); for (const [says, of] of [['', pairs], [` || ' ' || coalesce(c.value, '')`, pairs.filter(x => each.has(x[0]))]]) if (of.length) for (const r of await run(EVER(says), [INCLUDE, [...new Set(of.map(x => x[0]))], [...new Set(of.map(x => x[1]))]])) out.set(r.k, r); return out; };
  const held = (ever, x, k) => { const r = ever.get(k); return !!r && !(x.since && !r.live && N(r.last) <= x.since); };
  const placed = links.map(([p, c, num, value, own, since]) => ({ p, c, num, value, own: own === '', since: N(since) || 0 })), pairs = () => placed.map(x => [idOf(x.p), idOf(x.c)]).filter(x => x[0] && x[1]);
  // the entities whose description still says what is no longer so, each with what it is to say. (What is added to a sentence keeps the
  // sentence: where the new words stand already, the old ones among them are not said anew at every start)
  const untrue = async run => (changes.length ? await mench.entities(run, { id: changes.map(c => idOf(c.handle)).filter(Boolean) }, `id, version, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio`) : [])
    .map(u => { const its = changes.filter(c => idOf(c.handle) === N(u.id)), now = its.find(c => c.to); return { ...u, says: /** @type {{ was: string, now: string }[]} */ (its.filter(c => c.was)).reduce(anew, u.name + '\n' + u.bio), to: now && now.to, only: !!now && !now.was && low(u.handle) === low(now.from || now.handle) }; }).filter(u => u.only || u.says !== u.name + '\n' + u.bio);      // its name and its description, read as one text
  const holding = async run => { const out = []; for (const [p, c, type = INCLUDE] of apart) { const pair = { entity_in: idOf(p), entity_out: idOf(c), alone: true }, now = pair.entity_in && pair.entity_out ? await mench.links(run, { ...pair, entity_type: type }, 'id') : []; if (now.length && !(await mench.interactions(run, { entity_type: REMOVAL, replaces: (await mench.interactions(run, { ...pair, entity_type: type }, 'id')).map(x => N(x.id)) }, 'id', '', 1)).length) out.push(...now.map(x => N(x.id))); } return out; };
  // whom a name comes from, and what a list leaves out: each once, however it was taken back since
  const unsaid = async run => { const out = [], AFTER = idOf('NamedAfter'); for (const [from, u, type, value] of [...(AFTER ? named : []).map(x => [...x.slice(0, 2), FOLLOW, '@' + AFTER]), ...blocked.map(x => [...x.slice(0, 2), BLOCK])]) { const pair = { entity_in: idOf(from), entity_out: idOf(u), entity_type: type, ...(value ? { value } : {}) }; if (pair.entity_in && pair.entity_out && !(await mench.interactions(run, { ...pair, alone: true }, 'id', '', 1)).length) out.push(pair); } return out; };
  const lacks = v => says(v).find(h => !idOf(h)), worded = v => !says(v).length ? v : lacks(v) ? null : v.replace(/@@(\w+)/g, (m, h) => '@' + idOf(h)), keyOf = x => { const p = idOf(x.p); return p + ':' + idOf(x.c) + (each.has(p) ? ' ' + (worded(x.value) ?? '') : ''); };      // '@@Handle': the value names that entity, and says what stands after it. It may name several
  const elsewhere = async run => { const out = []; for (const [p, c, was, num, value] of moved) { const pair = { entity_in: idOf(p), entity_out: idOf(c) }, to = value === undefined ? undefined : worded(value); if (pair.entity_in && pair.entity_out && to !== null) for (const l of await mench.links(run, { ...pair, entity_type: INCLUDE, alone: true, num: was ?? mench.NONE }, 'id, value')) if (to === undefined || (l.value ?? '') !== to) out.push({ type: INCLUDE, ...pair, num, value: to ?? l.value, replaces: N(l.id) }); } return out; };
  const fresh = await heldNow(q), there = await everOf(q, pairs());
  for (const u of entities) if (!again && fresh.has(low(u.handle)) && !idOf(u.handle)) log('@' + u.handle + ' was not written: another entity goes by that handle, or once did. Lay it under one nobody ever had');
  if (!entities.some(u => !fresh.has(low(u.handle))) && !placed.some(x => idOf(x.p) && idOf(x.c) && !held(there, x, keyOf(x))) && !(await untrue(q)).length && !(await unsaid(q)).length && !(await holding(q)).length && !(await elsewhere(q)).length) return { entities: 0, links: 0, changes: 0 };      // the usual start
  if (dry) return { entities: 0, links: 0, changes: 0, missing: true };      // (only asked whether Mench holds all of it: nothing is written)
  const made = { entities: 0, links: 0, changes: 0 };
  await together(pool, async run => {
    await run(`SET LOCAL mench.lays = 'on'`);                 // (what the code lays may say what a type of link does, which nobody else says otherwise while a link of it stands: append_via, db/schema.sql)
    const have = await heldNow(run), author = idOf(by) || creator;
    const place = async (parent, child, num, value, own = false) => { await mench.write(run, domain, own ? creator : author, INCLUDE, { entity_in: parent, entity_out: child, num: num, value: worded(value) }); made.links++; };
    const later = [];                                        // a parent that is itself written further down the list, or an entity the link names that is
    for (const u of entities) {
      if (have.has(low(u.handle))) continue;
      const id = await mench.write(run, domain, author, ENTITY, { value: '@' + u.handle + '\n' + line(u.cover) + '\n' + line(u.name) + (u.bio ? '\n' + String(u.bio).trim() : '') });
      known[low(u.handle)] = N(id); ids.add(N(id)); have.add(low(u.handle)); made.entities++;
      for (const [p, num, value] of u.under || []) if (idOf(p) && !lacks(value)) await place(idOf(p), N(id), num, value); else later.push({ p, c: N(id), num, value, says: u.handle });
      if (u.named && idOf(u.named) && idOf('NamedAfter')) { await mench.write(run, domain, author, FOLLOW, { entity_in: idOf(u.named), entity_out: N(id), value: '@' + idOf('NamedAfter') }); made.links++; }
    }
    const ever = await everOf(run, pairs());
    for (const x of [...later, ...placed]) {
      const p = idOf(x.p), c = idOf(x.c);
      if (!p || !c) log('@' + (x.says || x.c) + ' was not placed under @' + x.p + ': Mench holds no such entity');
      else if (lacks(x.value)) log('@' + (x.says || x.c) + ' was not placed under @' + x.p + ': Mench holds no @' + lacks(x.value) + ', which its link is to name');
      else if (!held(ever, x, keyOf(x))) { await place(p, c, x.num, x.value, x.own); ever.set(keyOf(x), { live: true }); }
    }
    for (const { entity_type, ...l } of await unsaid(run)) { await mench.write(run, domain, author, entity_type, l); made.links++; }
    for (const id of await holding(run)) made.links += await mench.takeBack(run, domain, author, id);
    for (const { type, ...l } of await elsewhere(run)) { await mench.write(run, domain, author, type, l); made.links++; }
    // (one whose new handle another of these gives up waits until that one has its own)
    const old = await untrue(run), asked = old.filter(u => u.to && low(u.to) !== low(u.handle)).map(u => u.to), taken = new Set(asked.length ? [...await mench.entities(run, { named: asked }, 'handle AS h'), ...await mench.intents(run, { named: asked }, 'hashtag AS h')].map(r => low(r.h)) : []), waits = u => !!u.to && low(u.to) !== low(u.handle) && taken.has(low(u.to));
    for (let left = old; left.length;) {
      const u = left.find(x => !waits(x)) || left[0], handle = u.to && !waits(u) ? u.to : u.handle; left = left.filter(x => x !== u); if (u.to && handle !== u.to) log('@' + u.handle + ' keeps its handle: @' + u.to + ' is taken');
      await mench.write(run, domain, author, ENTITY, { entity_in: u.id, value: '@' + handle + '\n' + u.cover + '\n' + u.says.trim(), replaces: u.version }); made.changes++; if (low(handle) !== low(u.handle)) { taken.delete(low(u.handle)); taken.add(low(handle)); }
    }
  });
  for (const u of entities) heard(u.handle);
  return made;
}
/* Two that are one from now on (tray.js, merged): [[who ends, who it is from then on]], handed to `merge` by the handles they go by today. Once: whoever
   was merged away is found no more. One that may not be is said, and the next is done. Gives how many. */
/** @param {Mench.Query} q @param {any[][]} pairs @param {(from: string, into: string) => Promise<any>} merge @param {(line: string) => void} [log] */
async function join(q, pairs, merge, log = () => {}) {
  let n = 0;
  for (const pair of pairs) {
    const of = await idsOf(q, pair.filter(h => typeof h === 'string')), [a, b] = pair.map(h => typeof h === 'number' ? h : N(of[low(h)]) || 0); if (!a || !b || a === b) continue;
    const goes = new Map((await mench.entities(q, { id: [a, b] }, 'id, handle')).map(u => [N(u.id), String(u.handle)]));
    const from = goes.get(a), into = goes.get(b); if (from && into) await merge(from, into).then(() => { n++; }, e => log('@' + from + ' was not merged into @' + into + ': ' + String(e && e.message)));
  }
  return n;
}
/* A new type of link is never laid from the code: the four kinds of link, by the handles they were born with. Whoever made them adds one by hand */
const KINDS = ['follows', 'views', 'mentions', 'ideas'], isKind = h => KINDS.includes(low(String(h))) || [FOLLOWS, VIEWS, MENTIONS, IDEAS].includes(Number(h));
const newTypes = tray => [...(tray.entities || []).flatMap(u => (u.under || []).filter(x => isKind(x[0])).map(() => u.handle)), ...[...(tray.links || []), ...(tray.his || [])].filter(x => isKind(x[0])).map(x => x[1])];

/* What entities the site wrote itself are called, said anew: `texts` is [{ id, name, bio }]. A hundred at a time, so that nobody waits long for
   Mench's one writer. Gives how many. */
/** @param {any} pool @param {{ domain: number, creator: number, by?: string, texts: { id: number, name: string, bio?: string }[] }} which */
async function say(pool, { domain, creator, by = '', texts }) {
  const author = (by && (await idsOf(async (sql, args) => (await pool.query(sql, args)).rows, [by]))[low(by)]) || creator;
  let said = 0;
  for (let i = 0; i < texts.length; i += 100) {
    const some = texts.slice(i, i + 100), to = new Map(some.map(t => [N(t.id), t]));
    said += await together(pool, async run => { let n = 0;
      for (const u of await mench.entities(run, { id: some.map(t => t.id) }, `id, version, handle, coalesce(cover, '') AS cover`, 'id')) { const t = to.get(N(u.id));
        await mench.write(run, domain, author, ENTITY, { entity_in: u.id, value: '@' + u.handle + '\n' + u.cover + '\n' + line(t.name) + (t.bio ? '\n' + t.bio : ''), replaces: u.version }); n++; }
      return n; });
  }
  return said;
}

// A write of the start that meets a database that is away (restarting, being moved to another plan) waits for it and is tried
// again, instead of being left unwritten until the next deploy. It writes only what Mench lacks, so nothing is written twice
const AWAY = ['57P01', '57P02', '57P03', '08000', '08001', '08003', '08006', 'ECONNREFUSED', 'ECONNRESET', 'EPIPE', 'ETIMEDOUT'];
const away = e => !!e && (AWAY.includes(e.code) || /shutting down|starting up|in recovery mode|terminating connection|Connection terminated|connection timeout|ECONNREFUSED|ECONNRESET/i.test(String(e.message || '')));
/** @param {any} pool @param {Wanted} opts */
async function write(pool, opts) {
  for (let n = 1; ; n++) {
    try { return await put(pool, opts); }
    catch (e) { if (!away(e) || n >= 40) throw e; if (n === 1 && opts.log) opts.log('the database is away, so this waits for it and is tried again'); await new Promise(r => setTimeout(r, N(process.env.REGISTRY_WAIT_MS) || 15000)); }
  }
}

/* What the site says no more leaves Mench: each entity whose handle is like `named`, that stands under `root` or under a list `root` holds,
   and is none of `keep`: the texts first, then each list they leave empty. One that anything else is linked to stays; who looked at it (`views`,
   kinds of link) does not count. A hundred at a time, so that nobody waits long for Mench's one writer. Gives how many left. */
/** @param {any} pool @param {{ domain: number, creator: number, named: string, root: number, keep: number[], views?: number[] }} which */
async function leave(pool, { domain, creator, named, root, keep, views = [] }) {
  const ITS = 'l.entity_in = u.id OR l.entity_out = u.id', PLACED = `l.entity_out = u.id AND l.entity_type = ${INCLUDE} AND l.entity_in IN (SELECT id FROM lists)`;
  const FIND = `WITH lists AS (SELECT $1::bigint AS id UNION SELECT entity_out FROM mench.active_links WHERE entity_in = $1 AND entity_type = ${INCLUDE} AND entity_out IS NOT NULL)
    SELECT u.version, ARRAY(SELECT l.id FROM mench.active_links l WHERE ${ITS} ORDER BY l.id) AS links FROM mench.active_entities u WHERE u.handle ~ $4 AND NOT (u.id = ANY($2::bigint[]))
      AND EXISTS (SELECT 1 FROM mench.active_links l WHERE ${PLACED}) AND NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE (${ITS}) AND NOT (${PLACED}) AND NOT (l.entity_type = ANY($3::bigint[]))) ORDER BY u.id LIMIT 100`;
  for (let left = 0; ;) {
    if (!(await pool.query(FIND, [root, keep, views, named])).rows.length) return left;
    const found = await together(pool, async run => {
      const found = (await run(FIND, [root, keep, views, named]));
      await mench.writeAll(run, domain, creator, found.flatMap(u => [...u.links, u.version]).map(id => ({ type: REMOVAL, replaces: id })));
      return found;
    });
    left += found.length;
  }
}
module.exports = { write, away, leave, say, join, newTypes, nearly };
