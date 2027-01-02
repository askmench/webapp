// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors). Which way each message of a thread went, said by a link.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A message a connection brought in stands on one of three lists, each an entity under @WhatLinksSay (M.WENT): what the other side wrote, what went out to them, and
   what is not for them (a note of the team's, a line of the log). The link is a List Intent of the connection's own: the message in intent_in, the list in entity_out,
   and in entity_in the way the other side wrote by where that is another than their conversation's own (M.WAYS: an email, a text message, WhatsApp). In which
   conversation it stands and when it was sent its reply says already, and neither is said again. So a question to Mench finds what a guest wrote, or what came by
   WhatsApp, with no message opened.

     said(run, X, site, by, spec, msgs)   the import says it of each message it writes (3900164.pmsimport.js, thread): [{ intent, side, way }]. Gives how many links it wrote
     lineOf(body)                         what the first line of a message's words says, for one that was brought in before: { side, via }. Pure
     back({ q, write, ids })              says it of those, some threads at each turn of the server's own work @JobMessagesWays: turn() gives what it did, in words, or
                                          nothing. A thread is found by the link that says when it began, in the order those were written, so what begins later is
                                          looked at as it comes; and once an hour all of them are gone through again, should a message ever have been left without */
const mench = require('../interactions'), M = require('./3900164.pmsmodel'), { called } = require('../entities');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { MENTION, REPLY, LISTED_INTENT: LISTED } = require('../ids'), { WHEN } = require('../listorder');
const N = Number, low = (/** @type {any} */ h) => String(h || '').toLowerCase(), squeezed = (/** @type {any} */ v) => low(v).replace(/[^a-z0-9]/g, '');
const MOST = require('../numbers')({ links: 'MessagesSaidWhichWayAtATurn' });
const LOOK = 2000, LONG = 1500, AGAIN = 3600000, NAMES = 600000;      // the threads one question looks at; how many milliseconds a turn goes on looking where none lacks it; after how long all are gone through again; and for how long what a way was ever called is kept
const SIGNS = { '\u2190': 'in', '\u2192': 'out', '\u2022': 'note' };

/** the three lists, by the side each is of, as the import holds them (`X`: entities by the handle they were born with, in small letters) @param {Record<string, number>} X */
const listsOf = X => Object.fromEntries(Object.entries(M.WENT).map(([side, h]) => [side, N(X[low(h)]) || 0]));
/** The link that says it of one message, or null where Mench does not hold its list yet. `spec`: the kind of its thread, whose own way is not said again
    @param {Record<string, number>} X @param {any} spec @param {{ intent: number, side: string, way?: string }} m */
const linkOf = (X, spec, m) => {
  const list = N(X[low(M.WENT[m.side])]) || 0, way = m.side === 'in' && m.way && m.way !== (spec && spec.way) ? N(X[low(M.WAYS[m.way])]) || 0 : 0;
  return list && N(m.intent) ? { type: LISTED, entity_out: list, intent_in: N(m.intent), ...(way ? { entity_in: way } : {}) } : null;
};
/** @param {Mench.Query} run @param {Record<string, number>} X @param {number} site @param {number} by @param {any} spec @param {{ intent: number, side: string, way?: string }[]} msgs @returns {Promise<number>} */
async function said(run, X, site, by, spec, msgs) {
  const rows = msgs.map(m => linkOf(X, spec, m)).filter(Boolean);
  if (rows.length) await mench.writeAll(run, site, by, /** @type {any} */ (rows));
  return rows.length;
}
/** What the line in brackets that opens a message's words says: which way it went ('' where it says none), and how it came, as its service called that. Pure @param {any} body */
const lineOf = body => {
  const t = String(body || '').replace(/\u2060/g, ''), cut = t.indexOf('\n\n'), m = cut < 0 ? null : /^\[([^\]\n]*)\]/.exec(t.slice(cut + 2)), line = m ? m[1].trim() : '', side = SIGNS[line[0]] || '';
  const parts = (side ? line.slice(1) : line).split(' · ').map(x => x.trim()).filter(Boolean), timed = parts.length && /^\d{4}-\d\d-\d\d/.test(parts[0]);
  return { side, via: parts.slice(timed ? 2 : 1).join(' · ') };
};

/** @param {{ q: Mench.Query, write: (work: (run: Mench.Query) => Promise<any>) => Promise<any>, ids: () => Promise<any>, now?: () => number, log?: (line: string) => void }} at */
function back({ q, write, ids, now = () => Date.now(), log = () => {} }) {
  let after = 0, ended = 0, /** @type {{ at: number, by: Map<string, string> } | null} */ names = null, /** @type {{ at: number, ids: number[] } | null} */ conns = null;      // after: up to which thread, by the link that says when it began, every message says it. ended: when the last one was reached
  // the connections that brought threads in: whoever said of a first message when it was sent. Asked once in a while, and never within the question for the messages: there it is gone through for each of them
  const connsOf = async (/** @type {number} */ fAt) => {
    if (conns && now() - conns.at < NAMES) return conns.ids;
    conns = { at: now(), ids: (await mench.links(q, { entity_in: fAt, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE }, 'DISTINCT l.entity_creator AS id')).map((/** @type {any} */ r) => N(r.id)) }; return conns.ids;
  };
  // a way by every name it was ever called, and by its own key: how a message brought in before says it came
  const waysBy = async (/** @type {Record<string, number>} */ X) => {
    if (names && now() - names.at < NAMES) return names.by;
    const of = Object.entries(M.WAYS).map(([key, h]) => [key, N(X[low(h)]) || 0]).filter(x => x[1]), was = await called(q, of.map(x => N(x[1]))), by = new Map();
    for (const [key, id] of of) for (const name of [key, ...(was.get(N(id)) || [])]) if (squeezed(name) && !by.has(squeezed(name))) by.set(squeezed(name), String(key));
    names = { at: now(), by }; return by;
  };
  async function turn() {
    const at = await ids(), X = at.extra || {}, L = listsOf(X), fAt = N(at.field.get('MessageAt')) || 0, lists = Object.values(L);
    if (!fAt || lists.some(id => !id)) return '';                            // Mench does not hold the lists yet
    if (ended && now() - ended > AGAIN) { after = 0; ended = 0; }
    const began = now(), kinds = new Map(Object.keys(M.KINDS).filter(k => M.KINDS[k].way).map(k => [N(at.kind.get(k)) || 0, M.KINDS[k].way]));
    let wrote = 0, none = 0;
    while (!wrote && now() - began < LONG) {
      const heads = await mench.links(q, { entity_in: fAt, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME, id: { over: after } }, 'l.id, l.intent_in AS head, l.entity_creator AS conn', 'l.id', LOOK);
      if (!heads.length) { if (!ended) ended = now(); break; }
      const of = new Map(heads.map((/** @type {any} */ h) => [N(h.head), { at: N(h.id), conn: N(h.conn), lack: /** @type {{ id: number, by: number }[]} */ ([]) }])), theirs = [...of.keys()];
      // Those of their messages that no link says it of, and nothing of the others: where all of them say it, which is nearly always, the database answers with no line at all.
      // A first message by what stands on the lists; every later one answers it, in its connection's name, with the second it was sent
      const told = new Set((await mench.links(q, { intent_in: theirs, entity_type: LISTED, entity_out: lists }, 'l.intent_in AS id')).map((/** @type {any} */ r) => N(r.id)));
      for (const [head, t] of of) if (!told.has(head)) t.lack.push({ id: head, by: t.conn });
      for (const r of await mench.links(q, { intent_out: theirs, entity_type: REPLY, entity_creator: [...new Set([...await connsOf(fAt), ...heads.map((/** @type {any} */ h) => N(h.conn))])],
        if: `${WHEN('l')} AND NOT EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = l.intent_in AND w.entity_type = ${LISTED} AND w.entity_out = ANY(:lists::bigint[]))`, given: { lists } }, 'l.intent_out AS head, l.intent_in AS id, l.entity_creator AS conn')) of.get(N(r.head)).lack.push({ id: N(r.id), by: N(r.conn) });
      // whole threads, in their order, until a turn has enough to write
      const due = []; let count = 0;
      for (const [head, t] of of) { if (count && count + t.lack.length > MOST.links) break; after = t.at; if (t.lack.length) { due.push({ head, t, lack: t.lack }); count += t.lack.length; } }
      if (!due.length) continue;
      // the site each of these threads stands on: that of the link that says when it began
      const sites = new Map((await mench.interactions(q, { id: due.map(d => d.t.at) }, 'c.id, c.entity_domain AS site')).map((/** @type {any} */ r) => [N(r.id), N(r.site)]));
      const ownWay = new Map((kinds.size ? await mench.links(q, { intent_in: due.map(d => d.head), entity_type: MENTION, entity_in: [...kinds.keys()].filter(Boolean), entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in') : []).map((/** @type {any} */ r) => [N(r.intent_in), kinds.get(N(r.entity_in))]));
      const bodies = new Map((await mench.intents(q, { id: due.flatMap(d => d.lack.map(m => m.id)) }, 'id, body')).map((/** @type {any} */ p) => [N(p.id), String(p.body || '')])), by = await waysBy(X), groups = new Map();
      for (const d of due) for (const m of d.lack) {
        const x = lineOf(bodies.get(m.id)); if (!x.side) { none++; continue; }                                  // its line says no way: it is read as before, and nothing is made up of it
        const row = linkOf(X, { way: ownWay.get(d.head) || '' }, { intent: m.id, side: x.side, way: by.get(squeezed(x.via)) || '' }), site = sites.get(d.t.at) || 0, key = site + ':' + m.by;
        if (row && site) (groups.get(key) || groups.set(key, { site, by: m.by, rows: [] }).get(key)).rows.push(row);
      }
      for (const g of groups.values()) { await write(run => mench.writeAll(run, g.site, g.by, g.rows)); wrote += g.rows.length; }
    }
    if (none) log('[pms] ' + none + (none === 1 ? ' message says' : ' messages say') + ' in no first line which way they went: they are read as before');
    return wrote ? Sx('SaySaidOfMessagesByALinkWhichWayTheyWent1az0', "Said of {} {messages} by {a link} which way they went", wrote) : '';
  }
  return { turn, where: () => ({ after, ended }) };
}

module.exports = { said, linkOf, lineOf, listsOf, back };
