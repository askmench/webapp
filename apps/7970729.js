// App 7970729 on mench.com: Today (@Today). What Mench is, in full: https://mench.com/about
'use strict';
/* One day of the homes Genie is on for, on one page, to be read every morning: what needs the member now, who arrives, who leaves and how the cleaning that follows stands, the guests who wait for an answer, what is to be
   fixed, and the money that is late. Today, or tomorrow, by the clock where each home stands; or any other day, by its date. It reads what other apps keep and writes nothing, and each line opens where the thing is settled. No AI model is asked anything.

     needs    what needs somebody today. The number beside Today in the left menu is the sum of it:
                guests   conversations whose guest waits for an answer (Messages)
                cleans   departures whose cleaning is missing, there twice, due on another day, or given to nobody (Task Mapper)
                units    arrivals that name a building, and no unit of it (Unassigned)
                fix      reports of something broken that are due by that day (Fix)
                leads    people to be won whose next step is due (Leads, in People)
                more     what guests asked for beside their stay that waits for an answer, and nights that were agreed to and are not in the calendar yet (Upsells)
                owed     guests who arrive, or are staying, and have not paid all of it: those who pay the host themselves, as whoever booked directly does
     payouts  what is overdue in Payout Monitor (apps/7930782.js): the number beside it, over as many days back as it opens on. They are said with the money that is late, and are not in that sum: none of them is of today
     late     what another app was still reading: said, and never taken for nothing

   A day that is over needs nobody any more. It says what was: who came, who left and who cleaned after them, who slept there on, and what was reported, what was fixed and what was spent on that day (`reported`, `fixed`, `spent`), each as far as the
   member may read it in its own app. What stands there is what Mench holds today of that day: a reservation that was called off since is none of it. */
const zones = require('../zones');
const NEEDS = ['guests', 'cleans', 'units', 'fix', 'owed', 'more', 'leads'], N = Number;
const SHOWS = require('../numbers')({ lines: 'LinesOfAPartOfToday' });      // of the guests who wait, of what is to be fixed, and of late payouts: how many are shown before the rest is opened in its own app

/** How the cleaning after a departure stands, from its line of Task Mapper, which says itself whether somebody has to look at it: { state, tasks: [{ hashtag, title, state, closed, people }], nobody: its open task is given to nobody, look: somebody has to look at it } @param {any} r */
function cleanOf(r) {
  const tasks = (r.tasks || []).map((/** @type {any} */ t) => ({ hashtag: t.hashtag, title: t.title, state: t.state, closed: t.state === 'Finished' || t.state === 'Cancelled', people: (t.people || []).map((/** @type {any} */ p) => p.name) }));
  const open = tasks.filter((/** @type {any} */ t) => !t.closed), nobody = open.length > 0 && !open.some((/** @type {any} */ t) => t.people.length);
  return { state: r.state, tasks, nobody: nobody || undefined, look: !!r.look || nobody || undefined };
}
/** What needs somebody, each a number; null where it is not known yet @param {any} x @returns {Record<string, number | null>} */
const needsOf = ({ arrivals = [], departures = [], staying = [], guests = 0, fix = 0, more = 0, leads = 0 }) => ({ guests, cleans: departures.filter((/** @type {any} */ x) => x.clean && x.clean.look).length, units: arrivals.filter((/** @type {any} */ x) => !x.given).length, fix,
  owed: [...arrivals, ...staying].filter(x => x.owes).length, more, leads });
/** is this the date of a day? @param {any} v */
const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Date.parse(String(v)));
const after = (/** @type {string} */ day) => new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10);
const sum = (/** @type {Record<string, any>} */ needs) => NEEDS.reduce((n, k) => n + (N(needs[k]) || 0), 0);

/* `portfolio`: the reservations of a day (dayBook); `cleanings`: Task Mapper (7691979.js); `inbox`: Messages (3541686.js); `genie`: Genie AI, how many answers it has ready; `fixes`: { app, open, written, closed }: Fix, an app whose page is said on Mench, by the handle it was born with, what is open in it for a member, and what was reported and what was
   finished there on a day (apps/7938657.js); `spent(me, day)`: what was spent on a day (apps/7703504.js); `zone()`: the clock of the site;
   `payouts`: what is overdue in Payout Monitor, and of which channels the guests pay the host themselves (7930782.js, late, direct); `stays`: when guests come and go, by what they said on
   the page of their stay and by what was agreed with them (7966811.js, arrivals; 7970737.js, hours), and `asks`: how many things they asked for beside it that wait for a member (7970737.js, count); `people`: whom a member would like to win and has
   something to do with by that day (5699101.leads.js, due) */
/** @param {any} at */
module.exports = ({ portfolio, cleanings, inbox, genie, fixes, payouts, stays, spent = async () => ({ rows: [], sums: {} }), zone = async () => 'UTC', now: clock = Date.now, people = { due: async () => ({ n: 0, rows: [] }) } }) => {
  // no page waits long for what another app is still reading: null where it is not there in time
  const soon = (/** @type {any} */ p, ms = 4000) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(done => { const t = setTimeout(() => done(null), ms); if (t.unref) t.unref(); })]);
  /** What the day holds, and what needs somebody in it. null while the reservations are still being read @param {any} site @param {any} me @param {boolean} now today, and no other day @param {string} [date] that day, neither today nor tomorrow @returns {Promise<any>} */
  async function read(site, me, now, date = '') {
    const [book, map, box, open, more, won] = await Promise.all([portfolio.dayBook(me, { ...(date ? { date } : { shift: now ? 0 : 1 }), direct: payouts.direct, says: (/** @type {any} */ who) => stays.hours(me, who) }), soon(cleanings.page(site, me, date ? { day: date } : {}), 9000), now ? soon(inbox.list(site, me, { kind: 'Conversations', order: 'oldest' })) : { matching: 0, threads: [] }, soon(fixes.open(me)), now ? soon(stays.asks(me)) : 0, now ? soon(people.due(me, SHOWS.lines)) : { n: 0, rows: [] }]);
    if (!book || book.none) return book; const cleans = new Map(((map && map.rows) || []).map((/** @type {any} */ r) => [r.b.h, cleanOf(r)])), departures = book.departures.map((/** @type {any} */ x) => ({ ...x, clean: cleans.get(x.h) || null })), before = new Map(departures.map((/** @type {any} */ x) => [x.h, x.clean]));
    const arrivals = book.arrivals.map((/** @type {any} */ x) => (x.turn ? { ...x, turn: true, clean: before.get(x.turn) || null } : x)), fix = open && [...open].sort((/** @type {any} */ a, /** @type {any} */ b) => (a.day || '9').localeCompare(b.day || '9')).map((/** @type {any} */ x) => ({ ...x, due: !!x.day && x.day <= book.day }));
    const waits = box && !box.waiting ? box.threads : null, needs = needsOf({ arrivals, departures, staying: book.staying, guests: waits ? box.matching : null, fix: fix && fix.filter((/** @type {any} */ x) => x.due).length, more, leads: won && won.n });
    return { ...book, arrivals, departures, waits, fix, leads: (won && won.rows) || [], needs, total: sum(needs), late: !map || !!map.loading || waits === null || open === null || more === null || won === null };
  }
  /** A day that is over: what was. `book`: who came and went (dayBook) @param {any} site @param {any} me @param {string} date */
  async function past(site, me, date) {
    const at = await zone(), [book, map, reported, fixed, money] = await Promise.all([portfolio.dayBook(me, { date, direct: payouts.direct, says: (/** @type {any} */ who) => stays.hours(me, who) }), soon(cleanings.page(site, me, { day: date }), 9000), soon(fixes.written(me, date, at)), soon(fixes.closed(me, date, at)), soon(spent(me, date))]);
    if (!book) return { ok: true, loading: true }; if (book.none) return { ok: true, none: true, ...(book.off ? { off: book.off } : {}) }; const cleans = new Map(((map && map.rows) || []).map((/** @type {any} */ r) => [r.b.h, cleanOf(r)]));
    return { ok: true, which: 'past', day: date, homes: book.homes, taken: book.taken, on: book.on, arrivals: book.arrivals.map((/** @type {any} */ x) => ({ ...x, turn: undefined })), departures: book.departures.map((/** @type {any} */ x) => ({ ...x, clean: cleans.get(x.h) || null })), staying: book.staying,
      reported: reported || [], fixed: fixed || [], fixIn: fixes.app, spent: money || { rows: [], sums: {} }, late: !map || !!map.loading || !reported || !fixed || !money || undefined };
  }
  /** GET /api/today?day=tomorrow, or a date: today and tomorrow are the same by theirs @param {any} site @param {any} me @param {{ day?: string }} [query] @returns {Promise<any>} */
  async function page(site, me, { day = '' } = {}) {
    if (!me) return { signin: true }; const date = isDay(day) ? day : '', today = date ? zones.dayIn(await zone(), clock()) : ''; if (date && date < today) return past(site, me, date);
    const which = day === 'tomorrow' || (date && date === after(today)) ? 'tomorrow' : date && date !== today ? 'ahead' : 'today', now = which === 'today';
    const [r, drafts, money] = await Promise.all([read(site, me, now, which === 'ahead' ? date : ''), now ? soon(genie.count(me)) : 0, now ? soon(payouts.late(me, { most: SHOWS.lines })) : { n: 0 }]); if (!r) return { ok: true, loading: true }; if (r.none) return { ok: true, none: true, ...(r.off ? { off: r.off } : {}) };
    return { ok: true, which, day: r.day, homes: r.homes, taken: r.taken, on: r.on, arrivals: r.arrivals, departures: r.departures, staying: r.staying, needs: r.needs, total: r.total, drafts: drafts || 0,
      guests: (r.waits || []).slice(0, SHOWS.lines).map((/** @type {any} */ t) => ({ tag: t.tag, title: t.title, home: t.listing ? t.listing.name : '', time: t.time, says: t.last && t.last.text ? t.last.text : '' })),
      leads: r.leads, fix: now ? (r.fix || []).slice(0, SHOWS.lines) : [], fixes: (r.fix || []).length, fixIn: fixes.app, payouts: { n: (money && money.n) || 0, sums: (money && money.sums) || [], rows: (money && money.rows) || [], days: (money && money.days) || undefined }, late: r.late || money === null || undefined };
  }
  /** The number beside it: what needs this member today. null while the reservations are still being read @param {any} site @param {any} me */
  async function count(site, me) { const r = me && await soon(read(site, me, true), 9000); return r ? r.total || 0 : null; }
  return { page, count };
};
Object.assign(module.exports, { NEEDS, cleanOf, needsOf, sum, isDay });
