// App 3541686 on mench.com: Messages (@Messages). The threads some connections brought in, kept: which there are, how far each has come, and which property each is about.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever hosts for years reads twenty thousand conversations and reviews, and a new message comes in every minute. So the list of them is read whole once, and again every ten minutes behind whoever asks. In between
   it is asked what the interactions written since are about, and only the threads among that are read again. Nothing changes a thread but an interaction that names it, or one that takes the place of one that did, or takes
   it away: the word of its newest message is looked for as well, since that may be changed or taken away without its thread being named.

   One list serves everybody who reads the same connections. What is a member's own, or a space's (read, starred, snoozed, assigned), is no part of it: apps/3541686.js puts that beside it. */
const mench = require('../interactions'), listOrder = require('../listorder');
const { MENTION, INCLUDES_ANY: ONLY, INCLUDE, SEEN_INTENT } = require('../ids');
const N = Number, WHOLE = 600000, FEW = 2000, KEPT = 40;      // how often all of it is read again, how many intents are looked at one by one, and how many lists are kept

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
  /** The threads of these connections, or those among some intents: Map(its first intent → { intent, kind, source, began, last, tail, done, listing }) */
  async function read(w, some = null) {
    const out = new Map();
    for (const r of await q(ROWS(!!some), [w.kinds, MENTION, ONLY, w.conns, w.trusted, w.at, w.done, w.part, ...(some ? [some] : [])])) {
      const source = N(r.source); if (!source) continue;                              // limited to a connection this member does not read
      if (!r.began) continue;      // one intent for the whole conversation, as it came in before threads. Those left are the ones their app lists no more: each stands at its listing and its booking, and is a thread again once somebody writes in it
      const began = N(String(r.began).split('.')[0]) || 0, [last, tail] = String(r.act || '').split(':').map(N);
      out.set(N(r.intent), { intent: N(r.intent), kind: N(r.kind), source, began, last: Math.max(began, last || 0), tail: last >= began && tail || N(r.intent), done: !!r.done });
    }
    // the property each is about: the listing its first intent names
    if (out.size) for (const l of await q(`SELECT l.intent_in AS intent, l.entity_in AS u FROM mench.active_links l JOIN mench.active_links k ON k.entity_in = $3 AND k.entity_out = l.entity_in AND k.entity_type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL
        WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_type = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.value IS NULL ORDER BY l.id`, [[...out.keys()], MENTION, w.listings])) { const r = out.get(N(l.intent)); if (r && !r.listing) r.listing = N(l.u); }
    return out;
  }
  const newest = async () => { const [r] = await mench.interactions(q, {}, 'max(id) AS id'); return N(r && r.id) || 0; };
  // the intents the interactions after `from` are about, each by its number; null where they are too many to ask one by one
  async function since(from, upto) {
    const rows = await q(`SELECT DISTINCT x.id FROM mench.interactions c LEFT JOIN mench.interactions v ON v.id = c.replaces CROSS JOIN LATERAL (VALUES (c.intent_in), (c.intent_out), (v.intent_in), (v.intent_out)) x(id)
      WHERE c.id > $1 AND c.id <= $2 AND c.entity_type <> ${SEEN_INTENT} AND x.id IS NOT NULL LIMIT ${FEW + 1}`, [from, upto]);
    return rows.length > FEW ? null : rows.map(r => N(r.id));
  }
  // (the newest interaction is looked up before anything is read: what is written meanwhile is looked at the next time)
  async function whole(w, h) { const top = await newest(), rows = await read(w); Object.assign(h, { rows, top, whole: now() }); }
  async function further(w, h) {
    const top = await newest(); if (top === h.top) return;
    const some = top > h.top ? await since(h.top, top) : null; if (!some) return whole(w, h);
    const about = new Set(some); if (about.size) for (const r of h.rows.values()) if (about.has(r.tail)) about.add(r.intent);
    if (about.size) { const rows = await read(w, [...about]); for (const id of about) h.rows.delete(id); for (const [id, r] of rows) h.rows.set(id, r); }
    h.top = top;
  }
  /** The threads of some connections, each a row of its own to write on. `w`: { kinds: what counts as a thread, conns: the connections, trusted: who may have written it, at, done, part, listings: the entities that say when it was written,
      that it is done, that it is a part of another, and what a listing is } */
  async function threads(w) {
    const key = JSON.stringify([w.kinds, w.conns, w.trusted, w.at, w.done, w.part, w.listings]); let h = held.get(key);
    if (!h) { if (held.size >= KEPT) held.delete(held.keys().next().value); held.set(key, h = { rows: new Map(), top: 0, whole: 0, busy: null, again: null }); }
    while (h.busy) await h.busy.catch(() => {});      // each looks for itself, after whoever is looking: what they wrote just now is in it
    h.busy = (h.whole ? further(w, h) : whole(w, h)).finally(() => { h.busy = null; });
    try { await h.busy; } catch (e) { if (!h.whole) held.delete(key); throw e; }
    if (now() - h.whole > WHOLE && !h.again) { const next = { rows: new Map(), top: 0, whole: 0, busy: null, again: null };
      h.again = whole(w, next).then(() => { if (held.get(key) === h) held.set(key, next); }, e => log('[messages] the conversations were not read again: ' + String(e && e.message).slice(0, 160))).finally(() => { h.again = null; }); }
    return [...h.rows.values()].map(r => ({ ...r }));
  }
  return threads;
};
