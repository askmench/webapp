// App 5711512 on mench.com: Google Calendar (@GoogleCalendar), a connector of Connectors.
// A member's Google Calendar, both ways: its events are read into Mench, and added, changed and removed from here. What Mench is:
// https://mench.com/about
//
//   how it connects   as the Gmail connector does (apps/12193.js): an application of the member's own, then a sign-in at Google
//   what it may do    read which calendars there are (calendar.calendarlist.readonly); read, add, change and remove events
//                     (calendar.events). Nothing else of the account
//   what is read      the calendars the member has ticked in Google Calendar, the holidays and birthdays Google makes left out; and every
//                     event on them, from as far back as they said to a year ahead. One that repeats is read a day at a time, for the
//                     next 120 days. One they declined, and where they work from, are not events of theirs. A calendar unticked there
//                     goes from Calendar here within minutes, with its events, and is back as soon as it is ticked again
//   an event          is an intent kept to the connection (apps/3900164.pmsimport.js): its title and words, when it starts and ends by the
//                     clock of the account, where, with whom, and its address at Google. It shows in Calendar (apps/44349.js)
//   in step           Google is asked once a minute what changed since the last look (updatedMin, with what was removed), and
//                     everything is read again four times a day. Where one that repeats changed, all its days are read again: Google
//                     gives a day another id when its hour changes, and says nothing of the day it was before
//   from here         an event is added, changed or removed from Calendar (apps/44349.events.js), or by an AI model, once the member
//                     approves what it proposes (apps/5699954.js). Google emails the guests only where the member asks for that
//
// Read from Google's reference (developers.google.com/workspace/calendar/api/v3/reference, 22 December 2026):
//   GET    /users/me/calendarList                      { items: [{ id, summary, summaryOverride, timeZone, accessRole, primary, selected }], nextPageToken }
//   GET    /calendars/{id}/events                      ?singleEvents&timeMin&timeMax&updatedMin&showDeleted&timeZone → { items, nextPageToken }
//   GET    /calendars/{id}/events/{event}/instances    the days of one that repeats, asked the same way
//   POST | PATCH | DELETE /calendars/{id}/events[/{event}]   ?sendUpdates=all|none. A day without a clock is { date }, its end the day after the last
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { PmsError } = require('./43017'), google = require('./12193'), { means } = require('../theirwords');
// Which name of its own fills which field here: the skill #KnowWhichFieldOfAServiceIsWhich, a line for each (apps/3900164.theirfields.js)
const fieldsOf = require('./3900164.theirfields'), F = fieldsOf(fieldsOf.REST, { event: 'a Google event has', calendar: 'a Google calendar has' });
const LOOKS = require('../numbers')({ ahead: 'DaysReadAheadInACalendar', repeats: 'DaysReadAheadOfWhatRepeats' });
const N = Number, DAY = 86400000;
const BASE = 'https://www.googleapis.com/calendar/v3', SCOPE = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly';
const line = s => String(s || '').replace(/\s+/g, ' ').trim(), enc = encodeURIComponent;
const plain = h => String(h || '').replace(/<a\s[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (m, to, said) => { const w = said.replace(/<[^>]+>/g, '').trim(); return !w || w === to ? to : w + ' (' + to + ')'; }).replace(/<br\s*\/?>|<\/(p|div|li|h[1-6])>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const shift = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)), isTime = v => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(v) && !isNaN(Date.parse(v.replace(' ', 'T')));
// "2026-12-24 09:00" by the clock Google was asked to answer in, or "2026-12-24" for a whole day; the end of whole days is the last of them
const at = (x, end) => !x ? '' : x.date ? (end ? shift(x.date, -1) : x.date) : String(x.dateTime || '').slice(0, 16).replace('T', ' ');
const whose = a => line(a.displayName) ? line(a.displayName) + ' <' + a.email + '>' : String(a.email || '');
const people = v => [...new Set((Array.isArray(v) ? v : String(v || '').split(/[,;\n]/)).map(x => (/([^\s<>"',;]+@[^\s<>"',;]+\.[a-z]{2,})/i.exec(String(x)) || [])[1]).filter(Boolean).map(x => x.toLowerCase()))];

module.exports = ({ now = Date.now, base = BASE, ...given } = {}) => {
  const { asks, looksRight, signin, issue, line: lineOf } = google({ ...given, now, base, scope: SCOPE, who: Sx('SayGoogleCalendar4zq0', "{Google} {Calendar}"), api: 'Google Calendar API' });
  const fresh = new Map(), ticked = new Map(), lists = new Map();      // by account: what a look a moment ago read of an event, not asked for twice; the calendars that were ticked then; and all of them, for most of a minute
  function open(o) {
    const lane = String(o.lane), forget = id => { fresh.delete(lane + '\n' + id); };      // (an event changed from here is read as Google holds it now)
    const { ask, spent } = lineOf(o), all = async function* (path, query) { let page = ''; do { const r = await ask(path, { ...query, pageToken: page }); yield (r && r.items) || []; page = (r && r.nextPageToken) || ''; } while (page); };
    // The calendars of the account, the member's own first
    async function calendars() {
      const had = lists.get(lane); if (had && now() - had.at < 50000) return had.list;
      const out = []; for await (const rows of all('/users/me/calendarList', { maxResults: 250 })) for (const c of rows) if (c && c.id && !c.deleted) { const said = F.read('calendar', c, { any: line }); out.push({ id: String(c.id), name: said.Title || String(c.id), said, zone: String(c.timeZone || ''), role: String(c.accessRole || ''), primary: !!c.primary, shown: !!(c.primary || c.selected) && !/#(holiday|contacts|weather)@/.test(c.id) && c.accessRole !== 'freeBusyReader' }); }
      if (lists.size > 5000) lists.clear(); lists.set(lane, { at: now(), list: out.sort((a, b) => N(b.primary) - N(a.primary)) }); return lists.get(lane).list;
    }
    const zone = async () => ((await calendars())[0] || {}).zone || 'UTC';
    async function* events(cal, query, of = '') { const timeZone = await zone(); for await (const rows of all('/calendars/' + enc(cal.id) + '/events' + (of ? '/' + enc(of) + '/instances' : ''), { ...(of ? {} : { singleEvents: true }), maxResults: 250, timeZone, ...query })) yield rows.filter(e => e && e.id).map(e => ({ cal: cal.id, ev: e })); }
    const path = id => { const i = String(id).indexOf('|'); return '/calendars/' + enc(String(id).slice(0, i)) + '/events/' + enc(String(id).slice(i + 1)); };
    return { lane, ask, spent, calendars, zone, events, bodyOf, shape: event, event: async id => ({ cal: String(id).slice(0, String(id).indexOf('|')), ev: await ask(path(id), { timeZone: await zone() }) }),
      add: async (cal, body, tell) => ({ cal, ev: await ask('/calendars/' + enc(cal) + '/events', { sendUpdates: tell ? 'all' : 'none', timeZone: await zone() }, body) }),
      change: async (id, body, tell) => { const timeZone = await zone(); forget(id); return { cal: String(id).slice(0, String(id).indexOf('|')), ev: await ask(path(id), { sendUpdates: tell ? 'all' : 'none', timeZone }, body, 'PATCH') }; },
      remove: (id, tell) => { forget(id); return ask(path(id), { sendUpdates: tell ? 'all' : 'none' }, undefined, 'DELETE'); } };
  }
  async function account(client) {
    const me = (await client.calendars()).find(c => c.primary); if (!me) throw new PmsError(Sx('SayGoogleDidNotSayWhoseCalendarThisIs', "{Google} did not say whose calendar this is"), { kind: 'error' });
    return { id: me.id.toLowerCase(), name: me.id.toLowerCase(), raw: { calendars: (await client.calendars()).length, timezone: me.zone } };
  }
  const idOf = x => x.cal + '|' + x.ev.id, self = ev => (ev.attendees || []).find(a => a && a.self) || {};
  // Is it no event of theirs: removed, declined, a mark Google keeps for itself, or what repeats rather than one of its days; and is it a far day of one that repeats
  const past = ev => ev.status === 'cancelled' || self(ev).responseStatus === 'declined' || means('mark', ev.eventType, true) || !!ev.recurrence;
  const far = ev => !!ev.recurringEventId && at(ev.start) > new Date(now() + LOOKS.repeats * DAY).toISOString().slice(0, 10);
  const iso = ms => new Date(ms).toISOString(), window$ = ctx => ({ timeMin: iso(N(ctx && ctx.since) || now() - 30 * DAY), timeMax: iso(now() + LOOKS.ahead * DAY) });
  async function* everything(c, ctx) { for (const cal of (await c.calendars()).filter(x => x.shown)) for await (const rows of c.events(cal, window$(ctx))) { const mine = rows.filter(x => !past(x.ev) && !far(x.ev)); if (mine.length) yield mine; } }
  const event = x => { const e = x && x.ev; if (!e || !e.id || past(e) || far(e) || !at(e.start)) return null;
    const who = (e.attendees || []).filter(a => a && a.email && !a.resource);
    return { id: idOf(x), title: line(e.summary) || Sx('SayBusy', "Busy"), text: plain(e.description), lang: 'en', fields: { ...F.read('event', e, { EventPlace: line }), EventStarts: at(e.start), EventEnds: at(e.end, true) || at(e.start), EventGuests: who.length ? who.slice(0, 60).map(whose).join(', ') : undefined,
      EventOrganizer: e.organizer && e.organizer.email && !e.organizer.self ? whose(e.organizer) : undefined, EventAnswer: who.length ? self(e).responseStatus : undefined, EventID: idOf(x) }, links: { PMSCalendars: [x.cal] } }; };
  const kinds = [{ born: 'PMSCalendars', read: async c => { const rows = (await c.calendars()).filter(x => x.shown); return { total: rows.length, exact: true, sample: rows }; }, pull: async function* (c) { yield (await c.calendars()).filter(x => x.shown); },
      shape: c => ({ id: c.id, fields: { ...c.said, Title: c.name } }) },
    { born: 'PMSEvents', read: async (c, ctx) => { let total = 0; const sample = []; for await (const rows of everything(c, ctx)) { total += rows.length; if (sample.length < 5) sample.push(...rows.slice(0, 5 - sample.length)); if (total > 3000) return { total, exact: false, sample }; } return { total, exact: true, sample }; }, pull: everything, shape: event }];
  const one = { PMSEvents: async (c, ctx, id) => { const k = c.lane + '\n' + id, had = fresh.get(k); fresh.delete(k); return had && now() - had.at < 60000 ? had.x : c.event(id); } };
  // Is it still there, asked of one the whole list left out. A calendar unticked at Google is not; whether its events are is not asked
  const calOf = async (c, id) => (await c.calendars()).find(x => x.shown && x.id === id);
  const there = { PMSCalendars: async (c, id) => !!(await calOf(c, id)),
    PMSEvents: async (c, id) => { if (!(await calOf(c, id.slice(0, id.indexOf('|'))))) return undefined; try { return !past((await c.event(id)).ev); } catch (e) { if (e instanceof PmsError && e.kind === 'missing') return false; throw e; } } };
  // What changed since a second ago or a day ago: each event, with `gone` where it was removed or declined; `lost`, which of the events Mench
  // holds are days one that repeats no longer has; `again`, the kinds to read whole, where another calendar was ticked or one unticked
  const DAYS = /_(\d{4})(\d\d)(\d\d)(?:T\d{6}Z)?$/, dayOf = id => { const m = DAYS.exec(id); return m ? m.slice(1).join('-') : ''; };
  const poll = { every: 60000, batch: 50, changed: async (c, second) => {
    const out = [], roots = new Map(), shown = (await c.calendars()).filter(x => x.shown), names = shown.map(x => x.id).sort().join('\n'), before = ticked.get(c.lane), near = [now() - 30 * DAY, now() + LOOKS.repeats * DAY];
    if (fresh.size > 3000) fresh.clear(); if (ticked.size > 5000) ticked.clear(); ticked.set(c.lane, names); if (before !== undefined && before !== names) out.again = ['PMSCalendars', 'PMSEvents'];
    const give = x => { const id = idOf(x), gone = past(x.ev); if (!gone && far(x.ev)) return; if (!gone) fresh.set(c.lane + '\n' + id, { x, at: now() }); out.push({ id, gone, stamp: [x.ev.updated, x.ev.etag, gone ? 'gone' : ''].join(' ') }); };
    for (const cal of shown) { const repeats = new Set();
      for await (const rows of c.events(cal, { updatedMin: iso(second * 1000), showDeleted: true, timeMin: iso(now() - 400 * DAY), timeMax: iso(now() + 2 * LOOKS.ahead * DAY) }))
        for (const x of rows) if (x.ev.recurringEventId) repeats.add(x.ev.recurringEventId); else { give(x); if (!past(x.ev)) roots.set(idOf(x), new Set([idOf(x)])); }
      for (const r of repeats) { const has = new Set(); roots.set(cal.id + '|' + r, has);
        try { for await (const rows of c.events(cal, { showDeleted: true, timeMin: iso(near[0]), timeMax: iso(near[1]) }, r)) for (const x of rows) { give(x); if (!past(x.ev)) has.add(idOf(x)); } } catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing') throw e; } }
    }
    if (roots.size) out.lost = held => held.filter(id => { const has = roots.get(id.replace(DAYS, '')), day = dayOf(id); return !!has && !has.has(id) && (!day || (day > iso(near[0] + DAY).slice(0, 10) && day < iso(near[1] - DAY).slice(0, 10))); });
    return out; } };

  /* ---------- from Mench to Google ---------- */
  // What is typed or proposed, as Google takes it: { title, start, end, place, words, guests } with times by `zone`. had: the event it changes
  function bodyOf(g, zone, had) {
    const start = line(g.start).replace('T', ' ').slice(0, 16), end = line(g.end).replace('T', ' ').slice(0, 16) || start, out = {}, asked = say => { throw new PmsError(say, { kind: 'asked' }); };
    if (g.title !== undefined) { if (!line(g.title)) asked(Sx('SayGiveTheEventATitle', "Give the event a title")); out.summary = line(g.title).slice(0, 500); }
    if (start) {
      if (!(isDay(start) || isTime(start)) || (end !== start && !(isDay(end) || isTime(end))) || isDay(start) !== isDay(end)) asked(Sx('SaySayWhenItIsADay20261224OrADayAndATime20261221oxu', "Say when it is: a day (2026-12-24), or a day and a time (2026-12-24 15:30), the same way for its start and its end"));
      if (end < start) asked(Sx('SayItEndsBeforeItStarts', "It ends before it starts"));
      out.start = isDay(start) ? { date: start, dateTime: null } : { dateTime: start.replace(' ', 'T') + ':00', timeZone: zone, date: null };
      out.end = isDay(start) ? { date: shift(end, 1), dateTime: null } : { dateTime: (end === start ? new Date(Date.parse(start.replace(' ', 'T') + ':00Z') + 3600000).toISOString().slice(0, 16) : end.replace(' ', 'T')) + ':00', timeZone: zone, date: null };      // (a time with no end is an hour)
      if (!had) for (const k of ['start', 'end']) for (const f of ['date', 'dateTime']) if (out[k][f] === null) delete out[k][f];
    } else if (!had) asked(Sx('SaySayWhenItStarts', "Say when it starts"));
    if (g.place !== undefined) out.location = line(g.place).slice(0, 500); if (g.words !== undefined) out.description = String(g.words || '').replace(/\r/g, '').trim().slice(0, 8000);
    if (g.guests !== undefined) { const was = new Map(((had && had.attendees) || []).filter(a => a && a.email).map(a => [a.email.toLowerCase(), a])), who = people(g.guests); if (who.length > 100) asked(Sx('SayThatIsMoreThan100GuestsForOneEvent1fq5', "That is more than 100 {guests} for one event")); out.attendees = [...who.map(email => was.get(email) || { email }), ...[...was.values()].filter(a => a.self && !who.includes(a.email.toLowerCase()))]; }
    return out;
  }
  // What an AI app may do through the connection (apps/5699954.js): find events at once, and propose one, which is made only once the member approves it
  const told = x => { const r = event(x) || {}, f = r.fields || {}; return { id: idOf(x), title: r.title, starts: f.EventStarts, ends: f.EventEnds, place: f.EventPlace, guests: f.EventGuests, words: (r.text || '').slice(0, 1500) || undefined }; };
  const calendarFor = async (client, name) => { const all = (await client.calendars()).filter(c => means('written', c.role, true)), want = line(name).toLowerCase(), c = want ? all.find(x => x.id.toLowerCase() === want || x.name.toLowerCase() === want) : all[0]; if (!c) throw new PmsError(want ? Sx('SayThereIsNoCalendarOfThatNameToWriteIn', "There is no calendar of that name to write in") : Sx('SayThisAccountHasNoCalendarToWriteIn', "This account has no calendar to write in"), { kind: 'missing' }); return c; };
  const lines = (g, cal) => [[Sx('SayCalendar', "Calendar"), cal], [Sx('SayStarts', "Starts"), g.start], [Sx('SayEnds', "Ends"), g.end], [Sx('SayPlace', "Place"), g.place], [Sx('SayGuests', "{Guests}"), g.guests === undefined ? '' : people(g.guests).join(', ')]].filter(x => x[1]).map(x => x[0] + ': ' + x[1]).concat(g.words ? ['', ...String(g.words).split('\n')] : []);
  const given$ = g => Object.fromEntries(['title', 'start', 'end', 'place', 'words', 'guests'].filter(k => g[k] !== undefined && g[k] !== null && g[k] !== '').map(k => [k, Array.isArray(g[k]) ? g[k].join(', ') : String(g[k])]));
  const acts = require('../skills').actions([      // each is told by a skill of its own (`is`, the hashtag it was born with): what it does, and what each thing it is given means
    { key: 'list_events', is: 'SeeTheEventsOfSomeDays', kind: 'PMSEvents', takes: ['from', 'to', 'words?'], run: async (client, g) => { const from = line(g.from).slice(0, 10), to = line(g.to).slice(0, 10) || from; if (!isDay(from) || !isDay(to) || to < from) throw new PmsError(Sx('SaySayFromWhichDayToWhich202612242g2r', "Say from which day to which: 2026-12-24"), { kind: 'asked' });
      const out = []; for (const cal of (await client.calendars()).filter(c => c.shown)) for await (const rows of client.events(cal, { timeMin: from + 'T00:00:00Z', timeMax: shift(to, 1) + 'T12:00:00Z', q: line(g.words).slice(0, 200) })) for (const x of rows) if (!past(x.ev) && at(x.ev.start).slice(0, 10) <= to && out.length < 100) out.push({ ...told(x), calendar: cal.name });
      return { found: out.length, events: out.sort((a, b) => String(a.starts).localeCompare(String(b.starts))) }; } },
    { key: 'add_event', is: 'AddAnEventOnceApproved', kind: 'PMSEvents', changes: true, takes: ['title', 'start', 'end?', 'place?', 'words?', 'guests?', 'calendar?'],
      plan: async (client, g) => { const cal = await calendarFor(client, g.calendar), w = given$(g), body = bodyOf({ title: '', ...w }, await client.zone()); return { on: cal.name, with: { cal: cal.id, body }, says: Sx('SayAddTo0tp6', "Add “{}” to {}, {}", body.summary, cal.name, w.start), shows: [{ path: body.summary, what: 'new', lines: lines(w, cal.name) }] }; },
      run: async (client, w) => { const x = await client.add(w.cal, w.body); return { said: Sx('SayItIsInGoogleCalendar8jyb', "It is in {Google Calendar}: {}", (x.ev && x.ev.htmlLink) || '') }; } },
    { key: 'change_event', is: 'ChangeAnEventOnceApproved', kind: 'PMSEvents', changes: true, takes: ['event', 'title?', 'start?', 'end?', 'place?', 'words?', 'guests?'],
      plan: async (client, g) => { const had = await client.event(String(g.event || '').trim()), w = given$(g), body = bodyOf(w, await client.zone(), had.ev); if (!Object.keys(body).length) throw new PmsError(Sx('SaySayWhatChanges', "Say what changes"), { kind: 'asked' }); const t = told(had);
        return { on: t.title, with: { id: t.id, body }, says: Sx('SayChangeOfInGoogleCalendar91ws', "Change “{}” of {} in {Google Calendar}", t.title, t.starts), shows: [{ path: t.title, what: 'change', lines: [...(w.title ? [Sx('SayTitle', "Title") + ': ' + w.title] : []), ...lines(w)] }] }; },
      run: async (client, w) => { await client.change(w.id, w.body); return { said: Sx('SayItIsChangedInGoogleCalendar2mt3', "It is changed in {Google Calendar}") }; } },
    { key: 'remove_event', is: 'RemoveAnEventOnceApproved', kind: 'PMSEvents', changes: true, takes: ['event'],
      plan: async (client, g) => { const t = told(await client.event(String(g.event || '').trim())); return { on: t.title, with: { id: t.id }, says: Sx('SayRemoveOfFromGoogleCalendar0wf3', "Remove “{}” of {} from {Google Calendar}", t.title, t.starts), shows: [{ path: t.title, what: 'delete', lines: lines({ start: t.starts, end: t.ends, place: t.place }) }] }; },
      run: async (client, w) => { await client.remove(w.id); return { said: Sx('SayItIsRemovedFromGoogleCalendar5ayj', "It is removed from {Google Calendar}") }; } }]);
  const holds = async client => (await client.calendars()).filter(c => c.shown).map(c => c.primary ? Sx('SayTheirOwnCalendarWhoseClockIs2yed', "their own {calendar} “{}”, whose clock is {}", c.name, c.zone) : Sx('SayTheCalendar3yrn', "the {calendar} “{}”", c.name));

  return { born: 'GoogleCalendar', who: Sx('SayGoogleCalendar4zq0', "{Google} {Calendar}"), asks, looksRight, issue, signin, back: [30, 90, 365], ahead: true, open, account, kinds, one, there, poll, pace: { PMSCalendars: 60, PMSEvents: 360 }, sends: { PMSEvents: true }, acts, holds,
    get steps() { return [Sx('SayInGoogleCloudMakeAProjectAndSwitchTheGoogleC7k6p', "In {Google} Cloud make a project, and switch the {Google} Calendar API on. Where the calendar is on your company's own {domain}, set the audience to Internal, else publish it."), Sx('SayMakeAnOAuthClientOfTheTypeWebApplicationWith7he4', "Make an OAuth client of the type Web application with the return address below, and copy its client ID and client secret. One you made for {Gmail} serves here too.")]; },
    get where() { return Sx('SayInGoogleCloudMakeAProjectSwitchTheGoogleCale9o9n', "In {Google} Cloud: make a project, switch the {Google} Calendar API on, and make an OAuth client of the type Web application with the return address shown below. If your calendar is on your company's own {domain}, set the audience to Internal. Otherwise set it to External and publish it, or {Google} ends the sign-in after seven days. Copy its client ID and client secret here. You then sign in at {Google}. An application you made for {Gmail} serves here too."); } };
};
