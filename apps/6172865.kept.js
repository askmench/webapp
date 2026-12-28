// @ts-check
// App 6172865 on mench.com: Background View (@BackgroundView). The loops Mench keeps for itself. What Mench is, in full: https://mench.com/about
'use strict';
/* What the server does by itself stands on the ledger as any loop does: an intent, of the site's own, that references @Loops and the work it is, one of the entities
   under @BackgroundJobs. The keeper of the turns (6172865.js) knows the timers and nothing of the ledger; this reads and writes it for the keeper:

     how often   the number on the line of @Loops, in seconds: a server's work comes round too soon for the times of a member's loop. Change it there and every
                 server follows within a minute. 0: once, at each start of a server
     paused      a link @LoopPaused at the intent, as for any loop
     a run kept  a view @LoopRun at the intent, as for any loop: a failure, the first turn that works again, a run by hand, and what the work asks to be kept

   A work whose intent says no number is not done, and Test Cases says so. */
const mench = require('../ledger'), born = require('../born'), entities = require('../entities'), { MENTION } = require('../ids'), { SECONDS } = require('./3904406');
const N = Number, FRESH = 15000;

/** jobs(): the keeper of the turns. loops(): what a loop is read and written with (3904406.run.js)
    @param {{ q: Mench.Query, home: () => number, made: any, jobs: () => any, loops: () => any, now?: () => number }} x */
module.exports = ({ q, home, made, jobs, loops, now = Date.now }) => {
  const works = () => made('the works of the server', async () => ((await entities.tree(q, 'BackgroundJobs', 1)) || { kids: [] }).kids), app = async () => N(await born.idOf(q, 'Loops')) || 0;
  let held = /** @type {any[] | null} */ (null), heldAt = 0, stopped = /** @type {Map<string, any> | null} */ (null), stoppedAt = 0;
  /** what is remembered of them is asked again: one was paused, or set going again */
  const forget = () => { held = null; stopped = null; };
  /** Each of them, in the order of their works: { key, intent, hashtag, every, work } (`key`: what the keeper knows it by; `every`: milliseconds) */
  async function all() {
    if (held && now() - heldAt < FRESH) return held;
    const keyOf = new Map(jobs().keys().map((/** @type {string} */ k) => [k.toLowerCase(), k])), list = (await works()).filter((/** @type {any} */ w) => keyOf.has(w.born)), at = await app(), by = new Map();
    for (const r of at && list.length ? await mench.links(q, { with: { p: 'intent_in' }, entity_in: [at, ...list.map((/** @type {any} */ w) => w.id)], type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, 'p.creator': home() }, 'l.intent_in, l.entity_in, l.value, p.hashtag', 'l.id') : []) {
      const x = by.get(N(r.intent_in)) || { intent: N(r.intent_in), hashtag: r.hashtag, every: -1, work: null }, said = String(r.value || '').trim(); by.set(x.intent, x);
      if (N(r.entity_in) !== at) x.work = x.work || list.find((/** @type {any} */ w) => w.id === N(r.entity_in)); else if (SECONDS.test(said)) x.every = N(said) * 1000;
    }
    const found = [...by.values()].filter(x => x.work && x.every >= 0);
    held = list.flatMap((/** @type {any} */ w) => found.filter(x => x.work === w).slice(0, 1)).map((/** @type {any} */ x) => ({ ...x, key: keyOf.get(x.work.born) })); heldAt = now(); return held;
  }
  const byKey = async (/** @type {string} */ key) => (await all()).find(x => x.key === key) || null;
  const byTag = async (/** @type {any} */ tag) => { const t = String(tag || '').replace(/^#/, '').toLowerCase(); return (await all()).find(x => x.hashtag.toLowerCase() === t) || null; };
  /** how often each has its turn: key → milliseconds */
  const pace = async () => new Map((await all()).filter(x => x.every > 0).map(x => [x.key, x.every]));
  /** the ones somebody paused: key → { link, by, at } */
  async function paused() {
    if (stopped && now() - stoppedAt < FRESH) return stopped;
    const list = await all(), got = await loops().loopPaused(list.map(x => x.intent)); stopped = new Map(list.filter(x => got.has(x.intent)).map(x => [x.key, got.get(x.intent)])); stoppedAt = now(); return stopped;
  }
  /** a turn kept as a run of its loop, written by who started it: Loops when its time came, else the member who ran it @param {any} j @param {any} e @param {{ id: number } | null} by */
  async function record(j, e, by) {
    const x = await byKey(j.key); if (!x) return;
    await loops().viewOf({ id: home() }, (by && N(by.id)) || await app() || home(), { id: home() }, x, Math.floor(e.at / 60000), { state: e.state === 'failed' ? 'trouble' : e.said ? 'found' : 'none', value: e.said || null });
  }
  /** the runs of one that were kept, the newest first: { at, state, said }. Those kept before a work was a loop stand at the work, by a type of their own, and are read with them @param {string} key @param {number} [limit] @param {number} [days] */
  async function runs(key, limit = 8, days = 3650) {
    const x = await byKey(key), at = await born.idsOf(q, ['LoopRun', 'JobRun']), states = x && await loops().runStates();
    return !x ? [] : (await mench.links(q, { with: { c: 'id' }, type: [at.looprun, at.jobrun].filter(Boolean), if: '(l.intent_out = :intent OR l.entity_in = :work) AND c.time > now() - make_interval(days => :days)', given: { intent: x.intent, work: N(x.work.id), days } }, 'l.id, l.value, l.entity_out, c.time', 'l.id DESC', limit))
      .map(r => ({ at: r.time, ...loops().loopRead(r, states) }));
  }
  /** each of the keeper's works as it stands on this server, with what the ledger says of it, in the ledger's order */
  async function list() {
    const [turns, mine, stop, kinds] = await Promise.all([jobs().list(), all(), paused().catch(() => new Map()), works()]), place = (/** @type {any} */ j) => (kinds.findIndex((/** @type {any} */ y) => y.born === j.key.toLowerCase()) + 1) || kinds.length + 1;
    return turns.sort((/** @type {any} */ a, /** @type {any} */ b) => place(a) - place(b)).map((/** @type {any} */ j) => { const x = mine.find(y => y.key === j.key), w = (x && x.work) || kinds.find((/** @type {any} */ y) => y.born === j.key.toLowerCase()) || { handle: j.key, name: j.key, cover: '' }, p = j.can.pause ? stop.get(j.key) : null;
      return { ...j, every: x ? x.every : j.every, intent: x ? x.intent : 0, hashtag: x ? x.hashtag : '', handle: w.handle, name: w.name, cover: w.cover, state: p ? 'paused' : j.state, paused: p ? { by: p.by, at: p.at } : null }; });
  }
  return { all, byTag, pace, paused, record, runs, list, forget, run: (/** @type {string} */ key, /** @type {any} */ by) => jobs().run(key, by) };
};
