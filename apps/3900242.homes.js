// @ts-check
// The homes somebody may ask something for, and how one is found: what the forms of the reports pick from. What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever looks after a home seldom reads the connection that brought it in: a cleaner is placed in a project of their own, and the connection is shared with one above it. They still say which home an order or an
   expense is for. So they are given what it is called, and nothing else that its connection knows.

     which     the listings Genie is on for that are active at their PMS, or whose last guest has not left yet, of every connection shared with a project the member is in, or with one above it. A multi-unit is none of
               them: its units are. Listings that are mapped as the same arbitrage are one home, by the name it has there, since what is broken, bought or paid for in one of them is so in all (apps/3900242.js)
     found     by what is typed of its nickname, its title and its address, and of what the fields under @ListingsAreFoundBy hold, such as the check-in instructions, where the address a guest is given often stands.
               Of those only the address is looked at (addressIn): a door code beside it finds no home, so nobody comes to know one by trying. All of it is looked for here, and no page is sent it
     shown     its nickname, that of its multi-unit, its city, and what else the same home is listed as
     offered   of all these, those a member may pick from: the homes their own projects clean. What names a home besides, such as a task they were given there, leads to it whoever cleans it
     beside    the same by their nicknames, among the names that are offered to whoever types an @

   What is typed need not be whole or exact: "35 ave" finds 2131 35th Avenue, and a word of five letters or more may have one wrong. */
const mench = require('../interactions'), entities = require('../entities'), spaces = require('../spaces'), zones = require('../zones'), { made } = require('../memory'), { homesOf, headsOf } = /** @type {any} */ (require('./3900242'));
const N = Number, LIST = 'ListingsAreFoundBy', HOURS = require('../numbers')({ due: 'HourACleaningIsDue', starts: 'HourACleaningStarts' }), MOST = require('../numbers')({ names: 'NamesSuggestedWhileTyping' }), SOON = 400, LATE = 2500;      // how long names that were found wait for the homes, in milliseconds, and how long nothing but homes is waited for
/** @typedef {{ id: number, h: string, t: string, parent: string, city: string, cur: string, at: number[], team: string[][], own?: boolean, waits?: boolean, day?: string, next?: string, later?: string, zone?: string, words: { w: string, n: number }[], also: string[], all: { id: number, h: string, t: string }[] }} Home */

/* ---------- pure ---------- */
/** a text as the words and the numbers in it, "35th Ave" as 35, th and ave @param {any} text @returns {string[]} */
const split = text => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/\p{L}+|\p{N}+/gu) || [];
const isNumber = (/** @type {string} */ w) => /^\p{N}/u.test(w);
/** may one stand for the other: a number that begins as the other does, a word that begins so, or that the other begins ("street" and "st") @param {string} typed @param {string} word */
const begins = (typed, word) => word.startsWith(typed) || (!isNumber(typed) && !isNumber(word) && word.length > 1 && typed.startsWith(word));
/** The address in a text that says more: what stands from the first to the last word it shares with the address that is known, with up to three before them, a unit's number and a street's. A text that shares fewer than two
    words with it says no address @param {string} text @param {string} known @returns {string[]} */
function addressIn(text, known) {
  const of = split(known).filter(w => isNumber(w) || w.length > 2), out = /** @type {string[]} */ ([]);
  for (const part of String(text || '').split(/[\r\n;:!?()[\]|]+|\.\s|<[^>]*>/)) {
    const words = split(part), at = words.flatMap((w, i) => (of.some(k => k === w || (!isNumber(w) && w.length > 2 && begins(w, k))) ? [i] : []));
    if (at.length > 1) out.push(...words.slice(Math.max(0, at[0] - 3), at[at.length - 1] + 1));
  }
  return [...new Set(out)];
}
/** is this word that one with one letter wrong, missing or too many, or two that changed places? @param {string} a @param {string} b */
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
/** How well a home fits what is typed: 0 where one of the words finds nothing in it @param {{ words: { w: string, n: number }[] }} home @param {string[]} typed */
function fits(home, typed) {
  let sum = 0;
  for (const t of typed) { let best = 0; for (const { w, n } of home.words) { const is = w === t ? 4 : w.startsWith(t) ? 3 : begins(t, w) ? 1 : t.length > 4 && !isNumber(t) && (near(t, w) || near(t, w.slice(0, t.length))) ? 1 : 0; if (is * n > best) best = is * n; } if (!best) return 0; sum += best; }
  return sum;
}
/** Those that fit, the best first; with nothing typed, all of them in their order @template {Home} T @param {T[]} list @param {string} typed @param {number} most @returns {T[]} */
function find(list, typed, most) {
  const words = split(typed); if (!words.length) return list.slice(0, most);
  return list.map((home, i) => ({ home, i, n: fits(home, words) })).filter(x => x.n).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, most).map(x => x.home);
}
/** the words a home is found by, each with how much it says of it: its nickname the most @param {any} r */
const wordsOf = r => { const out = new Map(), put = (/** @type {string[]} */ list, /** @type {number} */ n) => { for (const w of list) if (!((out.get(w) || 0) >= n)) out.set(w, n); };
  put(split(r.t + ' ' + (r.nick || '')), 3); put(split(r.address), 2); put((r.more || []).flatMap((/** @type {string} */ x) => addressIn(x, r.address)), 2); put(split(r.parent), 2); put(split(r.title), 1); return [...out].map(([w, n]) => ({ w, n })); };

/** The day "at the next checkout" means for a home: the day its next guest leaves. On such a day that holds until a cleaning starts there (@HourACleaningStarts): from then on whoever is in the home is there for that
    checkout, and the next one is the one after. '' where none is booked, undefined while the stays are still being read @param {{ day?: string, next?: string, later?: string, zone?: string }} home @param {number} [now] */
const nextOut = (home, now = Date.now()) => (home.next && home.next === home.day && home.later !== undefined && zones.timeIn(home.zone || undefined, now) >= zones.oclock(HOURS.starts) ? home.later : home.next);

/** The homes some listings are: each one listing, or all that are mapped as the same arbitrage. Multi-units are left out, save as the name of such a home. A home that is listed more than once is found by the words of
    each, and its next guest checks out when the first of theirs does @param {any[]} rows @param {{ a: number, b: number }[]} ties @returns {any[]} */
function asOne(rows, ties) {
  return homesOf(rows.map((/** @type {any} */ r) => ({ ...r, up: r.pid || 0 })), ties).filter((/** @type {any[]} */ of) => of.length > 1 || !of[0].multi).map((/** @type {any[]} */ of) => {
    const [first, ...rest] = [...headsOf(of)].sort((a, b) => Number(!!a.multi) - Number(!!b.multi)), next = of.map(x => x.next).filter(Boolean).sort()[0], later = of.map(x => x.later).filter(Boolean).sort()[0], words = new Map(); for (const { w, n } of of.flatMap(x => x.words)) if (!((words.get(w) || 0) >= n)) words.set(w, n);
    return { ...first, cur: first.cur || (of.find(x => x.cur) || {}).cur || '', ...(first.next === undefined ? {} : { next: next || '', later: later || '' }), words: [...words].map(([w, n]) => ({ w, n })), at: [...new Set(of.flatMap(x => x.at))], team: of.flatMap(x => x.team || []), own: of.some(x => x.own) || undefined, waits: of.every(x => x.waits) || undefined, also: (rest.length ? rest : of.filter(x => x !== first)).map(x => x.t), all: of.map(({ id, h, t }) => ({ id, h, t })) };
  });
}

/* `around`: the connections shared with a project the member is in or with one above it (apps/3900164.js); `choices`: the listings Genie is on for of some of a member's connections, and `stays`: every stay at the homes of theirs (both
   apps/3900176.js) */
/** @param {{ q: Mench.Query, around: (me: any) => Promise<any[]>, choices: (me: any, conns: number[], how: any) => Promise<any>, stays?: (me: any) => Promise<any> }} x */
module.exports = ({ q, around, choices, stays = async () => null }) => {
  const fields = () => made('what a listing is found by', async () => (((await entities.tree(q, LIST)) || {}).kids || []).map((/** @type {any} */ x) => N(x.id)));
  /** Every home of a member: { rows, checkouts: whether the reservations are read }, null while the listings are. `next`: each with the day its next guest checks out
      @param {any} me @param {{ next?: boolean }} [how] @returns {Promise<{ rows: Home[], checkouts?: boolean } | null>} */
  const of = async (me, { next = false } = {}) => (!me ? { rows: [] } : made('the homes of ' + me.id + (next ? ', each with its next check-out' : ''), () => read(me, next),
    { of: got => [me.id, ...(got ? got.conns : [])], lasts: got => (!got || (next && got.checkouts === false) ? 0 : 300000) }));      // (what is still being read is not kept)
  /** @param {any} me @param {boolean} next */
  async function read(me, next) {
    const conns = await around(me), p = await spaces.now(), theirs = new Set((await spaces.told(me)).map(t => t.id)), by = new Map(), out = new Map(), ties = /** @type {any[]} */ ([]), finds = conns.length ? await fields() : []; let checkouts = true;
    for (const c of conns) by.set(c.creator, [...(by.get(c.creator) || []), c]);
    for (const [keeper, list] of by) {      // (read as whoever keeps the connections: the member may read none of what they brought in)
      const got = await choices({ id: keeper }, list.flatMap((/** @type {any} */ c) => [c.id, ...(c.kin || [])]), { next, active: true, finds, ties: true, teams: true }); if (!got) return null; if (next && !got.checkouts) checkouts = false; ties.push(...(got.ties || []));
      for (const r of got.rows) if (!out.has(r.id)) out.set(r.id, { id: r.id, h: r.h, t: r.t, pid: r.pid, multi: !!r.multi, parent: r.parent || '', city: r.city || '', cur: String(r.cur || '').toUpperCase(), ...(next ? { day: r.day, next: r.next, later: r.later, zone: r.zone } : {}), words: wordsOf(r), team: [r.team || []], own: keeper === N(me.id), waits: !!r.waits,
        // the projects its connections are shared with, the nearest to its people first
        at: [...new Set(list.filter((/** @type {any} */ c) => [c.id, ...(c.kin || [])].some(id => (r.by || []).includes(N(id)))).flatMap((/** @type {any} */ c) => c.spaces || []).map(N))].filter(id => theirs.has(id)).sort((a, b) => spaces.level(p, b) - spaces.level(p, a)) });
    }
    return { rows: asOne([...out.values()], ties), checkouts: next ? checkouts : undefined, conns: conns.flatMap((/** @type {any} */ c) => [c.id, ...(c.kin || [])]) };
  }
  /** Of the homes of a member (`of`), those they are offered, in the same order: the ones the projects they are placed in clean. A listing says in its Cleaning Task Group which project cleans it, and after that who of it does.
      - Whoever opens a project the home came in for, or made its connection, is offered it, whoever cleans it; and so is whoever its listing names.
      - Everybody else is placed under such a project. Of their own and the ones between, the nearest that cleans anything, itself or by a project under it, offers what it cleans. With it come the homes of the same cities that name no
        project yet, since somebody may be standing in one, and none of the listings where reservations only wait for a home. Where none of these projects cleans, as in an office, all are offered
      @param {any} me @param {{ rows: Home[] } | null} got @returns {Promise<Home[]>} */
  async function offered(me, got) {
    if (!me || !got) return []; const p = await spaces.now(), { in: placed, opens } = await spaces.of(me), low = (/** @type {any} */ v) => String(v || '').toLowerCase(), named = new Map([...p.byId.values()].map(t => [low(t.handle), N(t.id)])), self = low(me.handle);
    const out = /** @type {Set<Home>} */ (new Set()), cleaned = /** @type {Map<number, Home[]>} */ (new Map()), free = /** @type {Home[]} */ ([]), came = new Set(got.rows.flatMap(x => x.at)), put = (/** @type {Home[]} */ list) => { for (const x of list) out.add(x); };
    for (const x of got.rows) {
      const by = new Set(x.team.map(l => N(named.get(l[0]))).filter(Boolean)); if (!by.size && !x.waits) free.push(x);
      for (const id of new Set([...by].flatMap(t => [t, ...spaces.above(p, t)]))) cleaned.set(id, [...(cleaned.get(id) || []), x]);
      if (x.own || x.at.some(id => opens.has(id)) || (self && x.team.some(l => l.includes(self)))) out.add(x);
    }
    for (const m of placed.keys()) {
      const way = [N(m), ...spaces.above(p, m)], end = way.findIndex(id => came.has(id)); if (end < 0) continue;      // (none of these homes came in for this one, or for one above it)
      const theirs = cleaned.get(way.slice(0, end).find(id => cleaned.has(id)) || 0), cities = new Set((theirs || []).map(x => low(x.city)).filter(Boolean));
      put(theirs ? [...theirs, ...free.filter(x => cities.has(low(x.city)))] : got.rows.filter(x => x.at.some(id => way.includes(id))));
    }
    return got.rows.filter(x => out.has(x));
  }
  const shown = (/** @type {Home} */ { h, t, parent, city, day, next, later, zone, also }) => ({ h, t, parent: parent || undefined, city: city || undefined, also: also.length ? also : undefined, day, next: nextOut({ day, next, later, zone }) });      // (next: what a report that waits for the next checkout waits for)
  /** the one of this handle, or of exactly this nickname, whichever of its listings that is @param {any} me @param {any} what @param {{ next?: boolean }} [how] @returns {Promise<Home | null>} */
  async function one(me, what, how) { const want = String(what || '').replace(/^@/, '').trim().toLowerCase(), got = want ? await of(me, how) : null; return (got && (got.rows.find(x => x.all.some(y => y.h.toLowerCase() === want)) || got.rows.find(x => x.all.some(y => y.t.trim().toLowerCase() === want)))) || null; }
  /** the one that some entities are about, by their numbers: what a task names, such as the listing it cleans @param {any} me @param {number[]} ids @returns {Promise<Home | null>} */
  async function among(me, ids) { const got = me && ids.length ? await of(me) : null, some = new Set(ids.map(N)); return (got && got.rows.find(x => x.all.some(y => some.has(y.id)))) || null; }
  /** what those of these entities that are such homes are called: entity → nickname @param {any} me @param {number[]} ids @returns {Promise<Map<number, string>>} */
  async function called(me, ids) { const got = me && ids.length ? await of(me) : null, some = new Set(ids.map(N)); return new Map(((got && got.rows) || []).flatMap(x => x.all.filter(y => some.has(y.id)).map(y => /** @type {[number, string]} */ ([y.id, y.t])))); }
  /** Who comes next to the home some entities are about, such as the listing and the stay a cleaning names: { in, out, guests }, how many guests and from which day to which, and nothing of who they are. Without one that is booked: { sleeps }, how
      many the home takes. It is the first stay that begins once the one they name is over, or else on `day`, which is never before today there. Nothing where they name no home the member looks after, or while the stays are still being read
      @param {any} me @param {number[]} ids @param {string} [day] @returns {Promise<{ in?: string, out?: string, guests?: number, sleeps?: number } | undefined>} */
  const comes = async (me, ids, day = '') => (await ahead(me, [{ ids, day }]))[0];
  // every stay at the homes around a member, as whoever keeps the connections has them: one book for each of those who keep some, without the ones that are still being read
  async function booksOf(/** @type {any} */ me) {
    const by = new Map(), books = []; for (const c of await around(me)) by.set(c.creator, [...(by.get(c.creator) || []), c.id, ...(c.kin || [])]);
    for (const [keeper, conns] of by) { const book = await made('every stay at the homes ' + keeper + ' keeps', () => stays({ id: keeper }), { of: conns, lasts: got => (got ? Infinity : 0) }); if (book) books.push(book); }
    return books;
  }
  /** The stay that something in a home is about: { id, h: its handle, in, out }. It is the one `is` names, by its handle, where that is a stay at this home; else, unless only a named one counts (`only`), whoever's is on now, by the clock there. On a
      day one guest leaves and another comes, that is whoever leaves until the cleaning between them is due, and whoever comes from then on. null where there is none, undefined while the stays are still being read
      @param {any} me @param {Home} home @param {{ is?: string, only?: boolean, now?: number }} [about] @returns {Promise<{ id: number, h: string, in: string, out: string } | null | undefined>} */
  async function here(me, home, { is = '', only = false, now = Date.now() } = {}) {
    const books = await booksOf(me), [said] = is ? await mench.entities(q, { named: is.replace(/^@/, '').toLowerCase() }, 'id') : []; if (!books.length) return undefined;
    for (const book of books) {
      const at = home.all.map(x => book.home(x.id)).find(Boolean), zone = book.zone(home.id) || undefined, today = zones.dayIn(zone, now); if (!at) continue;
      const its = book.stays.filter((/** @type {any} */ s) => s.home === at && s.taken && s.in && s.out), own = said && its.find((/** @type {any} */ s) => N(s.id) === N(said.id)), on = its.filter((/** @type {any} */ s) => s.in <= today && s.out >= today);
      const find = (/** @type {(s: any) => boolean} */ one) => on.find(one), goes = find(s => s.in < today && s.out === today), comes = find(s => s.in === today && s.out > today);
      const stay = own || (only ? null : find(s => s.in < today && s.out > today) || (goes && comes ? (zones.timeIn(zone, now) < zones.oclock(HOURS.due) ? goes : comes) : goes || comes || on[0])), [r] = stay ? await mench.entities(q, { id: N(stay.id) }, 'handle') : [];
      return r ? { id: N(stay.id), h: r.handle, in: stay.in, out: stay.out } : null;
    }
    return null;
  }
  /** the same of several at once, such as every task a phone takes along (apps/3901682.phone.js): what the stays are read for once @param {any} me @param {{ ids: number[], day?: string }[]} asks
      @returns {Promise<({ in?: string, out?: string, guests?: number, sleeps?: number } | undefined)[]>} */
  async function ahead(me, asks) {
    const got = me && asks.some(x => x.ids.length) ? await of(me) : null, homeOf = asks.map(x => { const some = new Set(x.ids.map(N)); return (got && got.rows.find(r => r.all.some(y => some.has(y.id)))) || null; }); if (!homeOf.some(Boolean)) return asks.map(() => undefined); const books = await booksOf(me);
    return asks.map(({ ids, day = '' }, n) => {
      const home = homeOf[n], some = new Set(ids.map(N)); if (!home) return undefined;
      for (const book of books) {
        const at = home.all.map(x => book.home(x.id)).find(Boolean); if (!at) continue; const own = book.stays.find((/** @type {any} */ s) => some.has(s.id)), today = zones.dayIn(book.zone(home.id) || undefined), from = own ? own.out : day > today ? day.slice(0, 10) : today;
        const [next] = book.stays.filter((/** @type {any} */ s) => s.home === at && s.taken && s !== own && s.in >= from).sort((/** @type {any} */ a, /** @type {any} */ b) => a.in.localeCompare(b.in));
        return next ? { in: next.in, out: next.out, guests: next.guests } : { sleeps: book.sleeps(at) };
      }
      return undefined;
    });
  }
  /** GET /api/homes?find=&next=&is=&of=: of those the member is offered the ones that fit what is typed, as a page shows them, and `part` where there are more than they are offered; `is`: the one a link names, offered or not; `only`: the numbers of the ones a form is for, such as those whose inventory was set (?of=inventory)
      @param {any} me @param {{ find?: string, next?: any, is?: string, only?: Set<number> }} [query] */
  async function page(me, query = {}) {
    if (!me) return { signin: true }; const { only } = query, next = !!query.next, got = await of(me, { next }); if (!got) return { ok: true, loading: true, rows: [] };
    const fits$ = (/** @type {Home} */ x) => !only || only.has(x.id), rows = (await offered(me, got)).filter(fits$), told = { total: rows.length, checkouts: got.checkouts, ...(rows.length < got.rows.filter(fits$).length ? { part: true } : {}) };
    if (query.is) { const x = await one(me, query.is, { next }); return { ok: true, rows: x && fits$(x) ? [shown(x)] : [], ...told }; }
    return { ok: true, rows: find(rows, String(query.find || ''), 30).map(shown), ...told };
  }
  /** Names as they are offered to somebody who types an @ (publish.js, suggest), and among them the homes they may pick from, each by its nickname: { sign, name: its handle, title: its nickname, cover, home: where it is }. With a number in what is typed
      the homes come first, since hardly anybody's name has one. Otherwise the likeliest name does, where it begins so, and after it the homes whose nickname fits, half of the list at the most. One that is found by its address alone comes last, where the names leave room.
      Listings that are still being read hold no name up, and the next letter finds them @param {any} me @param {any[]} names @param {string} typed @returns {Promise<any[]>} */
  async function beside(me, names, typed) {
    const words = split(typed); if (!me || !me.id || me.viaKey || me.viaLoop || !words.length) return names; /** @type {any} */ let timer; const late = new Promise(done => { timer = setTimeout(done, names.length ? SOON : LATE, []); });
    const rows = /** @type {Home[]} */ (await Promise.race([of(me).then(got => offered(me, got)), late]).catch(() => [])); clearTimeout(timer);
    const hit = find(rows, typed, MOST.names), number = words.some(isNumber), called = new Set(hit.filter(x => number || fits({ words: split(x.t).map(w => ({ w, n: 1 })) }, words)).slice(0, Math.ceil(MOST.names / 2)));
    const row = (/** @type {Home} */ x) => ({ sign: '@', name: x.h, title: x.t, cover: '', home: [x.parent, x.city].filter(Boolean).join(' · ') }), low = (/** @type {any} */ v) => String(v || '').trim().toLowerCase(), just = names.filter(x => low(x.name) === low(typed)), rest = names.filter(x => !just.includes(x)), starts = (/** @type {any} */ x) => low(x.name).startsWith(low(typed)) || split(x.title).some(w => w.startsWith(words[0])), top = !number && !just.length && rest.length && starts(rest[0]) ? 1 : 0;
    return [...just, ...rest.slice(0, top), ...hit.filter(x => called.has(x)).map(row), ...rest.slice(top), ...hit.filter(x => !called.has(x)).map(row)].slice(0, MOST.names);
  }
  /** Which project of a list something for a home goes to: of those of the company the home belongs to, the one nearest to where the member is placed, and otherwise the nearest to the home. 0 where there is none
      @param {any} me @param {Home} home @param {Set<number>} among */
  async function goesTo(me, home, among) {
    const p = await spaces.now(), [at] = home.at; if (!at) return 0; const mine = [...(await spaces.of(me)).in.keys()], own = [at, ...spaces.under(p, at, true)], some = own.filter(id => among.has(id));
    if (!some.length) return spaces.nearest(p, at, among); if (some.length === 1) return some[0];
    for (const m of mine) if (own.includes(m)) { const got = spaces.nearest(p, m, new Set(some)); if (got) return got; } return some[0];
  }
  return { of, offered, beside, one, among, called, comes, ahead, here, page, goesTo, shown };
};
Object.assign(module.exports, { split, addressIn, near, fits, find, wordsOf, asOne, nextOut });
