/* Checkout cleaning tasks, kept in step with the reservations. What his loop #SyncCheckoutCleaningTasksRelated asks, done by
   Mench itself, with no AI asked: an agent a loop asks is given the loop's words and nothing the connections brought in, so it
   never saw a reservation.

   Every run, as the member it runs for (a loop's writer, or the member who presses it):
     the listings   those whose PMS custom field Cleaning Task Template names a template (a #hashtag): no template, no task.
                    Cleaning Task Group names the space (an @entity) the task goes into and, after it, whoever of it cleans this
                    listing (@CleanAtousa @AtousaShojaei); Instructions Checkin and Instructions Cleaner are written into the
                    task, under the template's own words
     the checkouts  each reservation of those listings that checks out from today through the 14 days after. Which day it is, and
                    whether a time has passed, is asked of the clock where the home stands (zones.js)
     a task         one for each checkout that needs a cleaning: a copy of the template (its words, its steps, its payout
                    and minutes), starting at 11:00 on the checkout day, or when the guest said they will leave if that is
                    later (a late checkout), and due at 16:00 (check-in). It is private to the space (;@ the group),
                    given (_@) to the cleaners the field names, and to the space's where it names none, references the listing
                    and the reservation (so the next run finds it), and answers the loop that made it
     whose it is    a cleaning not begun, whose time has not passed, follows the field on every run: its space, and who has
                    it. One a person gave to somebody, on any screen, stays with whom they gave it
     the cleaners   the members placed under the space who are not its managers: a manager is the group's maker,
                    an administrator of the site, or someone placed under every space these listings name that holds
                    more than one person besides its maker and the administrators (only the cleaners, since a fixed payout is shared among everyone a task is given to; a group of one does not count)
     no cleaning    a reservation cancelled (or declined, expired, an inquiry), deleted by its PMS, moved to another listing, or
                    extended: the same guest checks in again at the same listing on the day they check out. Its task, while still
                    open, is Cancelled, and the people it is given to are told why in a comment on it
     left           what a person has to look at, in Task Mapper: the task of a reservation that was cancelled or moved once its guest
                    could be in, since the room may have been slept in (when that was, Mench says: the link its PMS wrote), and that of one moved to a listing with no template, as one is
                    parked until it has a room
     another room   a reservation at another listing than its task: the listing it is at has a template, a space and cleaners of its own, so
                    it gets a task of its own there
     another guest  leaves that room that day in place of the one its cleaning was for, who was cancelled or moved: the cleaning goes on for
                    them, with its people, its steps and its times. Where they have one of their own already, the first is one too many
     moved          a checkout moved to another day, or a late checkout asked for: the task's start (and day) follows,
                    and its people are told in a comment
     after all      a reservation booked again, after this sync had cancelled its task: the task is set going again. One that a
                    person cancelled stays so
     one home       listed more than once is one room to clean: a reservation that moves from one of its listings to the other (Mappings, Same
                    rental unit) keeps its cleaning
     one cleaning   for a room on a day, however many reservations leave it that day: the task keeps one title, starts when the last
                    of them leaves, and is cancelled when none of them needs it any more
     its title      as the loop says it, with the hours it should take, this listing and this guest, unless somebody gave it another
     left out       a line of the listing's instructions that leads to an address the loop names after @CheckoutTaskLeavesOut, such as a form nobody reads any
                    more: in a new task, and taken out of the open ones
   `only`: what a change of a few reservations calls for (they changed just now, 3904406.starts.js): the same, for the listings they
   are and were at, and nobody else's.
   A task the run did not make (written by hand, imported) is left as it is. A finished or cancelled task is not reopened.
   `dry`: what would be done, nothing written. */
const mench = require('../interactions');
const { onLists } = require('../listed');
const Sx = require('../say');
const zones = require('../zones');
const skill = require('../skills').reads({ ReportTheCheckoutCleanings: { needs: 'said', may: 'title, renamed', lists: { created: 'intent?, listing, day, start?, to?', retimed: 'intent?, listing, day, start?, why?', cancelled: 'intent?, listing, day, why?', adopted: 'intent?, listing, day', already: 'intent?, listing, day', skipped: 'listing, day, why?' } } });      // what an agent is told after a sync, as Mench has it
const N = Number;
const { MENTION, INCLUDE, INTENT } = require('../ids');
const ADMIN_MARK = '_@';
const REF_LINE = /^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+(\s+\S.*)?$/;      // a line that only references (with a value after it, as @FixedPayoutCAD 40)
const AHEAD = require('../numbers')({ days: 'DaysAheadForCleanings', starts: 'HourACleaningStarts', due: 'HourACleaningIsDue' });      // days: how far ahead the sync makes tasks, from today
const START = () => zones.oclock(AHEAD.starts), DUE = () => zones.oclock(AHEAD.due);      // the hours a cleaning has where the listing says nothing, as a task says a time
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
const begun = (b, nowAt) => !!b.in && b.in + ' ' + DUE() <= nowAt;
const plusMinutes = (hm, k) => { const [h, m] = hm.split(':').map(N), t = Math.min(23 * 60 + 59, h * 60 + m + k); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
// What a listing's Cleaning Task Group names, in its order: the space its cleanings go into, then whoever of it cleans this one (@CleanAtousa @AtousaShojaei)
const namesIn = value => String(value || '').split(/[\s,]+/).map(w => w.replace(/^[;:_+]?@/, '')).filter(h => /^[A-Za-z0-9_]{1,60}$/.test(h));
// a line that is one reference to an entity and nothing else: its mark, and whom
const oneName = line => { const m = /^\s*([;_+]?)@([A-Za-z0-9_.]+)\s*$/.exec(line); return m ? { mark: m[1], h: m[2].toLowerCase() } : null; };
const isSpace = r => !!r && (r.mark === '' || r.mark === ';'), isGiven = r => !!r && (r.mark === '_' || r.mark === '+');
// who a version of a task says it is given to, to tell one version's from another's
const givenIn = text => String(text || '').split('\n').map(oneName).filter(isGiven).map(r => r.h).sort().join(' ');
/* A task's words as they say whose it is: in `space` and in no other of `spaces`, and given to `people` and to nobody else; with nobody in `people`, whoever
   has it keeps it. Words that say so already come back as they were */
function regiven(text, space, spaces, people) {
  const lines = String(text || '').split('\n'), want = people.map(h => h.toLowerCase()), mine = space.toLowerCase(), others = new Set(spaces.map(h => h.toLowerCase()).filter(h => h !== mine));
  const has = lines.map(oneName).filter(isGiven).map(r => r.h), inIt = lines.map(oneName).some(r => isSpace(r) && r.h === mine), old = r => isSpace(r) && others.has(r.h);
  const theirs = !want.length || (has.length === want.length && want.every(h => has.includes(h)));
  if (inIt && theirs && !lines.map(oneName).some(old)) return text;
  const out = []; let placed = inIt, named = theirs;
  for (const line of lines) {
    const r = oneName(line);
    if (old(r)) { if (!placed) out.push(';@' + space); placed = true; continue; }
    if (!theirs && isGiven(r)) { if (!named) out.push(...people.map(h => ADMIN_MARK + h)); named = true; continue; }
    out.push(line);
  }
  if (!placed) out.push(';@' + space);
  if (!named) out.push(...people.map(h => ADMIN_MARK + h));
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}
// words a PMS field holds, written into a task so that none of them becomes a reference: a sign before a name keeps a zero-width space after it
const plain = v => String(v || '').replace(/\r/g, '').replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​').trim();
const dayName = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
// A cleaning task's title. The loop that runs the sync references @CheckoutTaskTitle followed by the title; without it, this: "1.75h CLEAN LOFT-5 Ada Lovelace".
// Each {name} is filled in; one it does not know is left as written.
const standing = () => Sx('SayCLEAN8zuq', "{} CLEAN {} {}", '{estimated_hours}', '{property_nickname}', '{guest_name}');
const hoursOf = minutes => (minutes > 0 ? Math.round(minutes / 60 * 100) / 100 + 'h' : '');
const nameFor = (k, x) => ({ guest_name: x.guest, guest_first_name: String(x.guest || '').split(/\s+/)[0], property_nickname: x.nickname, property_title: x.title, listing_nickname: x.nickname, listing_title: x.title,
  checkout_date: x.day ? dayName(x.day) : '', confirmation_code: x.code, estimated_hours: x.hours })[k.toLowerCase()];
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
function times(b) {
  const from = START(), until = DUE(), leaves = clock(b.leaves), start = leaves && leaves > from ? leaves : from, due = start >= until ? plusMinutes(start, 60) : until;
  return { start: b.out + ' ' + start, due: b.out + ' ' + due, late: start !== from ? start : '' };
}
// The managers among the people of these spaces: whoever is placed under every one of them that has more than one
// person in it (managers are under every group, and a group of one says nothing about who manages). The people given
// are each group's own apart from its maker and the site's administrators. With fewer than two such groups, nobody is
// told apart this way. (exported for the tests)
function managersOf(groups) {
  const shared = groups.filter(g => g.people.length > 1);
  return shared.length > 1 ? new Set(shared[0].people.map(p => p.id).filter(id => shared.every(g => g.people.some(p => p.id === id)))) : new Set();
}
// Which checkouts need a cleaning, and why the others do not (exported for the tests). A stay at a listing with no template (0) needs none from here.
// `home`: a listing → the one that stands for the home it is, where that is listed more than once (Mappings, apps/3900176.js)
function plan(bookings, home = id => id) {
  const out = [];
  for (const b of bookings) {
    const booked = b.taken !== false && !b.gone;             // its status holds its nights (apps/3900264.bookings.js), and its PMS has it still
    const next = booked && b.guest ? bookings.find(c => c.id !== b.id && home(c.listing) === home(b.listing) && c.guest === b.guest && c.in === b.out && c.taken !== false) : null;
    out.push({ b, need: booked && !next && !!b.listing, why: b.gone ? 'deleted' : !booked ? 'cancelled' : next ? 'extended' : !b.listing ? 'elsewhere' : '', ...times(b) });
  }
  return out;
}
/* Which task is the cleaning of which stay, and which open task is the cleaning of none any more (exported for the tests). `tasks`: the newest first, each
   { bookings, listing, day, open }. A stay takes a task that references it at its own home: the one of its own day before another, and one that
   another stay leaves that same day has taken already. One with no task takes, of the open ones of its room and its day, one that is the cleaning of
   nobody any more: `after`, the reservations it was for. A task that is wanted by nobody ends only when none of its reservations needs a cleaning at its home: a second
   one somebody made for the same stay stays as it is, and so does one that references a reservation nothing is known of */
function match(stays, tasks, home = id => id) {
  const of = new Map(), by = new Map(stays.map(x => [x.b.id, x])), here = (t, x) => !t.listing || (!!x.b.listing && home(t.listing) === home(x.b.listing));
  for (const own of [true, false]) for (const x of stays) {
    if (!x.need || x.task) continue;
    const t = tasks.find(t => t.bookings.includes(x.b.id) && here(t, x) && (t.day === x.b.out) === own && (!of.has(t) || of.get(t)[0].b.out === x.b.out));
    if (t) { x.task = t; of.set(t, [...(of.get(t) || []), x]); }
  }
  const nobodys = t => t.open && !of.has(t) && t.bookings.length > 0 && t.bookings.every(id => { const x = by.get(id); return !!x && !(x.need && here(t, x)); });
  for (const x of stays) { const t = x.need && !x.task ? tasks.find(t => t.listing && t.day === x.b.out && here(t, x) && nobodys(t)) : null; if (t) { x.task = t; x.after = t.bookings; of.set(t, [x]); } }
  return { of, over: tasks.filter(nobodys) };
}

module.exports = ({ q, pool, pub, portfolio, tasks, present, CARD, idsOf, read = async () => null, bosses, members = async () => [], log = () => {}, now = Date.now }) => {
  // a member of the site: placed under @Members (the list `members()` names)
  async function membersAmong(ids) {
    if (!ids.length) return new Set();
    return new Set((await mench.links(q, { type: INCLUDE, entity_in: await members(), entity_out: ids, alone: true }, 'DISTINCT entity_out')).map(r => N(r.entity_out)));
  }
  /* What the value of the field names (@CleanAtousa @AtousaShojaei): the space, its maker and the members placed under it, and whom it names to clean, who
     need not be placed under it. `lost`: a name that is nobody's, or not a member's */
  async function groupOf(value) {
    const [h, ...said] = namesIn(value);
    if (!h) return null;
    const [u] = await mench.entities(q, { named: h }, `id, handle, coalesce(nullif(name, ''), handle) AS name, creator`);
    if (!u) return null;
    const placed = (await mench.links(q, { with: { u: 'entity_out' }, type: INCLUDE, entity_in: N(u.id), alone: true }, 'l.entity_out AS id, u.handle', 'l.id'))
      .map(r => ({ id: N(r.id), handle: r.handle }));
    const real = await membersAmong(placed.map(p => p.id));
    const found = [], lost = [];
    for (const s of said) { const [c] = await mench.entities(q, { named: s }, 'id, handle'); if (c) found.push({ id: N(c.id), handle: c.handle }); else lost.push(s); }
    const known = await membersAmong(found.map(p => p.id)), named = found.filter((p, i) => known.has(p.id) && found.findIndex(x => x.id === p.id) === i);
    lost.push(...found.filter(p => !known.has(p.id)).map(p => p.handle));
    return { id: N(u.id), handle: u.handle, name: u.name, creator: N(u.creator), people: placed.filter(p => real.has(p.id)), named, lost };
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
  // The lines a copy keeps of its template: its words and steps, its payout and minutes, @todo; not who it is given to,
  // not its limits, not its days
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
  const namesOf = (x, l) => ({ guest: x.b.guestName || Sx('SayGuest', "{Guest}"), nickname: l.nickname || l.title, title: l.title, day: x.b.out, code: x.b.code });      // what a {name} stands for in this cleaning
  const heads = () => [Sx('SayCheckInInstructions2u1d', "Check-in instructions:"), Sx('SayCleanerInstructions27sl', "Cleaner instructions:")];
  const instructionsOf = (l, names, sites) => heads().flatMap((head, i) => { const said = plain(without(fillNames([l.checkin, l.cleaner][i], names), sites)); return said ? ['', head, said] : []; });
  // the words of a cleaning that goes on for another stay: its reservation in place of the ones it was for, and its confirmation code in the addresses of its instructions
  const handedOn = (text, was, b) => was.reduce((s, o) => { const t = s.replace(new RegExp('@' + o.handle + '(?![A-Za-z0-9_])', 'gi'), '@' + b.handle); return String(o.code || '').length > 5 && b.code ? t.split(o.code).join(b.code) : t; }, text);
  const handleIn = ln => { const m = /^\s*[-+!?:;.,|=_~^*]?([@#])([A-Za-z0-9_]+)/.exec(ln); return m ? m[1] + m[2].toLowerCase() : ''; };
  // an intent's own source, and a new one written over it as the member the sync runs for (who wrote it): the intent stays the same
  // intent, so its states, steps checked, comments and people stay with it
  const sourceOf = async (site, me, tag) => { const src = await read(site, tag, me).catch(() => null); return src && typeof src.text === 'string' ? src.text : null; };
  async function rewrite(site, me, tag, text) {
    const [p] = await mench.intents(q, { named: tag }, 'id, creator');
    if (!p || N(p.creator) !== N(me.id)) return false;
    await pub.publish(pool, q, { site, me, text, edit: N(p.id), trusted: true });
    return true;
  }

  /* The tasks this member wrote for these reservations, the newest first: what each references (its reservations, its listing), its day, its state, and
     whether this sync was the one to say that state. `from`: every one from that day on that references a reservation, `rooms`: and one of these listings */
  const STATES = ['Pending', 'Working', 'Finished', 'Cancelled'];
  async function tasksOf(me, { bookings = [], from = '', rooms = null }) {
    const k = await idsOf(q, ['todo', 'StartAfter', 'Listings', 'Reservations', 'Loops', ...STATES]), id = h => N(k[h.toLowerCase()]) || 0, states = new Map(STATES.map(h => [id(h), h]));
    const at = l => `${l}.type = ${MENTION} AND ${l}.entity_out IS NULL AND ${l}.intent_out IS NULL`, are = kind => `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.entity_in = ${id(kind)} AND o.entity_out = r.entity_in AND o.type = ${INCLUDE} AND o.intent_in IS NULL AND o.intent_out IS NULL)`;
    const rows = await q(`WITH t AS (SELECT DISTINCT w.intent_in AS id FROM mench.active_links w WHERE w.intent_in IS NOT NULL AND ${at('w')} AND (${from ? `w.entity_in = ${id('StartAfter')} AND left(ltrim(w.value), 10) >= $2${rooms ? ` AND EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = w.intent_in AND m.entity_in = ANY($4::bigint[]) AND ${at('m')})` : ''}` : 'w.entity_in = ANY($2::bigint[])'}))
      SELECT p.id, p.hashtag, (SELECT array_agg(DISTINCT r.entity_in) FROM mench.active_links r WHERE r.intent_in = p.id AND ${at('r')} AND ${are('Reservations')}) AS bookings,
        (SELECT r.entity_in FROM mench.active_links r WHERE r.intent_in = p.id AND ${at('r')} AND ${are('Listings')} ORDER BY r.id LIMIT 1) AS listing,
        (SELECT left(ltrim(w.value), 10) FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = ${id('StartAfter')} AND ${at('w')} ORDER BY w.id DESC LIMIT 1) AS day, s.entity_out AS state, s.app
      FROM t JOIN mench.active_intents p ON p.id = t.id AND p.creator = $1 AND p.body IS NOT NULL AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = ${id('todo')} AND ${at('w')})
        LEFT JOIN LATERAL (SELECT l.entity_out, c.app FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE l.intent_in = p.id AND l.intent_out = p.id AND ${onLists('l', '$3::bigint[]')} ORDER BY l.id DESC LIMIT 1) s ON true
      ORDER BY p.id DESC`, [me.id, from || bookings.map(N), [...states.keys()], ...(rooms ? [rooms] : [])]);
    return rows.map(r => ({ id: N(r.id), hashtag: r.hashtag, bookings: (r.bookings || []).map(N), listing: N(r.listing) || 0, day: r.day || '', state: states.get(N(r.state)) || 'Pending', open: !['Finished', 'Cancelled'].includes(states.get(N(r.state))), ours: !!id('Loops') && N(r.app) === id('Loops') }))
      .filter(t => t.bookings.length);
  }

  // Whether somebody gave a task the title it has: the version that brought it was written where a person writes, in Tasks or in the window an intent is changed
  // in. A title this sync wrote, now or long ago, is its own to change. Whom it is given to is said on many screens (People gives a teammate's tasks to another):
  // with `whom`, whether that was said anywhere but by the loop
  async function byHand(tag, whom = false) {
    const of = whom ? c => givenIn(c.value) : c => c.title;
    const [p] = await mench.intents(q, { named: tag }, 'id'), apps = Object.values(await idsOf(q, whom ? ['Loops'] : ['tasks', 'IdeaEditor'])).map(N).filter(Boolean);
    const had = p ? await mench.interactions(q, { type: INTENT, entity_in: mench.NONE, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME, if: '(c.id = :p OR c.intent_in = :p)', given: { p: p.id } }, 'c.app, ' + (whom ? 'c.value' : "split_part(c.value, E'\\n', 2) AS title"), 'c.id DESC', 100) : [];
    const first = had.findIndex((c, i) => !had[i + 1] || of(had[i + 1]) !== of(c));      // the oldest of the versions that carry it
    return first >= 0 && apps.includes(N(had[first].app)) !== whom;
  }

  // whether the guest of a reservation could be in before it was cancelled or, `elsewhere`, moved to another listing: whichever came first, as its PMS
  // wrote it here (the link to its status, the link to its listing), on the clock where the home stands. Where Mench does not say when, it is asked of now
  async function sleptIn(b, elsewhere, zone, nowAt) {
    if (!begun(b, nowAt)) return false;
    const E = await idsOf(q, ['PMSReservationStatus', 'Listings']), lists = [b.taken === false && E.pmsreservationstatus, elsewhere && E.listings].map(N).filter(Boolean), bare = l => `${l}.type = ${INCLUDE} AND ${l}.intent_in IS NULL AND ${l}.intent_out IS NULL`;
    const said = await q(`SELECT max(c.time) AS at FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id JOIN mench.active_links o ON o.entity_out = l.entity_in AND o.entity_in = ANY($2::bigint[]) AND ${bare('o')} WHERE l.entity_out = $1 AND ${bare('l')} GROUP BY o.entity_in`, [b.id, lists]);
    return !said.length || begun(b, here(zone, Math.min(...said.map(r => new Date(r.at).getTime()))).at);
  }

  async function sync(site, me, { days = AHEAD.days, dry = false, loop = '', only = null } = {}) {
    if (!me) throw new pub.Say(Sx('SaySignInFirst', "Sign in first"));
    // the days a run says it is of are the site's. It may be a day earlier or later where a home stands, so what is read reaches a day further both ways
    const { site: own } = await zones.now(q), ms = now(), span = Math.max(1, Math.min(31, N(days) || AHEAD.days)), { today, end } = here(own, ms, span), from = addDays(today, -1);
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
    const report = { ok: true, dry: !!dry, from: today, to: end, listings: data.listings.length, checkouts: 0, created: [], retimed: [], retitled: [], stepped: [], filled: [], leaner: [], adopted: [], regiven: [], byhand: [], cancelled: [], reopened: [], left: [], kept: 0, closed: 0, already: [], past: 0, skipped: [], notes: [] };
    if (!data.listings.length && !held.length) { if (!only) report.notes.push(Sx('SayNoListingHasACleaningTaskTemplate1228', "no {listing} has a Cleaning Task Template")); return report; }
    const E = await idsOf(q, ['DueDate', 'StartAfter', 'EstimatedMinutes', 'CheckoutTaskTitle', 'CheckoutTaskLeavesOut']).catch(() => ({})), handles = new Map((await mench.entities(q, { id: Object.values(E).map(N).filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle])), called = h => handles.get(N(E[h.toLowerCase()])) || h;
    const dueH = called('DueDate'), startH = called('StartAfter'), takes = new RegExp('^\\s*@' + called('EstimatedMinutes') + '[ \\t]+(\\d+)', 'im'), minutesIn = text => N((takes.exec(String(text || '')) || [])[1]) || 0;
    // the groups, each read once, and their cleaners: the managers left out (see the top of this file). A manager is told by all the groups there are
    const groups = new Map(), templates = new Map(); let read$ = null;
    const groupsRead = () => read$ = read$ || (async () => {
      const all = only ? await portfolio.checkouts(me, { from: today, to: today, wait: 90000 }) : data, own = new Set(data.listings.map(l => String(l.group || '').toLowerCase()));
      for (const l of (all || data).listings) if (l.group && !groups.has(l.group.toLowerCase())) groups.set(l.group.toLowerCase(), await groupOf(l.group));
      const named = [...groups.values()].filter(Boolean), spaces = [...new Map(named.map(g => [g.id, g])).values()];      // a space named with one cleaner and with another is one space
      // each group's people apart from its maker and whoever may run every space (rights.js), who are managers wherever they are
      const every = new Set((await bosses()).map(N)); for (const g of named) g.crew = g.people.filter(p => p.id !== g.creator && !every.has(p.id));
      const everywhere = managersOf(spaces.map(g => ({ people: g.crew })));
      for (const g of named) g.cleaners = g.crew.filter(p => !everywhere.has(p.id));
      for (const [key, g] of groups) if (g && own.has(key)) {
        for (const h of g.lost) report.notes.push(Sx('SayIsNamedToCleanInAndIsNotAMemberInviteThemToG7rs4', "@{} is named to clean in @{} and is not {a member}: invite them to give them its {tasks}", h, g.handle));
        if (!g.named.length && !g.cleaners.length) report.notes.push(Sx('SayHasNoCleanerPlacedUnderItApartFromItsManager201e', "@{} has no cleaner placed under it apart from its managers: its {tasks} were given to nobody", g.handle));
      }
    })();
    if (!only) await groupsRead();
    const groupFor = async l => { await groupsRead(); return (l.group && groups.get(l.group.toLowerCase())) || null; }, whoCleans = g => (g.named.length ? g.named : g.cleaners).map(p => p.handle);
    const templateFor = async l => { const key = l.template.toLowerCase(); if (!templates.has(key)) templates.set(key, await templateOf(me, l.template)); return templates.get(key); };
    const listingOf = new Map(data.listings.map(l => [l.id, l])), tasks$ = only || data.bookings.length ? await tasksOf(me, { bookings: data.bookings.map(b => b.id) }) : [], theirs = new Set(tasks$.flatMap(t => t.bookings));
    const clocks = new Map(), there = id => clocks.get(id) || clocks.set(id, here(data.zone(id) || own, ms, span)).get(id), ahead = x => { const h = there(x.b.listing); return x.b.out >= h.today && x.b.out <= h.end; };
    // a reservation whose checkout moved past the window keeps its task in step with it
    const stays = plan(data.bookings, data.home).filter(x => theirs.has(x.b.id) || ahead(x)).sort((a, b) => a.b.out.localeCompare(b.b.out) || a.b.id - b.b.id), { of, over } = match(stays, tasks$, data.home);
    report.checkouts = stays.filter(x => x.need && ahead(x)).length;
    const saysOf = k => `FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = :${k} AND l.entity_out IS NULL AND l.intent_out IS NULL`;
    const [lp] = loop ? await mench.intents(q, { named: String(loop).replace(/^#/, ''), body: mench.SOME, given: { title: N(E.checkouttasktitle) || 0, sites: N(E.checkouttaskleavesout) || 0 } }, `(SELECT l.value ${saysOf('title')} ORDER BY l.id DESC LIMIT 1) AS title, (SELECT string_agg(l.value, ' ') ${saysOf('sites')}) AS sites`, 'p.id DESC', 1).catch(() => []) : [];
    const format = String((lp && lp.title) || '').trim() || standing(), sites = String((lp && lp.sites) || '').toLowerCase().split(/[\s,]+/).map(s => s.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/.*$/, '')).filter(Boolean);
    report.title = format;
    const titleOf = (x, l, minutes) => plain(fillTitle(format, { ...namesOf(x, l), hours: hoursOf(minutes) }));
    const tell = async (tag, words) => { if (dry) return; try { await tasks.comment(site, me, { task: tag, text: words }); } catch (e) { report.notes.push(Sx('SayItsPeopleWereNotTold3da0', "#{}: its people were not told ({})", tag, String(e.message || e).slice(0, 80))); } };
    const one = async t => { const c = await tasks.one(site, me, t.hashtag).catch(() => null); return c && c.hashtag && !c.locked ? c : null; };
    // a title, written on a task: whether it changed anything. One that comes out as the task said it already names nothing again, and is not counted
    const entitle = async (tag, title) => dry || (await tasks.edit(site, me, { task: tag, title })).interactions > 0;
    // one left for a look is kept as the loop says too: named after the room it is for, wherever its guest was moved to, unless somebody gave it its title, and without what is left out
    const asSaid = async (t, x) => {
      const own = listingOf.get(t.listing), c = own ? await one(t) : null; if (!c) return; const at = { hashtag: t.hashtag, listing: own.title, day: t.day }, title = titleOf(x, own, minutesIn(c.text));
      if (String(c.title || '').trim() !== title && !(await byHand(t.hashtag)) && await entitle(t.hashtag, title)) report.retitled.push(at);
      const src = await sourceOf(site, me, t.hashtag); if (src === null) return;
      const lean = without(src, sites, heads()), whose = await followed(t.hashtag, lean, own, t.state === 'Pending' && String(c.due || '') > there(own.id).at);
      if (whose.byHand) report.byhand.push(at);
      if (whose.text !== src && (dry || await rewrite(site, me, t.hashtag, whose.text))) { if (lean !== src) report.leaner.push(at); if (whose.to) report.regiven.push({ ...at, ...whose.to }); }
    };
    // whose a cleaning is follows the field of its room while it is open (not begun, its time ahead), unless somebody gave it to someone on a screen: that stays theirs
    const followed = async (tag, text, l, open) => {
      const g = open ? await groupFor(l) : null, anew = g ? regiven(text, g.handle, [...groups.values()].filter(Boolean).map(x => x.handle), whoCleans(g)) : text;
      if (anew === text) return { text };
      return await byHand(tag, true) ? { text, byHand: true } : { text: anew, to: { to: whoCleans(g), space: g.handle } };
    };
    const roomDay = b => data.home(b.listing) + ' ' + b.out, dayTask = new Map();      // one cleaning a room a day: two checkouts of one listing on one day (a double booking) make one task
    for (const [t, xs] of of) if (t.state !== 'Cancelled') dayTask.set(roomDay(xs[0].b), t.hashtag);
    // the open tasks that are the cleaning of nobody any more
    const ended = [];
    for (const t of over.filter(t => t.day >= there(t.listing).today)) {
      const x = stays.find(x => x.b.id === t.bookings[0]), at = data.title(t.listing || x.b.listing), day = t.day, elsewhere = data.home(x.b.listing) !== data.home(t.listing), moved = x.need && elsewhere;
      const second = !!t.listing && t.state === 'Pending' && dayTask.has(roomDay({ listing: t.listing, out: day }));      // that room has its cleaning that day, for another guest
      if (!second && (x.why === 'elsewhere' || (x.why !== 'extended' && await sleptIn(x.b, elsewhere, data.zone(t.listing || x.b.listing) || own, there(t.listing || x.b.listing).at)))) { report.left.push({ hashtag: t.hashtag, listing: at, day, why: x.why || 'elsewhere' }); await asSaid(t, x); continue; }
      if (!(await one(t))) continue;
      const why = x.why === 'extended' ? Sx('SayTheGuestExtendedTheirStayTheyCheckInAgainOnS7vzd', "the {guest} extended their stay: they check in again on {}, so there is no checkout to clean", dayName(x.b.out)) : x.why === 'deleted' ? Sx('SayItsReservationWasDeleted7ye6', "its {reservation} was deleted")
        : moved ? Sx('SayTheGuestMovedTo2fqz', "the {guest} moved to {}", data.title(x.b.listing)) : Sx('SayItsReservationWasCancelled5g30', "its {reservation} was cancelled");
      if (!dry) await cancel(site, me, t);
      await tell(t.hashtag, second ? Sx('SayCancelledAnotherGuestLeavesOnAndThatCheckout521u', "Cancelled: another {guest} leaves {} on {}, and that checkout has its cleaning.", at, dayName(day)) : at ? Sx('SayCancelledNoCleaningIsNeededAtOn7r18', "Cancelled: {}. No cleaning is needed at {} on {}.", why, at, dayName(day)) : Sx('SayCancelledNoCleaningIsNeededOn8bnb', "Cancelled: {}. No cleaning is needed on {}.", why, dayName(day)));
      ended.push(t.hashtag); report.cancelled.push({ hashtag: t.hashtag, listing: at, day, why: x.why || 'elsewhere' });
    }
    // the tasks that are, each once: its title, its steps, when it starts and is due
    for (const [t, xs] of of) {
      const last = xs.reduce((a, b) => (b.start > a.start ? b : a)), l = listingOf.get(last.b.listing), key = roomDay(last.b);
      const again = t.state === 'Cancelled' && t.ours && last.due > there(last.b.listing).at && !dayTask.has(key);      // this sync cancelled it, and it is needed after all
      if (!t.open && !again) { report.closed++; continue; }
      const task = await one(t), after = xs[0].after; if (!task) { if (after) { xs[0].task = null; dayTask.delete(roomDay(xs[0].b)); } continue; }      // (one that cannot be changed goes on for nobody: they get their own, below)
      if (again) { if (!dry) await tasks.settle({ ...me, site: site.id }, { task: t.hashtag, state: 'Pending' }); dayTask.set(key, t.hashtag); }
      // its title as the loop says (a task this sync made before the format, or before a guest's name came in, is named again), until
      // somebody gives it another: that one stays. One that is for several reservations is named after one of them
      const tp = await templateFor(l), min = minutesIn(task.text) || minutesIn((tp || {}).text), wants = xs.map(x => titleOf(x, l, min)), at = { hashtag: task.hashtag, listing: l.title, day: last.b.out };
      if (!wants.includes(String(task.title || '').trim()) && !(await byHand(task.hashtag))) {
        try { if (await entitle(task.hashtag, wants[0]) && !after) report.retitled.push(at); }
        catch (e) { report.notes.push(Sx('SayItsTitleWasNotChanged5mwn', "#{}: its title was not changed ({})", task.hashtag, String(e.message || e).slice(0, 80))); }
      }
      // every step of its template: a step its template has that it lacks is added and the names its instructions leave open
      // ({listing_nickname}, {confirmation_code}), in one made before they were filled in. A line that leads to a site the loop leaves out goes
      const steps = tp ? fromTemplate(tp, dueH, startH).steps : [], src = await sourceOf(site, me, task.hashtag);
      let given = false;
      if (src !== null) { const filled = fillNames(after ? handedOn(src, after.map(id => stays.find(s => s.b.id === id).b), last.b) : src, namesOf(xs[0], l)), lean = without(filled, sites, heads()), had = new Set(src.split('\n').map(handleIn).filter(Boolean)), add = steps.filter(st => !had.has(handleIn(st)));
        let next = add.length ? lean.replace(/\s+$/, '') + '\n' + add.join('\n') : lean;
        // whose it is follows the listing's field
        const whose = await followed(task.hashtag, next, l, (again || t.state === 'Pending') && last.due > there(last.b.listing).at);
        if (whose.byHand) report.byhand.push(at);
        next = whose.text; given = !!whose.to;
        if (next !== src && (dry || await rewrite(site, me, task.hashtag, next))) { if (add.length) report.stepped.push({ ...at, steps: add.length }); if (filled !== src && !after) report.filled.push(at); if (lean !== filled) report.leaner.push(at); if (given) report.regiven.push({ ...at, ...whose.to }); } }
      const was = { start: String(task.start || ''), due: String(task.due || '') }, same = was.start === last.start && was.due === last.due, moved = was.start.slice(0, 10) && was.start.slice(0, 10) !== last.b.out;
      if (!same && !dry) await tasks.edit(site, me, { task: task.hashtag, start: last.start, due: last.due });
      if (again) { await tell(task.hashtag, Sx('SayItsReservationIsBookedAgainThisCleaningIsNee2srs', "Its {reservation} is booked again: this cleaning is needed after all, from {} to {} on {}.", last.start.slice(11), last.due.slice(11), dayName(last.b.out))); report.reopened.push({ ...at, start: last.start.slice(11) }); continue; }
      if (after) { await tell(task.hashtag, Sx('SayThisCleaningIsForAnotherGuestNowLeavesOnAndI6mss', "This cleaning is for another {guest} now: {} leaves {} on {}, and it runs from {} to {}.", last.b.guestName || Sx('SayGuest', "{Guest}"), l.title, dayName(last.b.out), last.start.slice(11), last.due.slice(11))); report.adopted.push(at); continue; }
      if (same) { if (!given) report.kept++; continue; }
      await tell(task.hashtag, moved ? Sx('SayTheCheckoutMovedToThisCleaningIsNowFromToTha3qwu', "The checkout moved to {}: this cleaning is now from {} to {} that day.", dayName(last.b.out), last.start.slice(11), last.due.slice(11))
        : last.late ? Sx('SayLateCheckoutTheGuestLeavesAtSoThisCleaningSt516w', "Late checkout: the {guest} leaves at {}, so this cleaning starts then (it is still due by {}).", last.late, last.due.slice(11)) : Sx('SayTheGuestLeavesAtTheUsualTimeAgainThisCleanin22oe', "The {guest} leaves at the usual time again: this cleaning starts at {}.", last.start.slice(11)));
      report.retimed.push({ ...at, start: last.start.slice(11), why: moved ? 'moved' : last.late ? Sx('SayLateCheckout3xi6', "late checkout") : Sx('SayUsualTime4q8j', "usual time") });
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
      const { words, refs } = fromTemplate(t, dueH, startH);
      const text = [titleOf(x, l, minutesIn(t.text)), ...words, ...instructionsOf(l, namesOf(x, l), sites),
        '', ...refs, '@' + startH + ' ' + x.start, '@' + dueH + ' ' + x.due, '@' + g.handle, ...whoCleans(g).map(h => ADMIN_MARK + h), '@' + l.handle, '@' + x.b.handle, ...(loop ? ['+#' + loop] : [])]
        .join('\n').replace(/\n{3,}/g, '\n\n');
      try {
        const made = dry ? { hashtag: '' } : await tasks.create(site, me, { text, private: true, importing: true });
        dayTask.set(key, made.hashtag); report.created.push({ hashtag: made.hashtag, listing: l.title, day: x.b.out, start: x.start.slice(11), to: whoCleans(g) });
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
    const [r] = await mench.intents(q, { body: mench.SOME, hashtag: { not: ended }, if: `strpos(lower(p.body), lower(:title)) > 0 AND EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = :x AND t.entity_out IS NULL AND t.intent_out IS NULL) AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = :g AND w.entity_out IS NULL AND w.intent_out IS NULL) AND EXISTS (SELECT 1 FROM mench.active_links d WHERE d.intent_in = p.id AND d.entity_in = :x2 AND d.entity_out IS NULL AND d.intent_out IS NULL AND left(trim(d.value), 10) = :day) AND NOT EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.intent_out = p.id AND s.type = :x3 AND s.entity_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.active_links r JOIN mench.active_links o ON o.entity_out = r.entity_in AND o.entity_in = :x4 AND o.type = ${INCLUDE} AND o.intent_in IS NULL AND o.intent_out IS NULL WHERE r.intent_in = p.id AND r.entity_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL)`, given: { title: l.title, x: N(k.todo), g: g.id, x2: N(k.duedate), day, x3: N(k.cancelled) || 0, x4: N(k.reservations) || 0 } }, 'p.hashtag', 'p.id DESC', 1);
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
    const [p] = await mench.intents(q, { named: tag }, 'creator');
    if (!p || N(p.creator) !== N(me.id)) return null;
    const src = await sourceOf(site, me, tag); if (src === null) return null;
    const lines = src.split('\n'), was = lines[0].trim(), rest = lines.slice(1), dateH = new Set([dueH, startH].map(h => '@' + String(h).toLowerCase()));
    const keptWords = rest.filter(ln => ln.trim() && !REF_LINE.test(ln)), keptRefs = rest.filter(ln => REF_LINE.test(ln) && !dateH.has(handleIn(ln)));
    const { words, refs, steps } = fromTemplate(t, dueH, startH), seen = new Set(), refsOut = [];
    for (const ln of [...refs, '@' + startH + ' ' + x.start, '@' + dueH + ' ' + x.due, ...keptRefs, '@' + l.handle, '@' + x.b.handle, ...(loop ? ['+#' + loop] : [])]) { const h = handleIn(ln); if (h && seen.has(h)) continue; if (h) seen.add(h); refsOut.push(ln); }
    const text = [title, ...words, ...instructionsOf(l, namesOf(x, l), sites), '', Sx('SayWas2ctl', "Was: {}", plain(was)), ...keptWords, '', ...refsOut].join('\n').replace(/\n{3,}/g, '\n\n');
    if (!dry && !(await rewrite(site, me, tag, text))) return null;
    await tell(tag, Sx('SayThisCleaningNowFollowsItsReservationAndTheTe6905', "This cleaning now follows its {reservation} and the template #{} of {}: its checklist of {} {steps} is added, and it runs from {} to {} on {}.", t.hashtag, l.title, steps.length, x.start.slice(11), x.due.slice(11), dayName(x.b.out)));
    return { hashtag: tag, listing: l.title, day: x.b.out, was, title, steps: steps.length, start: x.start.slice(11) };
  }
  // a task Cancelled as the member the sync runs for (its creator), as Tasks writes a state: the one before taken back
  const cancel = (site, me, task) => tasks.settle({ ...me, site: site.id }, { task: task.hashtag, state: 'Cancelled' });
  // what a run says, in a line for the loop's view
  const said = r => { const n = k => (r[k] || []).length;
    const all = [Sx('SayCreated9uo8', "{} created", n('created')), Sx('SayRetimed1p3c', "{} retimed", n('retimed')), n('reopened') && Sx('SayNeededAfterAll5hrt', "{} needed after all", n('reopened')), n('retitled') && Sx('SayNamedAgain0zxe', "{} named again", n('retitled')), n('leaner') && Sx('SayWithoutOldWebAddresses0k5z', "{} without old web addresses", n('leaner')), n('adopted') && Sx('SayTakenOver8z4s', "{} taken over", n('adopted')), n('regiven') && Sx('SayReassigned41p5', "{} reassigned", n('regiven')), n('byhand') && Sx('SayLeftWithWhomAPersonGaveThem4aft', "{} left with whom a person gave them", n('byhand')), Sx('SayCancelled41jl', "{} cancelled", n('cancelled')), Sx('SayAlreadyRight7sho', "{} already right", r.kept)].filter(Boolean).join(', ');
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
  return { sync, said, did, toldOf, byHand };
};
require('../numbers').live(module.exports, { namesIn, regiven, givenIn, plan, match, begun, times, clock, here, addDays, managersOf, fillTitle, fillNames, without, hoursOf, standing, get DAYS() { return AHEAD.days; }, get DUE() { return DUE(); } });
