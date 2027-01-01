// Today (apps/7970729.js): one day of the homes, from what other apps keep: how the cleaning after a departure stands, what needs somebody, and what is said while an app is still reading. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./7970729'); let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const ME = { id: 7 }, L = t => ({ h: 'S' + t, t, parent: '' }), task = (state, people = []) => ({ hashtag: 'T' + state, title: 'Clean R201', state, people: people.map(name => ({ name })) });
const BOOK = { day: '2026-12-28', homes: 53, taken: 41, on: 1, staying: [{ h: 'B9', guest: 'Zoe', listing: L('R9'), owes: 80, cur: 'USD', out: '2027-01-02' }],
  arrivals: [{ h: 'A1', guest: 'Ana', listing: L('R201'), given: true, turn: 'D1', at: '16:00' }, { h: 'A2', guest: 'Bo', listing: L('Building'), given: false }, { h: 'A3', guest: 'Cy', listing: L('R7'), given: true, owes: 997.93, cur: 'CAD' }],
  departures: [{ h: 'D1', guest: 'Di', listing: L('R201'), next: '16:00' }, { h: 'D2', guest: 'Ed', listing: L('R3') }, { h: 'D3', guest: 'Flo', listing: L('R9') }, { h: 'D4', guest: 'Gus', listing: L('R4') }] };
const MAP = { ok: true, rows: [{ b: { h: 'D1' }, state: 'linked', tasks: [task('Working', ['Atousa'])] }, { b: { h: 'D2' }, state: 'linked', tasks: [task('Pending')] }, { b: { h: 'D3' }, state: 'missing', tasks: [] }] };
const thread = (tag, time, way = 'in') => ({ tag, kind: 'Conversations', title: 'Guest ' + tag, time, listing: { name: 'R1' }, last: { way, text: 'Where is the key?' } }), BOX = { matching: 9, threads: [thread('old', '2026-12-27T18:00:00Z'), thread('new', '2026-12-28T18:00:00Z')] };
const FIX = [{ hashtag: 'F1', title: 'R1: The tap drips', day: '' }, { hashtag: 'F2', title: 'R2: A lamp', day: '2027-01-03' }, { hashtag: 'F3', title: 'R3: The lock', day: '2026-12-27' }], LATE = { n: 12, sums: [{ cur: 'USD', cents: 100000 }], rows: [{ h: 'B1' }], days: 90 };
const app = (o = {}) => { const asked = {}, has = (k, or) => (k in o ? o[k] : or); return { asked, a: make({ portfolio: { dayBook: async (me, how) => (asked.how = how, has('book', BOOK)) }, cleanings: { page: async () => has('map', MAP) }, inbox: { list: async (site, me, how) => (asked.box = how, has('box', BOX)) }, genie: { count: async () => 3 }, fixes: { app: 'fix', open: async () => has('fix', FIX) }, stays: { hours: async (me, who) => [me.id, who], asks: async () => has('more', 2) }, payouts: { direct: 'by the payout rules', late: async (me, how) => (asked.late = how, has('late', LATE)) } }) }; };

(async () => {
  await test('a cleaning needs somebody where Task Mapper says so, or where its open task is given to nobody', () => {
    const is = (state, tasks = []) => !!make.cleanOf({ state, tasks }).look; assert.deepStrictEqual(['missing', 'twice', 'otherday', 'dropped', 'later', 'notemplate', 'extended', 'past'].map(s => is(s)), [true, true, true, true, false, false, false, false]);
    assert.deepStrictEqual([is('linked', [task('Pending', ['Atousa'])]), is('linked', [task('Pending')]), is('done', [task('Finished')]), make.cleanOf({ state: 'linked', tasks: [task('Pending')] }).nobody], [false, true, false, true]);
  });
  await test('what needs somebody is counted once each, and its sum is the number beside the app; late payouts are said and are not in it', async () => {
    const { a, asked } = app(), r = await a.page('site', ME); assert.deepStrictEqual(r.needs, { guests: 9, cleans: 2, units: 1, fix: 1, owed: 2, more: 2, leads: 0 }); assert.deepStrictEqual([r.total, await a.count('site', ME), r.payouts, r.drafts, r.late], [17, 17, LATE, 3, undefined], 'with the days they are of, so that Payout Monitor opens on the same ones');
    const { says, ...how } = asked.how; assert.deepStrictEqual(await says('these stays'), [7, 'these stays'], 'when they come and go is asked as this member'); assert.deepStrictEqual([how, asked.box], [{ shift: 0, direct: 'by the payout rules' }, { kind: 'Conversations', order: 'oldest' }], 'the conversations with guests, and none of the member\'s own');
  });
  await test('an arrival where somebody leaves first carries the cleaning between them; whoever has waited longest is first, and so is what is due first', async () => {
    const r = await app().a.page('site', ME); assert.deepStrictEqual([r.arrivals[0].turn, r.arrivals[0].clean.tasks[0].people, r.arrivals[1].clean, r.departures[2].clean.state, r.departures[3].clean], [true, ['Atousa'], undefined, 'missing', null]);
    assert.deepStrictEqual([r.guests.map(g => g.tag), r.fix.map(f => [f.hashtag, f.due]), r.fixes], [['old', 'new'], [['F3', true], ['F2', false], ['F1', false]], 3]);
  });
  await test('tomorrow is the day after, with who comes and goes, and nothing that is of today alone', async () => {
    const { a, asked } = app({ book: { ...BOOK, day: '2026-12-29' } }), r = await a.page('site', ME, { day: 'tomorrow' }); assert.deepStrictEqual([asked.how.shift, asked.box, asked.late, r.which, r.needs.guests, r.needs.more, r.guests, r.fix, r.payouts.n, r.drafts], [1, undefined, undefined, 'tomorrow', 0, 0, [], [], 0, 0]);
    assert.strictEqual((await app().a.page('site', ME, { day: 'someday' })).which, 'today');
  });
  await test('what is not known yet is said, and never read as nothing', async () => {
    assert.deepStrictEqual([await app({ book: null }).a.page('site', ME), await app({ book: null }).a.count('site', ME), await app({ book: { none: true } }).a.page('site', ME), await app().a.page('site', null), await app().a.count('site', null)], [{ ok: true, loading: true }, null, { ok: true, none: true }, { signin: true }, null]);
    const r = await app({ box: { threads: [], matching: 0, waiting: true }, map: { ok: true, loading: true }, fix: null, late: null, more: null }).a.page('site', ME); assert.deepStrictEqual([r.late, r.needs.guests, r.needs.fix, r.needs.more, r.departures[0].clean, r.total], [true, null, null, null, null, 3]);
  });
  console.log('today: ' + passed + ' tests passed');
})();
