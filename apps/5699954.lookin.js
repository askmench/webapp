// What an AI model may look up on Mench itself of a rental day, as the member who asks it, and only to read. What Mench is, in full: https://mench.com/about
'use strict';
/* The one app every member has without connecting it (apps/5699954.js): who arrives and who leaves, which homes there are, which nights of theirs are free and what they earned, who somebody is, what is to be
   done, and what stands in the calendar.

     as the member      each is asked of the function the page of its app is made of, so a model is told nothing its member could not open there
     theirs alone       it is offered where nobody but that member reads the answer: whom they host is not for everybody who reads an intent (apps/5699954.js, ours)
     never told         how somebody is reached (an email, a phone), a door code, or any field a connection brought in besides the few named here
     told to one alone  the way into a home, to whoever cleans it, on that day (`way_in`, apps/7691979.wayin.js)
     nothing changes    there is no action here that writes. What the page of an app says besides is in apps/5699954.pages.js, and what may be changed on Mench once the member says yes in apps/5699954.doing.js (`more`)

   What each is for, what it is given and which apps it is of is a skill of its own on Mench, as it is of every other action (`is`: the hashtag it was born with). */
const spaces = require('../spaces');
const Sx = require('../say');
const warns = require('./7949897');
const { PmsError } = require('./43017'), { meant } = require('./7697939');      // (meant: what is looked up by words is found by what means the same too)
const MOST = require('../numbers')({ rows: 'RecordsLookedUpAtOnce', nights: 'NightsLookedUpAtOnce', days: 'DaysOfACalendarAtOnce' });
const N = Number, DAY = 86400000;
const refuse = say => { throw new PmsError(say, { kind: 'asked' }); };
const dayOf = v => { const [d] = /^\d{4}-\d{2}-\d{2}/.exec(String(v ?? '').trim()) || ['']; return d && !isNaN(Date.parse(d)) ? d : ''; }, shift = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const words = v => String(v ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), fits = (asked, ...said) => { const hay = words(said.flat(3).filter(Boolean).join(' ')).join(' '); return words(asked).every(w => hay.includes(w)); };
const some = (rows, most = MOST.rows) => ({ found: rows.length, rows: rows.slice(0, most), ...(rows.length > most ? { left_out: rows.length - most } : {}) });
// the same without what holds nothing: a model is not told of a field that is empty
const bare = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
const home = l => (l ? l.t + (l.parent ? ' (' + (l.parent.t || l.parent) + ')' : '') : '');
/* A search somebody kept under a name is looked up as the address of its page says it (`at`), and `by` are the words of that address each of these goes by (apps/3898679.views.js). What the page of Reservations says there, as the list is asked for it: a day or
   a number by itself, `a..b` between two, `..a` before a day or at most, `a..` after a day or at least; today's check-ins and what is booked, where nothing is said (apps/3900264.page.js) */
const ofReservations = (p, now) => {
  const days = v => (!v ? '' : !v.includes('..') ? v + '..' + v : v.startsWith('..') ? '..' + shift(v.slice(2), -1) : v.endsWith('..') ? shift(v.slice(0, -2), 1) + '..' : v), many = v => (!v || v.includes('..') ? v || '' : v + '..' + v), [price = '', per = ''] = String(p.price || '').split('-'), [min = '', max = ''] = price.split('..');
  return { in: p.in === 'all' ? '' : days(p.in || now), out: days(p.out), stay: days(p.stay), booked: days(p.booked), nights: many(p.nights), guests: many(p.guests), min, max, per: price && (per || 'total'), status: p.status || 'booked', channel: p.channel, listing: p.listing, sort: p.sort };
};
// one reservation, as a model is told it
const booking = b => bare({ listing: home(b.listing), guest: b.guest, arrives: b.in, leaves: b.out, nights: b.nights, guests: b.guests, status: b.status, channel: b.ch || b.src, total: b.total === null || b.total === undefined ? '' : b.total + ' ' + b.cur, code: b.code });
const KINDS = { guest: 'Guests', owner: 'HomeOwners', staff: 'TeamUsers' }, BY = { arriving: 'in', leaving: 'out', staying: 'stay', booked: 'booked' };

module.exports = ({ portfolio, tasks, calendar, earns = { table: async () => [] }, cleans = { today: async () => ({ homes: [] }) }, more = [], today = async () => new Date().toISOString().slice(0, 10), sleep = ms => new Promise(r => setTimeout(r, ms)) }) => {
  // what a page of the connections says, waited for where it is being read for the first time
  async function read(ask) {
    for (let i = 0; ; i++) { const got = await ask(); if (!got || !got.loading) return got || {}; if (i > 11) refuse(Sx('SayWhatYourConnectionsHoldIsStillBeingReadAskAg8l3n', "What your {connections} hold is still being read. Ask again in a minute")); await sleep(1500); }
  }
  const between = async (g, on) => { const now = await today(), from = dayOf(g.from) || now, to = dayOf(g.to) || (g.from ? from : shift(from, on)); if (to < from) refuse(Sx('SayTheLastDayComesBeforeTheFirst', "The last day comes before the first")); return { now, from, to }; };
  const nights = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

  const acts = require('../skills').actions([
    { key: 'reservations', is: 'SeeWhoArrivesAndLeaves', takes: ['by?', 'from?', 'to?', 'words?', 'status?'], by: { in: true, out: true, stay: true, booked: true, nights: true, guests: true, price: true, status: true, channel: true, listing: true, sort: true }, run: async ({ me }, g) => {
      if (g.at) { const now = await today(), got = await read(() => portfolio.reservations(me, { view: 'list', q: String(g.words || '').slice(0, 120), ...bare(ofReservations(g.at, now)) })), rows = got.rows || []; return { today: now, ...bare({ ...some(rows.map(booking)), found: N(got.total) || 0, left_out: Math.max(0, (N(got.total) || 0) - Math.min(rows.length, MOST.rows)) || undefined }) }; }
      const { now, from, to } = await between(g, 7), by = Object.hasOwn(BY, String(g.by)) ? String(g.by) : 'arriving';
      const got = await read(() => portfolio.reservations(me, { view: 'list', sort: 'in', status: String(g.status || 'booked').slice(0, 60), q: String(g.words || '').slice(0, 120), [BY[by]]: from + '..' + to })), rows = got.rows || [];
      return { today: now, by, from, to, ...bare({ ...some(rows.map(booking)), found: N(got.total) || 0, left_out: Math.max(0, (N(got.total) || 0) - Math.min(rows.length, MOST.rows)) || undefined }) };
    } },
    { key: 'listings', is: 'SeeWhichListingsThereAre', takes: ['words?', 'all?'], by: { tag: true, genie: true, pms: true, listed: true, src: true }, run: async ({ me }, g) => {
      const all = g.all === true || g.all === 'true', got = await read(() => portfolio.listings(me)), p = g.at, genie = p && (p.genie ?? ((got.listings || []).some(l => l.genie) ? 'on' : 'off')), low = v => String(v || '').toLowerCase();
      const onPage = l => (l.type !== 'sub' || !!g.words) && (!genie || (genie === 'on') === !!l.genie) && (!p.src || (l.src || []).includes(p.src)) && (p.pms ? p.pms === (l.gone ? 'deleted' : l.active === true ? 'active' : 'inactive') : !l.gone) && (!p.listed || p.listed === (l.listed === true ? 'listed' : 'unlisted')) && (!p.tag || (l.tags || []).some(t => low(t) === low(p.tag)));
      const rows = (got.listings || []).filter(l => (p ? onPage(l) : all || (l.active !== false && !l.gone)) && (!g.words || meant.fits(g.words, [l.t, l.full, l.where, l.type, l.ptype, l.tags, l.ch, l.parent && l.parent.t].flat(3).filter(Boolean).join(' '))));
      return some(rows.map(l => bare({ name: l.t, title: l.full, part_of: l.parent && l.parent.t, units: l.units || undefined, where: l.where, built: l.type, kind: l.ptype, bedrooms: l.beds, bathrooms: l.baths, sleeps: l.guests, base_price: l.price ? l.price + ' ' + l.cur : '', channels: l.ch, tags: l.tags, active: l.active === false ? false : undefined, listed: l.listed === false ? false : undefined })));
    } },
    { key: 'free_nights', is: 'SeeWhichNightsAreFree', takes: ['from', 'to', 'words?'], run: async ({ me }, g) => {
      const from = dayOf(g.from), to = dayOf(g.to) || (from && shift(from, 1)); if (!from || to <= from) refuse(Sx('SaySayFromWhichNightToWhichDayAs20261226And20266jw3', "Say from which night to which day, as 2026-12-26 and 2026-12-28"));
      const n = Math.min(nights(from, to), MOST.nights), all = Array.from({ length: n }, (_, i) => shift(from, i));
      const got = await read(() => portfolio.reservations(me, { view: 'calendar', status: 'booked', from, days: Math.max(7, n) })), rows = [];
      for (const l of (got.lanes || []).filter(x => !x.multi && !x.inactive && !x.waits && (!g.words || fits(g.words, x.t, x.parent)))) {
        const booked = all.filter(d => l.bars.some(b => b.in <= d && b.out > d)), blocked = all.filter(d => !booked.includes(d) && l.blocks.some(b => (!b.a || b.a <= d) && (!b.z || b.z >= d))), free = all.filter(d => !booked.includes(d) && !blocked.includes(d));
        rows.push({ free, row: bare({ listing: home({ t: l.t, parent: l.parent }), free: free.length === n ? 'every night' : free.join(', '), booked: booked.length || undefined, blocked: blocked.length || undefined }) });
      }
      rows.sort((a, b) => b.free.length - a.free.length); const open = rows.filter(x => x.free.length);
      return { from, to, nights: n, listings: rows.length, with_a_free_night: open.length, free_every_night: rows.filter(x => x.free.length === n).length, ...some(open.map(x => x.row)) };
    } },
    { key: 'earnings', is: 'SeeWhatTheHomesEarned', takes: ['words?'], run: async ({ me }, g) => {
      const rows = (await read(async () => (all => (all ? { rows: all } : { loading: true }))(await earns.table(me)))).rows || [];
      return { of: 'the last 365 nights', ...some(rows.filter(x => !g.words || fits(g.words, x.city)).map(x => bare({ city: x.city, bedrooms: x.beds, homes: x.homes, 'a night': x.rate + ' ' + x.cur, 'nights booked': x.booked + '%', 'a month, low': x.low + ' ' + x.cur, 'a month, middle': x.middle + ' ' + x.cur, 'a month, high': x.high + ' ' + x.cur }))) };
    } },
    { key: 'people', is: 'FindSomebody', takes: ['words', 'who?'], run: async ({ me }, g) => {
      if (!words(g.words).length) refuse(Sx('SayWriteANameToLookFor', "Write a name to look for")); const got = await read(() => portfolio.people(me, { q: String(g.words).slice(0, 120), ...(KINDS[String(g.who)] ? { kind: KINDS[String(g.who)] } : {}) })), as = k => Object.keys(KINDS).find(x => KINDS[x] === k) || '';
      return { ...some((got.rows || []).map(p => bare({ name: p.name.includes('@') || /^[+\d][\d\s().-]{6,}$/.test(p.name) ? '' : p.name, who: as(p.k), where: p.where, reservations: p.n || undefined, listings: p.ls || undefined, tags: p.tags }))), found: N(got.total) || 0 };
    } },
    { key: 'tasks', is: 'SeeWhatIsToBeDone', takes: ['state?', 'words?', 'of?', 'from?', 'to?'], by: { on: true, view: true }, run: async ({ me, site }, g) => {
      // (as the page of Tasks has them: the ones given to them that are open, done or archived, or those nobody has taken; and of a space that is named every one in it and in what stands under it)
      const now = await today(), got = await tasks.list(site, me), p = g.at, map = p && p.on ? await spaces.now() : null, top = map && spaces.find(map, p.on[0]), within = top && new Set([top.id, ...spaces.under(map, top.id)].map(id => map.byId.get(N(id)).handle.toLowerCase())), state = String(g.state || 'open').trim().toLowerCase(), from = dayOf(g.from), to = dayOf(g.to);
      const onPage = t => (within ? !!t.space && within.has(t.space.handle.toLowerCase()) : p.view === 'free' || !!(t.forMe || t.aided || (p.view === 'archived' && t.archivedMine))) && (p.view === 'archived' ? !!t.archived : !t.archived && (p.view === 'free' ? !!t.unassigned && !t.done : p.view === 'done' ? !!t.done : !t.done));
      const rows = (got.tasks || []).filter(t => (p ? onPage(t) : !t.archived) && (p || state === 'all' || (state === 'open' ? !t.done : state === 'done' ? !!t.done : String(t.state).toLowerCase() === state)) && (!g.words || meant.fits(g.words, [t.title, t.space && t.space.name].filter(Boolean).join(' '))) && (!g.of || fits(g.of, (t.people || []).map(p => [p.name, p.handle])))
        && (!from || (t.due && dayOf(t.due.date || t.due) >= from)) && (!to || (t.due && dayOf(t.due.date || t.due) <= to)));
      const due = t => dayOf((t.due && t.due.date) || t.due) || '9999'; rows.sort((a, b) => due(a).localeCompare(due(b)));
      return { today: now, ...some(rows.map(t => bare({ title: t.title, state: t.state, due: due(t) === '9999' ? '' : due(t), late: !t.done && due(t) < warns.lateBefore(now) ? true : undefined, given_to: (t.people || []).map(p => p.name || p.handle), project: t.space && t.space.name, step_of: t.under && t.under.title, address: '/' + t.hashtag }))) };
    } },
    { key: 'way_in', is: 'SeeTheWayIntoAHomeYouCleanToday', takes: ['home?'], run: async ({ me, site }, g) => {
      const { homes = [] } = await read(() => cleans.today(site, me)), asked = g.home ? homes.filter(x => fits(g.home, x.home)) : homes;
      if (!asked.length) refuse(homes.length ? Sx('SayThatIsNoHomeTheyCleanTodayTodayTheyClean8qox', "That is no home they clean today. Today they clean {}", homes.map(x => x.home).join(', ')) : Sx('SayTheyCleanNoHomeTodayTheWayInIsToldToWhoeverH06zk', "They clean no home today. The way in is told to whoever has the cleaning, on its day, until it is done"));
      return { today: await today(), ...some(asked.map(x => bare({ home: x.home, clean_from: x.from, clean_until: x.until, task: '/' + x.task, way_in: x.way.map(w => w.name + ': ' + w.says), nothing_written_of_it: x.way.length ? undefined : true }))) };
    } },
    { key: 'calendar', is: 'SeeWhatTheCalendarHolds', takes: ['from?', 'to?'], run: async ({ me, site }, g) => {
      const { now, from, to } = await between(g, 7); if (nights(from, to) > MOST.days) refuse(Sx('SayAskForDaysAtTheMost1rd1', "Ask for {} days at the most", MOST.days)); const got = await calendar.range(site, me, from, to, 'all', now, false, '');
      return { today: now, from, to, ...some(((got && got.items) || []).filter(x => x.kind !== 'posted').map(x => bare({ day: x.date, time: x.time, until: x.until, title: (x.intent && x.intent.title) || x.title, says: x.field && x.field.name, task: (x.intent && x.intent.task) || undefined, over: x.over || undefined })).sort((a, b) => (a.day + (a.time || '')).localeCompare(b.day + (b.time || '')))) };
    } }
  ]);
  // `has`: whether there is anything here for this member: a project they are in, or what a connection brought in. Without either, nothing is said of it to a model that was not asked about it
  const has = async me => ((await spaces.of(me).catch(() => null)) || { in: new Map() }).in.size > 0 || [...await portfolio.keepersOf(me).catch(() => [])].length > 0;
  return { born: 'MENCH', get who() { return Sx('SayMench', "{Mench}"); }, acts, more, has };
};
module.exports.booking = booking;
