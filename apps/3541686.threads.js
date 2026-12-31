// App 3541686 on mench.com: Messages (@Messages). The threads some connections brought in, kept: which there are, how far each has come, whom and what each is about, and what is said of it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever hosts for years reads twenty thousand conversations and reviews, and a new message comes in every minute. So the list of them is read whole once, and again every ten minutes behind whoever asks. In between
   it is asked what was written since, and only the threads that names are read again. Nothing changes a thread but an interaction that names it, or one that takes the place of one that did, or takes
   it away: the word of its newest message is looked for as well, since that may be changed or taken away without its thread being named.

   One list serves everybody who reads the same connections, with all that anybody said of each thread (read, starred, snoozed, assigned: 3541686.marks.js). Whose word counts for whom, apps/3541686.js says. */
const mench = require('../interactions'), listOrder = require('../listorder');
const { MENTION, INCLUDES_ANY: ONLY, INCLUDE, SEEN_INTENT, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, WHOLE = 600000, KEPT = 40, FEW = 2000;      // how often all of it is read again, how many lists are kept, and how many new interactions are looked at one by one

module.exports = ({ q, now = () => Date.now(), log = () => {} }) => {
  const held = new Map();
  const ROWS = some => `SELECT l.intent_in AS intent, l.entity_in AS kind,
        (SELECT o.entity_in FROM mench.active_links o WHERE o.intent_in = l.intent_in AND o.entity_type = $3 AND o.entity_in = ANY($4::bigint[]) AND o.entity_out IS NULL AND o.intent_out IS NULL ORDER BY o.id DESC LIMIT 1) AS source,
        ${listOrder.NEWEST('l.intent_in', '$5', a => `${a}.num || ':' || ${a}.intent_in`)} AS act,
        (SELECT f.value FROM mench.active_links f WHERE f.intent_in = l.intent_in AND f.entity_in = $6 AND f.entity_type = $2 AND f.entity_out IS NULL AND f.intent_out IS NULL ORDER BY f.id DESC LIMIT 1) AS began,
        EXISTS (SELECT 1 FROM mench.active_links d WHERE d.intent_in = l.intent_in AND d.entity_in = $7 AND d.entity_type = $2 AND d.entity_out IS NULL AND d.intent_out IS NULL) AS done
      FROM mench.active_links l
      WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_type = $2 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.value IS NOT NULL AND l.entity_creator = ANY($5::bigint[])${some ? ' AND l.intent_in = ANY($9::bigint[])' : ''}
        AND l.intent_in NOT IN (SELECT x.intent_in FROM mench.active_links x WHERE x.entity_in = $8 AND x.entity_type = $2 AND x.intent_in IS NOT NULL AND x.entity_out IS NULL AND x.intent_out IS NULL)`;      // (NOT IN: looked up in memory. Asked of each by itself it is a million comparisons)
  /** The threads of these connections, or those among some intents: Map(its first intent → { intent, kind, source, began, last, tail, done, listing, guest, bookings, ways, said, gone }) */
  async function read(w, some = null) {
    const out = new Map();
    for (const r of await q(ROWS(!!some), [w.kinds, MENTION, ONLY, w.conns, w.trusted, w.at, w.done, w.part, ...(some ? [some] : [])])) {
      const source = N(r.source); if (!source) continue;                              // limited to a connection this member does not read
      if (!r.began) continue;      // one intent for the whole conversation, as it came in before threads. Those left are the ones their app lists no more: each stands at its listing and its booking, and is a thread again once somebody writes in it
      const began = N(String(r.began).split('.')[0]) || 0, [last, tail] = String(r.act || '').split(':').map(N);
      out.set(N(r.intent), { intent: N(r.intent), kind: N(r.kind), source, began, last: Math.max(began, last || 0), tail: last >= began && tail || N(r.intent), done: !!r.done, guest: 0, bookings: [], ways: [], said: [] });
    }
    if (!out.size) return out;
    // what each is about: the listing, the guest and the bookings its first intent names, and where whoever is on the other side writes: a channel it names, or one it stands on that list for
    const ids = [...out.keys()], things = [w.listings, w.guests, w.reservations].map(N), ways = (w.ways || []).map(N);
    const [names, said, by] = await Promise.all([
      q(`SELECT l.intent_in AS intent, l.entity_in AS u, k.entity_in AS thing FROM mench.active_links l LEFT JOIN mench.active_links k ON k.entity_out = l.entity_in AND k.entity_in = ANY($3::bigint[]) AND k.entity_type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL
        WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_type = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.value IS NULL AND (k.id IS NOT NULL OR l.entity_in = ANY($4::bigint[])) ORDER BY l.id`, [ids, MENTION, things.filter(Boolean), ways]),
      w.lists && w.lists.length ? mench.links(q, { intent_in: ids, entity_type: LISTED, entity_out: w.lists, intent_out: mench.NONE }, 'DISTINCT ON (l.intent_in, l.entity_out, l.entity_creator) l.id, l.intent_in AS intent, l.entity_out AS list, l.entity_creator AS creator, l.entity_in AS whom, l.value', 'l.intent_in, l.entity_out, l.entity_creator, l.id DESC') : [],
      w.wayList || w.gone ? mench.links(q, { intent_in: ids, entity_creator: w.trusted, intent_out: mench.NONE, entity_in: mench.SOME, if: '(l.entity_type = :listed AND l.entity_out = :ways) OR (l.entity_type = :mention AND l.entity_out IS NULL AND l.entity_in = :gone)', given: { listed: LISTED, ways: N(w.wayList) || 0, mention: MENTION, gone: N(w.gone) || 0 } }, 'l.intent_in AS intent, l.entity_in AS u, l.entity_out AS list, l.num, l.value', 'l.num DESC NULLS LAST, l.id') : []]);
    for (const l of by) { const r = out.get(N(l.intent)); if (r) { if (l.list) r.ways.push(N(l.u)); else r.gone = String(l.value || '') || '-'; } }
    for (const l of names) { const r = out.get(N(l.intent)), u = N(l.u), thing = N(l.thing); if (!r) continue;
      if (!thing) { if (!r.ways.includes(u)) r.ways.push(u); } else if (thing === things[0]) r.listing = r.listing || u; else if (thing === things[1]) r.guest = r.guest || u; else r.bookings.push(u); }
    for (const l of said) { const r = out.get(N(l.intent)); if (r) r.said.push({ list: N(l.list), by: N(l.creator), whom: N(l.whom), value: String(l.value ?? ''), no: N(l.id) }); }
    return out;
  }
  const newest = async () => N(((await mench.interactions(q, {}, 'max(id) AS id'))[0] || {}).id) || 0;
  /** The intents that what was written after one interaction, and up to another, names, and those of what it takes the place of. That somebody only looked at an intent is left out. null: more is written than is looked at one by one */
  async function since(from, upto) {
    const rows = await mench.interactions(q, { with: { 'c2?': 'replaces' }, id: { over: from }, if: 'c.id <= :upto AND num_nonnulls(c.intent_in, c.intent_out, c2.intent_in, c2.intent_out) > 0 AND NOT (c.entity_type = ANY(:views::bigint[]) AND c.entity_out IS NULL AND c.value IS NULL)', given: { upto, views: [SEEN_INTENT, LISTED] } },
      'ARRAY[c.intent_in, c.intent_out, c2.intent_in, c2.intent_out] AS intents', 'c.id', FEW + 1);
    return rows.length > FEW ? null : new Set(rows.flatMap(r => r.intents.map(N)).filter(Boolean));
  }
  // (up to which interaction it holds is asked before anything is read: what is written meanwhile is looked at the next time)
  async function whole(w, h) { const top = await newest(), rows = await read(w); Object.assign(h, { rows, top, whole: now(), tails: new Map([...rows.values()].map(r => [r.tail, r.intent])) }); }
  async function further(w, h) {
    const top = await newest(); if (top === h.top) return; const some = top > h.top ? await since(h.top, top) : null; if (!some) return whole(w, h);
    // the threads among them, and the one a newest message was of
    for (const i of [...some]) if (h.tails.has(i)) some.add(h.tails.get(i));
    if (some.size) { const rows = await read(w, [...some]); for (const id of some) { const was = h.rows.get(id); if (was) h.tails.delete(was.tail); h.rows.delete(id); } for (const [id, r] of rows) { h.rows.set(id, r); h.tails.set(r.tail, id); } }
    h.top = top;
  }
  /** The threads of some connections: Map(first intent → thread), not to be written on. `w`: { kinds: what counts as a thread, conns: the connections, trusted: who
      may have written it, at, done, part, gone, listings, guests, reservations: the entities that say when it was written, that it is done, that it is a part of another, that its app has it no more, and what a listing, a
      guest and a booking are, lists: the lists on which something is said of one, ways: the channels there are, wayList: the list a thread stands on for another way they write } */
  async function threads(w) {
    const key = JSON.stringify([w.kinds, w.conns, w.trusted, w.at, w.done, w.part, w.gone, w.listings, w.guests, w.reservations, w.lists, w.ways, w.wayList]); let h = held.get(key);
    if (!h) { if (held.size >= KEPT) held.delete(held.keys().next().value); held.set(key, h = { rows: new Map(), tails: new Map(), top: 0, whole: 0, busy: null, again: null }); }
    while (h.busy) await h.busy.catch(() => {});      // each looks for itself, after whoever is looking: what they wrote just now is in it
    h.busy = (h.whole ? further(w, h) : whole(w, h)).finally(() => { h.busy = null; });
    try { await h.busy; } catch (e) { if (!h.whole) held.delete(key); throw e; }
    if (now() - h.whole > WHOLE && !h.again) { const next = { rows: new Map(), tails: new Map(), top: 0, whole: 0, busy: null, again: null };
      h.again = whole(w, next).then(() => { if (held.get(key) === h) held.set(key, next); }, e => log('[messages] the conversations were not read again: ' + String(e && e.message).slice(0, 160))).finally(() => { h.again = null; }); }
    return h.rows;
  }
  return threads;
};
