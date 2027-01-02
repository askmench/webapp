// App 7930782 on mench.com: Payout Monitor (born @Reconciliation). Payouts from a file somebody drops in: a statement of their bank, or what a channel says it paid. What Mench is, in full: https://mench.com/about
'use strict';
/* The file is read in the browser, where it stays (a table in CSV, Excel or OFX: apps/7930782.page.file.js), and the cells of its columns are sent here. Which column holds what is said by the skill #KnowWhatABankStatementSays (`columns`,
   apps/7930782.words.js), or told by what stands in it where no row names them, and whoever dropped it sees that and can say otherwise before anything is written. Nothing of the file itself is kept.

     look     which row names the columns, and which of them holds what
     weigh    what came in by it: how much, from when to when, how many of it name a reservation, and the first of them. Writes nothing
     bring    the same, written: each a transaction like any other (@PMSTransactions), kept by a connection of theirs to @StatementFiles. There is one for each space a file was for, made with the first: so who sees what came in, and how all
              of it is taken out again, is as for any source (apps/3900164.js)

   Only money that came in. A row is known by its ID, or by a print of what it says, so the same one in another file is the same transaction. One that another source brought in already is left out. A channel may call a reservation by a number Mench
   does not hold: where the row says when the stay began, it is the one of that channel on those days, and the transaction names it by the ID it has here. */
const bank = require('./7930782.words'), born = require('../born'), { dayNo, dayOf } = require('./7930787.pace');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const N = Number, line = s => String(s ?? '').replace(/\s+/g, ' ').trim(), low = s => line(s).toLowerCase(), sum = (list, f) => { let t = 0; for (const x of list) t += f(x); return t; };
const MOST = require('../numbers')({ rows: 'RowsOfAStatementReadAtOnce', shown: 'LinesShownOfAStatement' }), BORN = 'StatementFiles', AT_ONCE = 200;
// the fields a column may be said to hold, in the order they are offered: each by the key the model calls it, which is its entity's own (apps/3900164.pmsmodel.js)
const FIELDS = ['TransactionDate', 'TransactionAmount', 'TransactionText', 'TransactionReservation', 'Currency', 'TransactionDetails', 'TransactionAccount', 'TransactionCategory', 'TransactionProperty', 'CheckInDate', 'CheckOutDate', 'TransactionTags', 'TransactionID'];

/* ---------- pure: what a cell says ---------- */
const real = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && m <= 12 && t.getUTCMonth() === m - 1 && y > 1990 && y < 2100 ? t.toISOString().slice(0, 10) : ''; };
/** the day a cell says, '' where it says none: 2026-12-27, 20261227, 12/27/2026, 27.12.2026 or 27 Dec 2026. `first`: whether the day stands before the month in this file (dayFirst) @param {any} v @param {boolean} [first] @returns {string} */
function dayIn(v, first = false) {
  const s = line(v), iso = /^(\d{4})[-/.]?(\d{2})[-/.]?(\d{2})(?!\d)/.exec(s), two = iso ? null : /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(s); if (iso) return real(N(iso[1]), N(iso[2]), N(iso[3]));
  if (two) { const [a, b, y] = [N(two[1]), N(two[2]), N(two[3]) + (two[3].length === 2 ? 2000 : 0)]; return first ? real(y, b, a) : real(y, a, b); }
  if (!/^\D*\d{1,2}\D+\d{4}\b/.test(s) && !/^\d{1,2}\D+\d{4}\b/.test(s)) return ''; const t = Date.parse(s.replace(/(\d)(st|nd|rd|th)\b/i, '$1') + ' UTC'); return isNaN(t) ? '' : new Date(t).toISOString().slice(0, 10);
}
/** whether the days of these cells are written with the day before the month: one of them can be read in no other way, and none says the opposite @param {any[]} cells */
const dayFirst = cells => { const at = cells.map(v => /^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(line(v))).filter(Boolean); return at.some(m => N(m[1]) > 12) && !at.some(m => N(m[2]) > 12); };
/** the cents a cell says, null where it is no amount: 1,204.50, CA$1,204.50, 1.204,50, and as money that went out -35.00 or (35.00) @param {any} v @returns {number | null} */
function centsIn(v) {
  const s = line(v), m = /^([(\-−+\s]*)(?:[A-Za-z]{2,3}\s?)?[$€£¥]?\s*([-−]?)\s*(\d[\d.,'\s]*)\s*(?:[A-Za-z]{2,3}|[$€£¥%]?)?\)?$/.exec(s); if (!m || s.endsWith('%')) return null;
  const t = m[3].replace(/['\s]/g, ''), dot = t.lastIndexOf('.'), comma = t.lastIndexOf(','), tail = Math.max(dot, comma), part = tail < 0 ? '' : t.slice(tail + 1), cut = tail >= 0 && (part.length !== 3 || (dot >= 0 && comma >= 0)) ? tail : -1;
  const n = N((cut < 0 ? t : t.slice(0, cut)).replace(/[.,]/g, '') + '.' + (cut < 0 ? '0' : part || '0')); return isFinite(n) ? Math.round(n * 100) * (/[(\-−]/.test(m[1] + m[2]) ? -1 : 1) : null;
}
const CODES = new Set(typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('currency') : []), codeIn = v => (String(v ?? '').toUpperCase().match(/\b[A-Z]{3}\b/g) || []).find(c => CODES.has(c)) || '';

/** Which of these rows, the first of a table, names its columns, and which column holds what: { head: its place, -1 where none does, map: for each column the key of a field, or '' }. What no name says is told by what stands in the column: the
    day, the money, the words @param {string[][]} rows */
function look(rows) {
  const wide = Math.max(0, ...rows.map(r => r.length)), named = rows.map(r => bank.columns(r)), best = named.reduce((a, m, i) => (m.size > (a < 0 ? 1 : named[a].size) ? i : a), -1), map = Array.from({ length: wide }, () => '');
  if (best >= 0) for (const [k, i] of named[best]) if (FIELDS.includes(k)) map[i] = k;
  const under = rows.slice(best + 1), cells = i => under.map(r => line(r[i])).filter(Boolean), free = () => map.map((k, i) => i).filter(i => !map[i]), most = (i, f) => { const c = cells(i); return c.length > 0 && c.filter(f).length * 2 > c.length; }, set = (k, i) => { if (i !== undefined && i >= 0) map[i] = k; };
  if (!map.includes('TransactionDate')) set('TransactionDate', free().find(i => most(i, v => !!dayIn(v) || !!dayIn(v, true))));
  // (a statement with no names has what went out and what came in side by side, one of them empty in each row, and may have the balance after them)
  if (!map.includes('TransactionAmount')) { const sums = free().filter(i => most(i, v => centsIn(v) !== null && /\d[.,]\d{2}\b/.test(v))), some = sums.filter(i => cells(i).length < under.filter(r => r.some(Boolean)).length); set('TransactionAmount', some.length ? some[some.length - 1] : sums[0]); }
  if (!map.includes('TransactionText') && !map.includes('TransactionReservation')) set('TransactionText', free().filter(i => most(i, v => /\p{L}{3}/u.test(v))).sort((a, b) => sum(cells(b), v => v.length) / cells(b).length - sum(cells(a), v => v.length) / cells(a).length)[0]);
  return { head: best, map };
}
/** What came in by these rows, each a transaction as the other sources have it: { came: [{ day, cents, cur, text, details, acct, category, tags, code, place, tid, a, z }], out: how many are no money that came in, odd: how many say money and no day }.
    `map`: what each cell of a row is, `heads`: what its column is called, `title`: what the file is, `who`: who paid, where somebody said so of the rows that do not @param {{ rows: any[][], map: string[], heads?: string[], title?: string, who?: string }} of */
function read({ rows, map, heads = [], title = '', who = '' }) {
  const at = k => map.indexOf(k), cell = (r, k) => (at(k) < 0 ? '' : line(r[at(k)]).slice(0, 500)), first = dayFirst(['TransactionDate', 'CheckInDate'].flatMap(k => (at(k) < 0 ? [] : rows.map(r => r[at(k)])))), cur = codeIn(heads[at('TransactionAmount')]), came = []; let out = 0, odd = 0;
  for (const r of rows) {
    if (!r.some(c => line(c))) continue; const cents = centsIn(cell(r, 'TransactionAmount')), day = dayIn(cell(r, 'TransactionDate'), first); if (!(cents > 0)) { out++; continue; } if (!day) { odd++; continue; }
    came.push({ day, cents, cur: codeIn(cell(r, 'Currency')) || codeIn(cell(r, 'TransactionAmount')) || cur, text: cell(r, 'TransactionText'), details: cell(r, 'TransactionDetails'), acct: cell(r, 'TransactionAccount'), category: cell(r, 'TransactionCategory'), tags: cell(r, 'TransactionTags'), code: cell(r, 'TransactionReservation'), place: cell(r, 'TransactionProperty'), tid: cell(r, 'TransactionID'),
      a: dayIn(cell(r, 'CheckInDate'), first), z: dayIn(cell(r, 'CheckOutDate'), first) });
  }
  // known by what the file says of each, before anything is said for it: what a file says nothing of, its name says, and another file may be called otherwise
  return { out, odd, came: bank.named(came).map(x => { const own = x.text || x.details, by = bank.payer(x.text, x.details, x.category) ? '' : who || (own ? '' : title); return { ...x, text: own || [x.category, x.code].filter(Boolean).join(' ') || title, details: [x.text && x.details !== x.text ? x.details : '', by].filter(Boolean).join(' · '), acct: x.acct || title }; }) };
}
/** Each of these with the stay it names, where there is one: by its ID, or as the only one of its channel on those days. What it was called in the file goes on standing with it @param {any[]} came @param {any[]} stays as 7930782.js has them */
function whose(came, stays) {
  const by = new Map(stays.filter(s => s.code).map(s => [String(s.code).toUpperCase(), s])), on = new Map(); for (const s of stays) on.set(s.a, [...(on.get(s.a) || []), s]);
  return came.map(x => {
    const own = by.get(x.code.toUpperCase()); if (own || !x.a) return { ...x, stay: own || null };
    const p = bank.payer(x.text, x.details, x.category), its = (on.get(dayNo(x.a)) || []).filter(s => (!x.z || s.z === dayNo(x.z)) && (!p || low(s.name) === low(p.name)) && (!x.cur || !s.cur || x.cur === s.cur)), near = its.filter(s => Math.abs(s.due - x.cents) * 10 <= s.due * 3), s = its.length === 1 ? its[0] : near.length === 1 ? near[0] : null;
    return s && s.code ? { ...x, stay: s, code: s.code, details: [x.details, x.code].filter(Boolean).join(' · ') } : { ...x, stay: null };
  });
}

/** The connector of these files (apps/3900164.js). It asks for nothing and is asked nothing: what a file says is handed to it (`take`) */
const adapter = () => ({ born: BORN, get who() { return Sx('SayStatementFiles1yyq', "{Statement Files}"); }, asks: [], keyless: true, keyed: true, looksRight: () => '', issue: async () => ({ token: '-', until: Date.now() + 1e12 }), open: () => ({ spent: () => ({ requests: 0, limited: 0 }) }), account: async () => ({ id: 'files', name: Sx('SayStatementFiles1yyq', "{Statement Files}"), raw: {} }),
  kinds: [{ born: 'PMSTransactions', read: async () => ({ total: 0, exact: true, sample: [], note: Sx('SayDropAFileInPayoutMonitorWhatCameInByItIsBrou9j66', "Drop a file in {Payout Monitor}: what came in by it is brought in") }), pull: async function* () { /* nothing to ask for */ }, shape: bank.shape }], pace: { PMSTransactions: 43200 }, steps: [], get where() { return Sx('SayThereIsNothingToSignInToOpenPayoutMonitorAnd3ahn', "There is nothing to sign in to. Open {Payout Monitor}, and drop a statement of your bank or what {a channel} says it paid you."); } });

module.exports = ({ q, pub, pms, mench = require('../interactions'), log = () => {} }) => {
  const Say = text => new pub.Say(text), top = body => (Array.isArray(body.rows) ? body.rows : []).slice(0, MOST.rows).map(r => (Array.isArray(r) ? r.slice(0, 60).map(c => String(c ?? '').slice(0, 600)) : [])), titleOf = body => line(body.name).replace(/\.[A-Za-z0-9]{1,5}$/, '').slice(0, 80) || Sx('SayAFile', "A file");
  // what each field is called on Mench, in the order they are offered
  async function fields() { const at = await born.idsOf(q, FIELDS.map(k => 'PMS' + k)), rows = await mench.entities(q, { id: Object.values(at).map(N).filter(Boolean) }, `id, coalesce(nullif(name, ''), handle) AS name`); return FIELDS.map(k => ({ key: k, name: (rows.find(r => N(r.id) === N(at[('PMS' + k).toLowerCase()])) || {}).name })).filter(f => f.name); }
  // the spaces a file can be for: those the connections are shared with that bring in what this member looks after, the one with the most of it first
  const spacesOf = (all, held) => { const n = new Map(); for (const s of all.stays) for (const id of (s.l.own || [])) n.set(id, (n.get(id) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => held.byId.get(id)).filter(Boolean).map(p => ({ h: p.handle, name: p.name || p.handle, id: N(p.id) })); };
  async function weighed(all, body) {
    const rows = top(body), map = (Array.isArray(body.map) ? body.map : []).map(k => (FIELDS.includes(k) ? k : '')); if (!rows.length) throw Say(Sx('SayThatFileHoldsNoRows', "That file holds no rows")); for (const k of ['TransactionDate', 'TransactionAmount']) if (!map.includes(k)) throw Say(k === 'TransactionDate' ? Sx('SaySayWhichColumnIsTheDay', "Say which column is the day") : Sx('SaySayWhichColumnIsTheMoneyThatCameIn', "Say which column is the money that came in"));
    const title = titleOf(body), got = read({ rows, map, who: bank.payers().find(p => p === body.payer), heads: (Array.isArray(body.heads) ? body.heads : []).map(h => line(h).slice(0, 120)), title }), files = new Set(all.sources.filter(c => c.adapter && low(c.adapter.born) === low(BORN)).map(c => N(c.id)));
    // (what another source brought in already: as many of one day and sum as it has)
    const had = new Map(); for (const p of all.pays) if (!files.has(N(p.from))) { const k = p.date + ' ' + p.cents; had.set(k, [...(had.get(k) || []), p]); } let twice = 0; const from = new Map(), came = [];
    for (const x of whose(got.came, all.stays)) { const its = had.get(x.day + ' ' + x.cents), p = its && its.shift(); if (p) { twice++; const c = all.sources.find(c => N(c.id) === N(p.from)); if (c) from.set(c.name, (from.get(c.name) || 0) + 1); } else came.push(x); }
    return { title, came, out: got.out, odd: got.odd, twice, from: [...from.keys()] };
  }
  const told = w => {
    const by = new Map(), paid = new Map(); for (const x of w.came) { by.set(x.cur, (by.get(x.cur) || 0) + x.cents); const p = bank.payer(x.text, x.details, x.category); if (p) paid.set(p.name, (paid.get(p.name) || 0) + 1); } const days = w.came.map(x => x.day).sort();
    return { n: w.came.length, sums: [...by].map(([cur, cents]) => ({ cur, cents })).sort((a, b) => b.cents - a.cents), from: days[0] || '', to: days[days.length - 1] || '', named: w.came.filter(x => x.stay).length, paid: [...paid].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n), out: w.out, odd: w.odd, twice: w.twice, already: w.from,
      first: [...w.came].sort((a, b) => !!b.stay - !!a.stay).slice(0, MOST.shown).map(x => ({ day: x.day, cents: x.cents, cur: x.cur, text: x.text, code: x.code, t: x.stay ? x.stay.l.t : undefined })) };
  };
  /** POST /api/reconciliation { do: 'file' } @param {any} site @param {any} me @param {any} all what this member looks after (7930782.js) @param {any} held the spaces there are
      @param {{ name?: string, rows?: any[][], heads?: string[], map?: string[], payer?: string, space?: string, yes?: boolean }} body the first rows of the file alone (no `map`): which column is which. All of them, with the map: what came in. And `yes`: it is brought in, for that space,
      '' for whoever drops it alone. `payer`: who paid what the file says that of for no row */
  return async function file(site, me, all, held, body) {
    const spaces = spacesOf(all, held); if (!body.map) { const rows = top(body); if (!rows.length) throw Say(Sx('SayThatFileHoldsNoRows', "That file holds no rows")); return { ok: true, ...look(rows), fields: await fields(), payers: bank.payers(), spaces: spaces.map(({ h, name }) => ({ h, name })), most: MOST.rows }; }
    const w = await weighed(all, body); if (!body.yes) return { ok: true, ...told(w) };
    if (!w.came.length) throw Say(Sx('SayNoMoneyCameInByThatFile', "No money came in by that file")); const space = body.space ? spaces.find(s => low(s.h) === low(body.space)) : null; if (body.space && !space) throw Say(Sx('SayThatIsNoSpaceAFileCanBeFor', "That is no {space} a file can be for"));
    const own = async () => (await pms.overview(me, { of: 'PMSTransactions' })).find(c => c.own && c.adapter && low(c.adapter.born) === low(BORN) && (space ? (c.spaces || []).map(N).includes(space.id) : !(c.spaces || []).length)); let conn = await own();
    if (!conn) { const [app] = await mench.entities(q, { id: (await born.idsOf(q, [BORN]))[low(BORN)] }, 'handle'); await pms.connect(site, me, { pms: app && app.handle, spaces: space ? [space.h] : [], permissions: { PMSTransactions: 'read' } }); conn = await own(); } if (!conn) throw Say(Sx('SayThatCouldNotBeWrittenJustNowTryAgainInAMomen7gok', "That could not be written just now. Try again in a moment"));
    const row = { made: 0, changed: 0, same: 0 }; for (let i = 0; i < w.came.length; i += AT_ONCE) { const r = await pms.take(conn.id, 'PMSTransactions', w.came.slice(i, i + AT_ONCE).map(bank.shape)); if (!r) throw Say(Sx('SayThatCouldNotBeWrittenJustNowTryAgainInAMomen7gok', "That could not be written just now. Try again in a moment")); for (const k of Object.keys(row)) row[k] += r[k] || 0; }
    log('[reconcile] member ' + me.id + ' dropped a file: ' + w.came.length + ' transactions for connection ' + conn.id + ', ' + row.made + ' of them new'); return { ok: true, n: w.came.length, made: row.made, connection: conn.handle };
  };
};
Object.assign(module.exports, { adapter, look, read, whose, dayIn, dayFirst, centsIn, FIELDS });
