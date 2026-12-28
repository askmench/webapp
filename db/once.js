// @ts-check
// What is done to the ledger once, at a start of the server, and never again: what was written in an older form is written again as it is written today, so that no code has to
// read the older one. What Mench is, in full: https://mench.com/about
//
// Each of these finds by itself whether it is still to be done, so a start that is cut short leaves the rest to the next. A link is written anew by who wrote it, at the moment it was
// written, and names the one it takes the place of. This file, its test and its line in server.js are taken out once mench.com has had them all.
//
//   contacts   an email address and a phone number stand in the one plain form they are looked up in (sitekey.js)
//   proposals  what an AI model proposed names the intent that says it in the words of today, and is found by them (acts.js)
//   tasks      a task from before +@ gave one is given with it to the people it names. One of them named by a limit is named by that instead, and the task stays closed: to its writer
'use strict';
const mench = require('../ledger'), together = require('../together'), { EMAIL, PHONE, INCLUDE, INTENT, INCLUDES_ANY: NAMED, ENTITY_INCLUDE: WORK, GRANT } = require('../ids');
const N = Number;
/** @typedef {{ t: any, site: any, by: any, a?: any, b?: any, c?: any, num?: any, value?: any, voids?: any, at?: any }} Anew */

/** @param {Mench.Query} run @param {Anew[]} rows */
async function write(run, rows) {
  for (let i = 0; i < rows.length; i += 500) await run(`SELECT count(mench.append(x.site, x.by, x.t, p_entity_in => x.a, p_entity_out => x.b, p_intent_in => x.c, p_num => x.num, p_value => x.value, p_voids => x.voids, p_time => x.at)) AS n
    FROM (SELECT * FROM jsonb_to_recordset($1::jsonb) AS r(i int, site bigint, by bigint, t bigint, a bigint, b bigint, c bigint, num bigint, value text, voids bigint, at timestamptz) ORDER BY i) x`, [JSON.stringify(rows.slice(i, i + 500).map((r, k) => ({ ...r, i: k })))]);
}
const LINK = 'l.id, l.creator, l.type, l.entity_in, l.entity_out, l.num, l.value, c.domain, c.time::text AS at', anew = (/** @type {any} */ r) => ({ t: r.type, site: r.domain, by: r.creator, a: r.entity_in, b: r.entity_out, num: r.num, value: r.value, voids: r.id, at: r.at });

/** → { done, odd }: how many were not in the plain form, and how many have none @param {any} pool @param {(field: number, text: string) => string | null} plain */
const contacts = (pool, plain) => together(pool, async run => {
  const rows = (await mench.links(run, { with: { c: 'id' }, entity_in: [EMAIL, PHONE], entity_out: mench.SOME, value: mench.SOME, alone: true }, LINK, 'l.id')).map(r => ({ ...r, is: plain(N(r.entity_in), r.value) || r.value, has: !!plain(N(r.entity_in), r.value) }));
  const turn = new Set(rows.filter(r => r.is !== r.value)), done = turn.size, key = (/** @type {any} */ r) => [r.entity_in + ' ' + r.is, r.entity_in + ':' + r.entity_out];
  // whoever had it first is found by it, and a member is written to at the newest: so the others of the same value, and of the same member, are written again behind them, in the order they had
  for (let had = -1; had !== turn.size;) { had = turn.size; const met = new Set([...turn].flatMap(key)); for (const r of rows) if (key(r).some(k => met.has(k))) turn.add(r); }
  await write(run, rows.filter(r => turn.has(r)).map(r => ({ ...anew(r), value: r.is }))); return { done, odd: rows.filter(r => !r.has).length };
});

const WORDS = /** @type {Record<string, string>} */ ({ user: 'entity', users: 'entities', post: 'intent', posts: 'intents' }), today = (/** @type {any} */ x) => Array.isArray(x) ? x.map(today) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [WORDS[k] || k, today(v)])) : x;
/** → how many said it in older words. All of them are written again, so that they stay in their order @param {any} pool @param {{ list: number, blind: (list: number, text: string) => Promise<string> }} given */
const proposals = (pool, { list, blind }) => !list ? 0 : together(pool, async run => {
  const rows = (await mench.links(run, { with: { c: 'id' }, entity_in: list, type: INCLUDE, entity_out: mench.SOME, value: mench.SOME, alone: true }, LINK, 'l.id')).map(r => { let j = null; try { j = JSON.parse(r.value); } catch (e) { j = null; } return { ...r, j, is: today(j) }; });
  const old = rows.filter(r => JSON.stringify(r.j) !== JSON.stringify(r.is)).length, out = []; if (!old) return 0;
  for (const r of rows) out.push({ ...anew(r), ...(r.is && r.is.intent ? { value: JSON.stringify(r.is), num: await blind(list, 'intent:' + N(r.is.intent)) } : {}) }); await write(run, out); return old;
});

/** → how many tasks were given so. members: the lists a member stands under; PUTS: the types that put somebody on an intent; before: the entity since which a task may be given to nobody
    @param {any} pool @param {{ todo: number, before: number, members: number[], puts: number[], limits: number[] }} given */
const tasks = (pool, { todo, before, members, puts, limits }) => !todo || !before ? 0 : together(pool, async run => {
  const rows = await run(`SELECT p.id, p.version, p.creator, c.value, c.domain, array_agg(l.id || ':' || l.type || ':' || l.entity_in || ':' || coalesce(l.num, 0) ORDER BY l.id) FILTER (WHERE m.id IS NOT NULL) AS named, max(l.num) AS last, bool_or(l.type = ANY($4::bigint[])) AS closed, count(*) FILTER (WHERE l.type = ANY($4::bigint[]) AND m.id IS NULL) AS more
    FROM mench.links t JOIN mench.intents p ON p.id = t.intent_in JOIN mench.chains c ON c.id = p.version JOIN mench.links l ON l.intent_in = p.id AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL
      LEFT JOIN LATERAL (SELECT 1 AS id FROM mench.links f WHERE f.entity_out = l.entity_in AND f.entity_in = ANY($3::bigint[]) AND f.type = ${INCLUDE} AND f.intent_in IS NULL AND f.intent_out IS NULL LIMIT 1) m ON l.type = ANY($5::bigint[])
    WHERE t.entity_in = $1 AND t.entity_out IS NULL AND t.intent_out IS NULL AND p.id < $2 AND EXISTS (SELECT 1 FROM mench.links w WHERE w.entity_out = p.creator AND w.entity_in = ANY($3::bigint[]) AND w.type = ${INCLUDE} AND w.intent_in IS NULL AND w.intent_out IS NULL)      -- (one a connection brought in stays as it came)
    GROUP BY 1, 2, 3, 4, 5 HAVING NOT bool_or(l.type IN (${WORK}, ${GRANT}) AND m.id IS NOT NULL) AND bool_or(m.id IS NOT NULL) ORDER BY p.id`, [todo, before, members, limits, puts]);
  for (const p of rows) {
    const named = p.named.map((/** @type {string} */ s) => s.split(':').map(N)), by = N(p.creator); let words = String(p.value), last = N(p.last), shut = N(p.more) > 0; const links = /** @type {Anew[]} */ ([]);
    for (const id of [...new Set(named.map((/** @type {number[]} */ l) => l[2]))]) {
      const its = named.filter((/** @type {number[]} */ l) => l[2] === id), at = new RegExp('(^|[^A-Za-z0-9_.])([;:]?)@' + id + '(?![0-9A-Za-z_])'), [link, , , num] = its[0];
      if (id === by || !at.test(words)) { words += '\n+@' + id; links.push({ t: WORK, site: p.domain, by, a: id, c: p.id, num: ++last }); if (id === by && its.some((/** @type {number[]} */ l) => limits.includes(l[1]))) shut = true; }
      else { words = words.replace(at, '$1+@' + id); links.push({ t: WORK, site: p.domain, by, a: id, c: p.id, num, voids: link }); if (its.slice(1).some((/** @type {number[]} */ l) => limits.includes(l[1]))) shut = true; }
    }
    if (p.closed && !shut) { words += '\n;@' + by; links.push({ t: NAMED, site: p.domain, by, a: by, c: p.id, num: ++last }); }
    await write(run, [{ t: INTENT, site: p.domain, by, c: p.id, value: words, voids: p.version }, ...links]);
  }
  return rows.length;
});

/** All of them, in order @param {any} pool @param {{ plain: any, proposed: any, given: any, log?: (line: string) => void }} given */
async function once(pool, { plain, proposed, given, log = () => {} }) {
  const out = { contacts: /** @type {any} */ (await contacts(pool, plain)), proposals: await proposals(pool, proposed), tasks: await tasks(pool, given) };
  if (out.contacts.done) log(out.contacts.done + ' email addresses and phone numbers stand in their plain form now' + (out.contacts.odd ? '; ' + out.contacts.odd + ' are neither, and stay as they are' : ''));
  if (out.proposals) log(out.proposals + ' proposals of AI models say in the words of today which intent they are of');
  if (out.tasks) log(out.tasks + ' tasks are given with +@ to the people they named');
  return out;
}
module.exports = Object.assign(once, { contacts, proposals, tasks });
