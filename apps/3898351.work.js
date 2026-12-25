// @ts-check
// App 3898351 on mench.com: Notifications. At Work, a tab of it: what is being done for a member, and what waits for their word.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it. Each line is read from where it is kept, by whoever keeps it:
     waits    what nobody but the member can decide: a change an AI model proposed through a connection (acts.js), an answer that broke off, a question whose
              price waits for a yes (ai.js, workOf), somebody who asks to join a space they run (spaces.js), an agreement that names them and that they have
              not signed (apps/7660434.js), and how many things wait in an app of their own (menucount.js)
     now      answers on their way or at a maker's batch service, loops that run, connections being brought in
     failed   an answer that did not come, a loop whose last run could not do its work
     done     an answer that came, a loop whose last run did something */
const N = Number, WAITS_IN = ['genieai', 'contextserver', 'duplicatecontacts'];
const SHOWS = require('../numbers')({ failed: ['DaysWhatFailedIsShown', 86400000], done: ['HoursWhatIsDoneIsShown', 3600000], most: 'LinesOfWorkAtOnce' });

/** @param {any} at */
module.exports = ({ q, CARD, present, names, ai, acts, spaces, agreements, loops, underWay, counts, log = () => {} }) => {
  /** Everything at work for a member: { waits, now, failed, done }, each a list of lines, what is newest first @param {any} site @param {any} me @param {string} [day] */
  async function of(site, me, day = '') {
    if (!me || !me.id || me.viaKey) return null;
    /** @template T @param {string} what @param {() => Promise<T>} read @returns {Promise<T | null>} */
    const read = (what, read) => read().catch(e => { log('[work] ' + what + ' could not be read: ' + String((e && e.message) || e).slice(0, 160)); return null; });
    const [work, asked, map, signs, runs, inApps] = await Promise.all([read('what AI models do', () => ai.workOf(me, { failed: SHOWS.failed, done: SHOWS.done })), read('what waits at a connection', () => acts.waiting(me)), read('who asks to join', () => spaces.now()),
      read('the agreements', () => agreements.waiting(me)), read('the loops', () => loops(me)), read('what waits in other apps', () => counts(site, me, WAITS_IN.join(','), day))]);
    /** @type {Record<string, any[]>} */ const out = { waits: [...((work || {}).waits || [])], now: [...((work || {}).now || [])], failed: [...((work || {}).failed || [])], done: [...((work || {}).done || [])] };
    for (const [answer, asks] of asked || []) out.waits.push({ kind: 'act', answer, asks, at: Math.max(...asks.map((/** @type {any} */ a) => N(a.at) || 0)) });
    if (map) for (const id of spaces.stand(map, me.id).runs) { const t = map.byId.get(id); for (const who of t.asking) out.waits.push({ kind: 'join', space: { handle: t.handle, name: t.name }, who }); }
    for (const s of signs || []) out.waits.push({ kind: 'sign', intent: s.intent, at: s.at });
    for (const k of WAITS_IN) { const n = N(((inApps || {}).counts || {})[k]); if (n > 0) out.waits.push({ kind: 'app', app: k, n, says: ((inApps || {}).means || {})[k] || '' }); }
    for (const c of underWay(me)) out.now.push({ kind: 'sync', connection: c.handle, at: c.at });
    for (const r of runs || []) { const to = r.state === 'open' ? out.now : r.state === 'trouble' ? out.failed : r.state === 'found' && Date.now() - r.at < SHOWS.done ? out.done : null; if (to) to.push({ kind: 'loop', intent: r.intent, at: r.at, said: String(r.said || '').slice(0, 400) }); }
    // the intents they are about, as this member reads them, and who asks to join
    const all = Object.values(out).flat(), ids = [...new Set(all.flatMap(x => [x.intent, x.answer]).filter(Boolean))];
    const cards = new Map((ids.length ? await present(await q(`SELECT ${CARD} FROM mench.intents p WHERE p.id = ANY($1::bigint[])`, [ids])) : []).map((/** @type {any} */ c) => [N(c.id), { id: N(c.id), hashtag: c.hashtag, title: c.closed ? '' : c.title || '' }]));
    const people = await names([...new Set(all.map(x => x.who).filter(Boolean))]);
    /** @type {Record<string, any[]>} */ const told = {};
    for (const [state, lines] of Object.entries(out)) told[state] = lines.filter(x => (!x.intent || cards.has(x.intent)) && (!x.answer || cards.has(x.answer)) && (!x.who || people.has(x.who))).sort((a, b) => (b.at || Infinity) - (a.at || Infinity) || 0).slice(0, SHOWS.most)
      .map(x => ({ ...x, ...(x.intent ? { intent: cards.get(x.intent) } : {}), ...(x.answer ? { answer: cards.get(x.answer) } : {}), ...(x.who ? { who: (u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }))(people.get(x.who)) } : {}) }));
    return { ok: true, ...told };
  }
  return { of };
};
