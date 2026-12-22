// Today (@Today): the first page of Genie's menu. Its files carry this working name until the app's user has its id on mench.com.
/* Today (Shervin, 18 December 2026, 6:07 am: "I want to give them a dashboard with their main menu on the left (where they can
   navigate the entire core intelligence of their business and be able to control everything)"; 22 December 2026, 1:18 pm:
   "Build the 18 December menu as it is ... I start with Today"). What Mench is: https://mench.com/about

   One day of the homes Genie is on for, on one page: what needs the member now, who arrives, and who leaves with the clean
   that follows. Today, or tomorrow. It reads what other apps keep and writes nothing; each line opens where the thing is
   settled. No AI is asked for anything here.

     needs     the number beside it in the menu is their sum, for today:
                 guests    guests who had the last word (Messages, Waiting)
                 cleans    checkouts whose clean is missing, doubled or due on another day, or has nobody on it (Task Mapper)
                 units     arrivals the PMS still holds on a multi-unit (Unassign)
                 unpaid    arrivals who still owe the team money. Never an Airbnb guest, who paid Airbnb (portfolio.js owesOf)
                 issues    problems reported in a home whose owner has not been told (issues.js)
     arrivals  when they plan to come, for how long, through whom; whether somebody leaves the same home that day
     departures  when they plan to go, how the clean stands and who does it, and when the next guest comes that day

   The day is Vancouver's, as every checkout and clean is (checkout.js). */
'use strict';
const C = require('./checkout');
const { LOOK } = require('./apps/7691979');
const NEEDS = ['guests', 'cleans', 'units', 'unpaid', 'issues'];

// how the clean of a checkout stands, from its line of Task Mapper: { state, tasks: [{ hashtag, state, people }], look }
function cleanOf(r) {
  const tasks = (r.tasks || []).map(t => ({ hashtag: t.hashtag, title: t.title, state: t.state, closed: !!t.closed || /^(finished|cancelled)$/i.test(t.state || ''), start: String(t.start || '').slice(11, 16), due: String(t.due || '').slice(11, 16), people: (t.people || []).map(p => p.name) }));
  const open = tasks.filter(t => !t.closed), nobody = open.length > 0 && !open.some(t => t.people.length);
  return { state: r.state, tasks, nobody: nobody || undefined, look: LOOK.has(r.state) || nobody || undefined };
}
// what needs somebody: { guests, cleans, units, unpaid, issues }, each a number (guests: null while it is not known yet)
const needsOf = ({ arrivals = [], departures = [], waits = 0, issues = 0 }) => ({ guests: waits, cleans: departures.filter(x => x.clean && x.clean.look).length, units: arrivals.filter(x => !x.given).length, unpaid: arrivals.filter(x => x.owes).length, issues: issues || 0 });
const sum = needs => NEEDS.reduce((n, k) => n + (Number(needs[k]) || 0), 0);

module.exports = ({ portfolio, taskMapper, inbox, genie, issues = null, now = Date.now }) => {
  // no page waits long for a number of another app's: null when it is not there in time
  const soon = (p, ms = 2500) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => { const t = setTimeout(() => r(null), ms); if (t.unref) t.unref(); })]);
  // GET /api/today?day=today|tomorrow
  async function page(site, me, { day } = {}) {
    if (!me) return { signin: true };
    const today = C.todayIn(now()), which = day === 'tomorrow' ? 'tomorrow' : 'today', at = which === 'today' ? today : C.addDays(today, 1);
    const [book, map, waits, drafts, broken] = await Promise.all([portfolio.dayBook(me, { day: at }), taskMapper.page(site, me, { days: 7 }).catch(() => null),
      which === 'today' ? soon(inbox.waiting(me)) : 0, which === 'today' ? soon(genie.count(me)) : 0, issues && which === 'today' ? soon(issues.untold(me)) : 0]);
    if (!book) return { ok: true, loading: true };
    if (book.none) return { ok: true, none: true };
    const cleans = new Map(((map && map.rows) || []).map(r => [r.b.h, cleanOf(r)]));
    const departures = book.departures.map(x => ({ ...x, clean: cleans.get(x.h) || null })), turned = new Map(departures.map(x => [x.listing.h, x.clean]));
    const arrivals = book.arrivals.map(x => x.turn ? { ...x, clean: turned.get(x.listing.h) || null } : x), needs = needsOf({ arrivals, departures, waits, issues: broken });
    return { ok: true, which, ...book, arrivals, departures, needs, total: sum(needs), drafts: drafts || 0, late: waits === null || !map || !!map.loading || undefined };
  }
  // the number beside it in the menu: what needs the member today. null while the bookings are still being read
  async function count(site, me) { const r = await soon(page(site, me), 4000); return r && r.ok && !r.loading ? r.total || 0 : null; }
  return { page, count };
};
Object.assign(module.exports, { NEEDS, cleanOf, needsOf, sum });
