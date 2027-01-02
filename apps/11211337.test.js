// Guest Care (apps/11211337.js): who needs somebody now, whom to call, whose review is missing, what calls change, and the report of a month; what is written of it on a scratch PostgreSQL database named in MENCH_TEST_PG.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), born = require('../born'), spaces = require('../spaces'), named = require('../named'), zones = require('../zones'), standing = require('./3900264.bookings'), make = require('./11211337'), { pressing, callDue, reasonsOf, reviewLeft, compare, monthAt, unasked } = make, N = Number, IN = ID.INCLUDE, DAY = 864e5;
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } };
const KINDS = [{ key: 'before', n: 1 }, { key: 'first', n: 1 }, { key: 'long', n: 7 }, { key: 'after', n: 1 }], at = (day, hour = 12) => Date.parse(day + 'T' + String(hour).padStart(2, '0') + ':00:00Z');
const stay = (o = {}) => ({ day: '2026-12-31', in: '2026-12-29', out: '2027-01-04', nights: 6, notes: [], ch: 'Airbnb', rated: null, ...o }), note = (kind, outcome, day = '2026-12-31') => ({ kind, outcome, day, at: at(day) }), due = o => callDue(stay(o), KINDS, 14);

async function rules() {
  await test('a guest is called the day before they come, after their first night and after they left, and one day later where nobody did', () => {
    assert.deepStrictEqual([['2027-01-02', '2027-01-05'], ['2027-01-01', '2027-01-05'], ['2026-12-31', '2027-01-05'], ['2026-12-30', '2027-01-05'], ['2026-12-29', '2027-01-05'], ['2026-12-28', '2027-01-05'], ['2026-12-27', '2026-12-31'], ['2026-12-27', '2026-12-30'], ['2026-12-27', '2026-12-29'], ['2026-12-24', '2026-12-28']].map(([a, z]) => due({ in: a, out: z })), ['', 'before', 'before', 'first', 'first', '', '', 'after', 'after', '']);
    assert.strictEqual(due({ in: '2026-12-30', out: '2026-12-31', nights: 1 }), '', 'nobody is asked how the first night was on the day they leave');
  });
  await test('a call is done once they were reached or have a message; where nobody answered it stays', () => {
    const came = { in: '2026-12-30' }; assert.deepStrictEqual([note('first', 'none'), note('first', 'reached'), note('first', 'message'), note('before', 'reached')].map(x => due({ ...came, notes: [x] })), ['first', '', '', 'first']);
  });
  await test('a long stay is asked after every so many days, counted from when somebody last spoke to them', () => {
    const long = { in: '2026-12-10', out: '2027-01-20', nights: 41 }; assert.deepStrictEqual([due(long), due({ ...long, notes: [note('long', 'reached', '2026-12-25')] }), due({ ...long, notes: [note('long', 'reached', '2026-12-24')] }), due({ ...long, notes: [note('care', '', '2026-12-28')] }), due({ ...long, notes: [note('long', 'none')] }), due({ ...long, nights: 13 })], ['long', '', 'long', '', 'long', '']);
    assert.strictEqual(unasked(stay({ ...long, notes: [note('review', '', '2026-12-30'), note('first', 'reached', '2026-12-12')] })), 19, 'a message that asks for a review asks nobody how it is');
  });
  await test('a list Mench takes a call out of, or gives other days, is followed', () => { assert.deepStrictEqual([callDue(stay({ in: '2026-12-30' }), KINDS.filter(k => k.key !== 'first'), 14), callDue(stay({ in: '2027-01-03', out: '2027-01-09' }), [{ key: 'before', n: 3 }], 14)], ['', 'before']); });
  await test('who needs somebody first: what stands first among the reasons on Mench weighs more than all that follow it together', () => {
    const say = (...keys) => keys.map(key => ({ key })), order = ['told', 'waits', 'fix', 'long'], first = (a, b, by = order) => pressing(a, by) > pressing(b, by);
    assert.ok(first(say('waits'), say('fix', 'long', 'long')) && first(say('told'), say('waits', 'fix', 'long')) && first(say('fix', 'long'), say('fix'))); assert.ok(first(say('fix'), say('told', 'waits', 'long'), ['fix', 'told', 'waits', 'long']), 'put in another order there, it holds here'); assert.strictEqual(pressing([], order), 0);
  });
  await test('what was wrong is settled by a note that is newer than it, and that they wait for an answer by none', () => {
    const how = { long: 14, every: 7 }, told = [{ at: at('2026-12-31', 9), says: 'No hot water', want: 'Hot water' }], broken = [{ at: at('2026-12-30'), says: 'The tap drips', tag: 'F' }], keys = (s, x) => reasonsOf(stay(s), x, how).map(r => r.key);
    assert.deepStrictEqual(keys({}, { told, waits: at('2026-12-31', 9), broken }), ['told', 'waits', 'fix']); assert.deepStrictEqual(keys({ notes: [note('care', '', '2026-12-31')] }, { told, waits: at('2026-12-31', 9), broken }), ['waits']);
    assert.deepStrictEqual(keys({ notes: [note('first', 'reached', '2026-12-30')] }, { told, broken: [{ ...broken[0], at: at('2026-12-31', 8) }] }), ['told', 'fix'], 'an older one settles nothing'); assert.deepStrictEqual(keys({ out: '2026-12-30' }, { told, broken }), ['told'], 'what is broken is of whoever lives there');
    assert.deepStrictEqual([keys({ in: '2026-12-10', out: '2027-01-20', nights: 41 }, {}), keys({}, {})], [['long'], []]);
  });
  await test('a review is missing while its channel still takes one, from the day after they left', () => {
    standing.put({}); const lasts = new Map([[standing.siteOf('Airbnb'), 14], [standing.siteOf('Booking.com'), 90]]), left = (out, o = {}) => reviewLeft(stay({ out, ...o }), lasts, 30);
    assert.deepStrictEqual([left('2026-12-31'), left('2026-12-30'), left('2026-12-17'), left('2026-12-16'), left('2026-12-16', { ch: 'Booking.com' }), left('2026-11-30', { ch: 'Booking.com' }), left('2026-12-30', { ch: 'Manual' }), left('2026-12-30', { rated: { of: 10 } })], [null, 13, 0, null, 75, null, null, null]);
  });
  await test('what calls change is said once enough of both left a review', () => {
    const of = (n, rating, notes) => Array.from({ length: n }, () => stay({ rated: { of: rating }, notes })), r = compare([...of(2, 10, [note('first', 'reached')]), ...of(1, 9, [note('before', 'message')]), ...of(3, 8, []), ...of(1, 6, [note('first', 'none')]), stay()], 3);
    assert.deepStrictEqual(r, { called: { n: 3, rating: 9.67 }, others: { n: 4, rating: 7.5 }, enough: 3, tells: true }); assert.strictEqual(compare(of(5, 9, []), 3).tells, undefined);
  });
  await test('a month is the last whole one where none is named, and ends today where it is not over', () => {
    assert.deepStrictEqual(monthAt('', '2027-01-03'), { month: '2026-12', from: '2026-12-01', to: '2026-12-31', before: '2026-11', after: '2027-01', open: undefined }); assert.deepStrictEqual(monthAt('2027-01', '2027-01-03'), { month: '2027-01', from: '2027-01-01', to: '2027-01-03', before: '2026-12', after: '', open: true });
    assert.deepStrictEqual([monthAt('2027-02', '2027-01-03').month, monthAt('2026-13', '2027-01-03').month, monthAt('2024-02', '2027-01-03').to], ['2026-12', '2026-12', '2024-02-29']);
  });
}

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, U = {}; class Say extends Error {} class Refuse extends Error {}
  const add = async (by, type, c = {}) => N((await q(`SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_num => $6, p_value => $7, p_id => $8) AS id`, [by, type, c.ui || null, c.uo || null, c.pi || null, c.num ?? null, c.v ?? null, c.id || null]))[0].id);
  const entity = async (h, { name = h, by = 'Shervin', id } = {}) => (U[h] = await add(U[by] || ID.ENTITY, ID.ENTITY, { v: '@' + h + '\n\n' + name, id })), under = async (p, c, { by = 'Shervin', num, v } = {}) => add(U[by], IN, { ui: U[p], uo: U[c], num, v }), mention = (by, pi, h, v) => add(U[by], ID.MENTION, { pi, ui: U[h], v });
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    for (const h of ['Shervin', 'Ana', 'Zed', 'Superhost']) await entity(h); for (const [h, id] of [['Mention', ID.MENTION], ['Only', ID.INCLUDES_ANY]]) { if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await entity(h, { id }); } for (const id of [ID.MENTION, ID.INCLUDES_ANY]) if (!(await q('SELECT 1 FROM mench.active_links WHERE entity_out = $1 AND entity_in = $2', [id, ID.MENTIONS])).length) await add(ID.ENTITY, IN, { ui: ID.MENTIONS, uo: id });
    for (const [h, id] of [['Airbnb', ID.AIRBNB]]) await entity(h, { id }); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['GuestCare', 'NeedsCare', 'DaysToLeaveAReview', 'GuestReport', 'GuestCareTaken', 'GuestReviewAsked', 'GuestCareNotes', 'GuestCallKinds', 'GuestCallBefore', 'GuestCallFirstNight', 'GuestCallLongStay', 'GuestCallAfter', 'GuestCallReached', 'GuestCallLeftMessage', 'GuestCallNoAnswer', 'Loft5', 'Stay1', 'Stay2', 'Stay3']) await entity(h);
    for (const [h, v] of [['GuestCallBefore', '1'], ['GuestCallFirstNight', '1'], ['GuestCallLongStay', '7'], ['GuestCallAfter', '1']]) await under('GuestCallKinds', h, { v }); await under('DaysToLeaveAReview', 'Airbnb', { v: '14' }); const names = await q(`SELECT id, handle, name FROM mench.active_entities`);
    await named.look(q); spaces.stub(); const zone = (await zones.now(q)).site, now = zones.dayIn(zone), day = k => new Date(Date.parse(now + 'T12:00:00Z') + k * DAY).toISOString().slice(0, 10), texts = [], sent = [], said = [], fixes = [], who = h => ({ id: U[h], handle: h, name: h }), site = { id: 12274, host: 'test.com' };
    const P = { id: U.Superhost, handle: 'Superhost', name: 'Superhost', runs: true, runners: new Set([U.Shervin]), people: new Set([U.Ana]), listings: [{ id: U.Loft5, h: 'Loft5' }] }, row = (h, o) => ({ h, id: U[h], code: h, guest: 'Guest of ' + h, who: 1, phone: '+1 604 555 0100', day: now, zone, home: U.Loft5, nights: 3, guests: 2, ch: 'Airbnb', cur: 'CAD', listing: { h: 'Loft5', t: 'Loft 5' }, before: 0, arrives: '', owes: 0, rated: null, lacks: [], ...o });
    const mine = [P]; let seen = () => {}; const wrote = { id: 0, hashtag: 'Hot', body: 'x' }, head = await add(U.Ana, ID.INTENT, { v: '#Talk1\nWith a guest' }), want = await add(U.Shervin, ID.INTENT, { v: '#GetHeatBack\nGet heat back' }); await mention('Shervin', want, 'NeedsCare');
    const write = async (s, me, text) => { texts.push([me.handle, text]); const id = await add(me.id, ID.INTENT, { v: '#Note' + texts.length + '\n' + text }); for (const l of text.split('\n')) { const m = /^(;?)@(\w+)(?: (.*))?$/.exec(l); if (m && U[m[2]]) await add(me.id, m[1] ? ID.INCLUDES_ANY : ID.MENTION, { pi: id, ui: U[m[2]], v: m[3] }); } return { id, hashtag: 'Note' + texts.length }; };
    const stays = () => [row('Stay1', { in: day(-1), out: day(3) }), row('Stay2', { in: day(1), out: day(4) }), row('Stay3', { in: day(-6), out: day(-3) })];
    const ix = { rows: [{ kind: 'Conversations', intent: head, tail: head, last: Math.floor(Date.now() / 1000) - 3600, waits: true, bookings: [U.Stay1] }] }, heard = [{ head, want: { tag: 'GetHeatBack', name: 'Get heat back' }, intent: 'Has no heating', time: new Date(Date.now() - 36e5).toISOString() }, { head, want: { tag: 'GetHeatBack', name: 'Get heat back' }, intent: 'Is cold', time: new Date(Date.now() - 7e6).toISOString() }, { head, want: { tag: 'Park', name: 'Park' }, intent: 'Where to park', time: new Date().toISOString() }];
    const month = { ok: true, rolling: { rating: 9.2, of: 12 }, was: { rating: 9, of: 10 }, categories: [], written: { read: 5, of: [{ key: 'noise', name: 'Noise', praised: 1, missed: 4 }, { key: 'clean', name: 'Clean', praised: 6, missed: 0 }] }, lowest: [{ h: 'Loft5', name: 'Loft 5', n: 3, rating: 8 }], worst: [] };
    const app = make({ q, pool, pub: { Say, Refuse }, portfolio: { guestBook: async () => ({ home: id => id, stays: stays() }), ratings: async (me, o) => { seen(o); return month; } }, inbox: { index: async () => ix, read: body => ({ way: 'in', words: body }) }, genie: { lookBack: async () => heard }, fixes: { open: async () => [{ hashtag: 'F1', title: 'Loft 5: The tap drips', time: new Date(Date.now() - 2 * 36e5).toISOString(), about: [U.Loft5] }], closed: async () => [{ hashtag: 'F0', title: 'The lamp', at: now, about: [U.Loft5] }], report: async (s, me, about) => fixes.push(about) }, stays: { minds: async me => ([U.Shervin, U.Ana].includes(me.id) ? mine : []) },
      send: async (s, me, body) => sent.push(body), say: async (s, me, body) => { said.push(body); return write(s, me, body.text + '\n;@' + body.to[0]); }, write, direct: async () => new Set(), at: async () => 'https://test.com/guestcare' }), me = who('Shervin'), page = (o, as = me) => app.page(site, as, o), act = (body, as = me) => app.act(site, as, body), refused = (f, re) => assert.rejects(f, e => e instanceof Say && re.test(e.message));
    assert.ok(names.length && wrote.id === 0);

    await test('who needs somebody: what they wrote that means something is wrong, that they wait, and what is broken where they live; whom to call; and whose review is missing', async () => {
      const r = await page(); assert.deepStrictEqual(r.care.map(x => [x.h, x.why.map(w => w.key), x.thread]), [['Stay1', ['told', 'waits', 'fix'], 'Talk1'], ['Stay2', ['fix'], undefined]]); assert.strictEqual(r.care[0].why[0].says, 'Has no heating'); assert.strictEqual(await app.count(me), 2);
      assert.deepStrictEqual([r.calls.map(x => [x.h, x.call]), r.missing.map(x => [x.h, x.left])], [[['Stay1', 'first'], ['Stay2', 'before']], [['Stay3', 11]]]);
    });
    await test('a note is an intent of whoever wrote it, kept to the space, that names no guest; and it takes the guest off the lists of everybody in it', async () => {
      await act({ do: 'note', stay: 'Stay1', kind: 'first', outcome: 'reached', words: 'All well. Ask @Zed.\n#Later', fix: true }, who('Ana')); const [by, text] = texts[0], lines = text.split('\n'); assert.strictEqual(by, 'Ana'); assert.ok(!/Guest of/.test(text)); assert.deepStrictEqual(lines.slice(-7).filter(l => /^;?@/.test(l)).map(l => l.replace(/ .*/, '')).slice(0, 5), ['@GuestCallFirstNight', '@GuestCallReached', '@Loft5', '@Stay1', '@GuestCare']); assert.ok(lines.includes(';@Superhost')); assert.ok(!lines.some(l => /^#Later|@Zed/.test(l)), 'what was typed names nobody and nothing'); assert.deepStrictEqual(fixes.map(f => f.home), ['Loft5']);
      const r = await page(); assert.deepStrictEqual([r.calls.map(x => x.h), r.care.map(x => [x.h, x.why.map(w => w.key)]), r.today], [['Stay2'], [['Stay1', ['waits']], ['Stay2', ['fix']]], { calls: 1, reached: 1 }]); assert.deepStrictEqual([r.care[0].notes[0].kind, r.care[0].notes[0].outcome, r.care[0].notes[0].by], ['first', 'reached', 'Ana']);
    });
    await test('a note of somebody outside the space counts for nobody', async () => { await write(site, who('Zed'), ['Called', '', '@GuestCallBefore', '@GuestCallReached', '@Loft5', '@Stay2', '@GuestCare', ';@Superhost'].join('\n')); assert.deepStrictEqual((await page()).calls.map(x => x.h), ['Stay2']); });
    await test('nobody answered: the guest stays, and it is said', async () => { await act({ do: 'note', stay: 'Stay2', kind: 'before', outcome: 'none' }); const [x] = (await page()).calls; assert.deepStrictEqual([x.h, x.notes[0].outcome], ['Stay2', 'none']); });
    await test('a reminder goes out as it was written, in the conversation with them, and is noted', async () => {
      await refused(() => act({ do: 'remind', stay: 'Stay3', text: 'Hi' }), /conversation/); ix.rows[0].bookings.push(U.Stay3); await refused(() => act({ do: 'remind', stay: 'Stay3', text: ' ' }), /Write something/); await act({ do: 'remind', stay: 'Stay3', text: 'Hi Ben,\n\nthank you' }); assert.deepStrictEqual(sent, [{ thread: 'Talk1', text: 'Hi Ben,\n\nthank you' }]); assert.deepStrictEqual((await page()).missing[0].notes.map(x => x.kind), ['review']); ix.rows[0].bookings.pop();
    });
    await test('what makes no sense is refused, and so is whoever is not signed in', async () => {
      await refused(() => act({ do: 'note', stay: 'Stay2', kind: 'before' }), /became of the call/); await refused(() => act({ do: 'note', stay: 'Stay2', kind: 'review', outcome: 'reached' }), /what it was for/); await refused(() => act({ do: 'note', stay: 'Nobody', kind: 'before', outcome: 'reached' }), /not one you read/); await refused(() => act({ do: 'note', stay: 'Stay2', kind: 'care', fix: true }), /to be mended/); await refused(() => act({ do: 'burn' }), /not something/);
      await refused(() => act({ do: 'note', stay: 'Stay2', kind: 'before', outcome: 'reached' }, who('Zed')), /looks after this home/); await assert.rejects(page({}, { ...me, viaKey: true }), Refuse);
    });
    await test('a month says what was felt, mended and called, and its report goes to the group of a space once', async () => {
      const m = now.slice(0, 7), r = await page({ view: 'month', month: m }); assert.deepStrictEqual([r.month, r.rating, r.was, r.praised, r.missed, r.fixed.n, r.calls, r.asked.map(x => [x.name, x.n]), r.wrong.map(x => x.name), r.spaces], [m, 9.2, 9, [{ key: 'clean', name: 'Clean', n: 6 }, { key: 'noise', name: 'Noise', n: 1 }], [{ key: 'noise', name: 'Noise', n: 4 }], 1, { n: 2, reached: 1 }, [['Get heat back', 2], ['Park', 1]], ['Get heat back'], [{ handle: 'Superhost', name: 'Superhost', every: false, sent: false }]]);
      await act({ do: 'report', space: 'Superhost', month: m }); const { to, text } = said[0]; assert.deepStrictEqual(to, ['Superhost']); assert.match(text, /9\.2 of 10 on average, in 12 .*0\.2 more/); assert.match(text, /Praised most: Clean \(6\)/); assert.match(text, /- Loft 5: 8 \(3\)/); assert.match(text, new RegExp('https://test\\.com/guestcare\\?view=month&month=' + m)); assert.ok(text.endsWith('@GuestReport ' + m)); assert.strictEqual((await page({ view: 'month', month: m })).spaces[0].sent, true);
    });
    await test('the report of a space counts its own homes alone, whatever else its sender may open', async () => {
      const Q = { ...P, id: U.Zed, handle: 'Elsewhere', name: 'Elsewhere', listings: [{ id: U.Stay3, h: 'Cabin9' }] }, E = { ...P, id: U.Ana, handle: 'Empty', name: 'Empty', listings: [] }, m = now.slice(0, 7), asked = []; mine.push(Q, E); seen = o => asked.push(o.listing); said.length = 0;
      const all = await page({ view: 'month', month: m }), here = await page({ view: 'month', month: m, space: '@superhost' }), there = await page({ view: 'month', month: m, space: 'Elsewhere' }); assert.deepStrictEqual(asked, [undefined, 'Loft5', 'Cabin9']); assert.deepStrictEqual(all.each.map(x => x.handle), ['Superhost', 'Elsewhere'], 'one that looks after no home has nothing to report');
      assert.deepStrictEqual([here, there].map(r => [r.space.handle, r.fixed.n, r.calls.n, r.asked.length]), [['Superhost', 1, 2, 2], ['Elsewhere', 0, 0, 0]]); assert.strictEqual(all.space, undefined); assert.strictEqual(here.fixed.rows[0].about, undefined);
      await act({ do: 'report', space: 'Elsewhere', month: m }); assert.deepStrictEqual([said[0].to, asked.at(-1)], [['Elsewhere'], 'Cabin9']); assert.match(said[0].text, /view=month&month=\d{4}-\d{2}&space=Elsewhere/); assert.ok(!/things? was mended|calls? to/.test(said[0].text)); await refused(() => act({ do: 'report', space: 'Empty', month: m }), /looks after no home/); mine.length = 1; seen = () => {};
    });
    await test('every month by itself: to who asked for it, as they, and never twice', async () => {
      assert.strictEqual(await app.look(site), ''); await act({ do: 'every', space: '@Superhost', on: true }); assert.strictEqual((await page({ view: 'month' })).spaces[0].every, true); said.length = 0; const last = monthAt('', now).month;
      assert.match(await app.look(site), /1/); assert.deepStrictEqual([said.length, said[0].text.endsWith('@GuestReport ' + last)], [1, true]); assert.strictEqual(await app.look(site), '', 'it was sent already'); await act({ do: 'every', space: 'Superhost', on: false }); assert.strictEqual((await page({ view: 'month' })).spaces[0].every, false); P.runs = false; await refused(() => act({ do: 'every', space: 'Superhost', on: true }), /Only whoever runs/); P.runs = true;
    });
  } finally { await pool.end(); }
}

(async () => {
  await rules(); const url = process.env.MENCH_TEST_PG; if (url) await whole(url); else console.log('guest care: MENCH_TEST_PG names no scratch database, so what is written was not tried');
  console.log('guest care: ' + passed + ' tests passed');
})();
