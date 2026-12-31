// Tests for apps/5711512.js (Google Calendar): which calendars and events are read and how one is shaped, what a look finds changed, and
// what is sent to Google when an event is added or changed from here. Run: node apps/5711512.test.js. What Mench is: https://mench.com/about
// (Connecting an account, its events on Mench and the Calendar page are checked against a database and a stand-in for Google.)
'use strict';
const assert = require('assert'); require('../skills').stub();
const calendarOf = require('./5711512'), { PmsError } = require('./43017');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
const NOW = Date.parse('2026-12-22T20:00:00Z'), say = a => (a && a.text) || String(a);
const at = (d, t) => ({ dateTime: d + 'T' + t + ':00-08:00', timeZone: 'America/Vancouver' });

// A Google with these calendars and events. Every request is kept in `asked`
function google(cals, events) {
  const asked = [], g = { asked, cals, events };
  g.fetch = async (url, opt = {}) => {
    const u = new URL(url), path = decodeURIComponent(u.pathname), qs = Object.fromEntries(u.searchParams), body = opt.body ? JSON.parse(opt.body) : undefined; asked.push({ do: opt.method || 'GET', path, qs, body });
    const ok = (x, status = 200) => ({ ok: status < 300, status, text: async () => x === undefined ? '' : JSON.stringify(x), json: async () => x, headers: new Map() });
    if (path === '/users/me/calendarList') return ok({ items: g.cals });
    const m = /^\/calendars\/(.+?)\/events(?:\/([^/]+))?(\/instances)?$/.exec(path); let rows = g.events[m[1]] || [];
    if (m[2] && !m[3]) { const e = rows.find(x => x.id === m[2]); if (!e) return ok({ error: {} }, 404); return ok(opt.method === 'PATCH' ? { ...e, ...body } : e); }
    if (opt.method === 'POST') return ok({ id: 'new', status: 'confirmed', ...body });
    if (m[3]) { rows = rows.filter(e => e.recurringEventId === m[2]); if (!rows.length) return ok({ error: {} }, 404); }
    if (qs.updatedMin) rows = rows.filter(e => !e.updated || Date.parse(e.updated) >= Date.parse(qs.updatedMin)); else if (qs.showDeleted !== 'true') rows = rows.filter(e => e.status !== 'cancelled');
    const from = Number(qs.pageToken) || 0; return ok({ items: rows.slice(from, from + 2), ...(from + 2 < rows.length ? { nextPageToken: String(from + 2) } : {}) });
  };
  g.app = calendarOf({ fetch: g.fetch, base: 'https://g.test', gap: 0, now: () => NOW }); g.client = g.app.open({ lane: 'a', token: 'T' }); return g;
}
const CALS = [{ id: 'space@group.calendar.google.com', summary: 'Space', timeZone: 'UTC', accessRole: 'writer', selected: true }, { id: 'me@x.co', summary: 'Me', timeZone: 'America/Vancouver', accessRole: 'owner', primary: true },
  { id: 'en.canadian#holiday@group.v.calendar.google.com', summary: 'Holidays', accessRole: 'reader', selected: true }, { id: 'boss@x.co', summary: 'Boss', accessRole: 'reader' }];
const all = async pages => { const out = []; for await (const p of pages) out.push(...p); return out; }, kind = (g, born) => g.app.kinds.find(k => k.born === born);

(async () => {
  await test('the calendars read are the ticked ones, their own first and holidays left out; the clock is that of their own', async () => {
    const g = google(CALS, {}); assert.deepStrictEqual((await all(kind(g, 'PMSCalendars').pull(g.client))).map(c => c.id), ['me@x.co', 'space@group.calendar.google.com']); assert.strictEqual(await g.client.zone(), 'America/Vancouver');
    assert.deepStrictEqual(await g.app.account(g.client).then(a => [a.id, a.raw.calendars]), ['me@x.co', 4]); assert.strictEqual(g.asked.filter(a => /calendarList/.test(a.path)).length, 1);
  });
  await test('an event: when it is by the clock Google answers in, whole days to the last of them, its words as text with what its links lead to', async () => {
    const g = google(CALS, { 'me@x.co': [
      { id: 'a', summary: ' Dinner ', description: 'See <a href="https://x.co/menu">the menu</a><br>and <b>bring</b> wine &amp; bread', start: at('2026-12-24', '18:00'), end: at('2026-12-24', '20:30'), location: 'Home', attendees: [{ email: 'me@x.co', self: true, responseStatus: 'accepted' }, { email: 'ann@x.co', displayName: 'Ann' }], organizer: { email: 'ann@x.co', displayName: 'Ann' } },
      { id: 'b', summary: 'Trip', start: { date: '2026-12-26' }, end: { date: '2026-12-31' } }, { id: 'c', start: at('2026-12-25', '09:00'), end: at('2026-12-25', '10:00') },
      { id: 'd', summary: 'Declined', start: at('2026-12-25', '09:00'), end: at('2026-12-25', '10:00'), attendees: [{ email: 'me@x.co', self: true, responseStatus: 'declined' }] }, { id: 'e', eventType: 'workingLocation', start: { date: '2026-12-26' }, end: { date: '2026-12-27' } },
      { id: 'f_20270601T160000Z', recurringEventId: 'f', summary: 'Far', start: at('2027-06-01', '09:00'), end: at('2027-06-01', '10:00') }, { id: 'g', summary: 'Next autumn', start: at('2027-09-01', '09:00'), end: at('2027-09-01', '10:00') }] });
    const recs = (await all(kind(g, 'PMSEvents').pull(g.client, {}))).map(x => kind(g, 'PMSEvents').shape(x)); assert.deepStrictEqual(recs.map(r => r.title), ['Dinner', 'Trip', 'Busy', 'Next autumn']);
    const [a, b] = recs; assert.strictEqual(a.text, 'See the menu (https://x.co/menu)\nand bring wine & bread'); assert.deepStrictEqual([a.id, a.fields.EventStarts, a.fields.EventEnds, a.fields.EventPlace, a.fields.EventGuests, a.fields.EventOrganizer, a.fields.EventAnswer], ['me@x.co|a', '2026-12-24 18:00', '2026-12-24 20:30', 'Home', 'me@x.co, Ann <ann@x.co>', 'Ann <ann@x.co>', 'accepted']);
    assert.deepStrictEqual([b.fields.EventStarts, b.fields.EventEnds, b.links], ['2026-12-26', '2026-12-30', { PMSCalendars: ['me@x.co'] }]);
    const listed = g.asked.find(x => /\/events$/.test(x.path)); assert.deepStrictEqual([listed.qs.singleEvents, listed.qs.timeZone, listed.qs.timeMin.slice(0, 10), listed.qs.timeMax.slice(0, 10)], ['true', 'America/Vancouver', '2026-11-22', '2027-12-22']);
  });
  await test('a look: what changed, what was removed, and the days a repeating one no longer has, never one outside what was asked', async () => {
    const g = google(CALS, { 'me@x.co': [{ id: 'one', summary: 'One', updated: '2026-12-22T19:59:00Z', start: at('2026-12-24', '18:00'), end: at('2026-12-24', '19:00') }, { id: 'old', summary: 'Not changed', updated: '2026-12-01T00:00:00Z', start: at('2026-12-24', '18:00'), end: at('2026-12-24', '19:00') },
      { id: 'cut', status: 'cancelled', updated: '2026-12-22T19:59:00Z' }, ...['20261229T190000Z', '20270105T190000Z'].map((d, i) => ({ id: 'week_' + d, recurringEventId: 'week', summary: 'Weekly', updated: '2026-12-22T19:59:00Z', start: at(i ? '2027-01-05' : '2026-12-29', '11:00'), end: at(i ? '2027-01-05' : '2026-12-29', '12:00') }))] });
    const got = await g.app.poll.changed(g.client, NOW / 1000 - 600); assert.deepStrictEqual(got.map(x => [x.id.slice(8), x.gone]), [['one', false], ['cut', true], ['week_20261229T190000Z', false], ['week_20270105T190000Z', false]]);
    const held = ['one', 'one_20261224T020000Z', 'old', 'week', 'week_20261229T170000Z', 'week_20261229T190000Z', 'week_20261001T170000Z', 'weekly_20261229T170000Z'].map(x => 'me@x.co|' + x).concat('space@group.calendar.google.com|week_20261229T170000Z');
    assert.deepStrictEqual(got.lost(held), ['me@x.co|one_20261224T020000Z', 'me@x.co|week', 'me@x.co|week_20261229T170000Z']);
    // what the look read is not asked for again, once; and never by another account
    const n = g.asked.length; assert.strictEqual((await g.app.one.PMSEvents(g.client, {}, 'me@x.co|one')).ev.summary, 'One'); assert.strictEqual(g.asked.length, n); await g.app.one.PMSEvents(g.client, {}, 'me@x.co|one'); assert.strictEqual(g.asked.length, n + 1);
    await g.app.poll.changed(g.client, NOW / 1000 - 600); const m = g.asked.length; await g.app.one.PMSEvents(g.app.open({ lane: 'b', token: 'T' }), {}, 'me@x.co|one'); assert(g.asked.length > m, 'another account asks for itself');
  });
  await test('a calendar unticked or ticked has everything read again; it is said to be gone, and its events are not asked about', async () => {
    let t = NOW; const g = google(CALS.map(c => ({ ...c })), {}), app = calendarOf({ fetch: g.fetch, base: 'https://g.test', gap: 0, now: () => t }), c = app.open({ lane: 'a', token: 'T' });
    assert.strictEqual((await app.poll.changed(c, 1)).again, undefined); t += 60000; assert.strictEqual((await app.poll.changed(c, 1)).again, undefined); g.cals[0].selected = false; t += 60000; assert.deepStrictEqual((await app.poll.changed(c, 1)).again, ['PMSCalendars', 'PMSEvents']);
    assert.deepStrictEqual([await app.there.PMSCalendars(c, 'me@x.co'), await app.there.PMSCalendars(c, 'space@group.calendar.google.com')], [true, false]); assert.strictEqual(await app.there.PMSEvents(c, 'space@group.calendar.google.com|x'), undefined); assert.strictEqual(await app.there.PMSEvents(c, 'me@x.co|x'), false);
  });
  await test('what is sent: hours by the calendar\'s clock, whole days to the day after, an hour where no end is said, and only what is given', () => {
    const { client } = google(CALS, {}), Z = 'America/Vancouver', no = (g, had) => { try { client.bodyOf(g, Z, had); return ''; } catch (e) { assert(e instanceof PmsError && e.kind === 'asked'); return say(e.message); } };
    assert.deepStrictEqual(client.bodyOf({ title: 'A', start: '2026-12-24 15:30' }, Z), { summary: 'A', start: { dateTime: '2026-12-24T15:30:00', timeZone: Z }, end: { dateTime: '2026-12-24T16:30:00', timeZone: Z } });
    assert.deepStrictEqual(client.bodyOf({ title: 'A', start: '2026-12-24', end: '2026-12-26' }, Z), { summary: 'A', start: { date: '2026-12-24' }, end: { date: '2026-12-27' } });
    assert.deepStrictEqual(client.bodyOf({ start: '2026-12-24' }, Z, {}), { start: { date: '2026-12-24', dateTime: null }, end: { date: '2026-12-25', dateTime: null } }); assert.deepStrictEqual(client.bodyOf({ place: '' }, Z, {}), { location: '' });
    const had = { attendees: [{ email: 'me@x.co', self: true, responseStatus: 'accepted' }, { email: 'Ann@x.co', responseStatus: 'accepted' }, { email: 'bob@x.co' }] }, sent = client.bodyOf({ guests: 'Ann <ann@x.co>, carl@x.co' }, Z, had).attendees;
    assert.deepStrictEqual(sent.map(a => [a.email.toLowerCase(), a.responseStatus]), [['ann@x.co', 'accepted'], ['carl@x.co', undefined], ['me@x.co', 'accepted']]);      // who answered keeps the answer, and the member stays on it
    for (const [g, why] of [[{ title: '', start: '2026-12-24' }, /title/], [{ title: 'A' }, /when it starts/i], [{ title: 'A', start: 'tomorrow' }, /when it is/], [{ title: 'A', start: '2026-12-24', end: '2026-12-24 10:00' }, /same way/], [{ title: 'A', start: '2026-12-24', end: '2026-12-23' }, /ends before/]]) assert(why.test(no(g)), JSON.stringify(g) + ': ' + no(g));
  });
  await test('an AI app finds events at once, and what it proposes is only carried out by its member\'s yes; Google emails nobody', async () => {
    const g = google(CALS, { 'me@x.co': [{ id: 'a', summary: 'Dinner', start: at('2026-12-24', '18:00'), end: at('2026-12-24', '20:30') }] }), act = k => g.app.acts.find(a => a.key === k);
    const found = await act('list_events').run(g.client, { from: '2026-12-24', to: '2026-12-25' }); assert.deepStrictEqual(found.events.map(e => [e.id, e.title, e.starts, e.calendar]), [['me@x.co|a', 'Dinner', '2026-12-24 18:00', 'Me']]);
    const plan = await act('add_event').plan(g.client, { title: 'Lunch', start: '2026-12-25 12:00', guests: 'ann@x.co', calendar: 'space' }); assert.strictEqual(g.asked.filter(a => a.do !== 'GET').length, 0); assert.strictEqual(plan.with.cal, 'space@group.calendar.google.com');
    await act('add_event').run(g.client, plan.with); const p2 = await act('change_event').plan(g.client, { event: 'me@x.co|a', place: 'Out' }); await act('change_event').run(g.client, p2.with); const p3 = await act('remove_event').plan(g.client, { event: 'me@x.co|a' }); await act('remove_event').run(g.client, p3.with);
    const sent = g.asked.filter(a => a.do !== 'GET'); assert.deepStrictEqual(sent.map(a => [a.do, a.qs.sendUpdates]), [['POST', 'none'], ['PATCH', 'none'], ['DELETE', 'none']]); assert.deepStrictEqual(sent[1].body, { location: 'Out' });
    assert(g.app.acts.filter(a => a.plan).length === 3 && g.app.acts.every(a => require('../tools/standin').about(a).includes('pmsevents'))); await assert.rejects(act('add_event').plan(g.client, { title: 'x', start: '2026-12-25', calendar: 'Boss' }), PmsError);
  });
  console.log(passed + ' Google Calendar checks passed');
})();
