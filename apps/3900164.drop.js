// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). What a connection brought in of one kind, deleted because whoever made it asked. What Mench is, in full: https://mench.com/about
'use strict';
/* A PMS holds things its member may not want on Mench at all, such as tasks of its own beside the ones that are given out here. Set to None they are read no more, and what was brought in stays. This is how that goes too.

     which   a kind whose records are intents of their own and no conversation (drops), of a connection its member made, once it reads that kind no more: or what is deleted would be read in again
     asked   with how many there are, because nothing brings them back. That it was asked is said on the connection until none is left (@LeftToDelete, whose number is the kind), so a server that
             restarts goes on with it
     how     a few at a time. Nobody else writes on Mench while one change is being written (append_via, db/schema.sql), so each is kept as short as SLICE says, one intent to begin with, and after it
             comes a rest several times as long. Whatever ties them is taken back and they themselves, in one change, so nothing of them opens on the way; then what their words said, in every version, is
             blanked (mench.takedown), as what somebody wrote who is erased (7663199.erase.js)
     ended   where somebody takes back what says so on the connection: what is left then stays
     stays   what somebody else wrote there, and what keeps an intent of theirs closed
     last    the project the connection made for its tasks goes with the last of them, unless somebody put something there */
const mench = require('../interactions'), spaces = require('../spaces'), M = require('./3900164.pmsmodel');
const { INCLUDE, MENTION, REMOVAL } = require('../ids'), { LIMITS } = require('../limits');
const N = Number, FEW = 40, SLICE = 150, REST = 4, WORDS = "'[^[:space:]][[:space:]]+[[:alpha:]]'";      // FEW: intents in one change, at most. SLICE: how long one may take, in milliseconds. REST: how many times as long is rested after it. WORDS: a value that says something in words, and is no number, day or key

/** What is left of something is done so many at a time that no change takes longer than SLICE, one to begin with, and with a rest several times as long after each. `one(most)`: does up to so many, and gives how many it did and how long the change took; 0 once
    nothing is left. `on`: whether it is still asked for. Gives how many were done, and whether it was called off
    @param {(most: number) => Promise<[number, number]>} one @param {{ on?: () => Promise<boolean>, rest: (ms: number) => Promise<any>, few?: number }} how */
async function gently(one, { on = async () => true, rest, few = FEW }) {
  for (let n = 0, most = 1; ;) {
    if (!(await on())) return { n, off: true };
    const [did, ms] = await one(most); if (!did) return { n, off: false };
    const took = Math.max(1, ms); n += did; most = Math.max(1, Math.min(few, most * 2, Math.floor(did * SLICE / took))); await rest(Math.max(20, took * REST));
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
    const left = await list(), born = new Map([...await kinds()].map(([k, id]) => [N(id), k])), out = /** @type {Map<number, Set<string>>} */ (new Map());
    for (const l of left ? await mench.links(q, { entity_in: left, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out, l.num') : []) { const k = born.get(N(l.num)); if (k) out.set(N(l.entity_out), (out.get(N(l.entity_out)) || new Set()).add(k)); }
    return out;
  }
  /** How many there are to delete @param {number} conn @param {string} born */
  async function count(conn, born) { const m = await makers(conn), kind = N((await kinds()).get(born)); return m && kind ? (await theirs(kind, m.all)).length : 0; }
  /** Asked for: said on the connection by whoever made it, and begun @param {number} site @param {number} by @param {number} conn @param {string} born */
  async function ask(site, by, conn, born) {
    await write(async run => mench.facts(run, site, by, [{ type: INCLUDE, entity_in: await list(), entity_out: conn, num: N((await kinds()).get(born)), value: new Date(now()).toISOString() }], { num: true }));
    go().catch(e => log('[pms] what connection ' + conn + ' is to have deleted waits: ' + String(e && e.message).slice(0, 160)));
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
  /** Whatever was asked for and is not done, until nothing is left. Gives how many were deleted */
  const go = () => busy || (busy = (async () => {
    const left = await list(), born = new Map([...await kinds()].map(([k, id]) => [N(id), k])); let n = 0;
    for (const l of left ? await mench.links(q, { entity_in: left, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.id, l.entity_out AS conn, l.entity_creator AS by, l.num', 'l.id') : []) {
      const m = await makers(N(l.conn)), kind = N(l.num), k = born.get(kind); if (!m || !k || !drops(k)) continue;
      const { n: of, off } = await gently(async most => { const some = await theirs(kind, m.all, most); if (!some.length) return [0, 0]; const began = now(); return [await few(m.site, N(l.by), some, m.all), now() - began]; },
        { on: async () => (await mench.links(q, { id: N(l.id) }, 'id')).length > 0, rest });
      n += of; if (off) { log('[pms] ' + of + ' ' + k + ' that connection ' + N(l.conn) + ' brought in were deleted, and the rest stays: it was called off'); continue; }
      if (/** @type {any} */ (M.KINDS)[k].task) await project(m.site, N(l.by), m.all);
      await write(run => mench.takeBack(run, m.site, N(l.by), l.id)); over(N(l.conn));
      log('[pms] ' + of + ' ' + k + ' that connection ' + N(l.conn) + ' brought in were deleted, as member ' + N(l.by) + ' asked');
    }
    return n;
  })().finally(() => { busy = null; }));
  return { ask, count, go, under };
};
Object.assign(module.exports, { drops, gently });
