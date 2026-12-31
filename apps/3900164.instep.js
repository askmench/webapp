// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). The look and the proof: how every change in a connected app is here within a minute, and
// how that is proven once a day. What Mench is, in full: https://mench.com/about
'use strict';
/* What changes at an app comes here in three ways, each making up for the one before it:

     the call    the app says that something changed (hook, 3900164.js), and it is read within seconds
     the look    once a minute an app that can say what changed since a moment (its adapter's `looks`) is asked it, in a few small requests. What no call told of is
                 read then, each record on its own, in the line the calls are read in: what a lost call was about is here a minute later, not at the next whole reading
     the proof   once a day every record of such a kind is read whole and compared with what Mench holds. What differs is put right, and how many did is kept on
                 the connection, by the kind (@PMSProofs): each is one that both had missed

   An app that gives no times for a kind has it read whole on the clock (sync, 3900164.js), as one with no looks has; so has one that could not be looked at for
   a while. A proof waits until the server has run for some time: every push restarts it, and a reading cut short begins again. */
const mench = require('../interactions');
const { INCLUDE } = require('../ids');
const { PmsError } = /** @type {any} */ (require('./43017'));
const LOOKS = require('../numbers')({ every: ['SecondsBetweenLooksForChanges', 1000], back: ['MinutesALookGoesBack', 60000], many: 'ChangesReadInOneLook', unseen: ['MinutesWithoutALook', 60000],
  proof: ['HoursBetweenProofs', 3600000], calm: ['MinutesBeforeAProof', 60000] });
const N = Number, WEEK = 7 * 86400000, LOOK = 'a look at what changed';

/** `write`: a change of Mench in one go, `add`: one interaction of it. `engine`: the import. `kinds(at, conn)`: what a connection reads. `client(conn, me, at)`: its app, ready to be
    asked. `read(connId, born, id, hint, event, more)`: one record read on its own, in the line the calls are read in; `soon(connId, item, wait)`: the same after a wait; `waits(connId,
    born, id)`: is it in that line. `ours(e)`: words meant for a member. `fared(conn, e)`: told how an asking went, `e` what went wrong. `faster`: 1 but in a check, where an hour passes in seconds
    @param {{ q: Mench.Query, fared?: (conn: any, e: any) => void, write: (f: (run: Mench.Query) => Promise<any>) => Promise<any>, add: (...a: any[]) => Promise<any>, engine: any, kinds: (at: any, conn: any) => Promise<any[]>, client: (conn: any, me: any, at: any) => Promise<any>,
      read: (...a: any[]) => void, soon: (connId: number, item: any, wait: number) => void, waits: (connId: number, born: string, id: any) => boolean, ours: (e: any) => boolean, faster?: number, log: (line: string) => void, now: () => number }} x */
const instep = ({ q, fared = () => {}, write, add, engine, kinds, client, read, soon, waits, ours, faster = 1, log, now }) => {
  const began = now(), one = /** @param {any} id @param {string} born @param {any} of */ (id, born, of) => N(id) + ':' + born + ':' + of;

  /* When a record was last read on its own (`touch`), and a kind last read whole: a run that began before a record was read leaves it alone (`later`), and a look knows that
     the change it is told of was read already (`readSince`: two seconds after it, or it is read once more to be sure) */
  /** @type {Map<string, number>} */ const touched = new Map(), /** @type {Map<string, number>} */ whole = new Map();
  /** @param {any} connId @param {string} born @param {any} id */
  const touch = (connId, born, id) => { if (touched.size > 50000) touched.clear(); touched.set(one(connId, born, id), now()); };
  /** @param {any} connId @param {string} born @param {any} id @param {number} since */
  const later = (connId, born, id, since) => (touched.get(one(connId, born, id)) || 0) >= since;
  /** @param {any} connId @param {string} born @param {any} id @param {number} t */
  const readSince = (connId, born, id, t) => Math.max(touched.get(one(connId, born, id)) || 0, whole.get(N(connId) + ':' + born) || 0) > t + 2000;

  /* ---------- the look ---------- */
  /** @type {Map<number, { busy: boolean, at: number, ok: number, said: boolean, found: number, why: string, kinds: Map<string, { from: number, ok: number, none?: boolean }> }>} */ const stood = new Map();
  /** @param {any} id */
  const standOf = id => { const key = N(id); let s = stood.get(key); if (!s) stood.set(key, s = { busy: false, at: 0, ok: 0, said: false, found: 0, why: '', kinds: new Map() }); return s; };
  /** Is what changes of this kind looked for, and did the last looks go through? @param {any} connId @param {any} adapter @param {string} born */
  const looksAt = (connId, adapter, born) => { if (!adapter || !adapter.looks || !adapter.looks[born]) return false; const k = standOf(connId).kinds.get(born); return !!k && !k.none && now() - k.ok < LOOKS.unseen / faster; };
  /** Is it to be looked for, and the first look since the start has not come back yet? Until it has, the clock leaves the kind alone @param {any} connId @param {any} adapter @param {string} born */
  const awaits = (connId, adapter, born) => !!(adapter && adapter.looks && adapter.looks[born]) && !standOf(connId).kinds.has(born) && now() - began < LOOKS.unseen / faster;
  /** Where the first look after a start begins: at the last thing the connection wrote, a week back at the most @param {any} id @param {number} t */
  const lastWrote = async (id, t) => { const [c] = await mench.interactions(q, { entity_creator: id }, 'time', 'id DESC', 1), at = c ? new Date(c.time).getTime() : 0; return Math.min(t, Math.max(at || t - 3600000, t - WEEK)); };

  /** A call told of a record, and it had changed: the looks that follow have to list it (`waits`: since when), or they are not to be relied on @type {Map<string, { met: number, missed: number, waits: Map<string, number> }>} */
  const calls = new Map();
  /** @param {any} connId @param {string} born @param {any} id */
  const told = (connId, born, id) => { const key = N(connId) + ':' + born; let k = calls.get(key); if (!k) calls.set(key, k = { met: 0, missed: 0, waits: new Map() }); if (k.waits.size < 200) k.waits.set(String(id), now()); };

  /** One look at a connection, as its member: how many changes no call had told of. `reads`: the kinds it reads @param {any} at @param {any} conn @param {any} me @param {any[]} reads @returns {Promise<number>} */
  async function look(at, conn, me, reads) {
    const adapter = conn.pms.adapter, L = standOf(conn.id), t0 = now(), mine = Object.keys(adapter.looks || {}).filter(b => !(L.kinds.get(b) || {}).none && reads.some(k => k.born === b));
    if (!mine.length || L.busy || t0 - L.at < 0.8 * LOOKS.every / faster) return 0;
    L.busy = true; L.at = t0;
    /** @type {Map<string, number>} */ const news = new Map();
    try {
      const has = await kinds(at, conn), asks = mine.filter(b => has.some(k => k.born === b)); if (!asks.length) return 0;
      const app = await client(conn, me, at);
      for (const born of asks) {
        const had = L.kinds.get(born) || { from: 0, ok: 0 }, from = had.from || await lastWrote(conn.id, t0), unsaid = /** @param {string} why */ why => { L.kinds.set(born, { ...had, none: true }); log('[pms] @' + conn.pms.handle + ' ' + why + ' the ' + born + ' of connection ' + conn.id + ': they go on being read whole on their clock'); };
        let rows = null;
        try { rows = await adapter.looks[born](app, new Date(from - LOOKS.back).toISOString()); }
        catch (e) { const status = e instanceof PmsError ? N(/** @type {any} */ (e).status) : 0; if (!(status >= 400 && status < 500) || [401, 408, 429].includes(status)) throw e; unsaid('does not say what changed (' + status + ') of'); continue; }      // (any other: the app cannot be asked just now)
        if (!rows) { unsaid('gives no times for'); continue; }
        // What its calls told of has to be among what it says changed. An app that lists none of it does not say what changed, whatever it answers
        const told = calls.get(N(conn.id) + ':' + born), listed = told && new Set(rows.map((/** @type {any} */ x) => String(x.id)));
        if (told && listed) { for (const [id, t] of told.waits) if (listed.has(id)) { told.met++; told.waits.delete(id); } else if (t0 - t > 3 * LOOKS.every / faster) { told.missed++; told.waits.delete(id); }
          if (!told.met && told.missed >= 3) { unsaid('does not list what its calls tell of, of'); continue; } }
        let upTo = from, some = 0, untold = 0;
        for (const x of rows) {
          const t = Date.parse(x.at); if (!x.id || !(t > 0)) continue;
          if (!readSince(conn.id, born, x.id, t)) {
            if (some >= LOOKS.many) break;                     // the rest is found by the next look
            // (one a call told of is not counted: it waits in the line, or was read within the two seconds. Nor is what the first look after a start reads again, which the server before had read)
            if (had.from && !later(conn.id, born, x.id, t) && !waits(conn.id, born, x.id)) untold++;
            some++; read(conn.id, born, x.id, x.hint || {}, LOOK, x.raw ? { raw: x.raw } : {});
            if (had.from) for (const { wait, ...w } of x.also || []) soon(conn.id, { ...w, event: LOOK }, wait);
          }
          upTo = Math.max(upTo, Math.min(t, t0));
        }
        if (untold) news.set(born, untold);
        L.kinds.set(born, { from: upTo, ok: now() });
      }
      if (!L.said) { L.said = true; log('[pms] connection ' + conn.id + ' is asked what changed every ' + Math.round(LOOKS.every / 1000) + ' seconds: ' + asks.filter(b => !(L.kinds.get(b) || {}).none).join(', ')); }
      L.ok = now(); L.why = ''; fared(conn, null);
      const n = [...news.values()].reduce((a, b) => a + b, 0); L.found += n;
      if (n) log('[pms] a look at connection ' + conn.id + ' found what no call had told of: ' + [...news].map(([b, k]) => k + ' ' + b).join(', '));
      return n;
    } catch (e) {
      const why = String((e && /** @type {any} */ (e).message) || '').slice(0, 160); if (why !== L.why) log('[pms] what changed at connection ' + conn.id + ' could not be asked for: ' + why);
      L.why = why; if (e instanceof PmsError) fared(conn, e); if (!(e instanceof PmsError) && !ours(e)) throw e; return 0;
    } finally { L.busy = false; }
  }

  /* ---------- the proof ---------- */
  /** connection → when each kind was last read whole and compared, what that came to, and when that reading began (`from`: what changed since is still to be compared; 0 where it is not said). Asked of
      Mench once, and kept up from then on @type {Map<number, Map<string, { at: number, from: number, read: number, put: number, link: number }>>} */
  const proven = new Map(), /** @type {Map<string, number>} */ tried = new Map();
  /** @param {any} at @param {any} connId */
  async function provenOf(at, connId) {
    const key = N(connId), had = proven.get(key); if (had) return had;
    const E = at.pmsproofs ? await engine.ids() : null, names = E ? new Map([...E.kind].map(([k, id]) => [N(id), k])) : new Map(), out = new Map();
    if (E) for (const l of await mench.links(q, { entity_in: at.pmsproofs, entity_out: key, entity_type: INCLUDE, alone: true, num: mench.SOME }, 'l.id, l.num, l.value, (SELECT bc.time FROM mench.interactions bc WHERE bc.id = l.id) AS at', 'l.id')) {
      const born = names.get(N(l.num)), m = /^(\d+)\D+(\d+)(?:\D+([\d-]{10}T[\d:.]+Z))?/.exec(String(l.value || '')); if (born) out.set(born, { at: new Date(l.at).getTime(), from: m && m[3] ? new Date(m[3]).getTime() : 0, read: m ? N(m[1]) : 0, put: m ? N(m[2]) : 0, link: N(l.id) }); }
    if (proven.size > 2000) proven.clear();
    proven.set(key, out); return out;
  }
  /** The kind whose proof is due: the one longest without. None before the server has run for a while, and one that was cut short is not begun again at once @param {any} at @param {any} conn @param {any[]} reads */
  async function due(at, conn, reads) {
    const t = now(), mine = t - began > LOOKS.calm / faster ? reads.filter(k => looksAt(conn.id, conn.pms.adapter, k.born)) : []; if (!mine.length) return null;
    const had = await provenOf(at, conn.id), since = /** @param {any} k */ k => (had.get(k.born) || { at: 0 }).at;
    return mine.filter(k => t - since(k) > LOOKS.proof / faster && t - (tried.get(conn.id + ':' + k.born) || 0) > LOOKS.proof / 12 / faster).sort((a, b) => since(a) - since(b))[0] || null;
  }
  /** @param {any} conn @param {string} born */
  const trying = (conn, born) => tried.set(conn.id + ':' + born, now());
  /** A kind was read whole to its end, in a reading that began at `from`: what changed before that was in it, and where the kind is looked at every minute this is its proof of the day.
      `row`: what the import counted. What its list alone said had not changed (`past`) is not counted among what was compared @param {any} at @param {any} conn @param {any} row @param {number} from */
  async function proved(at, conn, row, from) {
    whole.set(N(conn.id) + ':' + row.born, from);
    if (!at.pmsproofs || !looksAt(conn.id, conn.pms.adapter, row.born)) return;
    const kindId = (await engine.ids()).kind.get(row.born); if (!kindId) return;
    const had = await provenOf(at, conn.id), was = had.get(row.born), read = row.read - (row.past || 0), put = row.made + row.changed + row.matched;
    const id = await write(run => add(run, { id: conn.site }, conn.id, INCLUDE, { entity_in: at.pmsproofs, entity_out: conn.id, num: kindId, value: read + ' read, ' + put + ' put right, ' + new Date(from).toISOString(), replaces: was && was.link }));
    had.set(row.born, { at: now(), from, read, put, link: N(id) });
    log('[pms] proven: ' + read + ' ' + row.born + ' of connection ' + conn.id + ' were read whole and compared, ' + (put ? put + ' differed and were put right' : 'and none differed'));
  }
  /** What a connection's page says of both: when it was last asked what changed, how much that brought in that no call had told of since the server started, why it could not be
      asked, and what its last proofs came to together, the oldest of them saying since when all of it is proven @param {any} at @param {any} conn */
  async function says(at, conn) {
    const L = standOf(conn.id), all = [...(await provenOf(at, conn.id)).values()], sum = /** @param {'read' | 'put'} k */ k => all.reduce((a, x) => a + x[k], 0);
    return { look: L.at ? { at: L.ok ? new Date(L.ok).toISOString() : null, found: L.found, why: (now() - L.ok > LOOKS.unseen / faster && L.why) || undefined } : undefined, proof: all.length ? { at: new Date(Math.min(...all.map(x => x.at))).toISOString(), read: sum('read'), put: sum('put') } : undefined };
  }
  return { touch, later, readSince, told, looksAt, awaits, look, due, trying, provenOf, proved, says, every: () => LOOKS.proof / 60000 };
};
/** May one more reading begin beside the runs under way? Two at the most, and of the clock's (sync) and of a proof one each: a proof may take an hour, and what is read on its clock does not
    wait for it @param {{ state: string, what: string, how: string }[]} runs @param {string} how */
const room = (runs, how) => { const under = runs.filter(x => x.state === 'running' && x.what === 'import'); return under.length < 2 && !under.some(x => x.how === how); };
module.exports = Object.assign(instep, { LOOK, room });
