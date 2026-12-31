/* Checkout cleaning tasks, kept in step with the reservations. What his loop #SyncCheckoutCleaningTasksRelated asks, done by
   Mench itself, with no AI asked: an agent a loop asks is given the loop's words and nothing the connections brought in, so it
   never saw a reservation.

   Every run, as the member it runs for (a loop's writer, or the member who presses it):
     the listings   those whose PMS custom field Cleaning Task Template names a template (a #hashtag): no template, no task.
                    Cleaning Task Group names the space (an @entity) the task goes into and, after it, whoever of it cleans this
                    listing (@CleanAtousa @AtousaShojaei); Instructions Checkin and Instructions Cleaner are written into the
                    task, under the template's own words
     the checkouts  each reservation of those listings that checks out from today through as many days after as the loop, or else the site, says
                    (@DaysAheadForCleanings). Which day it is, and whether a time has passed, is asked of the clock where the home stands (zones.js)
     a task         one for each checkout that needs a cleaning: a copy of the template (its words, its steps, its payout
                    and minutes), starting at the hour the loop, or else the site, says (@HourACleaningStarts) on the checkout day, or when the guest said
                    they will leave if that is later (a late checkout), and due at @HourACleaningIsDue, when guests check in. It is private to the space (;@ the group),
                    given (+@) to the cleaners the field names, references the listing and the reservation (so the next run
                    finds it), and answers the loop that made it
     nobody named   where the field names the space alone the cleaning is the space's and nobody's yet: whoever of it wants it
                    takes it (Tasks)
     a day off      whoever the field names and is off that day (apps/11662710.js) does not have it. Where all of them are off it goes to the next person, and says in whose
                    place (@InPlaceOf @Ann); once they are there after all it is theirs again, and both are told
     whose it is    a cleaning not begun, whose time has not passed, follows the field on every run: its space, and who has
                    it. One that somebody took, left or was given on any screen stays as they left it
     no cleaning    a reservation cancelled (or declined, expired, an inquiry), deleted by its PMS, moved to another listing, or one that does not
                    fit what the loop asks of it (`SAYS`, apps/3904406.lines.js), such as "@NightsAGuestStays >= 2". Its task, while still open, is Cancelled. Where its guest could be in by then it says so, since the room may have been slept in
                    (when that was, Mench says: the link its PMS wrote)
     goes on        the guest extended their stay, by another date on the same reservation or by another one beside it: the same guest (one person
                    at the PMS, or the same first and last name) has a stay at that home which begins the day this one ends, or which touches the
                    days of one that was cancelled (`goesOn`). As long as the loop asks for "@SameGuestGoesOn = 0", it is one stay with one cleaning: the same task, with whoever has it, starts and is
                    due on the day they leave in the end. Where that stay has a task already, the first is one too many and is Cancelled
     left           what a person has to look at, in Task Mapper: the task of a reservation that moved to another listing once its guest could be in,
                    and that of one moved to a listing with no template, as one is parked until it has a room
     another room   a reservation at another listing than its task: the listing it is at has a template, a space and cleaners of its own, so
                    it gets a task of its own there
     another guest  leaves that room that day in place of the one its cleaning was for, who was cancelled or moved: the cleaning goes on for
                    them, with its people, its steps and its times. Where they have one of their own already, the first is one too many
     moved          a checkout moved to another day, or a late checkout asked for: the task's start and due date follow. A due date somebody set
                    on a screen stays while the checkout stays on its day
     said           what became of a task is said under it, with the reason, by the agent that welcomes on the site of its space (Genie), or where there is none
                    by whoever the sync runs for. Where it was cancelled, or is to be done at another time, whoever has it is told outside Mench as well, and how to
                    leave it: what @WhenACleaningFollowsItsStay sets off (apps/3897375.free.js, changed)
     after all      a reservation booked again, after this sync had cancelled its task: the task is set going again. One that a
                    person cancelled stays so
     one home       listed more than once is one room to clean: a reservation that moves from one of its listings to the other (Mappings, Same
                    rental unit) keeps its cleaning
     one cleaning   for a room on a day, however many reservations leave it that day: the task keeps one title, starts when the last
                    of them leaves, and is cancelled when none of them needs it any more
     its title      as the loop says it, with the hours it should take, this listing and this guest, unless somebody gave it another
     left out       a line of the listing's instructions that leads to an address the loop names after @CheckoutTaskLeavesOut, such as a form nobody reads any
                    more: in a new task, and taken out of the open ones
     other work     that follows a stay is no cleaning of a checkout, though it names the same reservation: what references one of the kinds under @WorkThatFollowsAStay, such as an inspection, is kept in step by 7691979.follows.js
   `only`: what a change of a few reservations calls for (they changed just now, 3904406.starts.js): the same, for the listings they
   are and were at, and nobody else's.
   A task the run did not make (written by hand, imported) is left as it is. A finished or cancelled task is not reopened.
   `dry`: what would be done, nothing written. */
const mench = require('../interactions'), Mench = require('../engine/mench');
const { onLists } = require('../listed');
const WHY = require('../named')(require('./7748583').births('CleaningWhys'), { marks: true });      // why a cleaning was cancelled, moved or set going again: the comment that says so names it on its last line, so that each can be counted
const Sx = require('../say');
const zones = require('../zones'), rules = require('./7949897.rules');
const skill = require('../skills').reads({ ReportTheCheckoutCleanings: { needs: 'said', may: 'title, renamed', lists: { created: 'intent?, listing, day, start?, to?', retimed: 'intent?, listing, day, start?, why?', cancelled: 'intent?, listing, day, why?', adopted: 'intent?, listing, day', already: 'intent?, listing, day', skipped: 'listing, day, why?' } } });      // what an agent is told after a sync, as Mench has it
const N = Number;
const { made } = require('../memory'), entities = require('../entities');
const { MENTION, INCLUDE, INTENT } = require('../ids'), given = require('../given');      // (given: how a task says who has it)
// What a loop may say of the cleanings it keeps (apps/3904406.lines.js): what it can ask of a stay before that needs one, and the numbers it can set for itself
const SAYS = { measures: { goeson: 'SameGuestGoesOn', nights: 'NightsAGuestStays' }, yes: ['goeson'], numbers: { days: 'DaysAheadForCleanings', starts: 'HourACleaningStarts', due: 'HourACleaningIsDue' } };
const REF_LINE = /^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+(\s+\S.*)?$/;      // a line that only references (with a value after it, as @FixedPayoutCAD 40)
const AHEAD = require('../numbers')({ days: 'DaysAheadForCleanings', starts: 'HourACleaningStarts', due: 'HourACleaningIsDue' });      // days: how far ahead the sync makes tasks, from today
const hours = by => ({ from: zones.oclock((by && by.starts) ?? AHEAD.starts), until: zones.oclock((by && by.due) ?? AHEAD.due) }), START = () => hours().from, DUE = () => hours().until;      // the hours a cleaning has, by its loop or else by the site, as a task says a time
const nightsOf = b => (b.in && b.out ? Math.round((Date.parse(b.out) - Date.parse(b.in)) / 86400000) : null);
const addDays = (d, k) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
// where a home stands: the day it is there, the last of the days asked for, and what the clock on its wall says, as a task says a time
const here = (zone, ms, span = AHEAD.days) => { const w = zones.wall(zone, ms); return { today: w.day, end: addDays(w.day, span), at: w.day + ' ' + w.time }; };
// a time of day as the PMS says it ("13:00", "1:00 PM", "1 pm"), as HH:MM, or ''
function clock(v) {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?\s*$/i.exec(String(v || ''));
  if (!m) return '';
  let h = N(m[1]); const min = N(m[2] || 0), ap = (m[3] || '').toLowerCase().replace(/\./g, '');
  if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
  return h > 23 || min > 59 ? '' : String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
}
// whether the guest of a stay could be in by now: check-in is when a cleaning is due
const begun = (b, nowAt, by) => !!b.in && b.in + ' ' + hours(by).until <= nowAt;
const plusMinutes = (hm, k) => { const [h, m] = hm.split(':').map(N), t = Math.min(23 * 60 + 59, h * 60 + m + k); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
/** The kinds of work that follow a stay besides the cleaning of its checkout, as Mench lists them: a task of one references it, and is not taken for that cleaning @param {any} q @returns {Promise<{ id: number, born: string, handle: string, name: string, cover: string, about: string }[]>} */
const kindsOf = q => made('the work that follows a stay', async () => ((await entities.tree(q, 'WorkThatFollowsAStay')) || { kids: [] }).kids.map(u => ({ id: N(u.id), born: u.born, handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '' })));
// What a listing's Cleaning Task Group names, in its order: the space its cleanings go into, then whoever of it cleans this one (@CleanAtousa @AtousaShojaei)
const namesIn = value => String(value || '').split(/[\s,]+/).map(w => w.replace(/^[;:_+]?@/, '')).filter(h => /^[A-Za-z0-9_]{1,60}$/.test(h));
// a line that is one reference to an entity and nothing else: its mark, and whom
const oneName = line => { const m = /^\s*([;_+]?)@([A-Za-z0-9_.]+)\s*$/.exec(line); return m ? { mark: m[1], h: m[2].toLowerCase() } : null; };
const isSpace = r => !!r && (r.mark === '' || r.mark === ';'), isGiven = r => !!r && (r.mark === '_' || r.mark === '+');
// who a version of a task says it is given to, to tell one version's from another's. `older`: it is of the time when _@ gave a task (given.js), and named no administrator of it
const givenIn = (text, older = true) => String(text || '').split('\n').map(oneName).filter(r => isGiven(r) && (older || r.mark === '+')).map(r => r.h).sort().join(' ');
/* A task's words as they say whose it is: in `space` and in no other of `spaces`, and given to `people` and to nobody else. With nobody in `people` it is the space's
   alone, for whoever of it takes it. Words that say so already come back as they were. `heads`: its administrators, whose _@ says nothing of who has it */
function regiven(text, space, spaces, people, heads = new Set()) {
  const isGiven = r => !!r && (r.mark === '+' || (r.mark === '_' && !heads.has(r.h))), lines = String(text || '').split('\n'), want = people.map(h => h.toLowerCase()), mine = space.toLowerCase(), others = new Set(spaces.map(h => h.toLowerCase()).filter(h => h !== mine));
  const has = lines.map(oneName).filter(isGiven).map(r => r.h), inIt = lines.map(oneName).some(r => isSpace(r) && r.h === mine), old = r => isSpace(r) && others.has(r.h);
  const theirs = has.length === want.length && want.every(h => has.includes(h));
  if (inIt && theirs && !lines.map(oneName).some(old)) return text;
  const out = []; let placed = inIt, named = theirs;
  for (const line of lines) {
    const r = oneName(line);
    if (old(r)) { if (!placed) out.push(';@' + space); placed = true; continue; }
    if (!theirs && isGiven(r)) { if (!named) out.push(...people.map(h => given.now.mark + h)); named = true; continue; }
    out.push(line);
  }
  if (!placed) out.push(';@' + space);
  if (!named) out.push(...people.map(h => given.now.mark + h));
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}
// words a PMS field holds, written into a task so that none of them becomes a reference: a sign before a name keeps a zero-width space after it. One in a web address names nobody, and stays as it is, or the address would lead nowhere
const plain = v => Mench.inert(String(v || '').replace(/\r/g, '')).trim();
const dayName = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
// A cleaning task's title. The loop that runs the sync references @CheckoutTaskTitle followed by the title; without it, this: "1.75h CLEAN LOFT-5 Ada Lovelace".
// Each {name} is filled in; one it does not know is left as written.
const standing = () => Sx('SayCLEAN8zuq', "{} CLEAN {} {}", '{estimated_hours}', '{property_nickname}', '{guest_name}');
const hoursOf = minutes => (minutes > 0 ? Math.round(minutes / 60 * 100) / 100 + 'h' : '');
const nameFor = (k, x) => ({ guest_name: x.guest, guest_first_name: String(x.guest || '').split(/\s+/)[0], property_nickname: x.nickname, property_title: x.title, listing_nickname: x.nickname, listing_title: x.title,
  checkout_date: x.day ? dayName(x.day) : '', confirmation_code: x.code, reservation: x.stay, estimated_hours: x.hours })[k.toLowerCase()];      // (reservation: the handle of the stay, for the link of a form: /slide/ReportAnIssue/@TheHome/@{reservation}, apps/6016312.visits.js)
const fillTitle = (format, x) => String(format || standing()).replace(/\{\s*([a-z_]+)\s*\}/gi, (all, k) => { const v = nameFor(k, x); return v === undefined ? all : String(v || ''); }).replace(/\s+/g, ' ').trim();
// The same names in the check-in and cleaner instructions a PMS keeps for a listing, which the PMS fills in when it sends them:
// 75 of 77 cleanings told their cleaner to open "…?p={listing_nickname}". In a web address the name is
// written as an address takes it. One with nothing to say, or that is not known here, is left as it stands.
const fillNames = (text, x) => String(text || '').replace(/https?:\/\/\S+|\{+\s*[a-z_]+\s*\}+/gi, part => part.replace(/\{+\s*([a-z_]+)\s*\}+/gi, (all, k) => {
  const v = nameFor(k, x); return v === undefined || !String(v || '').trim() ? all : /^https?:/i.test(part) ? encodeURIComponent(String(v).trim()) : plain(v); }));
// Its words without the lines that lead to one of these sites ("forms.example.com"), nor one of `heads`, the headings, where nothing is left under it
function without(text, sites, heads = []) {
  const lines = String(text || '').split('\n'), kept = lines.filter(l => ![...l.matchAll(/https?:\/\/([^\s\/?#]+)/gi)].some(([, at]) => sites.some(s => ('.' + at.toLowerCase()).endsWith('.' + s))));
  if (kept.length === lines.length) return String(text || '');
  const under = i => (kept.slice(i + 1).find(l => l.trim()) || '').trim();
  return kept.filter((l, i) => !heads.includes(l.trim()) || (under(i) && !heads.includes(under(i)) && !REF_LINE.test(under(i)))).join('\n').replace(/\n{3,}/g, '\n\n');
}
// When a cleaning starts and is due: 11:00, or the guest's later leaving time; 16:00, or an hour after a start that late
function times(b, by) {
  const { from, until } = hours(by), leaves = clock(b.leaves), start = leaves && leaves > from ? leaves : from, due = start >= until ? plusMinutes(start, 60) : until;
  return { start: b.out + ' ' + start, due: b.out + ' ' + due, late: start !== from ? start : '' };
}
// The same guest: one person at the PMS, or two of the same first and last name, since a guest who books again is often written down there a second time
const calledAs = v => String(v || '').normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const sameGuest = (a, b) => (!!a.guest && a.guest === b.guest) || (calledAs(a.guestName).includes(' ') && calledAs(a.guestName) === calledAs(b.guestName));
const booked = b => b.taken !== false && !b.gone;             // its status holds its nights (apps/3900264.bookings.js), and its PMS has it still
/** Where the guest of each stay goes on at the same home: Map(a stay's id → the stay that follows it), the nearest by its last day. A stay that is booked goes on in one that begins the day it ends; one that was cancelled, in what they booked in its
    place, which touches its days */
function goesOn(bookings, home = id => id) {
  const at = new Map(), out = new Map(), far = (a, b) => Math.abs(Date.parse(a.out) - Date.parse(b.out)); for (const b of bookings) if (booked(b) && b.listing && b.in && b.out) { const k = home(b.listing); at.set(k, [...(at.get(k) || []), b]); }
  for (const b of bookings) if (b.listing && b.out) { const its = (at.get(home(b.listing)) || []).filter(c => c.id !== b.id && (booked(b) ? c.in === b.out : c.in <= b.out && c.out >= (b.in || b.out)) && sameGuest(b, c)); if (its.length) out.set(b.id, its.reduce((x, y) => (far(y, b) < far(x, b) ? y : x))); }
  return out;
}
// Which checkouts need a cleaning, and why the others do not (exported for the tests). A stay at a listing with no template (0) needs none from here.
// `home`: a listing → the one that stands for the home it is, where that is listed more than once (Mappings, apps/3900176.js). `says`: what the loop asks of a stay, and its own numbers ({ if, by }).
// next: the stay its guest goes on in: in place of one that was cancelled, or where the two are one stay with one cleaning, since the loop leaves out one that goes on. The nights of such a stay are counted from where its guest first came
function plan(bookings, home = id => id, says = {}) {
  const asks = says.if || [], on = goesOn(bookings, home), one = asks.some(c => c.key === 'goeson' && !rules.fits(c, { goeson: 1 })), from = new Map(one ? bookings.filter(b => booked(b) && on.has(b.id)).map(b => [on.get(b.id).id, b]) : []), came = b => { let x = b; for (let i = 0; i < 60 && from.has(x.id); i++) x = from.get(x.id); return x.in; };
  return bookings.map(b => {
    const then = on.get(b.id) || null, next = then && (one || !booked(b)) ? then : null, is = { goeson: then ? 1 : 0, nights: nightsOf({ in: came(b), out: b.out }) }, not = booked(b) && asks.some(c => !rules.fits(c, is));
    return { b, next, need: booked(b) && !not && !!b.listing, why: b.gone ? 'deleted' : !booked(b) ? 'cancelled' : next ? 'extended' : not ? 'leftout' : !b.listing ? 'elsewhere' : '', ...times(b, says.by) };
  });
}
/* Which task is the cleaning of which stay, and which open task is the cleaning of none any more (exported for the tests). `tasks`: the newest first, each
   { bookings, listing, day, open, ours }. A stay takes a task that references it at its own home: the one of its own day before another, and one that
   another stay leaves that same day has taken already. One with no task takes that of the stay its guest goes on from (`on`: an open one, or one this sync cancelled), whatever its day;
   or else, of the open ones of its room and its day, one that is the cleaning of nobody any more: `after`, the reservations it was for. A task that is wanted by nobody ends only when none of
   its reservations needs a cleaning at its home: a second one somebody made for the same stay stays as it is, and so does one that references a reservation nothing is known of.
   `last`: the stay its guest leaves with in the end, for one that goes on */
function match(stays, tasks, home = id => id) {
  const of = new Map(), by = new Map(stays.map(x => [x.b.id, x])), here = (t, x) => !t.listing || (!!x.b.listing && home(t.listing) === home(x.b.listing));
  for (const own of [true, false]) for (const x of stays) {
    if (!x.need || x.task) continue;
    const t = tasks.find(t => t.bookings.includes(x.b.id) && here(t, x) && (t.day === x.b.out) === own && (!of.has(t) || of.get(t)[0].b.out === x.b.out));
    if (t) { x.task = t; of.set(t, [...(of.get(t) || []), x]); }
  }
  const last = x => { let n = 0; x = x && x.next && by.get(x.next.id); while (x && !x.need && x.next && n++ < 60) x = by.get(x.next.id); return x && x.need ? x : null; };
  const over = t => !of.has(t) && t.bookings.length > 0 && t.bookings.every(id => { const x = by.get(id); return !!x && !(x.need && here(t, x)); }), nobodys = t => t.open && over(t);
  for (const open of [true, false]) for (const x of stays) { const t = x.need && !x.task ? tasks.find(t => (open ? t.open : t.ours && t.state === 'Cancelled') && over(t) && here(t, x) && t.bookings.some(id => last(by.get(id)) === x)) : null; if (t) { x.task = t; x.on = true; x.after = t.bookings; of.set(t, [x]); } }
  for (const x of stays) { const t = x.need && !x.task ? tasks.find(t => t.listing && t.day === x.b.out && here(t, x) && nobodys(t)) : null; if (t) { x.task = t; x.after = t.bookings; of.set(t, [x]); } }
  return { of, last, over: tasks.filter(nobodys) };
}

// a task's words with the line that says in whose place somebody has it (@InPlaceOf @Ann), or without one. `place`: what that entity is called today; `whose`: the handles of whoever is off
const inPlace = (text, place, whose = []) => { const is = new RegExp('^[ \\t]*@' + place + '\\b.*(?:\\n|$)', 'gim'), bare = String(text || '').replace(is, ''); return whose.length ? bare.replace(/\s+$/, '') + '\n@' + place + ' ' + whose.map(h => '@' + h).join(' ') : bare === text ? text : bare.replace(/\s+$/, ''); };

/* speaks   who says what became of a task of a space, from which site: { site, who }, its agent (apps/3897375.free.js), or null
   after    what follows where a cleaning was cancelled, or is to be done at another time (apps/7931624.js): whoever has it is told
   duty     who has the work of a day at a home, since somebody its field names may be off (apps/11662710.js) */
module.exports = ({ q, pool, pub, portfolio, tasks, present, CARD, idsOf, read = async () => null, members = async () => [], speaks = async () => null, after = async () => ({}), duty = () => async g => ({ who: g ? g.named : [], off: [], next: false }), says = async () => ({}), log = () => {}, now = Date.now }) => {
  // a member of the site: placed under @Members (the list `members()` names)
  async function membersAmong(ids) {
    if (!ids.length) return new Set();
    return new Set((await mench.links(q, { entity_type: INCLUDE, entity_in: await members(), entity_out: ids, alone: true }, 'DISTINCT entity_out')).map(r => N(r.entity_out)));
  }
  /* What the value of the field names (@CleanAtousa @AtousaShojaei): the space, and whom it names to clean, who need not be placed under it. `lost`: a name
     that is nobody's, or not a member's */
  async function groupOf(value) {
    const [h, ...said] = namesIn(value), [u] = h ? await mench.entities(q, { named: h }, 'id, handle') : []; if (!u) return null;
    const found = [], lost = [];
    for (const s of said) { const [c] = await mench.entities(q, { named: s }, `id, handle, coalesce(nullif(name, ''), handle) AS name`); if (c) found.push({ id: N(c.id), handle: c.handle, name: c.name }); else lost.push(s); }
    const known = await membersAmong(found.map(p => p.id)), named = found.filter((p, i) => known.has(p.id) && found.findIndex(x => x.id === p.id) === i);
    return { id: N(u.id), handle: u.handle, named, lost: [...lost, ...found.filter(p => !known.has(p.id)).map(p => p.handle)] };
  }
  // a template, by the value of the field (#CADCleanHomestayPrivateBath): its title and words, as the member reads it
  async function templateOf(me, value) {
    const h = String(value || '').trim().replace(/^#/, '').split(/\s/)[0];
    if (!/^[A-Za-z0-9]{1,55}$/.test(h)) return null;
    const rows = await mench.intents(q, { named: h, body: mench.SOME }, CARD);
    if (!rows.length) return null;
    const [c] = await present(rows);
    return c && !c.closed ? { hashtag: c.hashtag || h, title: c.title || '', text: String(c.text || '') } : null;
  }
  // The lines a copy keeps of its template: its words and steps, its payout and minutes, @todo; not whom it is given to or
  // names its administrator, not its limits, not its days
  function copyLines(text, dueH, startH) {
    const drop = new RegExp('^\\s*(?:[;:]@|_@|@(?:' + [dueH, startH].filter(Boolean).join('|') + ')\\b)', 'i');
    return text.split('\n').filter(l => !drop.test(l));
  }

  // what a template gives a cleaning: its words, and its references (its steps, payout and minutes, @todo); its steps alone
  function fromTemplate(t, dueH, startH) {
    const lines = copyLines(t.text, dueH, startH), words = [], refs = [];
    for (const ln of lines.slice(t.text.split('\n')[0].trim() === t.title.trim() ? 1 : 0)) (REF_LINE.test(ln) ? refs : words).push(ln);
    return { words, refs, steps: refs.filter(x => /^\s*#[A-Za-z0-9]+\s*$/.test(x)).map(x => x.trim()) };
  }
  const namesOf = (x, l) => ({ guest: x.b.guestName || Sx('SayGuest', "{Guest}"), nickname: l.nickname || l.title, title: l.title, day: x.b.out, code: x.b.code, stay: x.b.handle });      // what a {name} stands for in this cleaning
  const heads = () => [Sx('SayCheckInInstructions2u1d', "Check-in instructions:"), Sx('SayCleanerInstructions27sl', "Cleaner instructions:")];
  const instructionsOf = (l, names, sites) => heads().flatMap((head, i) => { const said = plain(without(fillNames([l.checkin, l.cleaner][i], names), sites)); return said ? ['', head, said] : []; });
  // the words of a cleaning that goes on for another stay: its reservation in place of the ones it was for, and its confirmation code in the addresses of its instructions
  const handedOn = (text, was, b) => was.reduce((s, o) => { const t = s.replace(new RegExp('@' + o.handle + '(?![A-Za-z0-9_])', 'gi'), '@' + b.handle); return String(o.code || '').length > 5 && b.code ? t.split(o.code).join(b.code) : t; }, text);
  const handleIn = ln => { const m = /^\s*[-+!?:;.,|=_~^*]?([@#])([A-Za-z0-9_]+)/.exec(ln); return m ? m[1] + m[2].toLowerCase() : ''; };
  // an intent's own source, and a new one written over it as the member the sync runs for (who wrote it): the intent stays the same
  // intent, so its states, steps checked, comments and people stay with it
  const sourceOf = async (site, me, tag) => { const src = await read(site, tag, me).catch(() => null); return src && typeof src.text === 'string' ? src.text : null; };
  async function rewrite(site, me, tag, text) {
    const [p] = await mench.intents(q, { named: tag }, 'id, entity_creator AS creator');
    if (!p || N(p.creator) !== N(me.id)) return false;
    await pub.publish(pool, q, { site, me, text, edit: N(p.id), trusted: true });
    return true;
  }

  /* The cleanings this member wrote for these reservations, the newest first: what each references (its reservations, its listing), its day, its state, and
     whether this sync was the one to say that state. A cleaning says when it starts, or how long it takes; what else names a reservation, such as a payment in dispute or a unit to be given, is none. `from`: every one from that day on that references a reservation, `rooms`: and one of these listings.
     `kind`: those of another work that follows a stay, by its number (kindsOf), each with what stands behind its name (`said`) */
  const STATES = ['Pending', 'Working', 'Finished', 'Cancelled'];
  async function tasksOf(me, { bookings = [], from = '', rooms = null, kind = 0 }) {
    const others = (await kindsOf(q)).map(x => x.id), its = ids => `EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in IN (${ids.join(', ')}) AND ${at('w')})`, k = await idsOf(q, ['todo', 'StartAfter', 'EstimatedMinutes', 'Listings', 'Reservations', 'Loops', ...STATES]), id = h => N(k[h.toLowerCase()]) || 0, states = new Map(STATES.map(h => [id(h), h]));
    const at = l => `${l}.entity_type = ${MENTION} AND ${l}.entity_out IS NULL AND ${l}.intent_out IS NULL`, are = kind => `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.entity_in = ${id(kind)} AND o.entity_out = r.entity_in AND o.entity_type = ${INCLUDE} AND o.intent_in IS NULL AND o.intent_out IS NULL)`;
    const rows = await q(`WITH t AS (SELECT DISTINCT w.intent_in AS id FROM mench.active_links w WHERE w.intent_in IS NOT NULL AND ${at('w')} AND (${from ? `w.entity_in = ${id('StartAfter')} AND left(ltrim(w.value), 10) >= $2${rooms ? ` AND EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = w.intent_in AND m.entity_in = ANY($4::bigint[]) AND ${at('m')})` : ''}` : 'w.entity_in = ANY($2::bigint[])'}))
      SELECT p.id, p.hashtag, (SELECT array_agg(DISTINCT r.entity_in) FROM mench.active_links r WHERE r.intent_in = p.id AND ${at('r')} AND ${are('Reservations')}) AS bookings,
        (SELECT r.entity_in FROM mench.active_links r WHERE r.intent_in = p.id AND ${at('r')} AND ${are('Listings')} ORDER BY r.id LIMIT 1) AS listing,
        (SELECT left(ltrim(w.value), 10) FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = ${id('StartAfter')} AND ${at('w')} ORDER BY w.id DESC LIMIT 1) AS day, ${kind ? `(SELECT w.value FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = ${N(kind)} AND ${at('w')} ORDER BY w.id LIMIT 1)` : 'NULL'} AS said, s.entity_out AS state, s.app
      FROM t JOIN mench.active_intents p ON p.id = t.id AND p.entity_creator = $1 AND p.body IS NOT NULL AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = ${id('todo')} AND ${at('w')}) AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in IN (${id('StartAfter')}, ${id('EstimatedMinutes')}) AND ${at('w')})${kind ? ' AND ' + its([N(kind)]) : others.length ? ' AND NOT ' + its(others) : ''}
        LEFT JOIN LATERAL (SELECT l.entity_out, c.entity_app AS app FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE l.intent_in = p.id AND l.intent_out = p.id AND ${onLists('l', '$3::bigint[]')} ORDER BY l.id DESC LIMIT 1) s ON true
      ORDER BY p.id DESC`, [me.id, from || bookings.map(N), [...states.keys()], ...(rooms ? [rooms] : [])]);
    return rows.map(r => ({ id: N(r.id), hashtag: r.hashtag, bookings: (r.bookings || []).map(N), listing: N(r.listing) || 0, day: r.day || '', said: kind ? String(r.said || '').trim() : undefined, state: states.get(N(r.state)) || 'Pending', open: !['Finished', 'Cancelled'].includes(states.get(N(r.state))), ours: !!id('Loops') && N(r.app) === id('Loops') }))
      .filter(t => t.bookings.length);
  }

  // Whether somebody gave a task the title it has: the version that brought it was written where a person writes, in Tasks or in the window an intent is changed
  // in. A title this sync wrote, now or long ago, is its own to change. Who has it (`whom`) and when it is due (`due`) are said on many screens (People gives a
  // teammate's tasks to another): of these, whether that was said anywhere but by the loop
  async function byHand(tag, what = 'title') {
    const k = await idsOf(q, ['Loops', 'tasks', 'IdeaEditor', 'DueDate']), dueIn = new RegExp('^[ \\t]*@' + (N(k.duedate) || 0) + '[ \\t]+(\\S.*?)[ \\t]*$', 'm'), title = what === 'title';
    const of = title ? c => c.title : what === 'whom' ? c => givenIn(c.value, given.works({ type: given.RUNS, id: c.id })) : c => (dueIn.exec(String(c.value)) || [])[1] || '';
    const [p] = await mench.intents(q, { named: tag }, 'id'), apps = (title ? [k.tasks, k.ideaeditor] : [k.loops]).map(N).filter(Boolean);
    const had = p ? await mench.interactions(q, { entity_type: INTENT, entity_in: mench.NONE, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME, if: '(c.id = :p OR c.intent_in = :p)', given: { p: p.id } }, 'c.id, c.entity_app AS app, ' + (title ? "split_part(c.value, E'\\n', 2) AS title" : 'c.value'), 'c.id DESC', 100) : [];
    const first = had.findIndex((c, i) => !had[i + 1] || of(had[i + 1]) !== of(c));      // the oldest of the versions that carry it
    return first >= 0 && apps.includes(N(had[first].app)) === title;
  }

  // the administrators a task names, if its words have such a line at all (given.js)
  const headsOf = async (tag, text) => new Set(!/^\s*_@/m.test(text) ? [] : (await mench.links(q, { with: { p: 'intent_in', u: 'entity_in' }, entity_type: given.RUNS, entity_out: mench.NONE, intent_out: mench.NONE, if: 'lower(p.hashtag) = lower(:tag) AND NOT ' + given.WORKS('l'), given: { tag } }, 'lower(u.handle) AS h')).map(r => r.h));

  // whether the guest of a reservation could be in before it was cancelled or, `elsewhere`, moved to another listing: whichever came first, as its PMS
  // wrote it here (the link to its status, the link to its listing), on the clock where the home stands. Where Mench does not say when, it is asked of now
  async function sleptIn(b, elsewhere, zone, nowAt, by) {
    if (!begun(b, nowAt, by)) return false;
    const E = await idsOf(q, ['PMSReservationStatus', 'Listings']), lists = [b.taken === false && E.pmsreservationstatus, elsewhere && E.listings].map(N).filter(Boolean), bare = l => `${l}.entity_type = ${INCLUDE} AND ${l}.intent_in IS NULL AND ${l}.intent_out IS NULL`;
    const said = await q(`SELECT max(c.time) AS at FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id JOIN mench.active_links o ON o.entity_out = l.entity_in AND o.entity_in = ANY($2::bigint[]) AND ${bare('o')} WHERE l.entity_out = $1 AND ${bare('l')} GROUP BY o.entity_in`, [b.id, lists]);
    return !said.length || begun(b, here(zone, Math.min(...said.map(r => new Date(r.at).getTime()))).at, by);
  }

  // what became of a task, said under it by the agent of its space's site. `head`: the same in a few words, where whoever has it is told as well; `stays`: it is still to be done, so they read how to leave it; `why`: the reason of these its last line names (WHY)
  const teller = (site, me, dry, notes) => async (task, words, head = '', stays = true, why = '') => {
    if (dry) return; const v = await speaks(task.space ? task.space.handle : '').catch(() => null), has = !!head && (task.people || []).length > 0;
    try { await tasks.comment(v ? v.site : site, v ? v.who : me, { task: task.hashtag, text: [words, has && stays ? stepsOff() : ''].filter(Boolean).join(' ') + (why ? '\n@' + WHY.handle(why) : '') }, !!v); } catch (e) { notes.push(Sx('SayItsPeopleWereNotTold3da0', "#{}: its people were not told ({})", task.hashtag, String(e.message || e).slice(0, 80))); }
    if (has) await after('WhenACleaningFollowsItsStay', { site, me, task, head, words, stays });
  };

  /* One that changed hands over a day off: whoever has it now is told that it is theirs, and whoever had it in somebody's place that it no longer is. `place`: what @InPlaceOf is called today; `was`: the words of the task before; `on`: who has it now (duty) */
  const handsOver = (tell, place, report) => async (task, l, day, was, on, start, due) => {
    const had = givenIn(was).split(' ').filter(Boolean), names = list => list.map(p => p.name || p.handle).join(', '), stood = new RegExp('^[ \\t]*@' + place + '\\b', 'im').test(was), now$ = { ...task, start, due }, at = dayName(day), at$ = { hashtag: task.hashtag, listing: l.title, day, to: on.who.map(p => p.handle), for: on.off.map(p => p.handle) };
    if (on.next && on.who.length && !on.who.every(p => had.includes(p.handle.toLowerCase()))) { report.stoodin.push(at$); await tell({ ...now$, people: on.who }, Sx('SayIsOffThatDaySoHasThisTaskFromToOn2kzc', "{} is off that day, so {} has this {task}, from {} to {} on {}.", names(on.off), names(on.who), String(start).slice(11), String(due).slice(11), at), Sx('SayATaskIsYoursOn2h23', "{A task} is yours on {}", at)); }
    else if (on.next && !on.who.length && had.length) { report.stoodin.push(at$); await tell(now$, Sx('SayIsOffThatDayAndNobodyElseWhoDoesThisIsThereW7n85', "{} is off that day, and nobody else who does this is there. Whoever wants this {task} can take it.", names(on.off))); }
    const left = stood && !on.next ? (task.people || []).filter(u => !on.who.some(p => p.handle.toLowerCase() === u.handle.toLowerCase())) : [];
    if (left.length) await tell({ ...now$, people: left }, Sx('SayIsThereAfterAllOnSoThisTaskIsTheirsAgain512c', "{} is there after all on {}, so this {task} is theirs again.", names(on.who), at), Sx('SayATaskIsNoLongerYoursOn4m56', "{A task} is no longer yours on {}", at), false);
  };

  async function sync(site, me, { days = 0, dry = false, loop = '', only = null } = {}) {
    if (!me) throw new pub.Say(Sx('SaySignInFirst', "Sign in first"));
    const rule = await says(me, loop), by = rule.by || {}; if ((rule.odd || []).length) throw new pub.Say(Sx('SayThisLineCannotBeRead9mt6', "this line cannot be read: {}", rule.odd.join(', ')));      // what its loop says (3904406.lines.js)
    // the days a run says it is of are the site's. It may be a day earlier or later where a home stands, so what is read reaches a day further both ways
    const { site: own } = await zones.now(q), ms = now(), span = Math.max(1, Math.min(31, N(days) || by.days || AHEAD.days)), { today, end } = here(own, ms, span), from = addDays(today, -1);
    // the tasks still to be done, or those of the reservations that changed: each reservation they name is told of, wherever it stands now
    const held = await tasksOf(me, only ? { bookings: [...only] } : { from }), named = () => new Set([...(only || []), ...held.filter(t => t.open).flatMap(t => t.bookings)]), ask = fresh => portfolio.checkouts(me, { from, to: addDays(end, 1), wait: 90000, also: [...named()], now: fresh });
    let data = await ask(!!only);
    if (!data) throw Object.assign(new pub.Say(Sx('SayYourReservationsAreStillBeingReadTryAgainInA5ht4', "Your {reservations} are still being read. Try again in a minute")), { again: true });
    // and the cleanings of the rooms they are at now, whoever those were for: one of nobody any more goes on for them
    if (only) { const at = new Set(data.bookings.filter(b => only.has(b.id) && b.listing).map(b => data.home(b.listing))), rooms = data.listings.filter(l => at.has(data.home(l.id))).map(l => l.id);
      held.push(...(rooms.length ? await tasksOf(me, { from, rooms }) : []).filter(t => t.open && !held.some(h => h.id === t.id))); if ([...named()].some(id => !data.bookings.some(b => b.id === id))) data = await ask(false) || data; }
    const told = named();
    // what changed is kept in step with every other stay at the listing it is at, and at the one it was: who comes the day another leaves decides whether that one needs a cleaning
    if (only) { const near = new Set([...data.bookings.filter(b => told.has(b.id)).map(b => b.listing), ...held.map(t => t.listing)].filter(Boolean).map(data.home)); data.bookings = data.bookings.filter(b => told.has(b.id) || (b.listing && near.has(data.home(b.listing)))); data.listings = data.listings.filter(l => near.has(data.home(l.id))); }
    const report = { ok: true, dry: !!dry, from: today, to: end, listings: data.listings.length, checkouts: 0, created: [], retimed: [], retitled: [], stepped: [], filled: [], leaner: [], adopted: [], regiven: [], stoodin: [], byhand: [], cancelled: [], reopened: [], left: [], kept: 0, closed: 0, already: [], past: 0, skipped: [], notes: [] };
    if (!data.listings.length && !held.length) { if (!only) report.notes.push(Sx('SayNoListingHasACleaningTaskTemplate1228', "no {listing} has a Cleaning Task Template")); return report; }
    const E = await idsOf(q, ['DueDate', 'StartAfter', 'EstimatedMinutes', 'InPlaceOf', 'CheckoutTaskTitle', 'CheckoutTaskLeavesOut']).catch(() => ({})), handles = new Map((await mench.entities(q, { id: Object.values(E).map(N).filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle])), called = h => handles.get(N(E[h.toLowerCase()])) || h;
    const dueH = called('DueDate'), startH = called('StartAfter'), takes = new RegExp('^\\s*@' + called('EstimatedMinutes') + '[ \\t]+(\\d+)', 'im'), minutesIn = text => N((takes.exec(String(text || '')) || [])[1]) || 0;
    // the groups, each read once: all there are, since a task says it is of one by naming any of them
    const groups = new Map(), templates = new Map(); let read$ = null, homes = [];
    const groupsRead = () => read$ = read$ || (async () => {
      const all = only ? await portfolio.checkouts(me, { from: today, to: today, wait: 90000 }) : data, own = new Set(data.listings.map(l => String(l.group || '').toLowerCase()));
      for (const l of (all || data).listings) if (l.group && !groups.has(l.group.toLowerCase())) groups.set(l.group.toLowerCase(), await groupOf(l.group));
      homes = (all || data).listings.map(l => ({ city: l.city || '', g: groups.get(String(l.group || '').toLowerCase()) || null }));
      for (const [key, g] of groups) if (g && own.has(key)) for (const h of g.lost) report.notes.push(Sx('SayIsNamedToCleanInAndIsNotAMemberInviteThemToG7rs4', "@{} is named to clean in @{} and is not {a member}: invite them to give them its {tasks}", h, g.handle));
    })();
    if (!only) await groupsRead();
    const groupFor = async l => { await groupsRead(); return (l.group && groups.get(l.group.toLowerCase())) || null; };
    // who cleans it that day: whom the field names, or the next person where they are off. `text`: the words of a cleaning that is there, which say who has it
    const onDuty = duty(me, { from, to: addDays(end, 1), homes: async () => { await groupsRead(); return homes; } }), placeH = called('InPlaceOf'), whoCleans = async (g, l, day, text = '') => { const on = await onDuty(g, l.city || '', day, givenIn(text).split(' ').filter(Boolean)); return { ...on, to: on.who.map(p => p.handle), for: on.next ? on.off.map(p => p.handle) : [] }; };
    const templateFor = async l => { const key = l.template.toLowerCase(); if (!templates.has(key)) templates.set(key, await templateOf(me, l.template)); return templates.get(key); };
    const listingOf = new Map(data.listings.map(l => [l.id, l])), tasks$ = only || data.bookings.length ? await tasksOf(me, { bookings: data.bookings.map(b => b.id) }) : [], theirs = new Set(tasks$.flatMap(t => t.bookings));
    const clocks = new Map(), there = id => clocks.get(id) || clocks.set(id, here(data.zone(id) || own, ms, span)).get(id), ahead = x => { const h = there(x.b.listing); return x.b.out >= h.today && x.b.out <= h.end; };
    // a reservation whose checkout moved past the window keeps its task in step with it
    const all = plan(data.bookings, data.home, rule), byStay = new Map(all.map(x => [x.b.id, x])), wanted = new Set(all.filter(x => theirs.has(x.b.id) || ahead(x)).map(x => x.b.id)); for (const id of wanted) { const { next } = byStay.get(id); if (next) wanted.add(next.id); }      // (and what its guest goes on in)
    const stays = all.filter(x => wanted.has(x.b.id)).sort((a, b) => a.b.out.localeCompare(b.b.out) || a.b.id - b.b.id), { of, last: leaves, over } = match(stays, tasks$, data.home);
    report.checkouts = stays.filter(x => x.need && ahead(x)).length;
    const saysOf = k => `FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = :${k} AND l.entity_out IS NULL AND l.intent_out IS NULL`;
    const [lp] = loop ? await mench.intents(q, { named: String(loop).replace(/^#/, ''), body: mench.SOME, given: { title: N(E.checkouttasktitle) || 0, sites: N(E.checkouttaskleavesout) || 0 } }, `(SELECT l.value ${saysOf('title')} ORDER BY l.id DESC LIMIT 1) AS title, (SELECT string_agg(l.value, ' ') ${saysOf('sites')}) AS sites`, 'p.id DESC', 1).catch(() => []) : [];
    const format = String((lp && lp.title) || '').trim() || standing(), sites = String((lp && lp.sites) || '').toLowerCase().split(/[\s,]+/).map(s => s.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/.*$/, '')).filter(Boolean);
    report.title = format;
    const titleOf = (x, l, minutes) => plain(fillTitle(format, { ...namesOf(x, l), hours: hoursOf(minutes) }));
    const tell = teller(site, me, dry, report.notes), handOver = handsOver(tell, placeH, report);
    const one = async t => { const c = await tasks.one(site, me, t.hashtag).catch(() => null); return c && c.hashtag && !c.locked ? c : null; };
    // a title, written on a task: whether it changed anything. One that comes out as the task said it already names nothing again, and is not counted
    const entitle = async (tag, title) => dry || (await tasks.edit(site, me, { task: tag, title })).interactions > 0;
    // one left for a look is kept as the loop says too: named after the room it is for, wherever its guest was moved to, unless somebody gave it its title, and without what is left out
    const asSaid = async (t, x) => {
      const own = listingOf.get(t.listing), c = own ? await one(t) : null; if (!c) return; const at = { hashtag: t.hashtag, listing: own.title, day: t.day }, title = titleOf(x, own, minutesIn(c.text));
      if (String(c.title || '').trim() !== title && !(await byHand(t.hashtag)) && await entitle(t.hashtag, title)) report.retitled.push(at);
      const src = await sourceOf(site, me, t.hashtag); if (src === null) return;
      const lean = without(src, sites, heads()), whose = await followed(t.hashtag, lean, own, t.state === 'Pending' && String(c.due || '') > there(own.id).at, t.day);
      if (whose.byHand) report.byhand.push(at);
      if (whose.text !== src && (dry || await rewrite(site, me, t.hashtag, whose.text))) { if (lean !== src) report.leaner.push(at); if (whose.to) { report.regiven.push({ ...at, ...whose.to }); await handOver(c, own, t.day, src, whose.on, c.start, c.due); } }
    };
    // whose a cleaning is follows the field of its room while it is open (not begun, its time ahead), unless somebody gave it to someone on a screen: that stays theirs
    const followed = async (tag, text, l, open, day) => {
      const g = open ? await groupFor(l) : null; if (!g) return { text }; const on = await whoCleans(g, l, day, text), anew = inPlace(regiven(text, g.handle, [...groups.values()].filter(Boolean).map(x => x.handle), on.to, await headsOf(tag, text)), placeH, on.for);
      if (anew === text) return { text };
      return await byHand(tag, 'whom') ? { text, byHand: true } : { text: anew, to: { to: on.to, space: g.handle }, on };
    };
    const roomDay = b => data.home(b.listing) + ' ' + b.out, dayTask = new Map();      // one cleaning a room a day: two checkouts of one listing on one day (a double booking) make one task
    for (const [t, xs] of of) if (t.state !== 'Cancelled') dayTask.set(roomDay(xs[0].b), t.hashtag);
    // the open tasks that are the cleaning of nobody any more
    const ended = [];
    for (const t of over.filter(t => t.day >= there(t.listing).today)) {
      const x = stays.find(x => x.b.id === t.bookings[0]), at = data.title(t.listing || x.b.listing), day = t.day, elsewhere = data.home(x.b.listing) !== data.home(t.listing), moved = x.need && elsewhere;
      const second = !!t.listing && t.state === 'Pending' && dayTask.has(roomDay({ listing: t.listing, out: day }));      // that room has its cleaning that day, for another guest
      const on = x.next ? leaves(x) || { b: x.next } : null, slept = !on && !second && !['elsewhere', 'leftout'].includes(x.why) && await sleptIn(x.b, elsewhere, data.zone(t.listing || x.b.listing) || own, there(t.listing || x.b.listing).at, by);      // on: the stay its guest leaves with, which has a cleaning of its own
      if (!second && (x.why === 'elsewhere' || (moved && slept))) { report.left.push({ hashtag: t.hashtag, listing: at, day, why: x.why || 'elsewhere' }); await asSaid(t, x); continue; }
      const task = await one(t); if (!task) continue;
      if (!dry) await cancel(site, me, t);
      const none = on ? '' : second ? Sx('SayAnotherGuestLeavesOnAndThatCheckoutHasAClean2gq7', "Another {guest} leaves {} on {}, and that checkout has a cleaning of its own.", at, dayName(day)) : at ? Sx('SayNothingHasToBeCleanedAtOn6qya', "Nothing has to be cleaned at {} on {}.", at, dayName(day)) : Sx('SayNothingHasToBeCleanedOn7q4e', "Nothing has to be cleaned on {}.", dayName(day));
      const why = on ? (on.b.out === day ? Sx('SayTheGuestBookedAgainAndThatReservationHasACle99kn', "The {guest} booked again, and that {reservation} has a cleaning of its own on {}, so this one is cancelled.", dayName(day)) : Sx('SayTheGuestChangedTheirStayTheyLeaveOnInsteadOf1s7a', "The {guest} changed their stay: they leave on {} instead of {}. That checkout has a cleaning of its own, so this one is cancelled.", dayName(on.b.out), dayName(day)))
        : x.why === 'deleted' ? Sx('SayTheOriginalReservationWasDeletedSoThisChecko5p6b', "The original {reservation} was deleted, so this checkout cleaning is cancelled too.") : moved || x.why === 'elsewhere' ? (to => to ? Sx('SayTheGuestMovedToSoThisCheckoutCleaningIsCance4twn', "The {guest} moved to {}, so this checkout cleaning is cancelled.", to) : Sx('SayTheGuestMovedToAnotherListingSoThisCheckoutC9mkj', "The {guest} moved to another {listing}, so this checkout cleaning is cancelled."))(data.title(x.b.listing)) : x.why === 'leftout' ? Sx('SayItsLoopWantsNoCleaningAfterAStayLikeThisOneS4id2', "Its {loop} wants no cleaning after a stay like this one, so this one is cancelled.") : Sx('SayTheOriginalReservationWasCancelledSoThisChec9dua', "The original {reservation} was cancelled, so this checkout cleaning is cancelled too.");
      await tell(task, [why, none, slept ? Sx('SayTheGuestCouldHaveBeenInByThenIfTheHomeWasUse26ll', "The {guest} could have been in by then: if the home was used, set this back to {Pending}.") : ''].filter(Boolean).join(' '), Sx('SayACleaningOfYoursIsCancelled', "A cleaning of yours is cancelled"), false, on ? 'extended' : x.why === 'deleted' ? 'deleted' : moved || x.why === 'elsewhere' ? 'elsewhere' : x.why === 'leftout' ? 'leftout' : 'cancelled');
      ended.push(t.hashtag); report.cancelled.push({ hashtag: t.hashtag, listing: at, day, why: on ? 'extended' : x.why || 'elsewhere' });
    }
    // the tasks that are, each once: its title, its steps, when it starts and is due
    for (const [t, xs] of of) {
      const last = xs.reduce((a, b) => (b.start > a.start ? b : a)), l = listingOf.get(last.b.listing), key = roomDay(last.b);
      const again = t.state === 'Cancelled' && t.ours && last.due > there(last.b.listing).at && !dayTask.has(key);      // this sync cancelled it, and it is needed after all
      const from = xs[0].after, on = !!xs[0].on, alone = () => { if (from) { xs[0].task = null; if (dayTask.get(roomDay(xs[0].b)) === t.hashtag) dayTask.delete(roomDay(xs[0].b)); } };      // from: the reservations it was for until now; on: of the same guest; alone: it goes on for nobody, and they get their own, below
      if (!t.open && !again) { report.closed++; alone(); continue; }
      const task = await one(t); if (!task) { alone(); continue; }
      if (again) { if (!dry) await tasks.settle({ ...me, site: site.id }, { task: t.hashtag, state: 'Pending' }); dayTask.set(key, t.hashtag); }
      // its title as the loop says (a task this sync made before the format, or before a guest's name came in, is named again), until
      // somebody gives it another: that one stays. One that is for several reservations is named after one of them
      const tp = await templateFor(l), min = minutesIn(task.text) || minutesIn((tp || {}).text), wants = xs.map(x => titleOf(x, l, min)), at = { hashtag: task.hashtag, listing: l.title, day: last.b.out };
      if (!wants.includes(String(task.title || '').trim()) && !(await byHand(task.hashtag))) {
        try { if (await entitle(task.hashtag, wants[0]) && !from) report.retitled.push(at); }
        catch (e) { report.notes.push(Sx('SayItsTitleWasNotChanged5mwn', "#{}: its title was not changed ({})", task.hashtag, String(e.message || e).slice(0, 80))); }
      }
      // every step of its template: a step its template has that it lacks is added and the names its instructions leave open
      // ({listing_nickname}, {confirmation_code}), in one made before they were filled in. A line that leads to a site the loop leaves out goes
      const steps = tp ? fromTemplate(tp, dueH, startH).steps : [], src = await sourceOf(site, me, task.hashtag);
      // when it starts and is due: as its reservation says, but for a due date somebody set on a screen, which stays while the guest leaves on the day it was set for
      const was = { start: String(task.start || ''), due: String(task.due || '') }, moved = !!was.start && was.start.slice(0, 10) !== last.b.out;
      const due = !moved && !from && !again && was.due && was.due !== last.due && was.due > last.start && await byHand(task.hashtag, 'due') ? was.due : last.due;
      let handed = false;
      if (src !== null) { const filled = fillNames(from ? handedOn(src, from.map(id => stays.find(s => s.b.id === id).b), last.b) : src, namesOf(xs[0], l)), lean = without(filled, sites, heads()), had = new Set(src.split('\n').map(handleIn).filter(Boolean)), add = steps.filter(st => !had.has(handleIn(st)));
        let next = add.length ? lean.replace(/\s+$/, '') + '\n' + add.join('\n') : lean;
        // whose it is follows the listing's field
        const whose = await followed(task.hashtag, next, l, (again || t.state === 'Pending') && due > there(last.b.listing).at, last.b.out);
        if (whose.byHand) report.byhand.push(at);
        next = whose.text; handed = !!whose.to;
        if (next !== src && (dry || await rewrite(site, me, task.hashtag, next))) { if (add.length) report.stepped.push({ ...at, steps: add.length }); if (filled !== src && !from) report.filled.push(at); if (lean !== filled) report.leaner.push(at); if (handed) { report.regiven.push({ ...at, ...whose.to }); await handOver(task, l, last.b.out, src, whose.on, last.start, due); } } }
      const same = was.start === last.start && was.due === due;
      if (!same && !dry) await tasks.edit(site, me, { task: task.hashtag, start: last.start, due });
      const now$ = { ...task, start: last.start, due }, day = dayName(last.b.out), old = dayName(was.start.slice(0, 10)), hour = v => v.slice(11), longer = last.b.out > was.start.slice(0, 10);      // now$: the task as it is to be done from now on
      if (again) { await tell(now$, on ? Sx('SayTheGuestBookedAgainThisCleaningIsNeededAfter9zyr', "The {guest} booked again: this cleaning is needed after all, from {} to {} on {}.", hour(last.start), hour(due), day) : Sx('SayItsReservationIsBookedAgainThisCleaningIsNee2srs', "Its {reservation} is booked again: this cleaning is needed after all, from {} to {} on {}.", hour(last.start), hour(due), day), Sx('SayACleaningOfYoursIsNeededAfterAllOn1snl', "A cleaning of yours is needed after all, on {}", day), true, 'again'); report.reopened.push({ ...at, start: hour(last.start) }); continue; }
      if (from && !on) { await tell(now$, Sx('SayThisCleaningIsForAnotherGuestNowLeavesOnAndI6mss', "This cleaning is for another {guest} now: {} leaves {} on {}, and it runs from {} to {}.", last.b.guestName || Sx('SayGuest', "{Guest}"), l.title, day, hour(last.start), hour(last.due)), '', true, 'another'); report.adopted.push(at); continue; }
      if (same) { if (from) { await tell(now$, Sx('SayTheGuestBookedAgainThisCleaningStaysAsItIsFr6jwv', "The {guest} booked again: this cleaning stays as it is, from {} to {} on {}.", hour(last.start), hour(due), day), '', true, 'again'); report.adopted.push(at); } else if (!handed) report.kept++; continue; }
      const then = Sx('SayThisCleaningMovedWithThemItStartsAtAndIsDueB39q3', "This cleaning moved with them: it starts at {} and is due by {} that day.", hour(last.start), hour(due));
      await tell(now$, moved ? (longer ? Sx('SayTheGuestJustExtendedTheirStayTheyLeaveOnInst9u8w', "The {guest} just extended their stay: they leave on {} instead of {}.", day, old) : Sx('SayTheGuestLeavesEarlierOnInsteadOf0h1f', "The {guest} leaves earlier: on {} instead of {}.", day, old)) + ' ' + then
        : last.late ? Sx('SayLateCheckoutTheGuestLeavesAtSoThisCleaningSt516w', "Late checkout: the {guest} leaves at {}, so this cleaning starts then (it is still due by {}).", last.late, hour(due)) : Sx('SayTheGuestLeavesAtTheUsualTimeAgainThisCleanin22oe', "The {guest} leaves at the usual time again: this cleaning starts at {}.", hour(last.start)),
        moved ? Sx('SayACleaningOfYoursMovedFromTo0jmm', "A cleaning of yours moved from {} to {}", old, day) : Sx('SayACleaningOfYoursStartsAtOn5u9c', "A cleaning of yours starts at {} on {}", hour(last.start), day), true, moved ? 'moved' : last.late ? 'late' : 'usual');
      report.retimed.push({ ...at, start: hour(last.start), why: moved ? (longer ? Sx('SayTheGuestExtendedTheirStay8r9t', "the {guest} extended their stay") : Sx('SayTheGuestLeavesEarlier6uwn', "the {guest} leaves earlier")) : last.late ? Sx('SayLateCheckout3xi6', "late checkout") : Sx('SayUsualTime4q8j', "usual time") });
    }
    // and the checkouts with none: a new task, a copy of the template. None for a cleaning whose time has passed (a checkout earlier
    // today), and none where a task for this room on this day is already in its space, made by hand or imported: that one is left as
    // it is, and named in the report
    for (const x of stays.filter(x => x.need && !x.task && ahead(x))) {
      const l = listingOf.get(x.b.listing), key = roomDay(x.b);
      if (x.due <= there(x.b.listing).at) { report.past++; continue; }
      if (dayTask.has(key)) { report.already.push({ hashtag: dayTask.get(key), listing: l.title, day: x.b.out }); continue; }
      const g = await groupFor(l), t = await templateFor(l);
      if (g) { const there = await madeBefore(g, l, x.b.out, ended); if (there) {
        const took = t ? await adopt(site, me, there, l, x, t, titleOf(x, l, minutesIn(t.text)), { dueH, startH, loop, sites, dry, tell }) : null; dayTask.set(key, there);
        if (took) report.adopted.push(took); else report.already.push({ hashtag: there, listing: l.title, day: x.b.out }); continue; } }
      if (!t) { report.skipped.push({ listing: l.title, day: x.b.out, why: Sx('SayItsTemplateIsNotAnIntentYouCanRead0z5f', "its template {} is not {an intent} you can read", l.template) }); continue; }
      if (!g) { report.skipped.push({ listing: l.title, day: x.b.out, why: l.group ? Sx('SayItsSpaceIsNotOnMench8ui6', "its {space} {} is not on {Mench}", l.group) : Sx('SayItHasNoCleaningTaskGroup4ps2', "it has no Cleaning {Task} Group") }); continue; }
      const { words, refs } = fromTemplate(t, dueH, startH), on = await whoCleans(g, l, x.b.out);
      const text = [titleOf(x, l, minutesIn(t.text)), ...words, ...instructionsOf(l, namesOf(x, l), sites),
        '', ...refs, '@' + startH + ' ' + x.start, '@' + dueH + ' ' + x.due, '@' + g.handle, ...on.to.map(h => given.now.mark + h), ...(on.for.length ? ['@' + placeH + ' ' + on.for.map(h => '@' + h).join(' ')] : []), '@' + l.handle, '@' + x.b.handle, ...(loop ? ['+#' + loop] : [])]
        .join('\n').replace(/\n{3,}/g, '\n\n');
      try {
        const made = dry ? { hashtag: '' } : await tasks.create(site, me, { text, private: true, importing: true });
        dayTask.set(key, made.hashtag); report.created.push({ hashtag: made.hashtag, listing: l.title, day: x.b.out, start: x.start.slice(11), to: on.to }); if (on.next) report.stoodin.push({ hashtag: made.hashtag, listing: l.title, day: x.b.out, to: on.to, for: on.for });
      } catch (e) { report.skipped.push({ listing: l.title, day: x.b.out, why: String(e.message || e).slice(0, 120) }); }
    }
    log('[checkout] member ' + me.id + (dry ? ' looked at' : ' synced') + ' the checkout cleanings ' + (only ? 'of ' + only.size + ' changed reservations' : 'from ' + today + ' to ' + end) + ': ' + report.created.length + ' created, ' + report.retimed.length + ' retimed, ' + report.cancelled.length + ' cancelled, ' + (report.reopened.length ? report.reopened.length + ' set going again, ' : '') + report.retitled.length + ' named again, ' + report.stepped.length + ' given steps, ' + report.filled.length + ' given the names their instructions left open, ' + report.leaner.length + ' without the links left out, ' + report.adopted.length + ' taken over, ' + report.regiven.length + ' reassigned, ' + report.byhand.length + ' left with whom a person gave them, ' + report.kept + ' as they were' + (report.skipped.length ? ', ' + report.skipped.length + ' skipped' : '') + (loop ? ', for #' + loop : ''));
    report.notes = [...new Set(report.notes)];
    return report;
  }
  // a task already in the group for this room on this day: a task (@todo) of the group (any reference to it, ;@ included)
  // due that day whose words name the listing's title, as "🚨 1hrs CLEAN VASUIT R201-5658ELZ" does. One that was cancelled cleans nothing, since
  // another reservation may have taken the day, and one that references a reservation is the cleaning of that one
  async function madeBefore(g, l, day, ended = []) {
    if (!l.title) return '';
    const k = await idsOf(q, ['todo', 'DueDate', 'Cancelled', 'Reservations']).catch(() => ({}));
    if (!N(k.todo) || !N(k.duedate)) return '';
    const [r] = await mench.intents(q, { body: mench.SOME, hashtag: { not: ended }, if: `strpos(lower(p.body), lower(:title)) > 0 AND EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = :x AND t.entity_out IS NULL AND t.intent_out IS NULL) AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = :g AND w.entity_out IS NULL AND w.intent_out IS NULL) AND EXISTS (SELECT 1 FROM mench.active_links d WHERE d.intent_in = p.id AND d.entity_in = :x2 AND d.entity_out IS NULL AND d.intent_out IS NULL AND left(trim(d.value), 10) = :day) AND NOT EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.intent_out = p.id AND s.entity_type = :x3 AND s.entity_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.active_links r JOIN mench.active_links o ON o.entity_out = r.entity_in AND o.entity_in = :x4 AND o.entity_type = ${INCLUDE} AND o.intent_in IS NULL AND o.intent_out IS NULL WHERE r.intent_in = p.id AND r.entity_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL)`, given: { title: l.title, x: N(k.todo), g: g.id, x2: N(k.duedate), day, x3: N(k.cancelled) || 0, x4: N(k.reservations) || 0 } }, 'p.hashtag', 'p.id DESC', 1);
    return r ? r.hashtag : '';
  }
  /* A cleaning made by hand or imported for that room on that day, taken over by the sync: written again as the sync writes
     one, with the listing's template (its words, its steps, its payout and minutes) and instructions, its title as the loop
     says, when it starts and is due by the sync's rule, and the listing and the reservation it is for, so every run after
     keeps it in step. What it was called stays in its words; the people it was given to, its group and its other references
     stay as they were. Only an open task the member the sync runs for wrote; its people are told in a comment. Gives what
     was done, or null. */
  async function adopt(site, me, tag, l, x, t, title, { dueH, startH, loop, sites, dry, tell }) {
    const one = await tasks.one(site, me, tag).catch(() => null);
    if (!one || one.locked || !one.hashtag || ['Finished', 'Cancelled'].includes(one.state || 'Pending')) return null;
    const [p] = await mench.intents(q, { named: tag }, 'entity_creator AS creator');
    if (!p || N(p.creator) !== N(me.id)) return null;
    const src = await sourceOf(site, me, tag); if (src === null) return null;
    const lines = src.split('\n'), was = lines[0].trim(), rest = lines.slice(1), dateH = new Set([dueH, startH].map(h => '@' + String(h).toLowerCase()));
    const keptWords = rest.filter(ln => ln.trim() && !REF_LINE.test(ln)), keptRefs = rest.filter(ln => REF_LINE.test(ln) && !dateH.has(handleIn(ln)));
    const { words, refs, steps } = fromTemplate(t, dueH, startH), seen = new Set(), refsOut = [];
    for (const ln of [...refs, '@' + startH + ' ' + x.start, '@' + dueH + ' ' + x.due, ...keptRefs, '@' + l.handle, '@' + x.b.handle, ...(loop ? ['+#' + loop] : [])]) { const h = handleIn(ln); if (h && seen.has(h)) continue; if (h) seen.add(h); refsOut.push(ln); }
    const text = [title, ...words, ...instructionsOf(l, namesOf(x, l), sites), '', Sx('SayWas2ctl', "Was: {}", plain(was)), ...keptWords, '', ...refsOut].join('\n').replace(/\n{3,}/g, '\n\n');
    if (!dry && !(await rewrite(site, me, tag, text))) return null;
    await tell(one, Sx('SayThisCleaningNowFollowsItsReservationAndTheTe6905', "This cleaning now follows its {reservation} and the template #{} of {}: its checklist of {} {steps} is added, and it runs from {} to {} on {}.", t.hashtag, l.title, steps.length, x.start.slice(11), x.due.slice(11), dayName(x.b.out)));
    return { hashtag: tag, listing: l.title, day: x.b.out, was, title, steps: steps.length, start: x.start.slice(11) };
  }
  // how somebody who has a task lets go of it, said wherever it is to be done at another time
  const stepsOff = () => Sx('SayIfThatDoesNotSuitYouLeaveThisTaskAndSomebody92jg', "If that does not suit you, leave this {task}, and somebody else can take it.");
  // a task Cancelled as the member the sync runs for (its creator), as Tasks writes a state: the one before taken back
  const cancel = (site, me, task) => tasks.settle({ ...me, site: site.id }, { task: task.hashtag, state: 'Cancelled' });
  // what a run says, in a line for the loop's view
  const said = r => { const n = k => (r[k] || []).length;
    const all = [Sx('SayCreated9uo8', "{} created", n('created')), Sx('SayRetimed1p3c', "{} retimed", n('retimed')), n('reopened') && Sx('SayNeededAfterAll5hrt', "{} needed after all", n('reopened')), n('retitled') && Sx('SayNamedAgain0zxe', "{} named again", n('retitled')), n('leaner') && Sx('SayWithoutOldWebAddresses0k5z', "{} without old web addresses", n('leaner')), n('adopted') && Sx('SayTakenOver8z4s', "{} taken over", n('adopted')), n('regiven') && Sx('SayReassigned41p5', "{} reassigned", n('regiven')), n('stoodin') && Sx('SayGivenToSomebodyElseOnADayOff7yjf', "{} given to somebody else on a day off", n('stoodin')), n('byhand') && Sx('SayLeftWithWhomAPersonGaveThem4aft', "{} left with whom a person gave them", n('byhand')), Sx('SayCancelled41jl', "{} cancelled", n('cancelled')), Sx('SayAlreadyRight7sho', "{} already right", r.kept)].filter(Boolean).join(', ');
    const out = r.checkouts === 1 ? Sx('Say1Checkout47ba', "1 checkout") : Sx('SayCheckouts4h1m', "{} checkouts", r.checkouts), at = r.listings === 1 ? Sx('Say1Listing25u1', "1 {listing}") : Sx('SayListings8f6b', "{} {listings}", r.listings);
    return [r.dry ? Sx('SayWouldHaveOfFromToAtWithATemplate4eql', "would have, of {} from {} to {}, at {} with a template: {}", out, r.from, r.to, at, all) : Sx('SayOfFromToAtWithATemplate9675', "of {} from {} to {}, at {} with a template: {}", out, r.from, r.to, at, all), n('already') ? Sx('SayAlreadyHadATaskInTheirGroup6uul', "{} already had {a task} in their group", n('already')) : '', r.past ? Sx('SayAlreadyPast3hu2', "{} already past", r.past) : '',
      n('left') ? Sx('SayLeftForALookInTaskMapper2te6', "{} left for a look in {Task Mapper}", n('left')) : '',
      n('skipped') ? Sx('SaySkipped0sj2', "{} skipped ({})", n('skipped'), [...new Set(r.skipped.map(s => s.why))].slice(0, 2).join('; ')) : ''].filter(Boolean).join('; '); };
  // and what one that a change started did, in a few words: nothing where it changed nothing
  const did = r => { const n = k => (r[k] || []).length, all = [n('created') && Sx('SayCreated9uo8', "{} created", n('created')), n('retimed') && Sx('SayRetimed1p3c', "{} retimed", n('retimed')), n('reopened') && Sx('SayNeededAfterAll5hrt', "{} needed after all", n('reopened')), n('adopted') && Sx('SayTakenOver8z4s', "{} taken over", n('adopted')), n('regiven') && Sx('SayReassigned41p5', "{} reassigned", n('regiven')),
    n('cancelled') && Sx('SayCancelled41jl', "{} cancelled", n('cancelled')), n('retitled') && Sx('SayNamedAgain0zxe', "{} named again", n('retitled'))].filter(Boolean); return all.length ? Sx('SayCleanings1cu4', "cleanings: {}", all.join(', ')) : ''; };
  // what an agent the loop also asks is told of the run, before it is asked: what Mench did, task by task, with no guest's name
  const toldOf = r => { const of = x => ({ intent: x.hashtag, listing: x.listing, day: x.day, start: x.start, why: x.why });
    return skill('ReportTheCheckoutCleanings', { said: said(r), title: r.title, renamed: (r.retitled || []).map(x => '#' + x.hashtag).join(', '), created: r.created.map(x => ({ ...of(x), to: x.to.map(h => '@' + h).join(', ') })), retimed: [...r.retimed, ...(r.reopened || []).map(x => ({ ...x, why: Sx('SayBookedAgain39oj', "booked again") }))].map(of),
      cancelled: r.cancelled.map(of), adopted: (r.adopted || []).map(of), already: r.already.map(of), skipped: r.skipped.map(of) }); };
  // (parts: what a task is made of and how it is changed, for the other work that follows a stay, 7691979.follows.js)
  return { sync, said, did, toldOf, byHand, parts: { tasksOf, groupOf, templateOf, fromTemplate, sourceOf, rewrite, headsOf, cancel, handedOn, teller, duty, handsOver } };
};
require('../numbers').live(module.exports, { SAYS, nightsOf, WHY, namesIn, regiven, givenIn, inPlace, sameGuest, goesOn, plan, match, begun, booked, times, clock, here, addDays, plusMinutes, dayName, plain, fillTitle, fillNames, without, hoursOf, standing, kindsOf, get DAYS() { return AHEAD.days; }, get DUE() { return DUE(); }, get START() { return START(); } });
