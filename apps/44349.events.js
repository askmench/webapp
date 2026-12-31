// App 44349 on mench.com: Calendar (@calendar). The events of the calendars a member connected (apps/5711512.js, Google Calendar), shown
// beside every other date that bears on them, and added, changed and removed from here. What Mench is: https://mench.com/about
//
//   shown     the events of every calendar connection the member may read: their own, and the ones shared with a space they open. An
//             event stands on each of its days. One its calendar no longer holds is left out, and so are all of a calendar that is
//             no longer ticked at Google
//   changed   by whoever made the connection, signed in on the site, while Events is at Read and write in Connectors. What they save goes
//             to Google first and is read back from there, so Mench never shows an event Google does not hold. Only what they
//             changed is sent. Google emails the guests only where they ask for it
'use strict';
const mench = require('../interactions');
const Sx = require('../say');
const often = require('../often');
const { PmsError } = require('./43017');
const N = Number, KIND = 'PMSEvents', FIELDS = { starts: 'PMSEventStarts', ends: 'PMSEventEnds', place: 'PMSEventPlace', guests: 'PMSEventGuests', organizer: 'PMSEventOrganizer', answer: 'PMSEventAnswer', video: 'PMSEventVideo', link: 'PMSWebAddress', id: 'PMSEventID', gone: 'PMSDeletedAt', calendar: 'PMSCalendars', title: 'PMSTitle' };
const day = v => (/^\d{4}-\d{2}-\d{2}/.exec(String(v || '')) || [''])[0], next = d => new Date(Date.parse(d + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
const plain = t => String(t || '').replace(/[\u200b\u2060]/g, ''), same = (a, b) => String(a ?? '').replace(/\s+/g, ' ').trim() === String(b ?? '').replace(/\s+/g, ' ').trim();
const emails = v => (String(v || '').match(/[^\s<>"',;]+@[^\s<>"',;]+/g) || []).map(s => s.toLowerCase()).sort().join();

const HOUR = require('../numbers')({ events: 'CalendarChangesAnHour' });
module.exports = ({ q, pms, born, GRANTED, Say, log = () => {}, now = Date.now }) => {
  const at = async () => { const i = await born.idsOf(q, Object.values(FIELDS)); return Object.fromEntries(Object.entries(FIELDS).map(([k, h]) => [k, N(i[h.toLowerCase()]) || 0])); };
  // The calendar connections this member may read, and the entity that stands for each of their calendars that is ticked at Google: { t, conns, cals: Map(entity → { title, conn }), makers }
  const conns = async me => me ? (await pms.readable(me).catch(() => [])).filter(c => c.app && c.app.born === 'GoogleCalendar') : [];
  async function held(me) {
    const list = await conns(me), t = list.length ? await at() : {}, by = new Map(list.flatMap(c => [c.id, ...(c.kin || [])].map(id => [N(id), c]))), out = { t, conns: list, cals: new Map(), makers: [...by.keys()] };
    if (t.starts && t.calendar) for (const r of await mench.links(q, { entity_in: t.calendar, entity_creator: out.makers, num: mench.SOME, if: 'NOT EXISTS (SELECT 1 FROM mench.active_links g WHERE g.entity_out = l.entity_out AND g.entity_in = :gone)', given: { gone: t.gone, title: t.title } }, 'l.entity_out AS id, l.entity_creator AS creator, (SELECT x.value FROM mench.active_links x WHERE x.entity_out = l.entity_out AND x.entity_in = :title ORDER BY x.id DESC LIMIT 1) AS title')) out.cals.set(N(r.id), { title: plain(r.title), conn: by.get(N(r.creator)) });
    return out;
  }
  const EVENTS = (h, me) => `FROM mench.active_links s JOIN mench.active_intents p ON p.id = s.intent_in JOIN mench.active_links o ON o.intent_in = p.id AND o.entity_in = ANY('{${[...h.cals.keys()].join(',')}}'::bigint[]) AND o.entity_out IS NULL AND o.intent_out IS NULL
    LEFT JOIN mench.active_links e ON e.intent_in = p.id AND e.entity_in = ${h.t.ends} AND e.entity_out IS NULL AND e.intent_out IS NULL
    WHERE s.entity_in = ${h.t.starts} AND s.entity_out IS NULL AND s.intent_out IS NULL AND p.entity_creator = ANY('{${h.makers.join(',')}}'::bigint[]) AND ${GRANTED('p', '$1', me.id)} AND NOT EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = p.id AND g.entity_in = ${h.t.gone} AND g.entity_out IS NULL AND g.intent_out IS NULL)`;
  const LAST = `left(coalesce(e.value, s.value), 10)`;
  async function counts(me, today) {
    const h = await held(me); if (!h.cals.size) return { all: 0, upcoming: 0, past: 0 };
    const [c] = await q(`SELECT count(*)::int AS all, count(*) FILTER (WHERE ${LAST} >= $2)::int AS upcoming ${EVENTS(h, me)}`, [me.id, today]); return { all: c.all, upcoming: c.upcoming, past: c.all - c.upcoming };
  }
  // The events of these days, an item for each of their days: { date, time (on its first), until, event: true, field: its calendar, intent }; and whether the member has a calendar of their own to add to
  async function range(me, from, to, today) {
    const h = await held(me), out = { connected: h.conns.length, own: h.conns.some(c => c.own), items: [] }; if (!h.cals.size) return out;
    for (const r of await q(`SELECT p.hashtag, p.body, o.entity_in AS cal, s.value AS starts, coalesce(e.value, s.value) AS ends ${EVENTS(h, me)} AND left(s.value, 10) <= $3 AND ${LAST} >= $2 ORDER BY s.value LIMIT 3000`, [me.id, from, to])) {
      const a = day(r.starts), b = day(r.ends) < a ? a : day(r.ends), time = r.starts.slice(11, 16), end = r.ends.slice(11, 16), c = h.cals.get(N(r.cal));
      const item = { kind: 'date', event: true, over: b < today, field: { handle: c.conn.handle, name: c.title || c.conn.name, cover: '' }, intent: { hashtag: r.hashtag, title: plain(String(r.body || '').split('\n')[0]) } };
      for (let d = a < from ? from : a; d <= b && d <= to; d = next(d)) out.items.push({ ...item, date: d, time: d === a ? time : '', until: d === b && end && end !== time && (a === b || !time) ? end : undefined });
    }
    return out;
  }

  /* ---------- one event, in its window ---------- */
  const may = async (me, c) => !!c && !!c.own && !me.viaKey && (await pms.permOf(c.id, KIND)) === 'write';
  const NOT = () => new Say(Sx('SayOnlyWhoeverConnectedThisCalendarChangesItWhi2c8e', "Only whoever connected this calendar changes it, while its Events are at Read and write in {Connectors}")), GONE = () => new Say(Sx('SayThatEventIsNoLongerInGoogleCalendar0spo', "That event is no longer in {Google Calendar}"));
  async function read(me, tag) {
    const h = await held(me), [p] = h.cals.size ? await q(`SELECT p.id, p.hashtag, p.body, o.entity_in AS cal ${EVENTS(h, me)} AND lower(p.hashtag) = lower($2)`, [me.id, String(tag || '').replace(/^#/, '')]) : []; if (!p) return null;
    const v = new Map((await mench.links(q, { intent_in: p.id, entity_in: Object.values(h.t).filter(Boolean), entity_out: mench.NONE, intent_out: mench.NONE }, 'entity_in, value')).map(r => [N(r.entity_in), plain(r.value)])), of = k => v.get(h.t[k]) || '', c = h.cals.get(N(p.cal)), cut = String(p.body).indexOf('\n\n');
    return { conn: c.conn, id: of('id'), hashtag: p.hashtag, calendar: c.title || c.conn.name, title: plain(String(p.body).split('\n')[0]), start: of('starts'), end: of('ends'), place: of('place'), guests: of('guests'), organizer: of('organizer'), answer: of('answer'), video: of('video'), link: of('link'), words: cut < 0 ? '' : plain(String(p.body).slice(cut + 2)) };
  }
  async function open(me, tag) {
    if (tag) {
      const e = await read(me, tag); if (!e) throw new Say(Sx('SayThatEventIsNotOnACalendarYouCanOpen', "That event is not on a calendar you can open"));
      const { conn, id, ...said } = e, edit = await may(me, conn), zone = edit ? await pms.clientFor(conn.id).then(c => c.zone()).catch(() => '') : '';      // (Google not answering is no reason not to show what Mench holds)
      return { ok: true, ...said, zone, edit, series: /_\d{8}(T\d{6}Z)?$/.test(id) || undefined };
    }
    const to = []; let why = null;                           // a connection that is not signed in, or not answering, is left out, and says why where it is the only one
    for (const c of await conns(me)) if (await may(me, c)) try { const client = await pms.clientFor(c.id), zone = await client.zone(); for (const x of (await client.calendars()).filter(x => ['owner', 'writer'].includes(x.role))) to.push({ connection: c.handle, id: x.id, name: x.name, zone }); } catch (e) { why = e; }
    if (!to.length) throw why || new Say(Sx('SayNoCalendarYouConnectedMayBeWrittenInGiveItsE5ibq', "No calendar you connected may be written in: give its Events Read and write in {Connectors}")); return { ok: true, edit: true, calendars: to };
  }
  const mayChange = often(() => HOUR.events, { now });                      // changes an hour for one member
  const once = id => { if (!mayChange(id)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later")); };
  const gone = c => (c && c.kind === 'missing') || (c && c.ev && c.ev.status === 'cancelled');
  // What is saved goes to Google: a new event whole, of one it holds only what the member changed. Then it is read back from there onto Mench
  async function save(me, body) {
    const g = Object.fromEntries(['title', 'start', 'end', 'place', 'words', 'guests'].filter(k => body[k] !== undefined).map(k => [k, String(body[k])])), tell = body.tell === true; let c, x;
    if (body.event) {
      const e = await read(me, body.event); c = e && e.conn; if (!(await may(me, c))) throw NOT(); once(me.id);
      const client = await pms.clientFor(c.id), had = await client.event(e.id).catch(err => { if (gone(err)) return err; throw err; }); if (gone(had)) { await pms.readSoon(c.id, KIND, e.id, {}, 'asked for on Mench', { gone: true, sure: true, now: true }); throw GONE(); }
      const was = client.shape(had) || { fields: {} }, f = was.fields, before = { title: was.title, place: f.EventPlace, words: was.text }; for (const k of Object.keys(before)) if (same(g[k], before[k])) delete g[k];
      if (emails(g.guests) === emails(f.EventGuests)) delete g.guests; if (same(g.start, f.EventStarts) && same(g.end || g.start, f.EventEnds)) { delete g.start; delete g.end; }
      const sent = client.bodyOf(g, await client.zone(), had.ev); if (!Object.keys(sent).length) return { ok: true, same: true }; x = await client.change(e.id, sent, tell);
    } else {
      const [of, at$] = body.connection ? [body.connection, body.calendar] : String(body.calendar || '').split('|');      // (a form picks both in one: apps/6016312.lists.js)
      c = (await conns(me)).find(k => k.handle.toLowerCase() === String(of || '').toLowerCase()); if (!(await may(me, c))) throw NOT(); once(me.id);
      const client = await pms.clientFor(c.id), cal = (await client.calendars()).find(k => k.id === at$ && ['owner', 'writer'].includes(k.role)); if (!cal) throw new Say(Sx('SayChooseOneOfYourCalendars', "Choose one of your calendars"));
      x = await client.add(cal.id, client.bodyOf(g, await client.zone()), tell);
    }
    log('[calendar] member ' + me.id + (body.event ? ' changed' : ' added') + ' an event through connection ' + c.id); return { ok: true, event: await soon(c, x.cal + '|' + x.ev.id) };
  }
  async function remove(me, body) {
    const e = await read(me, body.event); if (!(await may(me, e && e.conn))) throw NOT(); once(me.id);
    await (await pms.clientFor(e.conn.id)).remove(e.id, body.tell === true).catch(err => { if (!gone(err)) throw err; });
    log('[calendar] member ' + me.id + ' removed an event through connection ' + e.conn.id); await pms.readSoon(e.conn.id, KIND, e.id, {}, 'removed on Mench', { gone: true, sure: true, now: true }); return { ok: true };
  }
  // Read back from Google at once, so the page shows what was saved. Gives the event's hashtag
  async function soon(c, id) {
    await pms.readSoon(c.id, KIND, id, {}, 'made on Mench', { now: true }); const t = await at();
    const [p] = await mench.links(q, { with: { p: 'intent_in' }, entity_in: t.id, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': [c.id, ...(c.kin || [])].map(N), if: `replace(l.value, :x, '') = :id`, given: { x: '\u2060', id } }, 'p.hashtag', 'p.id DESC', 1); return p ? p.hashtag : '';
  }
  // what Google would not do is told in its own words, like what this site would not
  const told = work => async (...a) => { try { return await work(...a); } catch (e) { throw e instanceof PmsError ? new Say(e.message) : e; } };
  return { counts, range, has: async me => (await conns(me)).length > 0, open: told(open), save: told(save), remove: told(remove) };
};
