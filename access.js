// Access (@Access): how each guest who arrives soon gets in. Its files carry this working name until the app's user has its id on mench.com.
/* Access (Shervin, 18 December 2026, 6:07 am: "I want to give them a dashboard with their main menu on the left"; 22 December 2026,
   1:18 pm: "Build the 18 December menu as it is"). What Mench is: https://mench.com/about

   The arrivals of the coming week, day by day, and for each what is written down to let them in; the ones with nothing are marked.
   What counts is what Genie AI may tell a guest near their stay (apps/7704294.js, How it works): the PMS's own check-in
   instructions, the key code of the booking, and the custom fields whoever runs the team chose to have told from three days before
   the stay. So one choice serves both: a guest Genie can let in is a guest the team has a way in for. The page says which are filled
   in and never a word of what they hold.

   The number beside it in the menu: the guests who arrive within three days with nothing written down. None is shown while no
   custom field has been chosen and most of them have nothing: the way in is then in a field nobody has pointed Genie to. */
'use strict';
const Sx = require('./say');
const DAYS = 7, NEAR = 3;
const daysAhead = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);

module.exports = ({ portfolio, genie, skills }) => {
  // the custom fields the member's teams have told near the stay, each once: [{ id, name, of }]
  async function nearOf(me) {
    const out = new Map();
    for (const p of await skills.projectsOf(me)) for (const f of await genie.tellsFor(p)) if (f.tier === 'near') out.set(f.id, { id: f.id, name: f.name, of: f.of });
    return [...out.values()];
  }
  async function read(me, wait) {
    const near = await nearOf(me), book = await portfolio.waysBook(me, { days: DAYS, near, wait, names: { instructions: Sx('SayCheckInInstructions8ez3', "Check-in instructions"), code: Sx('SayKeyCode', "Key code") } });
    if (!book || book.none) return book;
    const shut = book.arrivals.filter(x => !x.ways.length), now = shut.filter(x => daysAhead(book.from, x.in) <= NEAR).length;
    return { ...book, near: near.map(f => f.name), shut: shut.length, now, unset: !near.length && shut.length * 2 > book.arrivals.length };
  }
  // GET /api/access
  async function page(me) {
    if (!me) return { signin: true };
    const r = await read(me, 8000);
    return !r ? { ok: true, loading: true } : r.none ? { ok: true, none: true } : { ok: true, ...r };
  }
  async function count(me) { const r = await read(me, 2500); return !r || r.none || r.unset ? null : r.now; }
  return { page, count };
};
Object.assign(module.exports, { DAYS, NEAR });
