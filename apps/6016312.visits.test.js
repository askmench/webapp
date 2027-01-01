// A form opened by the link of a home (apps/6016312.visits.js): who may fill it in, what a stranger is shown, and as whom it is written. Run: node apps/6016312.visits.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { fits } = require('../tools/standin'), spaces = require('../spaces'), make = require('./6016312.visits'), { forHomesOf, named } = make; let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
class Say extends Error {} const { INCLUDE } = require('../ids'), OPENS = 40, GENIE = 41, COMPANY = 500, CREW = 501, OTHERS = 600, CONN = 10, THEIRS = 11, OWNER = { id: 1, handle: 'Owner' }, ANN = { id: 2, handle: 'Ann' }, ZOE = { id: 3, handle: 'Zoe' }, GUEST = 9, STAY = 20, GONE = 21, AWAY = 22, SITE = { id: 7 };
const refused = async (pr, re, status) => { try { await pr; } catch (e) { assert.ok(e instanceof Say, e.stack); assert.match(e.message, re); assert.strictEqual(e.status, status); return; } assert.fail('it went through'); };
spaces.stub([{ id: COMPANY, handle: 'Company', name: 'Company', people: { 1: 'admin' } }, { id: CREW, handle: 'Crew', name: 'Crew', up: COMPANY, people: { 2: 'member' } }, { id: OTHERS, handle: 'Others', name: 'Others', people: { 1: 'admin' } }]);
const home = (id, t, at, all = [id]) => ({ id, h: 'Home' + id, t, at, also: [], next: '2027-01-03', all: all.map(x => ({ id: x, h: 'Home' + x, t: t + x })) });

/* One home of the company, listed twice (5 and 8), and one of somebody else's (6). `there`: whose stay it is now; `reading`: the listings are not read yet */
function world({ there = STAY, reading = false, open = true } = {}) {
  const out = { added: [], there, reading, said: [] }, ENTITIES = [[1, 'Owner'], [2, 'Ann'], [3, 'Zoe'], [5, 'Home5', CONN], [8, 'Home8', CONN], [6, 'Home6', THEIRS], [GUEST, 'GuestAda', CONN], [STAY, 'StayAda', CONN], [GONE, 'StayBob', CONN], [AWAY, 'StayElsewhere', THEIRS], [CONN, 'Guesty']].map(([id, handle, creator = 1]) => ({ id, handle, creator }));
  const INTENTS = [{ id: 900, hashtag: 'ReportAnIssue' }, { id: 901, hashtag: 'FixForm' }, { id: 902, hashtag: 'LogAnExpense' }, { id: 903, hashtag: 'About' }], links = ENTITIES.map(u => ({ id: 1000 + u.id, type: INCLUDE, entity_in: 99, entity_out: u.id, creator: u.creator }));
  const q = async (sql, a = []) => { const T = /FROM mench\.active_(entities|intents|links)/.exec(sql); if (!T) throw new Error('a query the stand-in does not know: ' + sql.slice(0, 120)); return { entities: ENTITIES, intents: INTENTS, links }[T[1]].filter(fits(sql, a)); };
  const steps = [{ id: 900, hashtag: 'ReportAnIssue', kind: 'intro' }, { id: 910, hashtag: 'Where', kind: 'pick', list: GENIE }, { id: 911, hashtag: 'What', kind: 'text', need: true }, { id: 912, hashtag: 'When', kind: 'choice', day: true, options: [] }], shape = { Where: { kind: 'pick' }, What: { kind: 'text' }, When: { kind: 'choice', day: true, out: ['Later'] } };
  const body = { 900: 'Report an issue\n@4235\n@' + OPENS + ' @' + COMPANY + '\n#910', 901: 'Fix\n@4235' }, homes = [home(5, 'R201', [CREW], [5, 8]), home(6, 'Elsewhere', [OTHERS])];
  const facts = { Home5: { title: 'Bright suite by the park', photo: 'https://img/5.jpg' }, Home8: { title: 'The same suite, by the month', photo: '' } }, stays = { StayAda: { h: 'StayAda', who: GUEST, booked: true, at: 8, in: '2026-12-28', out: '2027-01-03' }, StayBob: { h: 'StayBob', who: 0, booked: true, at: 5 }, StayElsewhere: { h: 'StayElsewhere', who: 77, booked: true, at: 6 } };
  const born = { idOf: async (q, h) => (h === 'NoLoginNeeded' && open ? OPENS : 0), tagOf: async (q, h) => h }, pms = { reach: async id => (id === CONN || id === THEIRS ? { conn: { id, creator: 1 } } : null) };
  const portfolio = { genieFacts: async (me, { listing, reservation }) => { assert.strictEqual(me.id, 1, 'read as whoever keeps the connection'); const s = stays[reservation]; return { listing: s ? { id: s.at } : { id: 5, ...facts[listing] }, stay: s || null, today: '2027-01-01' }; } };
  const its = { of: async () => (out.reading ? null : { rows: homes }), one: async (me, h) => (me.id === 2 && /^home[58]$/i.test(h) ? homes[0] : null), here: async () => (out.reading ? undefined : out.there), shown: ({ h, t, next }) => ({ h, t, next }) };
  const forms = { look: async () => new Map([[900, { key: 'fix' }], [901, { key: 'fix' }], [902, { key: 'Expenses', coded: {} }]]), walk: async me => ({ name: 'Request Fix', href: '/fix', to: 'app/fix', homes: 'Where', files: 5, steps: shape, me }) };
  const said = { of: async key => ({ key }), form: async d => ({ root: d.form, first: { id: d.form, body: body[d.form] }, homes: true, genie: GENIE, steps }), fills: async (f, me) => f.root === 900, add: async (...x) => { out.added.push(x); return { ok: true, hashtag: 'Row1', to: { name: 'Company' } }; } };
  return Object.assign(out, { app: make({ q, born, pub: { Say }, pms, portfolio, homes: its, forms, said, formerly: async (sign, h) => (h === 'OldHome' ? 'Home5' : null) }), TREE: { root: 'ReportAnIssue', intents: {} } });
}
const wrote = w => { const [, me, key, body, by, more] = w.added.at(-1); return { rights: me.id, key, form: body.form, given: body.given, by: by && by.handle, ...more }; };

(async () => {
  await test('a form says on one line that it needs no account, and for the homes of whom', () => {
    assert.deepStrictEqual(['Report\n@40 @500 @501\n#9', 'Report\n@40', 'Report\n@500 @40', 'For @40 see @500', 'Report\n-@40 @500', ''].map(b => forHomesOf(b, 40)), [[500, 501], [], null, [500], null, null]); assert.strictEqual(forHomesOf('@40 @500', 0), null, 'nor while Mench does not hold it');
    assert.deepStrictEqual([named('@Home5,@StayAda'), named(['@Home5', '@StayAda', '@More']), named(''), named('@a b,<x>'), named(undefined)], [['Home5', 'StayAda'], ['Home5', 'StayAda'], [], [], []]);
  });
  await test('whoever has the link of a home is shown its title and its picture, and may fill the form in: not what the team calls it, nor when the next guest leaves', async () => {
    const w = world(), r = await w.app.opened(null, 'ReportAnIssue', '@Home5', w.TREE); assert.deepStrictEqual([r.visit, r.on, r.policy, r.app.to, r.app.with, r.app.href], [true, { h: 'Home5', t: 'Bright suite by the park', photo: 'https://img/5.jpg' }, 'PrivacyPolicy', 'forms', { form: 'ReportAnIssue', on: ['Home5'] }, undefined]);
    assert.deepStrictEqual(r.app.steps, { Where: { kind: 'pick' }, What: { kind: 'text' }, When: { kind: 'choice' } }); assert.ok(!/R201|2027|Ada/.test(JSON.stringify(r)));
    assert.deepStrictEqual([(await w.app.opened(null, 'ReportAnIssue', '@home8', w.TREE)).on.t, (await w.app.opened(null, 'ReportAnIssue', '5', w.TREE)).on.h, (await w.app.opened(null, 'ReportAnIssue', '@OldHome', w.TREE)).on.h], ['The same suite, by the month', 'Home5', 'Home5'], 'by its handle, its number, or a handle it had before');
    for (const link of ['@Home6', '@Nothing', '@StayAda', '']) assert.strictEqual((await w.app.opened(null, 'ReportAnIssue', link, w.TREE)).lost, true, link + ' is no home it is for'); w.reading = true; assert.deepStrictEqual([(await w.app.opened(null, 'ReportAnIssue', '@Home5', w.TREE)).wait], [true], 'while the listings are still being read');
  });
  await test('any other form waits for them to sign in, and what is no form opens as it is', async () => {
    const w = world(); assert.deepStrictEqual([await w.app.opened(null, 'FixForm', '@Home5', null), await w.app.opened(null, 'LogAnExpense', '@Home5', null), await w.app.opened(null, 'About', '@Home5', null), await w.app.opened(ZOE, 'FixForm', '@Home5', null)], [{ signin: true }, { signin: true }, null, null]);
    const about = { root: 'About', intents: {} }, shut = { root: 'FixForm', intents: {}, sends: true }; assert.deepStrictEqual([await w.app.opened(null, 'About', '@Home5', about), await w.app.opened(null, 'FixForm', '@Home5', shut)], [about, shut]);
    await refused(w.app.send(SITE, null, { form: 'FixForm', on: ['@Home5'], given: {} }), /Sign in first/); await refused(w.app.send(SITE, ZOE, { form: 'LogAnExpense', on: ['@Home5'] }), /no form to fill in/); assert.strictEqual((await world({ open: false }).app.opened(null, 'ReportAnIssue', '@Home5', w.TREE)).visit, undefined);
  });
  await test('what is sent with no account names the stay that is on and says how it came: written as the guest where the link names their stay, else as the connection, since a cleaner may have sent it', async () => {
    const w = world(), send = (b = {}, me = null) => w.app.send(SITE, me, { form: 'reportanissue', on: ['@Home8'], given: { What: 'The tap drips', Where: 'Home6' }, ...b }, '1'); let r = await send();
    assert.deepStrictEqual(r, { ok: true, hashtag: undefined, says: 'Company knows about it now.' }); const first = wrote(w); assert.match(first.says, /Sent with no account/); assert.deepStrictEqual({ ...first, says: '' }, { rights: 1, key: 'fix', form: 'ReportAnIssue', given: { What: 'The tap drips', Where: 'Home5' }, by: 'Guesty', also: ['StayAda'], says: '' }, 'the home is the one of the link, whatever else was sent');
    await send({ on: ['@Home8', '@StayAda'] }); assert.deepStrictEqual([wrote(w).by, wrote(w).also, /Sent with no account/.test(wrote(w).says)], ['GuestAda', ['StayAda'], true]);
    await send({ on: ['@Home5', '@StayBob'] }); assert.deepStrictEqual([wrote(w).by, wrote(w).also], ['Guesty', ['StayBob']], 'the stay the link names, whose guest nobody knows'); await send({ on: ['@Home5', '@StayElsewhere'] }); assert.deepStrictEqual(wrote(w).also, ['StayAda'], 'a stay somewhere else says nothing of this home');
    w.there = 0; await send(); assert.deepStrictEqual([wrote(w).by, wrote(w).also], ['Guesty', []]); await refused(send({ on: ['@Home6'] }), /names no home we know/); w.reading = true; await refused(send(), /still being read/);
  });
  await test('whoever is signed in sends it as themselves: as on the page of the app where they look after the home, else through the link', async () => {
    const w = world(), body = { form: 'ReportAnIssue', on: ['@Home8'], given: { What: 'The tap drips' } }, mine = await w.app.opened(ANN, 'ReportAnIssue', '@Home8', { ...w.TREE, app: { homes: 'Where', to: 'app/fix' } });
    assert.deepStrictEqual([mine.on, mine.app, mine.visit], [{ h: 'Home5', t: 'R201', next: '2027-01-03', stay: { in: '2026-12-28', out: '2027-01-03' } }, { homes: 'Where', to: 'forms', with: { form: 'ReportAnIssue', on: ['Home8'] } }, undefined]); await w.app.send(SITE, ANN, body, '1'); assert.deepStrictEqual(wrote(w), { rights: 2, key: 'fix', form: 'ReportAnIssue', given: { What: 'The tap drips', Where: 'Home5' }, by: null, also: ['StayAda'] });
    const theirs = await w.app.opened(ANN, 'FixForm', '@Home8', { root: 'FixForm', intents: {}, app: { homes: 'Where', to: 'app/fix' } }); assert.deepStrictEqual([theirs.on.t, theirs.app.to], ['R201', 'app/fix'], 'a form for members is filled in by its link too, and sent where it always is');
    assert.strictEqual((await w.app.opened(ZOE, 'ReportAnIssue', '@Home8', { ...w.TREE, app: { homes: 'Where' } })).visit, true); const r = await w.app.send(SITE, ZOE, body, '1'); assert.deepStrictEqual([r.hashtag, wrote(w).by, wrote(w).rights, wrote(w).says], ['Row1', 'Zoe', 1, '']);
  });
  await test('a photo is written as the same, and so many an hour come from one address', async () => {
    const w = world(), keep = async who => ({ handle: 'Photo' + who, kind: 'photo' }), one = (from, on = ['@Home5']) => w.app.photo({ form: 'ReportAnIssue', on }, from, keep); assert.deepStrictEqual(await one('1', ['@Home5', '@StayAda']), { ok: true, handle: 'Photo' + GUEST, kind: 'photo' }); assert.strictEqual((await one('1')).handle, 'Photo' + CONN);
    await refused(one('1', ['@Home6']), /names no home/); await refused(w.app.photo({ form: 'FixForm', on: ['@Home5'] }, '1', keep), /names no home/); const send = from => w.app.send(SITE, null, { form: 'ReportAnIssue', on: ['@Home5'], given: {} }, from); let n = 0; try { for (; n < 500; n++) await send('7'); } catch (e) { assert.strictEqual(e.status, 429); } assert.ok(n > 2 && n < 100); await send('8');
    assert.deepStrictEqual([(await w.app.keeper(GUEST)).handle, (await w.app.keeper(CONN)).handle, await w.app.keeper(3)], ['Owner', 'Owner', null], 'whoever keeps the connection, for what it wrote itself too; a member came by none');
  });
  console.log('visits: ' + passed + ' tests passed');
})();
