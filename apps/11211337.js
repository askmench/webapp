// App 11211337 on mench.com: Guest Care (@GuestCare): who of the guests needs somebody now, whom to call, whose review is missing, a report of each month, and how fast guests are answered. A tab of Reservations. What Mench is, in full: https://mench.com/about
'use strict';
/* It reads what other apps keep: the stays and the reviews (apps/3900176.js), the conversations (apps/3541686.js), what Genie AI read in them (apps/7704294.js), and what is broken (Fix). What it writes is one kind of thing, a note about a stay:

     a note        an intent of whoever took care of the guest, kept to the space that looks after the stay. On lines of their own stand what it was for (one of @GuestCallKinds, @GuestCareTaken or @GuestReviewAsked), what became of a call
                   (one of @GuestCallOutcomes), the home, the stay and @GuestCare. What anybody of that space noted counts for all of them

   and from those four things follows all it shows:

     to call       each of @GuestCallKinds says so many days: before a stay begins, after its first night, every so many of a long one (@NightsOfALongStay), and after it ended. A call nobody made is asked for one day longer. It is done once
                   somebody was reached or has a message; where nobody answered it stays, and says so
     needs care    a guest who is there, comes in the next days or has just left, and wrote something that leads to a want marked @NeedsCare; who waits for an answer; whose home has something open in Fix; or who stays long and was asked nothing
                   for as many days as a long stay is called after. A note that is newer settles each of them, but for the answer: that is given in Messages
     missing       a stay that ended with no review, while its channel still takes one (@DaysToLeaveAReview says of each for how many days), and not longer ago than @DaysToAskForAReview
     what calls    the average of what guests who were reached gave their stay, beside that of everybody else, over @DaysCallsAreComparedOver, once there are @ReviewsToCompareCallsBy of either
     a month       what Reviews adds up over its days (ratings, apps/3900176.js), beside what was mended, the calls, and what guests wrote about most. Whoever runs a space sends it to its group, now or every month by itself (@GuestReport, said of
                   the space): a message there that references @GuestReport with the month, so that none is sent twice
     answers       how fast the guests of each home are answered, and what they ask there (11211337.answers.js)

   No AI model is asked anything here. */
const mench = require('../interactions'), entities = require('../entities'), together = require('../together'), named = require('../named'), spaces = require('../spaces'), zones = require('../zones');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { inert } = require('./7704290'), { siteOf } = require('./3900264.bookings'), MENU = require('./11211337.menus');
const { INCLUDE, MENTION, INCLUDES_ANY: ONLY } = require('../ids'), { within } = require('../rights');
const N = Number, DAY = 864e5, low = s => String(s || '').toLowerCase(), own = of => Object.fromEntries(Object.entries(of).filter(([k]) => k !== '_'));
const KIND = named({ ...own(MENU.GuestCallKinds), ...own(MENU.GuestCareNotes) }), BECAME = named(own(MENU.GuestCallOutcomes)), SAYS = named({ app: 'GuestCare', wrong: 'NeedsCare', lasts: 'DaysToLeaveAReview', report: 'GuestReport' });
const MAY = require('../numbers')({ long: 'NightsOfALongStay', fresh: 'DaysAComplaintIsShown', ask: 'DaysToAskForAReview', over: 'DaysCallsAreComparedOver', enough: 'ReviewsToCompareCallsBy', words: 'CharactersInAMessage', shown: 'LinesOfAMonthInGuestCare', named: 'NamedInAReportOfAMonth', notes: 'CallsShownOfAStay', history: 'GuestCareNotesRead', ahead: 'DaysAheadInGuestCare', preview: 'CharactersOfAGuestMessageShown', answerDays: 'DaysOfGuestAnswers', answerMax: 'MostDaysOfGuestAnswers', margin: 'DaysAroundAGuestReport' }), CALLS = require('../numbers').choices('GuestCallKinds');
const LINE = /^\s*[;:_+.,]?[@#][A-Za-z0-9_.]+/, MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;      // LINE: one that opens with a reference, which wires the intent and is none of its words

/* ---------- the rules: pure: no database ---------- */
const days = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / DAY), plus = (day, k) => new Date(Date.parse(day + 'T12:00:00Z') + k * DAY).toISOString().slice(0, 10);
const heard = x => x.outcome === 'reached' || x.outcome === 'message', isCall = x => x.kind !== 'care' && x.kind !== 'review', there = s => s.day >= s.in && s.day < s.out;
/** for how many days nobody asked this guest how it is: since they came, or since somebody was reached or took care of them */
const unasked = s => Math.min(days(s.in, s.day), ...s.notes.filter(x => heard(x) || x.kind === 'care').map(x => days(x.day, s.day)));
/** Which call a stay is due for that day, or ''. `kinds`: [{ key, n: how many days }], in the order of Mench; `long`: how many nights make a stay a long one */
function callDue(s, kinds, long) {
  for (const { key, n } of kinds) {
    if (key !== 'long' && s.notes.some(x => x.kind === key && heard(x))) continue;
    const at = key === 'before' ? days(s.day, s.in) : key === 'after' ? days(s.out, s.day) : days(s.in, s.day);
    if (key === 'before' ? at >= 0 && at <= n : key === 'long' ? there(s) && s.nights >= long && unasked(s) >= n : at >= n && at <= n + 1 && (key === 'after' || there(s))) return key;
  }
  return '';
}
/** Why a guest needs somebody now: [{ key, at, … }]. `told`: what they wrote that means something is wrong, `waits`: since when they wait for an answer, `broken`: what is open in Fix in their home, `every`: after how many days a long stay is asked again */
function reasonsOf(s, { told = [], waits = 0, broken = [] }, { long, every }) {
  const settled = at => s.notes.some(x => x.at > at), out = [];
  for (const t of told) if (!settled(t.at)) out.push({ key: 'told', at: t.at, says: t.says, want: t.want });
  if (waits) out.push({ key: 'waits', at: waits });
  if (s.day <= s.out) for (const f of broken) if (!settled(f.at)) out.push({ key: 'fix', at: f.at, says: f.says, tag: f.tag });
  if (every && there(s) && s.nights >= long) {
    const n = unasked(s);
    if (n >= every) out.push({ key: 'long', at: Date.parse(plus(s.day, -n) + 'T12:00:00Z'), days: n });
  }
  return out;
}
/** how pressing it is that they need somebody: what stands first in `order`, the reasons in the order of Mench, weighs more than all that follow it together */
const pressing = (list, order) => order.reduce((n, k) => n * 2 + (list.some(x => x.key === k) ? 1 : 0), 0), since = list => Math.min(...list.map(x => x.at));
/** how many days are left to review a stay, or null where it is over, was reviewed, or its channel takes none. `lasts`: a channel → for how many days it takes one */
function reviewLeft(s, lasts, ask) { const gone = days(s.out, s.day), most = lasts.get(siteOf(s.ch)); return s.rated || !most || gone < 1 || gone > ask || gone > most ? null : most - gone; }
const mean = list => (list.length ? Math.round(list.reduce((a, x) => a + x.rated.of, 0) / list.length * 100) / 100 : null);
/** What calls change: { called: { n, rating }, others, enough, tells: there are enough of both } */
function compare(list, enough) { const a = [], b = []; for (const s of list) if (s.rated) (s.notes.some(x => isCall(x) && heard(x)) ? a : b).push(s); return { called: { n: a.length, rating: mean(a) }, others: { n: b.length, rating: mean(b) }, enough, tells: a.length >= enough && b.length >= enough || undefined }; }
/** the months around one: the days it has, and the ones beside it. `now`: the day it is */
function monthAt(month, now) {
  const [y, m] = now.split('-').map(N), iso = (a, b, c) => new Date(Date.UTC(a, b, c)).toISOString().slice(0, 10), asked = MONTH.test(month) && month <= now.slice(0, 7) ? month : iso(y, m - 2, 1).slice(0, 7), [a, b] = asked.split('-').map(N), to = iso(a, b, 0);
  return { month: asked, from: asked + '-01', to: to > now ? now : to, before: iso(a, b - 2, 1).slice(0, 7), after: asked < now.slice(0, 7) ? iso(a, b, 1).slice(0, 7) : '', open: to >= now || undefined };
}

/* `portfolio`: the stays (guestBook) and the reviews (ratings); `inbox`: Messages; `genie`: Genie AI, what it read (lookBack); `fixes`: Fix: { open, closed, report }; `stays`: which spaces of a member look after stays (apps/7966811.js, minds); `send`: a message in the
   conversation with a guest; `say`: a message to the group of a space; `write`: an intent of a member; `direct`: as dayBook asks; `at`: the address of this app on a site */
module.exports = ({ q, pool, pub, portfolio, inbox, genie, fixes, stays, send, say, write, direct, at = async () => '', log = () => {}, moved = () => {} }) => {
  const Say = pub.Say, person = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); }, soon = (p, ms = 6000) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(done => { const t = setTimeout(() => done(null), ms); if (t.unref) t.unref(); })]);      // (nobody waits long for what another app is still reading)
  const kindsNow = () => CALLS().map(x => ({ key: KIND.keys().find(k => low(MENU.GuestCallKinds[k]) === x.born), n: x.n })).filter(x => x.key), alone = { entity_out: mench.NONE, intent_out: mench.NONE };
  // what guests want that means something is wrong: those of the tree that reference @NeedsCare, by their hashtags
  const wrongs = async () => new Set((SAYS.id('wrong') ? await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: SAYS.id('wrong'), intent_in: mench.SOME, ...alone }, 'p.hashtag') : []).map(r => low(r.hashtag)));
  // why a guest needs somebody, the most pressing first, as the list has it on Mench
  const reasons = async () => { const all = Object.entries(own(MENU.GuestCareReasons)), list = await entities.tree(q, 'GuestCareReasons'), of = ((list && list.kids) || []).map(x => (all.find(([, h]) => low(h) === x.born) || [])[0]).filter(Boolean); return of.length ? of : all.map(([k]) => k); };
  // for how many days a channel takes a review: a channel → days
  const lasting = async () => new Map((SAYS.id('lasts') ? await mench.links(q, { with: { u: 'entity_out' }, entity_type: INCLUDE, entity_in: SAYS.id('lasts'), entity_out: mench.SOME, alone: true }, `coalesce(nullif(u.name, ''), u.handle) AS name, l.value`) : []).map(r => [siteOf(r.name), N(r.value) || 0]));
  /* What was noted of these stays in these spaces, the newest first: a stay → [{ tag, space, kind, outcome, at, day, by, words }] */
  async function notesOf(list, all) {
    const app = SAYS.id('app'), out = new Map(), of = new Map(all.map(s => [s.id, s])), ids = list.map(p => p.id); if (!app || !ids.length || !of.size) return out;
    const rows = await mench.links(q, { with: { p: 'intent_in', c: 'id', u: 'p.entity_creator' }, entity_type: MENTION, entity_in: app, intent_in: mench.SOME, ...alone, if: `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = l.intent_in AND o.entity_type = ${ONLY} AND o.entity_in = ANY(:spaces) AND o.entity_out IS NULL AND o.intent_out IS NULL)`, given: { spaces: ids } },
      `p.id, p.hashtag, p.body, p.entity_creator AS creator, c.time, coalesce(nullif(u.name, ''), u.handle) AS name`, 'l.id DESC', MAY.history); if (!rows.length) return out;
    const said = new Map(rows.map(r => [N(r.id), new Set()])); for (const l of await mench.links(q, { entity_type: [MENTION, ONLY], intent_in: [...said.keys()], entity_in: mench.SOME, ...alone }, 'l.intent_in, l.entity_in')) said.get(N(l.intent_in)).add(N(l.entity_in));
    for (const r of rows) {
      const its = said.get(N(r.id)), s = of.get([...its].find(id => of.has(id))), p = list.find(x => its.has(x.id)), kind = KIND.keys().find(k => its.has(KIND.id(k))); if (!s || !p || !kind || !(p.people.has(N(r.creator)) || p.runners.has(N(r.creator)))) continue;
      const time = new Date(r.time).getTime(), x = { tag: r.hashtag, kind, outcome: BECAME.keys().find(k => its.has(BECAME.id(k))) || '', at: time, day: zones.dayIn(s.zone, time), by: r.name, words: String(r.body || '').split('\n').slice(1).filter(l => !LINE.test(l)).join('\n').trim() }; if (out.has(s.id)) out.get(s.id).push(x); else out.set(s.id, [x]);
    }
    return out;
  }
  /* The stays around today with all that is known of each, and what is still being read (`late`). null while the reservations are */
  async function read(me) {
    const kinds = kindsNow(), ahead = Math.max(MAY.ahead, ...kinds.filter(k => k.key === 'before').map(k => k.n)), [book, ix, open, readings, list, wrong, order] = await Promise.all([portfolio.guestBook(me, { back: Math.max(MAY.over, MAY.ask, MAY.fresh), ahead, direct }), soon(inbox.index(me)), soon(fixes.open(me)), soon(genie.lookBack(me, { days: MAY.fresh })), stays.minds(me), wrongs(), reasons()]);
    if (!book || book.none) return book; const notes = await notesOf(list, book.stays), of = new Map(book.stays.map(s => [s.id, s])), home = new Map(list.flatMap(p => (p.listings || []).map(l => [l.h, p])).reverse()), rows = ((ix && ix.rows) || []).filter(r => r.kind === 'Conversations');
    for (const s of book.stays) Object.assign(s, { notes: notes.get(s.id) || [], talk: null, told: [], space: s.listing ? home.get(s.listing.h) || null : null });
    for (const r of rows) for (const b of r.bookings) { const s = of.get(b); if (s && !s.talk) s.talk = r; }      // (the newest stands first)
    const at = new Map(rows.map(r => [N(r.intent), r])); for (const x of readings || []) if (x.want && wrong.has(low(x.want.tag))) for (const b of (at.get(N(x.head)) || { bookings: [] }).bookings) { const s = of.get(b); if (s && !s.told.some(t => t.want === x.want.name)) s.told.push({ at: new Date(x.time).getTime(), says: x.intent || x.want.name, want: x.want.name }); }      // (the newest first: what they wrote twice about the same is said once)
    const broken = s => (open || []).filter(f => (f.about || []).some(id => book.home(id) === s.home)).map(f => ({ at: new Date(f.time).getTime(), says: f.title, tag: f.hashtag })), every = (kinds.find(k => k.key === 'long') || { n: 0 }).n, near = s => s.day >= plus(s.in, -ahead) && s.day <= plus(s.out, MAY.fresh);
    for (const s of book.stays) { const close = near(s); s.broken = close ? broken(s) : []; s.why = close ? reasonsOf(s, { told: s.told, waits: s.talk && s.talk.waits ? s.talk.last * 1000 : 0, broken: s.broken }, { long: MAY.long, every }) : []; }
    return { ...book, kinds, every, order, spaces: list, late: !ix || !!ix.waiting || open === null || readings === null || undefined };
  }
  // the last thing each of these guests wrote, where it is the newest in their conversation; and the hashtag that opens it
  async function wordsOf(list) {
    const rows = [...new Set(list.map(s => s.talk).filter(Boolean))], ids = [...new Set(rows.flatMap(r => [N(r.intent), N(r.tail)]))], of = new Map((ids.length ? await mench.intents(q, { id: ids, body: mench.SOME }, 'id, hashtag, body') : []).map(x => [N(x.id), x]));
    return new Map(rows.map(r => { const end = of.get(N(r.tail)), x = end ? inbox.read(String(end.body || '')) : null; return [r, { tag: (of.get(N(r.intent)) || {}).hashtag || '', says: x && x.way === 'in' ? x.words.replace(/\s+/g, ' ').trim().slice(0, MAY.preview) : '', at: new Date(r.last * 1000).toISOString() }]; }));
  }
  const iso = t => new Date(t).toISOString(), noteOf = x => ({ tag: x.tag, kind: x.kind, outcome: x.outcome, at: iso(x.at), by: x.by, words: x.words || undefined });
  const line = (s, words, more = {}) => ({ h: s.h, code: s.code, guest: s.guest, phone: s.phone || undefined, in: s.in, out: s.out, day: s.day, nights: s.nights, guests: s.guests, ch: s.ch, cur: s.cur, listing: s.listing, arrives: s.arrives || undefined, owes: s.owes || undefined, before: s.before || undefined, lacks: s.lacks.length ? s.lacks : undefined,
    rated: s.rated ? s.rated.of : undefined, thread: (words.get(s.talk) || {}).tag || undefined, wrote: (words.get(s.talk) || {}).says ? { says: words.get(s.talk).says, at: words.get(s.talk).at } : undefined, broken: s.broken.length ? s.broken.map(f => f.says) : undefined, notes: s.notes.length ? s.notes.slice(0, MAY.notes).map(noteOf) : undefined, may: !!s.space || undefined, ...more });
  const caring = r => r.stays.filter(s => s.why.length).sort((a, b) => pressing(b.why, r.order) - pressing(a.why, r.order) || since(a.why) - since(b.why));

  /* GET /api/guestcare: who needs somebody now, whom to call, and whose review is missing. ?view=month&month=2026-12: the report of a month, the last whole one where none is named; ?view=answers&days=30: how fast guests were answered; &space=: of the homes of that space alone */
  async function page(site, me, { view = '', month = '', space = '', days: back = '' } = {}) {
    person(me); const only = async () => (space ? (await stays.minds(me)).find(x => low(x.handle) === low(String(space).replace(/^@/, ''))) || null : null); if (view === 'month') return monthly(me, month, await only()); if (view === 'answers') return fast(me, back, await only());
    const r = await read(me); if (!r) return { ok: true, loading: true }; if (r.none) return { ok: true, none: true };
    const lasts = await lasting(), care = caring(r), calls = r.stays.map(s => ({ s, call: callDue(s, r.kinds, MAY.long) })).filter(x => x.call).sort((a, b) => a.s.in.localeCompare(b.s.in) || (a.s.listing?.t || '').localeCompare(b.s.listing?.t || '')), missing = r.stays.map(s => ({ s, left: reviewLeft(s, lasts, MAY.ask) })).filter(x => x.left !== null).sort((a, b) => a.left - b.left || a.s.out.localeCompare(b.s.out));
    const words = await wordsOf([...care, ...calls.map(x => x.s), ...missing.map(x => x.s)]), made = r.stays.flatMap(s => s.notes.filter(x => isCall(x) && x.day === s.day));
    return { ok: true, kinds: r.kinds, long: MAY.long, ask: MAY.ask, late: r.late, spaces: r.spaces.length, care: care.map(s => line(s, words, { why: s.why.map(x => ({ ...x, at: iso(x.at) })) })), calls: calls.map(({ s, call }) => line(s, words, { call })), missing: missing.map(({ s, left }) => line(s, words, { left, writes: within(me, 'MayAnswerGuests', s.space) || undefined, hard: s.told.length > 0 || s.notes.some(x => x.kind === 'care') || undefined })),
      today: { calls: made.length, reached: made.filter(heard).length }, changed: { ...compare(r.stays.filter(s => s.out <= s.day && s.out > plus(s.day, -MAY.over)), MAY.enough), days: MAY.over } };
  }
  // how fast the guests of each home were answered in the last days, and what they asked (11211337.answers.js). `p`: of the homes this space looks after alone
  const ANSWERS = require('./11211337.answers')({ q, inbox, genie });
  async function fast(me, back, p) {
    const list = await stays.minds(me), r = await ANSWERS.page(me, { days: Math.max(1, Math.min(MAY.answerMax, Math.round(N(back)) || MAY.answerDays)), of: p ? new Set((p.listings || []).map(l => N(l.id))) : null }); if (!r) return { ok: true, loading: true };
    return { ok: true, view: 'answers', ...r, space: p ? { handle: p.handle, name: p.name } : undefined, each: list.filter(x => (x.listings || []).length).map(x => ({ handle: x.handle, name: x.name })) };
  }
  // the number beside it: how many guests need somebody now
  async function count(me) { if (!me || me.viaKey) return null; const r = await soon(read(me), 9000); return r && !r.none ? r.stays.filter(s => s.why.length).length : null; }

  /* A month of what guests felt: what Reviews adds up over its days, what was mended, the calls, and what guests wrote about most. `p`: of the homes this space looks after, and of no other its reader may open. What goes to the group of a space is always that */
  async function monthly(me, asked, p = null) {
    const zone = (await zones.now(q)).site, m = monthAt(asked, zones.dayIn(zone)), homes = p ? (p.listings || []).map(l => l.h) : []; if (p && !homes.length) return { ok: true, none: true };
    const r = await portfolio.ratings(me, { tab: 'sentiment', from: m.from, to: m.to, tz: zone, ...(p ? { listing: homes.join(',') } : {}) }); if (!r || r.loading) return { ok: true, loading: true }; if (r.none) return { ok: true, none: true };
    const back = days(m.from, zones.dayIn(zone)) + 1, [book, read$, closed, list, wrong, ix] = await Promise.all([portfolio.guestBook(me, { back: back + MAY.margin, ahead: MAY.margin }), soon(genie.lookBack(me, { days: back }), 9000), soon(fixes.closed(me, m.from, m.to, zone), 9000), stays.minds(me), wrongs(), p ? soon(inbox.index(me), 9000) : null]); if (!book) return { ok: true, loading: true };
    // of one space: its stays, what was read in the conversations about those, and what was mended in its homes
    const its = new Set(homes.map(low)), own = (book.stays || []).filter(s => !p || (s.listing && its.has(low(s.listing.h)))), ids = new Set(own.map(s => s.id)), at = new Map(((ix && ix.rows) || []).map(x => [N(x.intent), x.bookings || []])), where = new Set(p ? p.listings.map(l => book.home(N(l.id))) : []);
    const readings = !p || !read$ ? read$ : !ix ? null : read$.filter(x => (at.get(N(x.head)) || []).some(b => ids.has(b))), done = !p || !closed ? closed : closed.filter(f => (f.about || []).some(id => where.has(book.home(id))));
    const inside = t => { const d = zones.dayIn(zone, t); return d >= m.from && d <= m.to; }, notes = [...(await notesOf(p ? [p] : list, own)).values()].flat().filter(x => isCall(x) && inside(x.at)), wants = new Map(); for (const x of readings || []) if (x.want && inside(new Date(x.time).getTime())) { const k = low(x.want.tag), had = wants.get(k); if (had) had.n++; else wants.set(k, { tag: x.want.tag, name: x.want.name, n: 1, wrong: wrong.has(k) || undefined }); }
    const told = [...wants.values()].sort((a, b) => b.n - a.n), by = (k, other) => r.written.of.filter(x => x[k]).sort((a, b) => b[k] - a[k] || a[other] - b[other]).slice(0, MAY.shown).map(x => ({ key: x.key, name: x.name, n: x[k] }));
    return { ok: true, view: 'month', ...m, space: p ? { handle: p.handle, name: p.name } : undefined, rating: r.rolling.rating, of: r.rolling.of, was: r.was ? r.was.rating : undefined, categories: r.categories, praised: by('praised', 'missed'), missed: by('missed', 'praised'), lowest: r.lowest, worst: r.worst.slice(0, MAY.named), fixed: done ? { n: done.length, rows: done.slice(0, MAY.shown).map(({ about, ...f }) => f) } : undefined, calls: { n: notes.length, reached: notes.filter(heard).length },
      asked: told.slice(0, MAY.shown), wrong: told.filter(x => x.wrong).slice(0, MAY.shown), late: readings === null || done === null || undefined, each: list.filter(x => (x.listings || []).length).map(x => ({ handle: x.handle, name: x.name })), spaces: await Promise.all(list.filter(p => p.runs).map(async p => ({ handle: p.handle, name: p.name, every: !!(await everyOf(p)), sent: !!(await sentOf(p, m.month)) }))) };
  }
  // who has the report of each month sent to this space by itself: whoever runs it and said so, or 0. And whether that of a month was sent
  const everyOf = async p => { const [l] = SAYS.id('report') ? await mench.links(q, { entity_type: INCLUDE, entity_in: SAYS.id('report'), entity_out: p.id, alone: true, entity_creator: [...p.runners] }, 'l.entity_creator AS creator', 'l.id DESC', 1) : []; return l ? N(l.creator) : 0; };
  const sentOf = async (p, month) => (SAYS.id('report') ? (await mench.links(q, { entity_type: MENTION, entity_in: SAYS.id('report'), intent_in: mench.SOME, ...alone, value: month, if: `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = l.intent_in AND o.entity_type = ${ONLY} AND o.entity_in = :space)`, given: { space: p.id } }, 'l.intent_in', '', 1)).length : 0) > 0;
  const nameOf = month => new Date(month + '-15T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }), most = list => list.slice(0, MAY.named).map(x => x.name + ' (' + x.n + ')').join(', ');
  // the report in words, for the group of a space
  async function words(site, r) {
    const lines = [Sx('SayGuestReport5olc', "{Guest} report: {}", nameOf(r.month)), '', r.of ? (r.was !== undefined && r.was !== null && r.was !== r.rating ? (r.rating > r.was ? Sx('SayGuestsGaveTheirStaysOf10OnAverageInReviewsTh669v', "{Guests} gave their stays {} of 10 on average, in {} {reviews}. That is {} more than the month before.", r.rating, r.of, Math.round((r.rating - r.was) * 100) / 100) : Sx('SayGuestsGaveTheirStaysOf10OnAverageInReviewsTh23jl', "{Guests} gave their stays {} of 10 on average, in {} {reviews}. That is {} less than the month before.", r.rating, r.of, Math.round((r.was - r.rating) * 100) / 100)) : Sx('SayGuestsGaveTheirStaysOf10OnAverageInReviews3zsd', "{Guests} gave their stays {} of 10 on average, in {} {reviews}.", r.rating, r.of)) : Sx('SayNoReviewCameInThatMonth4t1u', "No {review} came in that month.")];
    if (r.praised.length) lines.push(Sx('SayPraisedMost4kdg', "Praised most: {}", most(r.praised))); if (r.missed.length) lines.push(Sx('SayMissedMost7bev', "Missed most: {}", most(r.missed)));
    if (r.lowest.length) lines.push('', Sx('SayRatedLowest3q91', "Rated lowest:"), ...r.lowest.map(x => '- ' + inert(x.name) + ': ' + x.rating + ' (' + x.n + ')')); lines.push('');
    if (r.fixed) lines.push(r.fixed.n === 1 ? Sx('Say1ThingWasMended2n1d', "1 thing was mended.") : Sx('SayThingsWereMended2fcu', "{} things were mended.", r.fixed.n)); if (r.calls.n) lines.push(r.calls.n === 1 ? Sx('Say1CallToAGuest6vpb', "1 call to {a guest}.") : Sx('SayCallsToGuestsOfThemReached9oyk', "{} calls to {guests}, {} of them reached.", r.calls.n, r.calls.reached));
    const where = await at(site); return [...lines, ...(where ? ['', Sx('SayAllOfItOnOnePage0ye0', "All of it on one page: {}", where + '?view=month&month=' + r.month + (r.space ? '&space=' + r.space.handle : ''))] : []), '', '@' + SAYS.handle('report') + ' ' + r.month].join('\n').replace(/\n{3,}/g, '\n\n');
  }
  async function report(site, me, p, month) { const r = await monthly(me, month, p); if (r.none) throw new Say(Sx('SayLooksAfterNoHomeYetSoThereIsNothingToReport91se', "{} looks after no home yet, so there is nothing to report", p.name)); if (!r.ok || r.loading) throw new Say(Sx('SayTheReviewsAreStillBeingReadTryAgainInAMinute3vrp', "The {reviews} are still being read. Try again in a minute")); const done = await say(site, me, { to: [p.handle], text: await words(site, r) }); log('[guest care] member ' + me.id + ' sent the report of ' + r.month + ' to space ' + p.id); return done; }
  /* @JobGuestReports: on the first days of a month, the report of the one before it, to each space where whoever runs it asked for that. What it did, in words, or '' */
  async function look(site) {
    const field = SAYS.id('report'); if (!field) return ''; const now = zones.dayIn((await zones.now(q)).site), { month } = monthAt('', now); let n = 0;
    for (const l of await mench.links(q, { with: { u: 'entity_creator' }, entity_type: INCLUDE, entity_in: field, entity_out: mench.SOME, alone: true }, 'l.entity_out AS space, u.id, u.handle', 'l.id')) {
      const me = { id: N(l.id), handle: l.handle }, p = (await stays.minds(me)).find(x => x.id === N(l.space)); if (!p || !p.runs || await sentOf(p, month)) continue;
      try { await report(site, me, p, month); n++; } catch (e) { log('[guest care] the report of ' + month + ' was not sent to space ' + p.id + ': ' + String(e && e.message).slice(0, 160)); }
    }
    return !n ? '' : n === 1 ? Sx('SayTheGuestReportOfLastMonthWentTo1Space18n6', "The {guest} report of last month went to 1 {space}") : Sx('SayTheGuestReportOfLastMonthWentToSpaces5jx1', "The {guest} report of last month went to {} {spaces}", n);
  }

  /* POST /api/guestcare { do: 'note', stay, kind, outcome, words, fix: it has to be mended too }; { do: 'remind', stay, text }: a message to the guest that asks for a review; { do: 'report', space, month }; { do: 'every', space, on } */
  async function act(site, me, body = {}) {
    person(me); const what = String(body.do || ''), spaceOf = async () => { const p = (await stays.minds(me)).find(x => low(x.handle) === low(String(body.space || '').replace(/^@/, ''))); if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); if (!p.runs) throw new Say(Sx('SayOnlyWhoeverRunsTheSpaceDoesThis', "Only whoever runs the {space} does this")); return p; };
    if (what === 'report') return { ok: true, tag: (await report(site, me, await spaceOf(), String(body.month || ''))).hashtag };
    if (what === 'every') {
      const p = await spaceOf(), field = SAYS.id('report'), on = body.on === true; if (!field) throw new Say(Sx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
      await together(pool, async run => { const had = (await mench.links(run, { entity_type: INCLUDE, entity_in: field, entity_out: p.id, alone: true }, 'l.id', 'l.id')).map(l => N(l.id)); await mench.takeBack(run, site.id, me.id, had); if (on) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: field, entity_out: p.id }); }); moved(); return { ok: true, every: on };
    }
    if (what !== 'note' && what !== 'remind') throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    const r = await read(me), s = r && r.stays && r.stays.find(x => x.h === String(body.stay || '').replace(/^@/, '')); if (!r) throw new Say(Sx('SayTheReservationsAreStillBeingReadTryAgainInAM7en0', "The {reservations} are still being read. Try again in a minute")); if (!s) throw new Say(Sx('SayThatStayIsNotOneYouReadHere', "That stay is not one you read here")); if (!s.space) throw new Say(Sx('SayNoSpaceOfYoursLooksAfterThisHomeSoThereIsNob9hd2', "No {space} of yours looks after this home, so there is nobody to keep it for"));
    const text = String(body.words ?? '').replace(/\r\n?/g, '\n').split('\n').map(l => inert(l.trimEnd())).join('\n').trim().slice(0, MAY.words);
    if (what === 'remind') {
      const says = String(body.text || '').trim().slice(0, MAY.words), talk = (await wordsOf([s])).get(s.talk); if (!says) throw new Say(Sx('SayWriteSomethingFirst', "Write something first")); if (!talk || !talk.tag) throw new Say(Sx('SayThereIsNoConversationWithThisGuest', "There is no {conversation} with this {guest}"));
      await send(site, me, { thread: talk.tag, text: says }); const done = await note(site, me, s, 'review', '', ''); return { ok: true, tag: done.hashtag };
    }
    const kind = KIND.keys().includes(body.kind) && body.kind !== 'review' ? body.kind : '', outcome = BECAME.keys().includes(body.outcome) ? body.outcome : ''; if (!kind) throw new Say(Sx('SaySayWhatItWasFor', "Say what it was for")); if (kind !== 'care' && !outcome) throw new Say(Sx('SaySayWhatBecameOfTheCall', "Say what became of the call"));
    if (body.fix === true && !text) throw new Say(Sx('SaySayWhatHasToBeMended', "Say what has to be mended")); const done = await note(site, me, s, kind, kind === 'care' ? '' : outcome, text);
    if (body.fix === true) await fixes.report(site, me, { home: s.listing.h, words: text }); return { ok: true, tag: done.hashtag };
  }
  // the note itself: what it was for and what became of it as its title, what was said under it. No name of the guest stands in it: the stay it references says who it was, to whoever may read that
  async function note(site, me, s, kind, outcome, text) {
    const kept = spaces.held().marks.kept, title = outcome ? KIND.name(kind) + ': ' + BECAME.name(outcome) : KIND.name(kind);
    const done = await write(site, me, [title, '', ...(text ? [text, ''] : []), '@' + KIND.handle(kind), ...(outcome ? ['@' + BECAME.handle(outcome)] : []), '@' + s.listing.h, '@' + s.h, '@' + SAYS.handle('app'), ...(kept ? [kept] : []), ';@' + s.space.handle].join('\n'));
    log('[guest care] member ' + me.id + ' noted ' + kind + (outcome ? ' (' + outcome + ')' : '') + ' of entity ' + s.id + ': #' + done.hashtag); moved(); return done;
  }
  return { page, count, act, look, answered: ANSWERS.numbers };
};
Object.assign(module.exports, { pressing, callDue, reasonsOf, reviewLeft, compare, monthAt, unasked });
