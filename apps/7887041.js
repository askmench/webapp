// @ts-check
// App 7887041 on mench.com: At Work (@AtWork). What is being done for a member, and what waits for their word.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it. Each line is read from where it is kept, by whoever keeps it:
     waits    what nobody but the member can decide: a change an AI model proposed through a connection (apps/5699954.js), the steps and questions an answer left to them (apps/7880038.left.js), which of two holds that cannot both (apps/3904406.holds.js), what they wrote and were to be asked about by now (apps/7723776.until.js), what a loop, an agent or somebody they work with asks them, to be answered with yes or no (apps/7756197.js), what somebody proposes for an intent or an agent of theirs (apps/7775451.offers.js), how many things wait in each app placed under @AppsThatWaitInAtWork, the skills that wait for their yes, and what their people wrote that may be worth keeping as one (apps/7704290.js, apps/7704290.keep.js), an answer that broke off, a question whose
              price waits for a yes (apps/3467924.js, workOf), somebody who asks to join a space they run (spaces.js), an agreement that names them and that they have
              not signed (apps/7660434.js), and a loop that asks first (apps/3904406.lines.js) (apps/7950527.js counts them)
     now      answers on their way or at a maker's batch service, loops that run, connections being brought in
     failed   an answer that did not come, a loop whose last run could not do its work
     done     an answer that came, a loop whose last run did something */
const SLOW = 400, N = Number;
const mench = require('../interactions'), entities = require('../entities'), { made } = require('../memory');
const SHOWS = require('../numbers')({ failed: ['DaysWhatFailedIsShown', 86400000], done: ['HoursWhatIsDoneIsShown', 3600000], most: 'LinesOfWorkAtOnce' });

/** @param {any} at */
module.exports = ({ q, CARD, present, names, ai, acts, spaces, agreements, offers = async () => [], lefts = async () => [], clashes = async () => [], checks = async () => [], questions = async () => [], skills = async () => ({ waits: 0, worth: 0, to: '' }), loops, underWay, counts, waitsIn = null, log = () => {} }) => {
  /** Everything at work for a member: { waits, now, failed, done }, each a list of lines, what is newest first. A line of `waits` that is `soft` only offers something: it stands last, and is not counted
      @param {any} site @param {any} me @param {string} [day] @param {boolean} [counted] it is asked for its number alone */
  // the apps whose number of waiting things is a line here: what stands under @AppsThatWaitInAtWork, each by the handle it was born with
  waitsIn = waitsIn || (() => made('the apps that wait in At Work', async () => (((await entities.tree(q, 'AppsThatWaitInAtWork', 1)) || {}).kids || []).map((/** @type {any} */ k) => k.born.toLowerCase()).filter(Boolean)));
  async function of(site, me, day = '', counted = false) {
    if (!me || !me.id || me.viaKey) return null; const WAITS_IN = await waitsIn().catch(() => []);
    /** @template T @param {string} what @param {() => Promise<T>} read @returns {Promise<T | null>} */
    const began = Date.now(), slow = (/** @type {string} */ what, /** @type {number} */ since) => { const ms = Date.now() - since; if (ms > SLOW) log('[work] ' + what + ' took ' + ms + ' ms'); };      // (what keeps the page waiting is said in the server's log, by what it is and never whose)
    const read = (what, read) => read().finally(() => slow(what, began)).catch(e => { log('[work] ' + what + ' could not be read: ' + String((e && e.message) || e).slice(0, 160)); return null; });
    const [work, asked, map, signs, runs, inApps, asks$, lefts$, clashes$, checks$, questions$, skills$] = await Promise.all([read('what AI models do', () => ai.workOf(me, { failed: SHOWS.failed, done: counted ? 0 : SHOWS.done })), read('what waits at a connection', () => acts.waiting(me)), read('who asks to join', () => spaces.now()),
      read('the agreements', () => agreements.waiting(me)), read('the loops', () => loops(me)), read('what waits in other apps', () => counts(site, me, WAITS_IN.join(','), day)), read('what others propose', () => offers(me)), read('what answers left to them', () => lefts(me)), read('what cannot both hold', () => clashes(me)), read('what is to be checked', () => checks(me)), read('what is asked of them', () => questions(me)), read('the skills', () => skills(me, counted))]);
    /** @type {Record<string, any[]>} */ const out = { waits: [...((work || {}).waits || [])], now: [...((work || {}).now || [])], failed: [...((work || {}).failed || [])], done: [...((work || {}).done || [])] };
    for (const [answer, asks] of asked || []) out.waits.push({ kind: 'act', answer, asks, at: Math.max(...asks.map((/** @type {any} */ a) => N(a.at) || 0)) });
    const ours = new Set((runs || []).map((/** @type {any} */ r) => r.intent)); out.waits.push(...(lefts$ || []), ...(clashes$ || []), ...(checks$ || []), ...(questions$ || []).map((/** @type {any} */ x) => ({ ...x, loop: ours.has(x.intent) || undefined })));
    if (skills$ && skills$.waits) out.waits.push({ kind: 'skills', n: skills$.waits, to: skills$.to }); if (skills$ && skills$.worth) out.waits.push({ kind: 'worth', n: skills$.worth, to: skills$.to, soft: true });
    for (const x of asks$ || []) out.waits.push({ kind: 'offer', offer: x, at: Date.parse(x.time) || 0 });
    if (map) for (const id of spaces.stand(map, me.id).runs) { const t = map.byId.get(id); for (const who of t.asking) out.waits.push({ kind: 'join', space: { handle: t.handle, name: t.name }, who }); }
    for (const s of signs || []) out.waits.push({ kind: 'sign', intent: s.intent, at: s.at });
    for (const k of WAITS_IN) { const n = N(((inApps || {}).counts || {})[k]); if (n > 0) out.waits.push({ kind: 'app', app: k, n, says: ((inApps || {}).means || {})[k] || '' }); }
    for (const c of underWay(me)) out.now.push({ kind: 'sync', connection: c.handle, at: c.at });
    for (const r of runs || []) { const to = r.state === 'waits' ? out.waits : r.state === 'open' ? out.now : r.state === 'trouble' ? (r.fine ? null : out.failed) : ['found', 'part'].includes(r.state) && Date.now() - r.at < SHOWS.done ? out.done : null; if (to) to.push({ kind: 'loop', part: r.state === 'part' || undefined, intent: r.intent, at: r.at, said: String(r.said || '').slice(0, 400) }); }
    // the intents they are about, as this member reads them, and who asks to join
    const all = Object.values(out).flat(), ids = [...new Set(all.flatMap(x => [x.intent, x.answer]).filter(Boolean))];
    const cards = new Map((ids.length ? await present(await mench.intents(q, { id: ids }, CARD), { lean: true }) : []).map((/** @type {any} */ c) => [N(c.id), { id: N(c.id), hashtag: c.hashtag, title: c.closed ? '' : c.title || '' }]));
    slow('all of it, with the titles,', began); const people = await names([...new Set(all.map(x => x.who).filter(Boolean))]);
    /** @type {Record<string, any[]>} */ const told = {};
    for (const [state, lines] of Object.entries(out)) told[state] = lines.filter(x => (!x.intent || cards.has(x.intent)) && (!x.answer || cards.has(x.answer)) && (!x.who || people.has(x.who))).sort((a, b) => N(!!a.soft) - N(!!b.soft) || (b.at || Infinity) - (a.at || Infinity) || 0).slice(0, SHOWS.most)
      .map(x => ({ ...x, ...(x.intent ? { intent: cards.get(x.intent) } : {}), ...(x.answer ? { answer: cards.get(x.answer) } : {}), ...(x.who ? { who: (u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }))(people.get(x.who)) } : {}) }));
    return { ok: true, ...told };
  }
  /** What waits for a member's word at an AI model, for its conversation in Messages (3541686.own.js): [{ id: the intent, by: who wrote the answer (0: the question itself waits), kind: 'act' | 'half' | 'job' | 'price', models, cost }] @param {any} me */
  async function asks(me) {
    if (!me || !me.id || me.viaKey) return [];
    const [work, asked] = await Promise.all([ai.workOf(me, { failed: SHOWS.failed, done: 0 }), acts.waiting(me)]), all = [...work.waits.filter((/** @type {any} */ x) => ['half', 'job', 'price'].includes(x.kind)), ...[...asked].map(([answer]) => ({ kind: 'act', answer }))], ids = [...new Set(all.map(x => N(x.answer)).filter(Boolean))];
    const by = new Map((ids.length ? await mench.intents(q, { id: ids }, 'id, entity_creator AS creator') : []).map(r => [N(r.id), N(r.creator)]));
    return all.map(x => ({ id: N(x.answer || x.intent), by: x.answer ? by.get(N(x.answer)) || 0 : 0, kind: x.kind, ...(x.kind === 'price' ? { models: x.models, cost: x.cost } : {}) })).filter(x => x.id && (x.by || x.kind === 'price'));
  }
  /** How many things wait for a member's word: the number a left menu shows beside At Work @param {any} site @param {any} me @param {string} [day] */
  async function waiting(site, me, day) { const r = /** @type {any} */ (await of(site, me, day, true)); return r ? r.waits.length : null; }
  return { of, asks, waiting };
};
