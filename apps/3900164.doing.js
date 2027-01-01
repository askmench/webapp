// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). How each connection is doing, as Mench holds it. What Mench is, in full: https://mench.com/about
'use strict';
/* What one server knows of a connection and the next one has to know is said on the connection, each fact a link of its own from an entity to it:

     what was read whole to its end, in an import, a proof or on the clock, by the kind, whose entity is the number of the link. Written by the connection
       @PMSProofs             when that reading began. It ended when the link was written
       @WhatAReadingCameTo    the list of what it counted (CAME): how many records were read, were new, were put right, could not be written, are gone, were left out
     an import under way, written by the member who began it and taken back as it ends
       @PMSRunning            how it was begun, by @PMSImport or by @PMSUpdate, and when; its number is how many times in a row a restart cut it short before it wrote anything
       @LeftToRead            a kind it has still to read, whose entity is the number of the link: a server that takes it up goes on with these
     @PMSImportReports        how the last reading ended that changed something or went wrong (ENDED), when that was, and how many interactions it wrote. Written by the connection
     @CallsOfConnections      how often its app called, a link for each day: how many calls came that day, and when the last of them did. Written by the connection

   A server counts by itself only the calls that came to it since it last wrote (@MinutesBetweenCountsOfCalls, and as it stops). Two servers answer for a moment at each update of the
   site: each adds its own to what Mench holds, so no call is counted twice and none is left out. */
const mench = require('../interactions'), named = require('../named'), zones = require('../zones');
const { INCLUDE } = require('../ids'), { made } = require('../memory');
const N = Number, EVERY = require('../numbers')({ calls: ['MinutesBetweenCountsOfCalls', 60000] });
const HOW = named({ import: 'PMSImport', update: 'PMSUpdate' }), ENDED = named({ done: 'ReadToTheEnd', stopped: 'ReadingStopped', failed: 'ReadingFailed' });
const CAME = { read: 'RecordsRead', new: 'RecordsNew', put: 'RecordsPutRight', failed: 'RecordsNotWritten', gone: 'RecordsGone', left: 'RecordsLeftOut' }, COUNTS = Object.keys(CAME);
const LISTS = ['PMSProofs', 'PMSRunning', 'LeftToRead', 'PMSImportReports', 'CallsOfConnections', ...Object.values(CAME)];
// as the first of them were said: a reading in one text, a report and an import under way each as a whole
const FIRST = /^(\d+)\D+(\d+)\D+(\d{4}-\d\d-\d\dT[\d:.]+Z)?$/, whole = v => { if (String(v || '')[0] !== '{') return null; try { return JSON.parse(v); } catch (e) { return {}; } };

/** `write`: a change of Mench in one go. `kinds`: the entity each kind of record is, by its birth. `at`, in each of these, says where the lists above are */
module.exports = ({ q, write, kinds, now = Date.now, log = () => {} }) => {
  const list = (at, h) => N(at[h.toLowerCase()]) || 0, fact = (at, h, conn, says) => ({ type: INCLUDE, entity_in: list(at, h), entity_out: N(conn.id), ...says });
  const say = (conn, by, facts, known) => write(run => mench.facts(run, conn.site, by, facts.filter(f => f.entity_in), known));

  /* ---------- what was read whole ---------- */
  // Every connection → the kinds it read whole, by their births: { at: when that ended, from: when it began, and what it counted (CAME) }. Kept in memory for as long as Mench says the same
  const readings = at => made('what each connection last read whole', async () => {
    const out = new Map(), proofs = list(at, 'PMSProofs'); if (!proofs) return out;
    const born = new Map([...await kinds()].map(([k, id]) => [N(id), k])), count = new Map(COUNTS.map(k => [list(at, CAME[k]), k]));
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_in: [proofs, ...count.keys()].filter(Boolean), entity_out: mench.SOME, num: mench.SOME, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.num, l.value, c.time AS at', 'l.id')) {
      const kind = born.get(N(l.num)), of = out.get(N(l.entity_out)) || new Map(); if (!kind) continue;
      const x = of.get(kind) || Object.fromEntries(['at', 'from', ...COUNTS].map(k => [k, 0])); out.set(N(l.entity_out), of.set(kind, x));
      if (N(l.entity_in) !== proofs) { x[count.get(N(l.entity_in))] = N(l.value) || 0; continue; }
      const was = FIRST.exec(String(l.value || '')); x.at = new Date(l.at).getTime(); x.from = Date.parse(was ? was[3] : l.value) || 0; if (was) { x.read = N(was[1]); x.put = N(was[2]); }
    }
    return out;
  });
  const readOf = async (at, connId) => (await readings(at)).get(N(connId)) || new Map();
  /** When anything was last read whole through it, 0 for never */
  const lastRead = async (at, connId) => Math.max(0, ...[...(await readOf(at, connId)).values()].map(x => x.at));
  /** A kind was read whole to its end, in a reading that began at `from`. `row`: what the import counted; what its list alone said had not changed (`past`) was not compared. Gives what it came to */
  async function read(at, conn, row, from) {
    const num = N((await kinds()).get(row.born)), n = { read: row.read - (row.past || 0), new: row.made, put: row.changed + row.matched, failed: row.failed, gone: row.gone, left: row.left }; if (!num || !list(at, 'PMSProofs')) return null;
    await say(conn, conn.id, [fact(at, 'PMSProofs', conn, { num, value: new Date(from).toISOString() }), ...COUNTS.map(k => fact(at, CAME[k], conn, { num, value: String(n[k] || 0), off: !n[k] })), fact(at, 'LeftToRead', conn, { num, off: true })], { num: true });
    return n;
  }

  /* ---------- an import under way, and how the last reading ended ---------- */
  const newest = async (h, at, connId) => (list(at, h) ? await mench.links(q, { with: { c: 'id' }, entity_in: list(at, h), entity_out: N(connId), entity_type: INCLUDE, alone: true }, 'l.id, l.entity_creator AS creator, l.num, l.value, c.time AS at', 'l.id + 0 DESC', 1) : [])[0];
  /** An import begins, or is taken up again: `by` whom, `how` ('' or 'update'), `began` when at first, `tries`, and the `births` of the kinds it has to read */
  async function begins(at, conn, by, { how, began, tries, births }) {
    const all = await kinds();
    await say(conn, by, [fact(at, 'PMSRunning', conn, { num: tries, value: HOW.say(how || 'import', new Date(began).toISOString()), anew: true })]);
    await say(conn, by, births.filter(b => all.get(b)).map(b => fact(at, 'LeftToRead', conn, { num: N(all.get(b)) })), { num: true });
  }
  /** It is over, whatever became of it */
  async function over(at, conn, by) {
    const left = list(at, 'LeftToRead') ? await mench.links(q, { entity_in: list(at, 'LeftToRead'), entity_out: N(conn.id), entity_type: INCLUDE, alone: true }, 'l.num') : [];
    await say(conn, by, [fact(at, 'PMSRunning', conn, { off: true })]); await say(conn, by, left.map(l => fact(at, 'LeftToRead', conn, { num: N(l.num), off: true })), { num: true });
  }
  /** The connections an import of which is under way, as Mench has it */
  const under = async at => (list(at, 'PMSRunning') ? (await mench.links(q, { entity_in: list(at, 'PMSRunning'), entity_type: INCLUDE, alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id)) : []);
  /** Of one of them: { link, by, how, began, tries, births: what it has still to read }, or null */
  async function underWay(at, connId) {
    const l = await newest('PMSRunning', at, connId); if (!l) return null;
    const j = whole(l.value), born = new Map([...await kinds()].map(([k, id]) => [N(id), k]));
    const left = list(at, 'LeftToRead') ? (await mench.links(q, { entity_in: list(at, 'LeftToRead'), entity_out: N(connId), entity_type: INCLUDE, alone: true }, 'l.num', 'l.id')).map(x => born.get(N(x.num))).filter(Boolean) : [];
    return { link: N(l.id), by: N(l.creator), how: (j ? j.how : HOW.of(l.value)) === 'update' ? 'update' : '', began: Date.parse(j ? j.started : HOW.rest(l.value)) || 0, tries: N(j ? j.tries : l.num) || 0, births: j ? (j.kinds || []).map(k => k && k.born).filter(b => b && !(j.done || {})[b]) : left };
  }
  /** How a reading ended that is worth keeping: its `state`, and how many `interactions` it wrote. It takes the place of the last */
  const ended = (at, conn, { state, interactions }) => say(conn, conn.id, [fact(at, 'PMSImportReports', conn, { num: interactions, value: ENDED[state] || ENDED.failed, anew: true })]);
  /** The last of them: { at, state, births: the kinds it read, where that is all there is to go by }, or null */
  const last = async (at, connId) => { const l = await newest('PMSImportReports', at, connId); return l ? said(l) : null; };
  const said = l => { const j = whole(l.value); return { at: l.at, state: j ? j.state || '' : ENDED.of(l.value), births: j && Array.isArray(j.kinds) ? j.kinds.map(k => k && k.born).filter(Boolean) : [] }; };

  /** For the page that lists them: of each connection how its last reading ended (`last`), whether one is under way, and when anything was last read whole. Asked of all at once, and kept for as long as Mench says the same */
  const all = at => made('how each connection is doing', async () => {
    const out = new Map(), of = id => out.get(id) || out.set(id, { last: null, under: false, whole: 0 }).get(id), runs = list(at, 'PMSRunning');
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_in: [runs, list(at, 'PMSImportReports')].filter(Boolean), entity_out: mench.SOME, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.value, c.time AS at', 'l.id')) if (N(l.entity_in) === runs) of(N(l.entity_out)).under = true; else of(N(l.entity_out)).last = said(l);
    for (const [id, kinds$] of await readings(at)) of(id).whole = Math.max(0, ...[...kinds$.values()].map(x => x.at)); return out;
  });

  /* ---------- how often its app called ---------- */
  const fresh = new Map(); let counted = now();              // by connection and day: the calls that came to this server and are not on Mench yet; and when it last wrote them
  const dayOf = async conn => { const z = await zones.now(q), zone = z.of(conn.company || conn.site); return ms => zones.dayIn(zone, ms); };
  const add = (conn, day, n, at$) => { const key = N(conn.id) + ' ' + day, x = fresh.get(key) || { conn, day, n: 0, last: 0 }; x.n += n; x.last = Math.max(x.last, at$); fresh.set(key, x); };
  /** A call came just now */
  const called = async conn => { const t = now(); add(conn, (await dayOf(conn))(t), 1, t); };
  /** What came is added to what Mench holds, once in so many minutes, or at once (`now$`). Gives of how many connections */
  async function count(at, now$ = false) {
    if (!list(at, 'CallsOfConnections') || !fresh.size || (!now$ && now() - counted < EVERY.calls)) return 0;
    counted = now(); const some = [...fresh.values()].sort((a, b) => (a.day < b.day ? -1 : 1)); fresh.clear();
    for (const x of some) try {
      const day = await dayOf(x.conn);
      await write(async run => {
        const had = (await mench.links(run, { entity_in: list(at, 'CallsOfConnections'), entity_out: N(x.conn.id), entity_type: INCLUDE, alone: true }, 'l.id, l.num, l.value', 'l.id DESC', 4)).find(l => day(Date.parse(l.value)) === x.day);
        await mench.write(run, x.conn.site, x.conn.id, INCLUDE, { entity_in: list(at, 'CallsOfConnections'), entity_out: N(x.conn.id), num: x.n + (had ? N(had.num) || 0 : 0), value: new Date(Math.max(x.last, had ? Date.parse(had.value) || 0 : 0)).toISOString(), replaces: had ? N(had.id) : undefined });
      });
    } catch (e) { add(x.conn, x.day, x.n, x.last); log('[pms] how often connection ' + x.conn.id + ' was called was not kept: ' + String(e && e.message).slice(0, 160)); }
    return some.length;
  }
  /** How often it was called today and on the day before, and when last: { today, before, last } */
  async function calls(at, conn) {
    const id = N(conn.id), day = await dayOf(conn), t = now(), days = [day(t), day(t - 86400000)], out = { today: 0, before: 0, last: 0 };
    const rows = list(at, 'CallsOfConnections') ? await made('how often ' + id + ' was called', () => mench.links(q, { entity_in: list(at, 'CallsOfConnections'), entity_out: id, entity_type: INCLUDE, alone: true }, 'l.num, l.value', 'l.id DESC', 3)) : [];
    for (const x of [...rows.map(l => ({ n: N(l.num) || 0, last: Date.parse(l.value) || 0, day: day(Date.parse(l.value) || 0) })), ...[...fresh.values()].filter(f => N(f.conn.id) === id)]) { if (x.day === days[0]) out.today += x.n; if (x.day === days[1]) out.before += x.n; out.last = Math.max(out.last, x.last); }
    return out;
  }
  return { readOf, lastRead, read, begins, over, under, underWay, ended, last, all, called, count, calls };
};
Object.assign(module.exports, { LISTS, CAME });
