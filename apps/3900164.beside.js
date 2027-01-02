// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). The description of an app, read beside its program once a day. What Mench is, in full: https://mench.com/about
'use strict';
/* An app that a program here asks may be described by an intent on Mench as well (3900164.said.js). Before a program leaves the code, both are read side by side. Once a day, for each
   connection of such an app, the first page of a kind is read through the program and through the description alone, and the two records made of one row are compared part by part.
   What came of it is said on the connection, each fact a link of its own from an entity to it, written by the connection. The number of the link is the kind:

     @ReadAsItsProgramReads               both made the same of every row they both read: on how many days in a row. When the link was written is the last of them
     @ReadOtherwiseThanItsProgram         they did not: in how many of the rows both read. 0 where they read no row in common, or count another number of rows
     @PartsReadOtherwiseThanItsProgram    ...and which part came out otherwise, a link for each, which names it by its number: a field, a choice, a kind it is tied to, how a row is named,
                                          and the kind itself for anything else of a record
     @NotReadByItsDescription             the description could not be asked for what the program read: what the app answered, as a number (0: nothing was asked, or nothing came back)

   Of one kind one of the three stands, since the day its link was written. Which kinds: those the program reads and the description lists. Of a program that stands on its
   description already (`on`), those it reads in a way of its own.

   Nothing a record says is kept or logged: only which parts, and how many rows. A key or a token goes nowhere but where the connection sends it already, and none is asked for: a
   connection whose token is not at hand waits for the next day. A day on which nothing was read is no day the two read otherwise, and is not counted either.

   After as many days the same as Mench says (@DaysADescriptionIsReadBesideItsProgram, and @DaysAWholeProgramIsReadBesideItsDescription for a program that reads everything itself),
   a kind can be read by the description alone. No program is taken out from here: a person does that, once `shown` says that nothing is left for it. */
const mench = require('../interactions'), born = require('../born'), Said = require('./3900164.said'), { PmsError } = require('./43017'), { say: written, names: chosen } = require('./3900164.pmsimport');
const { INCLUDE } = require('../ids');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const N = Number, low = (/** @type {any} */ h) => String(h || '').toLowerCase(), dayOf = (/** @type {any} */ t) => (t ? new Date(t).toISOString().slice(0, 10) : '');
const NEED = require('../numbers')({ on: 'DaysADescriptionIsReadBesideItsProgram', whole: 'DaysAWholeProgramIsReadBesideItsDescription' });
const LISTS = { same: 'ReadAsItsProgramReads', other: 'ReadOtherwiseThanItsProgram', not: 'NotReadByItsDescription' }, PARTS = 'PartsReadOtherwiseThanItsProgram', NAMED = 'ConnectorRowName', HOW = /** @type {('same' | 'other' | 'not')[]} */ (Object.keys(LISTS));
// something an adapter does, and not a word or a list it holds: a program that does something its description's own adapter does not is not done
const does = (/** @type {any} */ v) => typeof v === 'function' || (!!v && typeof v === 'object' && !Array.isArray(v));
const OWN = new Set(['id', 'name', 'fields', 'options', 'links']), HANDLES = [...Object.values(LISTS), PARTS, NAMED];

/** A value as either would hand it on: text, lists in their order, and nothing where it is empty @param {any} v @returns {any} */
const canon = v => {
  if (v === null || v === undefined) return undefined;
  if (Array.isArray(v)) { const all = v.map(canon).filter(x => x !== undefined); return all.length ? all : undefined; }
  if (typeof v === 'object') { const out = /** @type {Record<string, any>} */ ({}); for (const k of Object.keys(v).sort()) { const x = canon(v[k]); if (x !== undefined) out[k] = x; } return Object.keys(out).length ? out : undefined; }
  const s = String(v).trim(); return s === '' ? undefined : s;
};
const alike = (/** @type {any} */ a, /** @type {any} */ b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const idOf = (/** @type {any} */ r) => (r && r.id !== undefined && r.id !== null && String(r.id) !== '' ? String(r.id) : '');
// a field as the import writes it: Yes for true, a number as it reads, a list with commas (3900164.pmsimport.js). What holds more than words is compared whole
const fieldOf = (/** @type {any} */ v) => (v && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(canon(v)) || '' : written(v));
// what a record chooses or is tied to, in whichever order: the choices as the import names them, the ties by their numbers
const several = (/** @type {any} */ v) => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]), setOf = (/** @type {string[]} */ all) => JSON.stringify([...new Set(all)].sort());
const SAME = { fields: (/** @type {any} */ a, /** @type {any} */ b) => fieldOf(a) === fieldOf(b), options: (/** @type {any} */ a, /** @type {any} */ b) => setOf(chosen(several(a)).map(low)) === setOf(chosen(several(b)).map(low)),
  links: (/** @type {any} */ a, /** @type {any} */ b) => setOf(several(a).map(x => String(x ?? '').trim()).filter(Boolean)) === setOf(several(b).map(x => String(x ?? '').trim()).filter(Boolean)) };
/** The parts of two records of one row that came out otherwise: 'name', 'field Nickname', 'choice Amenities', 'tie Listings', and 'rest' for anything else. Each is compared as the import would write it
    @param {any} a @param {any} b @returns {string[]} */
function partsOf(a, b) {
  const out = [], keys = (/** @type {any} */ x, /** @type {any} */ y) => [...new Set([...Object.keys(x || {}), ...Object.keys(y || {})])];
  if (canon(a.name) !== undefined && canon(b.name) !== undefined && !alike(a.name, b.name)) out.push('name');      // (a program may leave the naming of a row to the import)
  for (const [part, at] of /** @type {[string, 'fields' | 'options' | 'links'][]} */ ([['field', 'fields'], ['choice', 'options'], ['tie', 'links']])) for (const k of keys(a[at], b[at])) if (!SAME[at]((a[at] || {})[k], (b[at] || {})[k])) out.push(part + ' ' + k);
  if (keys(a, b).some(k => !OWN.has(k) && !alike(a[k], b[k]))) out.push('rest');
  return out;
}
/** Two samples of one kind, as records: how many rows both read, how many of those came out otherwise, how many only the program or only the description read, and in how many rows each part did
    @param {any[]} ours the program's @param {any[]} theirs the description's */
function compare(ours, theirs) {
  const by = new Map(), seen = new Set(), out = { both: 0, other: 0, program: 0, description: 0, parts: /** @type {Map<string, number>} */ (new Map()) };
  for (const r of theirs) if (idOf(r)) by.set(idOf(r), r);
  for (const r of ours) {
    const id = idOf(r), x = by.get(id); if (!id || seen.has(id)) continue; seen.add(id); if (!x) { out.program++; continue; }
    const parts = partsOf(r, x); out.both++; if (parts.length) out.other++; for (const p of parts) out.parts.set(p, (out.parts.get(p) || 0) + 1);
  }
  out.description = [...by.keys()].filter(id => !seen.has(id)).length; return out;
}
/** What a day came to for one kind. ours, theirs: what each read, { total, exact, sample } with the sample as records. how: 'same' or 'other'
    @param {{ total: number, exact: boolean, sample: any[] }} ours @param {{ total: number, exact: boolean, sample: any[] }} theirs */
function cameTo(ours, theirs) {
  const c = compare(ours.sample, theirs.sample), counts = ours.exact !== false && theirs.exact !== false && N(ours.total) !== N(theirs.total), apart = !c.both && c.program + c.description > 0;
  // they count another number of rows, or read no row in common: the kind itself is what came out otherwise
  if (counts || apart) return { how: 'other', ...c, parts: new Map([...c.parts, ['rest', (c.parts.get('rest') || 0) + 1]]) };
  return { how: c.other ? 'other' : 'same', ...c };      // (where neither read a row, both read the same: nothing)
}
/** What stands of one kind from now on: { same, other, not }, each what its link says, null for one that is said no more, and nothing for one that stays as it is. Null: nothing changes.
    had: what stands, each with the day it was written. A day is counted once
    @param {{ same?: { value: string, day: string } }} had @param {{ how: string, other?: number, status?: number }} came @param {string} day */
function next(had, came, day) {
  if (came.how === 'same') return { ...(had.same && had.same.day === day ? {} : { same: String((had.same ? N(had.same.value) || 0 : 0) + 1) }), other: null, not: null };
  if (came.how === 'other') return { same: null, other: String(N(came.other) || 0), not: null };
  if (came.how === 'not') return { same: null, other: null, not: String(N(came.status) || 0) };
  return null;
}
/** Whether nothing is left for a program to read: it reads something, and the description has read each kind the same for as many days as are asked @param {string[]} kinds @param {Map<string, number>} days @param {number} need */
const ready = (kinds, days, need) => kinds.length > 0 && need > 0 && kinds.every(k => (days.get(k) || 0) >= need);
// a failure, said with nothing of what the app answered or a record held
const quiet = (/** @type {any} */ e) => (e instanceof PmsError ? 'the app answered ' + (N(e.status) || 0) + (e.kind ? ' (' + e.kind + ')' : '') : String((e && e.name) || 'Error'));

/** q, write: Mench. model(): the entity of each kind, field and choice (3900164.pmsimport.js). said: the descriptions (3900164.said.js). program(born): the program of an app.
    conns(which): the connections of the apps that `which` takes. client(conn): a way to ask through its program. held(conn): the token it keeps, { t, u }. creds(conn): what was typed for it.
    asked(conn): the hosts its key goes to. around(conn): what every reading is told, { since, holding }. stopped(conn): whether it has stopped working, or is a made-up one of the demo. at(): the entities of the lists above, by the handle each was born with, in small letters. pace: how a test has the description asked, with no waiting between two requests */
module.exports = ({ q, write, model, said, program, conns, client, held, creds, asked, around, stopped = () => false, at: known = () => born.idsOf(q, HANDLES), pace = {}, now = Date.now, log = () => {} }) => {
  const lists = async () => { const at = await known(), id = (/** @type {string} */ h) => N(at[low(h)]) || 0; return { same: id(LISTS.same), other: id(LISTS.other), not: id(LISTS.not), parts: id(PARTS), named: id(NAMED) }; };
  /** What stands of a connection, by the kind: Map(kind → { same, other, not: { value, day }, parts: [{ id, part }] }) @param {any} X @param {number} connId */
  async function standing(X, connId) {
    const out = /** @type {Map<number, any>} */ (new Map()), as = new Map([[X.same, 'same'], [X.other, 'other'], [X.not, 'not']]);
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_in: [X.same, X.other, X.not, X.parts].filter(Boolean), entity_out: connId, entity_type: INCLUDE, alone: true }, 'l.id, l.entity_in, l.num, l.value, c.time AS at', 'l.id')) {
      const of = out.get(N(l.num)) || { parts: [] }; out.set(N(l.num), of);
      if (N(l.entity_in) === X.parts) of.parts.push({ id: N(l.id), part: N(String(l.value || '').replace(/^@/, '')) || 0 }); else of[as.get(N(l.entity_in))] = { value: String(l.value || ''), day: dayOf(l.at) };
    }
    return out;
  }
  /** What of an app is read side by side: the description as an adapter by itself (`alone`), the kinds both read, the kinds the program reads that the description does not list, and how
      many other things the program does that the description does not say. Null where the app has no program, or no description @param {any} p the app of a connection @param {any} d */
  function pairs(p, d) {
    const prog = p && p.adapter && d ? program(p.adapter.born) : null; if (!prog) return null;
    const alone = Said.adapter(d, { born: p.adapter.born, name: p.name }, { call: said.call, now, ...pace }), theirs = (/** @type {string} */ b) => alone.kinds.find((/** @type {any} */ k) => k.born === b);
    // a program that stands on its description reads most kinds as the description does: only those it made its own are read twice
    const whole = prog.on ? prog.on(alone, { now }) : prog, own = prog.on ? whole.kinds.filter((/** @type {any} */ k) => !alone.kinds.includes(k)) : whole.kinds;
    const more = prog.on ? Object.keys(whole).filter(k => typeof whole[k] === 'function' && whole[k] !== alone[k]).length : Object.keys(whole).filter(k => does(whole[k]) && !(k in alone)).length;
    return { alone, whole: !prog.on, before: prog.before || [], more, lacks: own.filter((/** @type {any} */ k) => !theirs(k.born)).map((/** @type {any} */ k) => k.born),
      kinds: own.filter((/** @type {any} */ k) => theirs(k.born)).map((/** @type {any} */ k) => ({ born: k.born, ours: p.adapter.kinds.find((/** @type {any} */ x) => x.born === k.born) || k, theirs: theirs(k.born) })) };
  }
  // the entity a part of a record is named by: its field, its choice, the kind it is tied to, how a row is named; the kind itself for anything else
  const refOf = (/** @type {any} */ E, /** @type {any} */ X, /** @type {string} */ kind, /** @type {string} */ part) => { const at = part.indexOf(' '), as = at < 0 ? part : part.slice(0, at), key = at < 0 ? '' : part.slice(at + 1);
    return N(as === 'field' ? E.field.get(key) : as === 'choice' ? E.choice.get(key) : as === 'tie' ? E.kind.get(key) : as === 'name' ? X.named : 0) || N(E.kind.get(kind)) || 0; };

  /** One connection, read side by side: { same, other, not }, how many kinds came to each. Null where nothing was read: it has no description beside a program, was read today already, or its token is not at hand
      @param {any} conn @param {any} X @param {any} E @param {string} day @param {boolean} all also what was read today */
  async function look(conn, X, E, day, all) {
    const p = conn.pms, d = (await said.all()).by.get(N(p.id)), pr = pairs(p, d); if (!pr) return null;
    const had = await standing(X, N(conn.id)), kindId = (/** @type {string} */ b) => N(E.kind.get(b)) || 0, mine = pr.kinds.filter(k => kindId(k.born));
    const facts = /** @type {any[]} */ ([]), parts = /** @type {Map<number, Set<number>>} */ (new Map()), out = { same: 0, other: 0, not: 0 };
    const fact = (/** @type {string} */ list, /** @type {number} */ num, /** @type {any} */ value) => ({ type: INCLUDE, entity_in: X[list], entity_out: N(conn.id), num, ...(value === null ? { off: true } : { value, ...(list === 'same' ? {} : { anew: true }) }) });
    const say = (/** @type {number} */ num, /** @type {any} */ came, /** @type {number[]} */ refs = []) => { const n = /** @type {any} */ (next(had.get(num) || {}, came, day)); if (!n) return; out[/** @type {'same' | 'other' | 'not'} */ (came.how)]++; parts.set(num, new Set(refs)); for (const list of HOW) if (n[list] !== undefined) facts.push(fact(list, num, n[list])); };
    // what was said of a kind that is read side by side no more is said no more
    for (const num of had.keys()) if (!mine.some(k => kindId(k.born) === num)) { parts.set(num, new Set()); facts.push(...HOW.map(list => fact(list, num, null))); }
    const done = async () => {
      const gone = [], fresh = []; for (const [num, ids] of parts) { const stand = (had.get(num) || { parts: [] }).parts; for (const l of stand) if (!ids.has(l.part)) gone.push(l.id); for (const id of ids) if (!stand.some((/** @type {any} */ l) => l.part === id)) fresh.push({ type: INCLUDE, entity_in: X.parts, entity_out: N(conn.id), num, value: '@' + id }); }
      if (facts.length || gone.length || fresh.length) await write(async (/** @type {any} */ run) => { await mench.facts(run, conn.site, conn.id, facts, { num: true }); await mench.takeBack(run, conn.site, conn.id, gone); await mench.writeAll(run, conn.site, conn.id, X.parts ? fresh : []); });
    };
    if (!mine.length || await stopped(conn) || (!all && mine.every(k => HOW.some(list => ((had.get(kindId(k.born)) || {})[list] || {}).day === day)))) { await done(); return null; }      // (one that has stopped working, and one of the demo, whose app is made up, is asked nothing: what stands of it stays)
    // a key goes where this connection sends it already, and nowhere else: a description that names another address is asked nothing
    const told = await asked(conn), goes = new Set(told.length ? told : pr.before), hosts = pr.alone.hosts || [];
    if (!hosts.length || hosts.some((/** @type {string} */ h) => !goes.has(h))) { log('[beside] the description of the app of connection ' + conn.id + ' names an address its key does not go to: it was asked nothing'); for (const k of mine) say(kindId(k.born), { how: 'not', status: 0 }); await done(); return out; }
    // the token the connection keeps, and no other: where none is at hand, the day is left out
    const A = p.adapter, keyed = !!A.keyed && !A.signin, kept = keyed ? null : await held(conn); if (!keyed && !(kept && kept.t && N(kept.u) > now() + 60000)) { await done(); return null; }
    const typed = d.token ? {} : A.said ? await creds(conn) : Object.fromEntries(Object.entries(await creds(conn)).map(([key, v]) => [low((p.asks.find((/** @type {any} */ a) => a.key === key) || { born: key }).born), v]));
    const accounts = /** @type {Record<string, any>} */ ({}); let theirs = /** @type {any} */ (null), ours = /** @type {any} */ (null), shut = /** @type {any} */ (null);
    // a connection that cannot be asked through its program is asked nothing through its description either
    try { ours = await client(conn); } catch (e) { log('[beside] connection ' + conn.id + ' cannot be asked: ' + quiet(e)); await done(); return null; }
    const records = async (/** @type {any} */ kind, /** @type {any} */ c, /** @type {any} */ adapter, /** @type {string} */ side) => {
      accounts[side] = accounts[side] || await adapter.account(c); const got = await kind.read(c, { ...(await around(conn)), account: accounts[side] });
      return { total: N(got.total) || 0, exact: got.exact !== false, sample: (got.sample || []).map((/** @type {any} */ raw) => { try { return kind.shape(raw, { account: accounts[side] }); } catch (e) { return null; } }).filter(Boolean) };
    };
    for (const k of mine) {
      let a = null, b = null;
      // the program first: where it cannot read a kind today there is nothing to compare with, and the description is not asked for it
      try { a = await records(k.ours, ours, A, 'a'); }
      catch (e) { log('[beside] connection ' + conn.id + ', ' + k.born + ' was not read by its program: ' + quiet(e)); if (e instanceof PmsError && (e.kind === 'pair' || e.kind === 'busy')) break; continue; }
      try { if (shut) throw shut; theirs = theirs || pr.alone.open({ lane: 'beside:' + p.id + ':' + conn.id, token: d.token ? String(kept ? kept.t : '') : (await pr.alone.issue(typed)).token, renew: null, creds: typed, wait: 0 }); b = await records(k.theirs, theirs, pr.alone, 'b'); }      // (where the app says it is asked too often, the description does not wait and ask again: the day says so)
      catch (e) { if (e !== shut) log('[beside] connection ' + conn.id + ', ' + k.born + ' was not read by its description: ' + quiet(e)); if (e instanceof PmsError && (e.kind === 'pair' || e.kind === 'busy')) shut = e; say(kindId(k.born), { how: 'not', status: e instanceof PmsError ? N(e.status) || 0 : 0 }); continue; }
      const came = cameTo(a, b); say(kindId(k.born), came, [...new Set([...came.parts].sort((x, y) => y[1] - x[1]).map(([part]) => refOf(E, X, k.born, part)).filter(Boolean))]);
    }
    await done(); return out.same + out.other + out.not ? out : null;
  }

  /** The server's own work @JobReadBeside, once a day: every connection whose app has a program and a description. `all`: also those read today. Gives what it did, in words, or nothing */
  async function turn({ all = false } = {}) {
    const X = await lists(), described = (await said.all()).by; if (!X.same || !X.other || !X.not || !described.size) return '';
    const E = await model(), day = dayOf(now()), n = { same: 0, other: 0, not: 0 }, left = []; let read = 0;
    for (const conn of await conns((/** @type {any} */ p) => !!p.adapter && described.has(N(p.id)) && !!program(p.adapter.born))) {
      try { const r = await look(conn, X, E, day, all); if (!r) continue; read++; n.same += r.same; n.other += r.other; n.not += r.not; if (((await shown(conn)) || {}).ready) left.push('@' + conn.handle); }
      catch (e) { log('[beside] connection ' + conn.id + ' was not read beside its program: ' + quiet(e)); }
    }
    if (!read) return '';
    const came = Sx('SayConnectionsReadBesideTheirProgramKindsReadTh76vr', "{} {connections} read beside their program. Kinds read the same: {}. Read otherwise: {}. Not read by the description: {}", read, n.same, n.other, n.not);
    return { said: left.length ? came + '. ' + Sx('SayNothingIsLeftForTheProgramToReadAt77o8', "Nothing is left for the program to read at: {}", left.join(', ')) : came, keep: true };
  }

  /** How the description of a connection's app stands beside its program, for whoever looks at the connection: null where it has none beside a program. kinds: [{ born, how, days, day, other, parts: the entities }],
      need: the days asked, lacks: the kinds its description does not list, more: how many other things its program does, ready: nothing is left for the program @param {any} conn */
  async function shown(conn) {
    const p = conn.pms, d = p && p.adapter ? (await said.all()).by.get(N(p.id)) : null, pr = d ? pairs(p, d) : null, X = pr ? await lists() : null; if (!pr || !X || !X.same) return null;
    const E = await model(), had = await standing(X, N(conn.id)), need = pr.whole ? NEED.whole : NEED.on, days = new Map();
    const kinds = pr.kinds.map(k => { const x = had.get(N(E.kind.get(k.born)) || 0) || { parts: [] }, how = HOW.find(list => x[list]) || ''; if (how === 'same') days.set(k.born, N(x.same.value) || 0);
      return { born: k.born, how, ...(how ? { day: x[how].day } : {}), ...(how === 'same' ? { days: N(x.same.value) || 0 } : how === 'other' ? { other: N(x.other.value) || 0, parts: x.parts.map((/** @type {any} */ l) => l.part).filter(Boolean) } : {}) }; });
    return { need, whole: pr.whole, kinds, lacks: pr.lacks, more: pr.more, ready: !pr.lacks.length && !pr.more && ready(pr.kinds.map(k => k.born), days, need) };
  }
  return { turn, shown, look, pairs };
};
Object.assign(module.exports, { canon, alike, partsOf, compare, cameTo, next, ready, LISTS, PARTS, HANDLES });
