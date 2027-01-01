// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). What a connection brought in of one kind, deleted because whoever made it asked. What Mench is, in full: https://mench.com/about
'use strict';
/* A PMS holds things its member may not want on Mench at all, such as tasks of its own beside the ones that are given out here. Set to None they are read no more, and what was brought in stays. This is how that goes too.

     which   a kind whose records are intents of their own and no conversation (drops), of a connection its member made, once it reads that kind no more: or what is deleted would be read in again
     asked   with how many there are, because nothing brings them back. That it was asked is said on the connection until none is left (@LeftToDelete, whose number is the kind), so a server that
             restarts goes on with it
     first   what puts them in the lists people have (@ToDo), one link of each and many at a time, of everything that was asked for: whoever had them to do has them no more within minutes, and not once
             the last of them is gone
     how     then they themselves, a few at a time. Nobody else writes on Mench while one change is being written (append_via, db/schema.sql), so each is kept as short as SLICE says, one intent to begin
             with, and after it comes a rest several times as long. Whatever ties them is taken back and they themselves, in one change, so nothing of them opens on the way; then what their words said, in
             every version, is blanked (mench.takedown), as what somebody wrote who is erased (7663199.erase.js)
     by whom every server that runs, and while the site is updated that is more than one: what one of them found may be gone once it comes to it. So nothing is left only where none is found
     ended   where somebody takes back what says so on the connection: what is left then stays
     stays   what somebody else wrote there, and what keeps an intent of theirs closed
     last    the project the connection made for its tasks goes with the last of them, unless somebody put something there */
const mench = require('../interactions'), { idsOf } = require('../born'), spaces = require('../spaces'), M = require('./3900164.pmsmodel');
const { INCLUDE, MENTION, REMOVAL } = require('../ids'), { LIMITS } = require('../limits');
const N = Number, FEW = 40, MANY = 400, SLICE = 150, REST = 4, WORDS = "'[^[:space:]][[:space:]]+[[:alpha:]]'";      // FEW: intents in one change, at most. MANY: links in one, where each goes alone. SLICE: how long one may take, in milliseconds. REST: how many times as long is rested after it. WORDS: a value that says something in words, and is no number, day or key

/** What is left of something is done so many at a time that no change takes longer than SLICE, one to begin with, and with a rest several times as long after each. `one(most)`: does up to so many, and gives how many it found and how long the change took; 0 once
    none is found, which is when nothing is left. `on`: whether it is still asked for. Gives whether it was called off
    @param {(most: number) => Promise<[number, number]>} one @param {{ on?: () => Promise<boolean>, rest: (ms: number) => Promise<any>, few?: number }} how */
async function gently(one, { on = async () => true, rest, few = FEW }) {
  for (let most = 1; ;) {
    if (!(await on())) return true;
    const [found, ms] = await one(most); if (!found) return false;
    const took = Math.max(1, ms); most = Math.max(1, Math.min(few, most * 2, Math.floor(found * SLICE / took))); await rest(Math.max(20, took * REST));
  }
}
/** Whether what a connection brings in of a kind can be deleted by itself @param {string} born */
const drops = born => { const k = /** @type {any} */ (M.KINDS)[born]; return !!k && k.as === 'intent' && !k.thread; };

/** `at`: where the lists of Connectors are on Mench. `kinds`: the entity each kind of record is, by its birth. `makers`: a connection and the earlier ones to its account
    @param {{ q: Mench.Query, write: (work: (run: Mench.Query) => Promise<any>) => Promise<any>, at: () => Promise<any>, kinds: () => Promise<Map<string, any>>, makers: (conn: number) => Promise<{ site: number, all: number[] } | null>, over?: (conn: number) => void, rest?: (ms: number) => Promise<any>, now?: () => number, log?: (line: string) => void }} x */
module.exports = ({ q, write, at, kinds, makers, over = () => {}, rest = ms => new Promise(done => { setTimeout(done, ms).unref(); }), now = Date.now, log = () => {} }) => {
  const list = async () => N((await at()).lefttodelete) || 0;
  /** The intents of a kind these brought in: the lines that name the kind are theirs @param {number} kind @param {number[]} all @param {number} [most] */
  const theirs = async (kind, all, most) => (await mench.links(q, { entity_in: kind, entity_type: MENTION, entity_creator: all, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.intent_in AS id', 'l.intent_in', most)).map(r => N(r.id));

  /** What is being deleted: Map(connection → the kinds, by their births) */
  async function under() {
    const born = new Map([...await kinds()].map(([k, id]) => [N(id), k])), out = /** @type {Map<number, Set<string>>} */ (new Map());
    for (const l of await marks()) { const k = born.get(N(l.num)); if (k) out.set(N(l.conn), (out.get(N(l.conn)) || new Set()).add(k)); }
    return out;
  }
  /** How many there are to delete @param {number} conn @param {string} born */
  async function count(conn, born) { const m = await makers(conn), kind = N((await kinds()).get(born)); return m && kind ? (await theirs(kind, m.all)).length : 0; }
  /** Asked for: said on the connection by whoever made it, and begun @param {number} site @param {number} by @param {number} conn @param {string} born */
  async function ask(site, by, conn, born) {
    await write(async run => mench.facts(run, site, by, [{ type: INCLUDE, entity_in: await list(), entity_out: conn, num: N((await kinds()).get(born)), value: new Date(now()).toISOString() }], { num: true }));
    go().catch(e => log('[pms] what connection ' + conn + ' is to have deleted waits: ' + String(e && e.message).slice(0, 160)));
  }

  /** What says that it was asked for: the links on Mench @returns {Promise<any[]>} */
  const marks = async () => { const left = await list(); return left ? mench.links(q, { entity_in: left, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.id, l.entity_out AS conn, l.entity_creator AS by, l.num', 'l.id') : []; };
  /** What was asked for and can be done: the link that says so, whose it is, and of which kind */
  async function asked() {
    const born = new Map([...await kinds()].map(([k, id]) => [N(id), k])), out = [];
    for (const l of await marks()) { const k = born.get(N(l.num)), m = k && drops(k) ? await makers(N(l.conn)) : null; if (k && m) out.push({ link: N(l.id), conn: N(l.conn), by: N(l.by), kind: N(l.num), k, ...m }); }
    return out;
  }
  /** The next of the links that put them in the lists people have @param {{ k: string, kind: number, all: number[] }} a */
  async function listing({ k, kind, all }) {
    const { task, names = [] } = /** @type {any} */ (M.KINDS)[k], lists = Object.values(await idsOf(q, [...(task ? [M.TASK.todo] : []), ...names])).map(N).filter(Boolean);
    return async (/** @type {number} */ most) => !lists.length ? [] : (await mench.links(q, { entity_in: lists, entity_creator: all, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE,
      if: `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = :kind AND k.entity_type = ${MENTION})`, given: { kind } }, 'l.id', 'l.id DESC', most)).map(l => N(l.id));
  }
  /** A few of them, in one change @param {number} site @param {number} by @param {number[]} some @param {number[]} all */
  const few = (site, by, some, all) => write(async run => {
    const rows = await mench.intents(run, { id: some }, 'id, version');
    const ties = await mench.links(run, { if: '(l.intent_in = ANY(:some::bigint[]) OR l.intent_out = ANY(:some::bigint[])) AND NOT (l.entity_type = ANY(:limits::bigint[]) AND l.intent_out = ANY(:some::bigint[]) AND l.intent_in <> ALL(:some::bigint[]))', given: { some, limits: LIMITS } }, 'l.id');
    await mench.takeBack(run, site, by, ties.map(l => l.id)); await mench.takeBack(run, site, by, rows.map(p => p.version));
    await run(`SELECT count(mench.takedown(x.id, $2, ${REMOVAL})) FROM (SELECT c.id FROM mench.interactions c WHERE c.intent_in = ANY($1::bigint[]) AND c.entity_creator = ANY($3::bigint[]) AND c.value ~ ${WORDS} ORDER BY c.id) x`, [some, by, [...all, by]]);
    return rows.length;
  });
  /** The project a connection made for its tasks, once nothing is in it any more @param {number} site @param {number} by @param {number[]} all */
  async function project(site, by, all) {
    for (const t of [...(await spaces.now()).byId.values()].filter(t => all.includes(N(t.creator)))) await write(async run => {
      const ties = await mench.links(run, { if: '(l.entity_in = :t OR l.entity_out = :t)', given: { t: t.id } }, 'l.id, l.entity_creator AS creator, l.intent_in, l.intent_out'); if (ties.some(l => l.intent_in || l.intent_out || ![...all, by].includes(N(l.creator)))) return;
      const [u] = await mench.entities(run, { id: t.id }, 'version'); if (!u) return;
      await mench.takeBack(run, site, by, ties.map(l => l.id)); await mench.takeBack(run, site, by, u.version);
    });
  }

  let busy = /** @type {Promise<number> | null} */ (null);
  /** Whatever was asked for and is not done, until nothing is left. Gives how many were deleted here */
  const go = () => busy || (busy = (async () => {
    /** So many of what `next` finds, done @param {(most: number) => Promise<number[]>} next @param {(ids: number[]) => Promise<any>} does @returns {(most: number) => Promise<[number, number]>} */
    const each = (next, does) => async most => { const ids = await next(most), began = now(); if (ids.length) await does(ids); return [ids.length, now() - began]; }, said = async () => (await marks()).map(l => N(l.id));
    for (let n = 0; ;) {
      const were = String(await said()), on = async () => String(await said()) === were, all = await asked(); if (!all.length) return n;      // (on: what is asked for is what it was. Whatever is asked for meanwhile leaves the lists first, too)
      let off = false; for (const a of all) off = off || await gently(each(await listing(a), ids => write(async run => mench.takeBack(run, a.site, a.by, (await mench.links(run, { id: ids }, 'l.id')).map(l => l.id)))), { on, rest, few: MANY }); if (off) continue;
      const [a] = all; let of = 0; off = await gently(each(most => theirs(a.kind, a.all, most), async ids => { of += await few(a.site, a.by, ids, a.all); }), { on, rest }); n += of;
      if (off && (await asked()).some(x => x.conn === a.conn && x.kind === a.kind)) continue;
      const some = (await theirs(a.kind, a.all, 1)).length; log('[pms] ' + of + ' ' + a.k + ' that connection ' + a.conn + ' brought in were deleted here, ' + (some ? 'and the rest stays: it was called off' : 'and none is left, as member ' + a.by + ' asked')); if (off) continue;
      if (/** @type {any} */ (M.KINDS)[a.k].task) await project(a.site, a.by, a.all);
      await write(run => mench.takeBack(run, a.site, a.by, a.link)); over(a.conn);
    }
  })().finally(() => { busy = null; }));
  return { ask, count, go, under };
};
Object.assign(module.exports, { drops, gently });
