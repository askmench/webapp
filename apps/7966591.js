// App 7966591 on mench.com: Access (@Access): how each guest who arrives soon gets in. A tab of Reservations.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it. The arrivals of the coming days, and for each what is written down to let them in:

     a way in     a field that lets a guest in: the entities under @WaysIn (the check-in instructions of a PMS, the key code of a reservation), and each custom field a space has Genie AI tell a guest near their stay
                  (apps/7704294.js, How it works). So one choice serves both: a guest Genie can let in is one there is a way in for
     none         nothing says how this guest gets in. The number beside it counts those who arrive within @DaysBeforeAStayItsKeyIsTold, when Genie would tell them

   The page says which fields are filled in, and never a word of what they hold: that is not even asked for (arrivals, portfolio.js). */
const mench = require('../ledger');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const born = require('../born'), entities = require('../entities');
const N = Number, SHOWS = require('../numbers')({ days: 'DaysOfArrivalsShown', near: 'DaysBeforeAStayItsKeyIsTold' });

module.exports = ({ q, pub, portfolio, genie, skills }) => {
  // what counts as a way in for this member: { id → what it is called }, the ones of every space first, and how many are custom fields of their own
  async function waysOf(me) {
    const at = N(await born.idOf(q, 'WaysIn')) || 0, own = new Map(); if (!at) return null;
    for (const p of await skills.spacesOf(me)) for (const f of await genie.tellsFor(p)) if (f.tier === 'near') own.set(N(f.id), f.name);
    const list = new Map([...(await entities.under(q, at)).map(e => [e.id, e.name]), ...own]); return { list, own: own.size };
  }
  async function read(me, wait) {
    const w = await waysOf(me); if (!w) return null; const got = await portfolio.arrivals(me, { days: SHOWS.days, ways: [...w.list.keys()], wait }); if (!got) return { loading: true };
    const rows = got.rows.map(x => ({ ...x, ways: x.ways.map(id => w.list.get(N(id))) })), shut = rows.filter(x => !x.ways.length);
    return { none: got.none, rows, days: SHOWS.days, near: SHOWS.near, says: [...w.list.values()], own: w.own, shut: shut.length, now: shut.filter(x => (Date.parse(x.in) - Date.parse(x.day)) / 864e5 <= SHOWS.near).length };
  }
  // GET /api/access
  async function page(me) {
    if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const r = await read(me); return !r ? { ok: true, ready: false } : { ok: true, ready: true, may: true, ...r };
  }
  async function count(me) { const r = await read(me, 2500); return !r || r.loading || r.none ? null : r.now; }
  return { page, count };
};
