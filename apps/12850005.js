// App 12850005 on mench.com: Story (@Story). The story of a home, a guest or a booking: all that happened to it, in order and with who did it. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written to keep a story, and nothing of it is copied: whatever happened stands on Mench already, each thing where it belongs. This puts it in one order, for whoever reads the connection it came by.

     what it is about   a home with every listing that is the same home, and the units of a multi-unit; a guest; or one booking (lineage, apps/3900176.js)
     bookings           made, the arrival and the departure, as the booking says them
     what was said      of a guest and of a booking each message; of a home a line for each conversation and day, with how many there were and the last words of the guest. As Messages gives them to this member
     tasks and people   what was made, given, finished or written about it, by whom (`happened`, apps/3445693.told.js)
     reviews            each as the guest wrote it
     changes            a field that said one thing and says another since, a booking that was moved, called off or put in another home: from the interactions, which name what they take the place of. What a member changed from
                        here is told with who it was (@PMSChanges), and not once more as the connection read it back. Which fields are told is a list on Mench, @ToldInAStory: a number that is counted anew every day is no event

   Told nobody more than they may read where each of these is shown: a message only to who reads its conversation, a task to who may open it, and of a private field (a door code) only that it was changed.
   A stretch of days is read at a time, a longer one where little happened in it, and `next` says where the one before it ends. */
const mench = require('../interactions'), born = require('../born'), entities = require('../entities'), zones = require('../zones'), bookings = require('./3900264.bookings');
const Sx = require('../say');
const { PmsError } = require('./43017'), { INCLUDE, REMOVAL, REPLY, ENTITY } = require('../ids'), { read, hush, happened: eventOf } = require('./3541686'), { said: changeOf, parted } = require('./3900164.changes');
const MAY = require('../numbers')({ days: 'DaysOfAStoryAtOnce', few: 'LinesAStoryBeginsWith', text: 'CharactersToldOfAChange', lately: 'DaysOfAStoryToldByItself', lines: 'LinesOfAStoryToldByItself', rows: 'RecordsLookedUpAtOnce', changes: 'ChangesOnAStoryLine', messages: 'MessagesConsideredForAStoryDay', threads: 'ConversationPagesReadForAStory', title: 'CharactersOfAReviewTitleInAStory', listings: 'ListingsReadForPeopleInAStory' });
const BY_WORD = { bookings: 'stays', messages: 'talks', tasks: 'tasks', reviews: 'reviews', changes: 'changes' }, AS_WORD = { stays: 'booking', talks: 'message', tasks: 'task', reviews: 'review', changes: 'change' };      // how a model says a kind, and is told one
const N = Number, DAY = 86400000, SOON = 10000, low = s => String(s || '').toLowerCase(), one = (v, most) => { const t = String(v ?? '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most - 1).trimEnd() + '…' : t; };
const shown = d => new Date(String(d).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const long = t => String(t).replace(/\b(\d{4}-\d\d-\d\d)(?![\dT])/g, (m, d) => (isNaN(Date.parse(d)) ? m : shown(d) + ', ' + d.slice(0, 4)));      // a day as it is read, in what somebody or some app wrote of it
const nights = n => (n === 1 ? Sx('Say1Night2e98', "1 night") : Sx('SayNights2p49', "{} nights", n));

/** What became of something in one moment, as two lists of what stood under it say it: what went, with what came in its place. `rows`: { id, at, obj, list, gone, came }. Pure @param {any[]} rows */
function paired(rows) {
  const out = [], came = rows.filter(r => r.came), used = new Set();
  for (const g of rows.filter(r => r.gone)) { const c = came.find(x => !used.has(x) && x.obj === g.obj && x.list === g.list && Math.abs(x.at - g.at) < SOON && x.came !== g.gone); if (c) used.add(c); out.push({ at: g.at, obj: g.obj, list: g.list, was: g.gone, now: c ? c.came : 0, by: g.by }); }
  return out;
}
/** What the connection read back of a change that was made from here is told once, as whoever made it. Pure @param {any[]} made @param {any[]} back */
const once = (made, back) => [...made, ...back.filter(b => !made.some(m => m.obj === b.obj && m.field === b.field && low(m.now) === low(b.now) && Math.abs(m.at - b.at) < DAY))];
/** What members changed from here: what one of them wrote of a thing in one go is one change, each field with what it was beside it, and why it was done with the first of them. `rows`, `were`: { at, obj, by, value }, in their order,
    `why`: the field that says the reason. Pure @param {any[]} rows @param {any[]} were @param {number} why */
function handed(rows, were, why) {
  const groups = [], last = new Map();
  for (const r of rows) {
    const x = changeOf(r.value), key = r.obj + ' ' + r.by; if (!x) continue; let g = last.get(key); if (!g || r.at - g.last > SOON) { g = { rows: [], words: [], notes: [] }; groups.push(g); last.set(key, g); } g.last = r.at;
    const old = x.field && were.filter(w => w.obj === r.obj && w.by === r.by && Math.abs(w.at - r.at) < SOON).map(w => parted(w.value)).find(w => w && w.ids[0] === '@' + x.field), one$ = { at: r.at, obj: r.obj, field: x.field, was: old ? old.words : '', now: x.words, by: r.by, c: x.c, how: x.how, mark: x.mark, hand: true };
    if (x.field && x.field === why) g.notes.push(x.words); else (x.field ? g.rows : g.words).push(one$);
  }
  return groups.flatMap(g => { const rows = g.rows.length ? g.rows : g.words.splice(0, 1); if (rows.length) rows[0].notes = [...g.notes, ...g.words.map(w => w.now)].filter(Boolean); return rows; });
}
/** A field that went to and fro in one moment is told as what it was before and what it is after: nothing, where that is the same. Pure @param {any[]} rows */
function settled(rows) {
  const out = []; for (const r of [...rows].sort((a, b) => a.at - b.at)) { const g = r.field && !r.mark && out.find(x => x.obj === r.obj && x.field === r.field && x.by === r.by && !x.mark && x.now === r.was && r.at - x.at < SOON); if (g) g.now = r.now; else out.push({ ...r }); }
  return out.filter(r => !r.field || r.mark || r.hand || r.was !== r.now);
}
/** What was changed of one thing by one of them in one moment, as one line: { at, obj, by, hand, says: [], note }. Pure @param {any[]} rows */
function together(rows) {
  const out = []; for (const r of [...rows].sort((a, b) => a.at - b.at)) { const g = out.find(x => x.obj === r.obj && x.by === r.by && x.hand === r.hand && r.at - x.at < SOON); if (!g) out.push({ at: r.at, obj: r.obj, by: r.by, hand: r.hand, says: [r.text], note: r.note || '' }); else { if (!g.says.includes(r.text)) g.says.push(r.text); if (r.note && !g.note.includes(r.note)) g.note = [g.note, r.note].filter(Boolean).join(' · '); } }
  return out;
}
const called = x => String(x || '').replace(/ \(@[^)]*\)$/, '').replace(/^@/, '');      // somebody by their name, without the handle behind it
/** What one line of what people did says, in words: { says, to }. Pure @param {any} l */
function phrase(l) {
  const what = l.task || l.intent || l.entity || l.project || '', bits = [], who = list => [list].flat().map(called).join(', ');
  if (l.wrote) bits.push(l.task ? Sx('SayMade8du0', "made") : Sx('SayWrote462t', "wrote"));
  if (l.set_to) bits.push(String(l.set_to)); if (l.answered) bits.push(l.answered === 'yes' ? Sx('SayAnsweredYes1k7u', "answered yes") : Sx('SayAnsweredNo39k7', "answered no"));
  if (l.given_to) bits.push(Sx('SayGivenTo93ym', "given to {}", who(l.given_to))); if (l.no_longer_given_to) bits.push(Sx('SayTakenFrom87ve', "taken from {}", who(l.no_longer_given_to)));
  if (l.put_away) bits.push(Sx('SayPutAway648h', "put away")); if (l.brought_back) bits.push(Sx('SayBroughtBack7j2t', "brought back"));
  if (l.field) return { says: l.private_value_changed ? Sx('SayWasChanged4bjo', "{} was changed", l.field) : l.taken_away ? Sx('SayIsNoMore39jb', "{}: {} is no more", l.field, l.taken_away) : l.said_before ? Sx('Say3lws', "{}: {} → {}", l.field, l.said_before, l.says) : l.field + ': ' + (l.says || '') };
  if (l.placed_under) return { says: Sx('SayPutUnder6jtl', "put under {}", who(l.placed_under)) }; if (l.taken_from_under) return { says: Sx('SayTakenFromUnder2axg', "taken from under {}", who(l.taken_from_under)) };
  if (!bits.length && (l.title_changed || l.called_before || l.words_changed || l.added_to_its_words || l.taken_out_of_its_words)) bits.push(Sx('SayChanged31lo', "changed"));
  return what && bits.length ? { says: what + ': ' + bits.join(', '), to: l.address } : null;
}

/* portfolio   the homes, guests and bookings of a member (lineage)          inbox      the conversations they read (index, thread)
   happened    what people did (3445693.told.js)                              hidden     after `looked`, whether what a link says is private; `opener(me)`, whether this member may be told it all the same
   named       texts with the names of today                                  photos     which files the intents of some messages show: Map(intent → […])
   people      which of these entities are somebody with an account: a Set of their ids            robots     every AI model and agent, as such a Set */
module.exports = ({ q, Say, portfolio, inbox, happened, looked = async () => {}, hidden = () => false, opener = async () => () => false, named = async texts => texts, photos = async () => new Map(), people = async () => new Set(), robots = async () => new Set(), now = Date.now }) => {
  // the fields that are told, and the lists one thing of which is said at a time: how a booking stands
  async function fields() {
    const told = await entities.tree(q, 'ToldInAStory', 1), at = await born.idsOf(q, ['PMSReservationStatus', 'ListingCustomFields', 'ReservationCustomFields', 'PMSChanges', 'PMSChangedFrom', 'PMSWhyChanged']), [status, ...own] = await Promise.all([at.pmsreservationstatus, at.listingcustomfields, at.reservationcustomfields].map(id => entities.under(q, N(id) || 0)));
    return { at, names: new Map([...((told && told.kids) || []), ...own.flat()].map(f => [f.id, f.name])), status: new Map(status.map(s => [s.id, s.name])), list: N(at.pmsreservationstatus) };
  }
  const window$ = (a, b) => ({ from: new Date(a), under: new Date(b) }), line = (at, k, says, more = {}) => ({ at, k, says, ...more });

  /* ---------- each kind of what happens, in a stretch of time ---------- */
  function ofStays(s, a, b) {
    const out = [], put = (at, is, says, x) => { if (at >= a && at < b) out.push(line(at, 'stays', says, { is, sub: [s.kind === 'Listings' ? '' : x.home, ...(is === 'booked' ? [x.ch, s.kind === 'Reservations' ? '' : x.code] : [])].filter(Boolean).join(' · '), of: s.kind === 'Reservations' ? undefined : x.h, hour: is === 'booked' ? undefined : false })); };
    for (const x of s.stays) {
      const who = x.guest || Sx('SayAGuest', "{A guest}"), at = Date.parse(x.booked || ''), day = (d, h) => zones.startOf(d, x.zone) + h * 3600000;
      if (x.in && x.out && Number.isFinite(at)) put(at, 'booked', Sx('SayBookedTo253m', "{} booked {} to {}, {}", who, shown(x.in), shown(x.out) + (x.out.slice(0, 4) === new Date(at).toISOString().slice(0, 4) ? '' : ', ' + x.out.slice(0, 4)), nights(N(x.nights) || Math.round((Date.parse(x.out) - Date.parse(x.in)) / DAY))), x);
      if (!x.sure) continue; if (x.in) put(day(x.in, 15), 'arrive', Sx('SayArrived4s1a', "{} arrived", who), x); if (x.out) put(day(x.out, 11), 'leave', Sx('SayLeft4s4l', "{} left", who), x);      // (by the hour a stay begins and ends at most homes, for the order alone: no hour is shown)
    }
    return out;
  }
  async function ofChanges(me, s, a, b) {
    const mine = new Map([...s.listings.map(l => [l.id, { t: l.t }]), ...s.stays.map(x => [x.id, x])]); if (!mine.size) return []; const k = await fields(), homes = s.homes || new Map(), ids = [...mine.keys()], told = [...k.names.keys()], listOf = f => (k.status.has(f) ? k.list : homes.has(f) ? -1 : 0), lists = [...k.status.keys(), ...homes.keys()], when = window$(a, b); await looked();
    const [gone$, came$, from, hand, were] = await Promise.all([
      mench.interactions(q, { with: { c2: 'replaces' }, 'c2.entity_out': ids, 'c2.entity_in': [...told, ...lists], 'c2.entity_type': INCLUDE, 'c2.intent_in': mench.NONE, time: when }, 'c.id, c.time, c.entity_creator AS by, c.entity_type AS type, c.entity_in AS f, c.value AS now, c2.entity_in AS wf, c2.entity_out AS obj, c2.value AS was', 'c.id'),
      mench.interactions(q, { entity_out: ids, entity_in: [...told, ...lists], entity_type: INCLUDE, alone: true, replaces: mench.NONE, time: when }, 'c.id, c.time, c.entity_creator AS by, c.entity_in AS f, c.entity_out AS obj, c.value AS now', 'c.id'),
      mench.interactions(q, { entity_in: ids, entity_type: ENTITY, replaces: mench.NONE }, 'c.entity_in AS id, c.time'),
      N(k.at.pmschanges) ? mench.links(q, { with: { c: 'id' }, entity_in: N(k.at.pmschanges), entity_out: ids, entity_type: INCLUDE, alone: true, 'c.time': when }, 'l.id, l.entity_out AS obj, l.entity_creator AS by, l.value, c.time', 'l.id') : [],
      N(k.at.pmschangedfrom) ? mench.links(q, { with: { c: 'id' }, entity_in: N(k.at.pmschangedfrom), entity_out: ids, entity_type: INCLUDE, alone: true, 'c.time': when }, 'l.entity_out AS obj, l.entity_creator AS by, l.value, c.time', 'l.id') : []]);
    // of a connection that this member reads, or of somebody who wrote it here by hand
    const own = new Set(s.keepers), wrote = [...new Set([...gone$, ...came$].map(r => N(r.by)).filter(id => !own.has(id)))], folk = wrote.length ? await people(wrote) : new Set(), theirs = r => own.has(N(r.by)) || folk.has(N(r.by)), [went, came] = [gone$.filter(theirs), came$.filter(theirs)];
    const ms = r => +new Date(r.time), since = new Map(from.map(r => [N(r.id), ms(r)])), fresh = came.filter(r => ms(r) - (since.get(N(r.obj)) || 0) > 60000), moves = [], back = [];      // (what came with the thing itself is no change of it)
    for (const r of went) { const f = N(r.wf), list = listOf(f), gone = N(r.type) === REMOVAL; if (list) { if (gone || N(r.f) !== f) moves.push({ at: ms(r), obj: N(r.obj), list, gone: f, by: N(r.by) }); if (!gone && N(r.f) !== f && listOf(N(r.f)) === list) moves.push({ at: ms(r), obj: N(r.obj), list, came: N(r.f), by: N(r.by) }); }
      else if (gone ? !fresh.some(x => N(x.obj) === N(r.obj) && N(x.f) === f && Math.abs(ms(x) - ms(r)) < SOON) : r.was !== r.now) back.push({ at: ms(r), obj: N(r.obj), field: f, was: r.was || '', now: gone ? '' : r.now || '', by: N(r.by) }); }
    for (const r of fresh) { const f = N(r.f), list = listOf(f); if (list) moves.push({ at: ms(r), obj: N(r.obj), list, came: f, by: N(r.by) }); else { const g = went.find(x => N(x.type) === REMOVAL && N(x.obj) === N(r.obj) && N(x.wf) === f && Math.abs(ms(x) - ms(r)) < SOON); if (!g || g.was !== r.now) back.push({ at: ms(r), obj: N(r.obj), field: f, was: g ? g.was || '' : '', now: r.now || '', by: N(r.by) }); } }
    const made = handed(hand.map(r => ({ at: ms(r), obj: N(r.obj), by: N(r.by), value: r.value })), were.map(r => ({ at: ms(r), obj: N(r.obj), by: N(r.by), value: r.value })), N(k.at.pmswhychanged));
    const all = once(made, settled(back)).filter(x => !x.field || !s.tells || s.tells(x.field, x.c || x.by, x.obj)), strange = [...new Set(all.map(x => x.field).filter(f => f && !k.names.has(f)))], who = [...new Set(all.map(x => x.by))], faces = new Map(((strange.length || who.length) ? await mench.entities(q, { id: [...strange, ...who] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), u.name])), may = await opener(me);
    const words = await named(all.flatMap(x => [String(x.was), String(x.now), (x.notes || []).join(' · ')])), out = [], where = obj => { const x = mine.get(obj) || {}; return { of: s.kind === 'Reservations' || !x.h ? undefined : x.h, sub: x.h ? [x.guest, x.code].filter(Boolean).join(' · ') : s.listings.length > 1 ? x.t : '' }; }, says = [];
    all.forEach((x, i) => {
      const name = k.names.get(x.field) || faces.get(x.field) || '', row = { type: INCLUDE, entity_in: x.field, entity_out: x.obj, value: x.now || x.was }, shut = !!x.field && hidden(row) && !may(row), [was, is, notes] = [0, 1, 2].map(n => long(one(words[i * 3 + n], MAY.text))); if (!x.hand && !name) return;
      const text = !x.field ? is : shut ? Sx('SayWasChanged4bjo', "{} was changed", name) : x.mark ? Sx('Say1leh', "{}: {}", x.mark === 'comes' ? Sx('SayAdded', "Added") : Sx('SayTakenOff', "Taken off"), name) : was && is ? Sx('Say3lws', "{}: {} → {}", name, was, is) : is ? name + ': ' + is : Sx('SayIsNoMore39jb', "{}: {} is no more", name, was); if (!text) return;
      says.push({ at: x.at, obj: x.obj, by: x.by, hand: !!x.hand || folk.has(x.by), text, note: [notes, x.how === 'refused' ? Sx('SayItWasNotTaken', "It was not taken") : x.how === 'waiting' || x.how === 'sent' ? Sx('SayItWaitsToBeSent', "It waits to be sent") : ''].filter(Boolean).join(' · ') });
    });
    const ROW = MAY.changes;
    for (const g of together(says)) out.push(line(g.at, 'changes', g.says.length > ROW ? [...g.says.slice(0, ROW), Sx('SayAndMore9k2r', "and {} more", g.says.length - ROW)].join(' · ') : g.says.join(' · '), { is: 'field', by: g.hand ? faces.get(g.by) || '' : undefined, through: g.hand ? undefined : faces.get(g.by), ...where(g.obj), ...(g.note ? { note: g.note } : {}) }));
    // a booking that stands otherwise, and one that is in another home
    for (const m of paired(moves)) { const x = mine.get(m.obj) || {}, guest = x.guest || Sx('SayAGuest', "{A guest}"); if (!m.now || !x.h) continue;
      if (m.list === k.list) { const to = k.status.get(m.now) || '', off = !bookings.taken(to); out.push(line(m.at, 'stays', off ? Sx('SayTheReservationIsNow0ybq', "{}: the {reservation} is {} now", guest, low(to)) : Sx('SayTheReservationIs0rzi', "{}: the {reservation} is {}", guest, low(to)), { is: off ? 'off' : 'booked', ...where(m.obj) })); }
      else out.push(line(m.at, 'stays', Sx('SayWasMovedFromTo6s41', "{} was moved from {} to {}", guest, homes.get(m.was) || '…', homes.get(m.now) || '…'), { is: 'moved', ...where(m.obj) })); }
    return out;
  }
  async function ofTalks(me, site, s, a, b) {
    const ix = await inbox.index(me); if (!ix || !ix.rows) return []; const homes = new Set(s.listings.map(l => l.id)), its = new Set(s.stays.map(x => x.id)), rows = ix.rows.filter(r => r.kind !== 'GuestReviews' && r.last * 1000 >= a && (s.kind === 'Listings' ? homes.has(r.listing) : (s.kind === 'Guests' && r.guest === s.id) || r.bookings.some(x => its.has(x)))); if (!rows.length) return [];
    const heads = new Map((await mench.intents(q, { id: rows.map(r => r.intent) }, 'id, hashtag, body')).map(p => [N(p.id), p])), out = [], spoken = (m, tag, more = {}) => line(m.at, 'talks', '“' + one(m.words, MAY.text) + '”', { is: m.way === 'out' ? 'out' : 'in', by: m.by, sub: m.via, chat: tag, ...more });
    if (s.kind !== 'Listings') {      // each message, as the conversation has it
      for (const r of rows) { const p = heads.get(r.intent); if (!p) continue;
        for (let before = '', i = 0; i < MAY.threads; i++) { const t = await inbox.thread(site, me, p.hashtag, before, 'msgs'); if (!t || !t.ok) break; const files = await photos(t.items.filter(m => m.no).map(m => N(m.no)));
          for (const m of t.items) { const at = m.sec * 1000; if (m.type !== 'msg' || at < a || at >= b) continue; const has = (files.get(N(m.no)) || []).length, words = m.text || ''; out.push(words || !has ? spoken({ at, way: m.way, words, via: m.via, by: (m.by && m.by.name) || m.who }, p.hashtag, has ? { files: has } : {}) : line(at, 'talks', has === 1 ? Sx('SayAPhotoOrAFile', "A photo or a file") : Sx('SayPhotosOrFiles4mpy', "{} photos or files", has), { is: 'in', by: (m.by && m.by.name) || m.who, sub: m.via, chat: p.hashtag })); }
          if (!t.older || !t.items.length || t.items[0].sec * 1000 < a) break; before = t.older; } }
      return out;
    }
    // of a home a line for each conversation and day: how many were written, and the last words of the guest
    const trusted = [...new Set(ix.sources.flatMap(x => [x.id, ...(x.kin || [])].map(N)))], msgs = await mench.links(q, { intent_out: rows.map(r => r.intent), entity_type: REPLY, entity_creator: trusted, num: { from: Math.floor(a / 1000), under: Math.floor(b / 1000) } }, 'l.intent_in AS id, l.intent_out AS head, l.num', 'l.num, l.id'), by = new Map(), zone = s.zone;
    for (const m of msgs) { const at = N(m.num) * 1000, key = N(m.head) + ' ' + zones.dayIn(zone, at), g = by.get(key) || by.set(key, { head: N(m.head), n: 0, ids: [] }).get(key); g.n++; g.at = at; g.ids.push(N(m.id)); }
    const most = MAY.messages;
    for (const g of by.values()) g.ids = g.ids.slice(Math.max(0, g.ids.length - most));
    const last = [...by.values()].flatMap(g => g.ids), bodies = new Map((last.length ? await mench.intents(q, { id: last }, 'id, body') : []).map(p => [N(p.id), p.body]));
    for (const g of by.values()) { const p = heads.get(g.head); if (!p) continue; const said = g.ids.map(id => read(bodies.get(id))).filter(x => x.words && !(x.way === 'note')), theirs = said.filter(x => x.way === 'in').pop(), m = theirs || said.pop(); if (!m) continue;
      out.push(spoken({ at: g.at, way: m.way, words: hush(m.words), via: m.via, by: hush(m.who) }, p.hashtag, g.n > 1 ? { n: g.n } : {})); }
    return out;
  }
  async function ofReviews(me, s, a, b) {
    const ix = await inbox.index(me); if (!ix || !ix.rows) return []; const homes = new Set(s.listings.map(l => l.id)), its = new Set(s.stays.map(x => x.id)), rows = ix.rows.filter(r => r.kind === 'GuestReviews' && r.last * 1000 >= a && r.last * 1000 < b && (homes.has(r.listing) || r.bookings.some(x => its.has(x)) || (s.kind === 'Guests' && r.guest === s.id)));
    return (rows.length ? await mench.intents(q, { id: rows.map(r => r.intent) }, 'id, hashtag, body') : []).map(p => { const r = rows.find(x => x.intent === N(p.id)), x = read(p.body); return line(r.last * 1000, 'reviews', one(hush(x.title), MAY.title) + (x.words ? ': “' + one(x.words, MAY.text) + '”' : ''), { is: 'review', chat: p.hashtag }); });
  }
  // all that somebody did about one thing in a stretch of time. So many interactions are read at a time: where there are more, what came before them is asked for next
  async function did(me, site, of, a, b) { const out = []; for (let to = b, i = 0; i < 12 && to > a; i++) { const r = await happened(me, site, { of }, { from: a, to }).catch(() => null); if (!r) break; out.push(...r.told); to = r.left || 0; } return out; }
  // What people did: the tasks about it, whoever made them, and what somebody wrote of it or did with it by hand. What a field says is in the changes, and so is what a connection read
  async function ofPeople(me, site, s, a, b) {
    const about = s.kind === 'Listings' ? s.listings : [{ h: s.h }], got = (await Promise.all(about.slice(0, MAY.listings).map(x => did(me, site, '@' + x.h, a, b)))).flat(), own = new Set(s.keepers), seen = new Set(), out = [];
    // (what an AI model was asked about a home, and what it answered, is no part of what happened there)
    const bots = await robots(), notes = [...new Set(got.filter(x => x.intent && !x.line.task).map(x => x.intent))], asks = new Set(notes.length && bots.size ? (await mench.links(q, { intent_in: notes, entity_in: [...bots], entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)) : []);
    for (const { at, by, intent, line: l } of got) { if (l.field || (!l.task && (own.has(by) || bots.has(by) || asks.has(intent)))) continue; const x = phrase(l), key = at + ' ' + (x && x.says); if (!x || !x.says || seen.has(key)) continue; seen.add(key); out.push(line(at, l.task ? 'tasks' : 'changes', x.says, { is: l.task ? (l.set_to ? 'done' : 'task') : 'note', by: called(l.by), to: x.to })); }
    return out;
  }
  const OF = { stays: async (me, site, s, a, b) => ofStays(s, a, b), talks: ofTalks, tasks: ofPeople, reviews: (me, site, s, a, b) => ofReviews(me, s, a, b), changes: (me, site, s, a, b) => ofChanges(me, s, a, b) };

  /** What happened from one moment to another, the newest first. `kinds`: these alone @param {any} me @param {any} site @param {any} s @param {number} a @param {number} b @param {string[]} [kinds] */
  async function told(me, site, s, a, b, kinds = Object.keys(OF)) {
    const need = new Set(kinds); if (need.has('stays')) need.add('changes'); if (need.has('changes')) need.add('tasks');      // (how a booking stands is read with the changes, and what people changed with what else they did)
    return (await Promise.all([...need].map(k => OF[k](me, site, s, a, b)))).flat().filter(l => kinds.includes(l.k)).sort((x, y) => y.at - x.at);
  }
  // what is known of it before anything happened to it: where a story begins
  const began = s => Math.min(...[...s.stays.map(x => Date.parse(x.booked || x.in || '')), now()].filter(Number.isFinite)) - DAY;
  const dressed = (s, l) => { const { at, hour, ...x } = l; return { ...x, at: new Date(at).toISOString(), day: zones.dayIn(s.zone, at), ...(hour === false ? {} : { time: zones.timeIn(s.zone, at).slice(0, 5) }) }; };

  /** GET /api/story?of=@home&before=&kind=: { ok, of: what it is about, lines: the newest first, next: where the ones before these end }, { loading } while homes and bookings are being read, or { none } @param {any} me @param {any} site @param {{ of?: string, before?: string, kind?: string }} g */
  async function page(me, site, { of = '', before = '', kind = '' } = {}) {
    if (!me) return { ok: false, signin: true }; if (!of) return { ok: true, empty: true }; const s = await portfolio.lineage(me, of); if (!s) return { ok: true, loading: true }; if (s.none) return { ok: true, none: true };
    const end = Date.parse(before) || now(), first = began(s), kinds = Object.hasOwn(OF, kind) ? [kind] : undefined, lines = []; let to = end;
    for (let days = MAY.days; lines.length < MAY.few && to > first; days *= 4) { const from = Math.max(first, to - days * DAY); lines.push(...await told(me, site, s, from, to, kinds)); to = from; }
    const next = s.stays.filter(x => x.sure && Date.parse(x.in) > now()).sort((x, y) => (x.in < y.in ? -1 : 1))[0], here = s.stays.find(x => x.sure && Date.parse(x.in) <= now() && Date.parse(x.out) > now());
    return { ok: true, of: { kind: s.kind, h: s.h, t: s.t, sub: s.sub, zone: s.zone, stays: s.stays.length, here: here && s.kind === 'Listings' ? { h: here.h, guest: here.guest, out: here.out } : undefined, next: next && s.kind !== 'Reservations' ? { h: next.h, guest: next.guest, in: next.in, home: next.home } : undefined }, lines: lines.map(l => dressed(s, l)), next: to > first ? new Date(to).toISOString() : undefined };
  }
  /** The same for an AI model that answers this member: { of, kind, time_zone, from, to, found, rows } @param {any} me @param {any} site @param {{ of: string, from?: string, to?: string, kind?: string }} g @param {number} most */
  async function forModel(me, site, { of, from = '', to = '', kind = '' }, most) {
    const s = await portfolio.lineage(me, of); if (!s) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment")); if (s.none) throw new Say(Sx('SayIsNoHomeGuestOrReservationOfYours3r4o', "{} is no home, {guest} or {reservation} of yours", of));
    const day = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '').trim()) && !isNaN(Date.parse(v)) ? String(v).trim() : ''), b = day(to) ? zones.startOf(new Date(Date.parse(day(to)) + DAY).toISOString().slice(0, 10), s.zone) : now(), a = day(from) ? zones.startOf(day(from), s.zone) : Math.max(began(s), b - MAY.days * DAY), lines = await told(me, site, s, a, b, Object.hasOwn(OF, kind) ? [kind] : undefined);
    return { of: s.t + (s.sub ? ' (' + s.sub + ')' : ''), kind: s.kind === 'Listings' ? 'home' : s.kind === 'Guests' ? 'guest' : 'booking', time_zone: s.zone, from: zones.dayIn(s.zone, a), to: zones.dayIn(s.zone, b - 1), story_begins: zones.dayIn(s.zone, began(s) + DAY), found: lines.length, rows: lines.slice(0, most).map(l => asRow(s, l)), ...(lines.length > most ? { left_out: lines.length - most } : {}) };
  }
  const asRow = (s, l) => Object.fromEntries(Object.entries({ when: zones.dayIn(s.zone, l.at) + (l.hour === false ? '' : ' ' + zones.timeIn(s.zone, l.at).slice(0, 5)), kind: AS_WORD[l.k], by: l.by, what: l.k === 'talks' ? hush(l.says) : l.says, also: [l.sub, l.note].filter(Boolean).join(', '), messages_that_day: l.n, photos_or_files: l.files, address: l.to || (l.chat ? '/' + l.chat : l.of ? '/@' + l.of : '') }).filter(([, v]) => v));
  /** What happened to it lately, as a fact of it: for an answer that nobody but this member reads, where an intent names it (apps/7723776.context.js): { field, value }, or null where nothing did @param {any} me @param {any} site @param {string} of */
  async function lately(me, site, of) {
    const s = await portfolio.lineage(me, of, 1500).catch(() => null); if (!s || s.none) return null; const lines = (await told(me, site, s, now() - MAY.lately * DAY, now())).slice(0, MAY.lines);
    return !lines.length ? null : { field: Sx('SayWhatHappenedInTheLastDays7hdm', "What happened in the last {} days", MAY.lately), value: lines.map(l => { const r = asRow(s, l); return r.when + ' ' + (r.by ? r.by + ': ' : '') + r.what + (r.also ? ' (' + r.also + ')' : ''); }).join(' | ') };
  }
  /** GET for an AI model: what a name means to this member is found as for any other look-up (apps/5699954.named.js) @param {any} named */
  const acts = named => require('../skills').actions([
    { key: 'story_of', is: 'TellTheStoryOfAHome', takes: ['of', 'from?', 'to?', 'kind?'], run: async ({ me, site }, g) => {
      const typed = one(g.of, 200), of = /^@[A-Za-z0-9]/.test(typed) ? typed : '@' + (await named.subjectOf(me, typed)).handle;
      try { return await forModel(me, site, { of, from: one(g.from, 20), to: one(g.to, 20), kind: BY_WORD[low(g.kind)] || '' }, MAY.rows); } catch (e) { if (e instanceof Say) throw new PmsError(e.message, { kind: 'asked' }); throw e; }
    } }
  ]);
  return { page, forModel, lately, told, acts };
};
Object.assign(module.exports, { paired, once, handed, settled, together, phrase, eventOf });
