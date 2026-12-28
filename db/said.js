// @ts-check
// What a link said by a word typed in the code, said by an entity it names (named.js). What Mench is, in full: https://mench.com/about
//
// Done to a ledger once, at a start of the server: each kind finds by itself what is still said by its word, so a start that is cut short leaves the rest to the next. A link is written
// anew by who wrote it (by the site itself where that entity is gone, such as a model withdrawn since), at the moment it was written, and names the one it takes the place of. Where the same stands on a line of an intent (who asked for an answer), the intent is
// written anew with it, and references the entity as every line does. This file, its test and its line in server.js are taken out once mench.com has had all of it.
'use strict';
const mench = require('../ledger'), together = require('../together'), { INCLUDE, INTENT, MENTION } = require('../ids');
const N = Number, BATCH = 200;                                 // links in one change, so that nobody waits long for the ledger's one writer
const LINK = 'l.id, l.creator, l.type, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value, c.domain, c.time::text AS at';
/** @typedef {{ what: string, if: string, given?: any, now: (value: string, link: any) => string, lines?: boolean }} Kind      what: said in the log. now: what such a value is today; one that names no entity of the ledger is left as it is */

/** @param {Mench.Query} run @param {any[]} rows */
const write = (run, rows) => run(`SELECT count(mench.append(x.site, x.by, x.t, p_entity_in => x.a, p_entity_out => x.b, p_intent_in => x.c, p_intent_out => x.d, p_num => x.num, p_value => x.value, p_voids => x.voids, p_time => x.at)) AS n
  FROM (SELECT * FROM jsonb_to_recordset($1::jsonb) AS r(i int, site bigint, by bigint, t bigint, a bigint, b bigint, c bigint, d bigint, num bigint, value text, voids bigint, at timestamptz) ORDER BY i) x`, [JSON.stringify(rows.map((r, i) => ({ ...r, i })))]);
const anew = (/** @type {any} */ r, /** @type {string} */ value) => ({ t: r.type, site: r.domain, by: r.creator, a: r.entity_in, b: r.entity_out, c: r.intent_in, d: r.intent_out, num: r.num, value, voids: r.id, at: r.at });

/** The line of a text on which a link's value stands, said as it is today; the text as it was where there is none @param {string} words @param {{ entity_in: any, value: any }} link @param {string} now */
function line(words, link, now) {
  const at = new RegExp('(^|\\n)([ \\t]*[^\\sA-Za-z0-9@#]{0,2}@' + N(link.entity_in) + ')[ \\t]+' + String(link.value).replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&') + '(?=[ \\t]*(?:\\n|$))');
  return words.replace(at, (/** @type {string} */ m, /** @type {string} */ before, /** @type {string} */ whom) => before + whom + ' ' + now);
}

/** How many of each kind were said anew. home: the site itself @param {any} pool @param {number} home @param {Kind[]} kinds @param {(line: string) => void} [log] @returns {Promise<Record<string, number>>} */
async function said(pool, home, kinds, log = () => {}) {
  const out = /** @type {Record<string, number>} */ ({});
  for (const k of kinds) {
    let done = 0;
    for (let from = 0; ;) {
      const batch = await together(pool, async run => {
        const rows = await mench.links(run, { with: { c: 'id' }, id: { over: from }, if: k.if, given: k.given || {} }, LINK, 'l.id', BATCH), turn = rows.map(r => ({ r, now: k.now(String(r.value), r) })).filter(x => /^@\d+(?: |,|$)/.test(x.now)), all = /** @type {any[]} */ ([]);
        if (k.lines) {
          const texts = new Map((turn.length ? await mench.intents(run, { with: { c: 'version' }, id: [...new Set(turn.map(x => N(x.r.intent_in)))] }, 'p.id, p.version, c.value, c.creator, c.domain, c.time::text AS at') : []).map(p => [N(p.id), { ...p, words: String(p.value ?? '') }]));
          for (const x of turn) { const p = texts.get(N(x.r.intent_in)); if (p) p.words = line(p.words, x.r, x.now); }
          for (const p of texts.values()) if (p.words !== String(p.value ?? '')) all.push({ t: INTENT, site: p.domain, by: p.creator, c: p.id, value: p.words, voids: p.version, at: p.at });
        }
        for (const x of turn) { all.push(anew(x.r, x.now)); if (k.lines) all.push({ t: MENTION, site: x.r.domain, by: x.r.creator, a: N(x.now.slice(1).split(/[ ,]/)[0]), c: x.r.intent_in, num: x.r.num, at: x.r.at }); }
        const there = new Set((all.length ? await mench.entities(run, { id: [...new Set(all.map(x => N(x.by)))] }, 'id') : []).map(u => N(u.id))); for (const x of all) if (!there.has(N(x.by))) x.by = home;
        if (all.length) await write(run, all); return { n: turn.length, last: rows.length === BATCH ? N(rows[rows.length - 1].id) : 0 };
      });
      done += batch.n; if (!batch.last) break; from = batch.last;
    }
    out[k.what] = done; if (done) log(done + ' ' + k.what + ' say so by an entity now');
  }
  return out;
}

/** What is said by a word on a ledger from before, and by which entity it is said now @param {any} pool @param {Mench.Query} q @param {number} home @param {(line: string) => void} log */
async function turn(pool, q, home, log) {
  const /** @type {any[]} */ [spaces, harness, { SAID }, { SAYS: PAGE }, own, { WHERE }] = [require('../spaces'), require('../harness'), require('../tally'), require('../webpages'), require('../apps/3541686.own'), require('../apps/7704294')], at = await require('../born').idsOf(q, ['FailedAnswer', 'WebPages', 'GenieAI']);
  const id = (/** @type {string} */ h) => N(at[h]) || 0, words = (/** @type {Record<string, string>} */ map) => Object.values(map), NOTED = 'l.entity_in IS NOT NULL AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL'; await spaces.now();
  return said(pool, home, [
    { what: 'people of spaces', if: `l.type = ${INCLUDE} AND l.value = ANY(:words) AND l.entity_in = ANY(:spaces::bigint[]) AND l.intent_in IS NULL AND l.intent_out IS NULL`, given: { words: words(spaces.ROLE.was), spaces: [...spaces.held().byId.keys()] }, now: v => spaces.ROLE[spaces.ROLE.of(v)] },
    { what: 'marks of members on their conversations', if: `l.value LIKE '${own.WAS}%'`, now: v => own.written(own.kept(v)) },
    { what: 'lines that name who asked for an answer, or who paid', lines: true, if: `l.value = ANY(:words) AND ${NOTED}`, given: { words: words(SAID.was) }, now: v => SAID[SAID.of(v)] },
    { what: 'answers that did not come', if: `(l.entity_out = :list OR l.entity_in = :list) AND coalesce(l.value, '') <> '' AND l.value !~ '^@'`, given: { list: id('failedanswer') }, now: v => { const x = harness.stopRead(v); return harness.stopSays(x.model, x.why, x.took); } },
    { what: 'web pages that were looked up for an answer', if: `l.entity_in = :list AND l.type = ${INCLUDE} AND l.value = :word`, given: { list: id('webpages'), word: PAGE.was.looked }, now: () => PAGE.looked },
    { what: 'chats in which Genie was tried', lines: true, if: `l.entity_in = :app AND l.value ~ '^chat:[a-f0-9]{12}$' AND ${NOTED}`, given: { app: id('genieai') }, now: v => WHERE.say('chat', v.slice(5)) }], log);
}
module.exports = Object.assign(said, { line, turn });
