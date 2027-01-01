// The homes somebody may ask something for, and how one is found (apps/3900242.homes.js). Run: node apps/3900242.homes.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { fits } = require('../tools/standin'), make = require('./3900242.homes'), spaces = require('../spaces'), { split, addressIn, near, find, wordsOf, asOne } = make;
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

const ROWS = [{ id: 1, h: 'L1', t: 'VAWEST-1168P-201', title: 'Bright home by the park', address: '1168 Pendrell St, Vancouver, BC', city: 'Vancouver', cur: 'cad', by: [70], more: ['Your address is Suite 201 - 1168 Pendrell Street. The door code is 4417, the lockbox 9002.'] },
  { id: 2, h: 'L2', t: 'VADOWN-688A-2508', title: 'City view', address: '688 Abbott St, Vancouver, BC', city: 'Vancouver', cur: 'CAD', by: [70], more: ['Unit 2508, 688 Abbott Street\nWi-Fi: Guest / password sunshine22'] },
  { id: 3, h: 'L3', t: 'SFROOM 2131-R1', parent: 'SFROOM @ 2131', title: 'Room one', address: '2131 35th Avenue, San Francisco, CA', city: 'San Francisco', cur: 'USD', by: [80], more: [] }];
const LIST = ROWS.map(r => ({ ...r, words: wordsOf(r) })), found = typed => find(LIST, typed, 30).map(x => x.h);

(async () => {
  await test('a home is found by its nickname, its address and the address its guests are given, whole or in part, in any order', () => {
    assert.deepStrictEqual(['vawest', '1168 pendrell', 'pendrell 201', '201 - 1168 Pendrell St', '2508', 'abbott 2508', '35 ave', '2131 r1', 'sfroom', 'san fran'].map(found), [['L1'], ['L1'], ['L1'], ['L1'], ['L2'], ['L2'], ['L3'], ['L3'], ['L3'], ['L3']]);
    assert.deepStrictEqual([found(''), found('vancouver').sort(), found('pendrell abbott')], [['L1', 'L2', 'L3'], ['L1', 'L2'], []]);
  });
  await test('the next checkout of a home: on the day a guest leaves, from the hour a cleaning starts there, it is the one after', () => {
    const numbers = require('../numbers'), had = numbers.use({ now: new Map([['houracleaningstarts', 11]]), lost: [], missing: [] }), h = { day: '2027-01-03', next: '2027-01-03', later: '2027-01-09', zone: 'America/Vancouver' }, at = t => Date.parse('2027-01-03T' + t + ':00Z');
    try { assert.deepStrictEqual([make.nextOut(h, at('16:00')), make.nextOut(h, at('19:00')), make.nextOut({ ...h, later: '' }, at('23:00')), make.nextOut({ ...h, day: '2027-01-02' }, at('23:00')), make.nextOut({ next: '2027-01-03' }, at('23:00')), make.nextOut({})], ['2027-01-03', '2027-01-09', '', '2027-01-03', '2027-01-03', undefined]); } finally { numbers.use(had); }
  });
  await test('a long word may have one letter wrong, and a number none', () => { assert.deepStrictEqual(['pendrel', 'pendrlel', 'pendrill', 'abbot', '1169 pendrell', '2132'].map(found), [['L1'], ['L1'], ['L1'], ['L2'], [], []]); assert.deepStrictEqual([near('street', 'stret'), near('avenue', 'aveneu'), near('main', 'mein'), near('abbott', 'pender')], [true, true, true, false]); });
  await test('a door code, a lockbox and a password beside the address find nothing', () => assert.deepStrictEqual(['4417', '9002', 'lockbox', 'sunshine22', 'sunshine', 'password', 'guest', 'wi'].map(found), [[], [], [], [], [], [], [], []]));
  await test('of a longer text only the address is taken, and nothing where it shares fewer than two words with the one that is known', () => {
    assert.deepStrictEqual(addressIn('Come to 201 - 1168 Pendrell Street. The code is 4417', '1168 Pendrell St, Vancouver'), ['come', 'to', '201', '1168', 'pendrell']);
    assert.deepStrictEqual([addressIn('Press 1168 at the door, code 4417', '1168 Pendrell St'), addressIn('', '1 Main St'), addressIn('Hello', '')], [[], [], []]); assert.deepStrictEqual(split('2131–35th Àve'), ['2131', '35', 'th', 'ave']);
  });

  await test('a multi-unit is not to be chosen and its units are; listings mapped as the same arbitrage are one home, found by the words of each, whose guest checks out when the first of theirs does', () => {
    const row = (id, t, more = {}) => ({ id, h: 'L' + id, t, at: [10], words: wordsOf({ t }), next: '', cur: 'USD', parent: '', city: '', ...more });
    const rows = [row(1, 'Suites @ 9', { multi: true }), row(2, 'Suite 9-A', { pid: 1 }), row(3, 'Suite 9-B', { pid: 1 }), row(4, 'House 2131', { next: '2027-01-09' }), row(5, 'Rooms @ 2131', { multi: true, at: [11] }), row(6, 'Room 2131-R1', { pid: 5, next: '2027-01-04' }), row(7, 'Room 2131-R2', { pid: 5 }), row(8, 'Flat 12'), row(9, 'Flat 12B'), row(10, 'Twins @ 5', { multi: true }), row(11, 'Twin 5-A', { pid: 10 }), row(12, 'Pairs @ 5', { multi: true }), row(13, 'Pair 5-A', { pid: 12 })];
    const homes = asOne(rows, [{ a: 5, b: 4 }, { a: 8, b: 9 }, { a: 10, b: 12 }]); assert.deepStrictEqual(homes.map(x => [x.t, x.also, x.next, x.all.length]), [['Suite 9-A', [], '', 1], ['Suite 9-B', [], '', 1], ['House 2131', ['Rooms @ 2131'], '2027-01-04', 4], ['Flat 12', ['Flat 12B'], '', 2], ['Pairs @ 5', ['Twins @ 5'], '', 4]]);
    assert.deepStrictEqual([find(homes, 'r2', 9), find(homes, '12b', 9), find(homes, 'twin', 9), find(homes, 'suites', 9)].map(l => l.map(x => x.t)), [['House 2131'], ['Flat 12'], ['Pairs @ 5'], ['Suite 9-A', 'Suite 9-B']]); assert.deepStrictEqual(homes[2].at, [10, 11]);
    assert.strictEqual(asOne([row(1, 'A')].map(({ next, ...r }) => r), [])[0].next, undefined, 'a checkout that is still to be read is not none');
  });

  /* Whose homes: 70 and 80 are connections, kept by Owner (5) and shared with Company (10), over USA (11) and Canada (12), each with a project of cleaners under it, and Supplies (15) */
  spaces.stub([{ id: 10, handle: 'Company', name: 'Company', people: { 5: 'admin' } }, { id: 11, handle: 'USA', name: 'USA', up: 10 }, { id: 12, handle: 'Canada', name: 'Canada', up: 10 }, { id: 13, handle: 'CleanUSA', name: 'Clean USA', up: 11, people: { 7: 'member' } }, { id: 15, handle: 'Supplies', name: 'Supplies', up: 10 }, { id: 16, handle: 'SuppliesUSA', name: 'Supplies USA', up: 11 }, { id: 20, handle: 'Other', name: 'Other', people: { 9: 'admin' } }]);
  const asked = [], kept = new Map();
  // (the stays at these homes: L3 is home 3, whose guest 21 leaves as 22 comes, and 23 was called off; nobody is booked at L2)
  const stay = (id, home, from, to, guests, taken = true) => ({ id, home, in: from, out: to, guests, taken }), STAYS = [stay(24, 3, '2027-02-10', '2027-02-14', 1), stay(21, 3, '2027-01-02', '2027-01-08', 2), stay(23, 3, '2027-01-08', '2027-01-10', 6, false), stay(22, 3, '2027-01-08', '2027-01-12', 4), stay(31, 1, '2026-12-01', '2026-12-05', 3)];
  const book = me => (kept.has('unread') || me.id !== 5 ? null : { stays: STAYS, home: id => id, sleeps: id => ({ 2: 5 })[id] || 0, zone: () => 'America/Vancouver' });
  // (Mench holds the list of fields a listing is found by, and one field on it)
  const q = async (sql, args = []) => (/FROM mench\.active_entities/.test(sql) && !/ AS (list|born)/.test(sql) && STAYS.some(s => fits(sql, args)({ id: s.id, handle: 'Stay' + s.id })) ? STAYS.map(s => ({ id: s.id, handle: 'Stay' + s.id })).filter(fits(sql, args)) : Array.isArray(args[0]) && args[0][0] === '@listingsarefoundby' ? [{ born: 'listingsarefoundby', id: 500, live: true }] : /AS list/.test(sql) ? [{ list: 500, id: 501, handle: 'Checkin', name: 'Check-in', born: 'checkin' }] : Array.isArray(args[0]) && args[0][0] === 500 ? [{ id: 500, handle: 'ListingsAreFoundBy', name: 'Found by' }] : []);
  const its = require('../tools/standin').remembers(q), homes = make({ q: its.q, stays: async me => book(me), around: async me => (me.id === 9 ? [] : [{ id: 70, creator: 5, spaces: [10], kin: [71] }, { id: 80, creator: 5, spaces: [10, 11], kin: [] }]), choices: async (me, conns, how) => { asked.push([me.id, conns, how.active, how.finds]); return kept.has('reading') ? null : { rows: ROWS, checkouts: how.next ? true : undefined }; } }), dan = { id: 7 };
  await test('a cleaner is given the homes of the connections shared above their project, read as whoever keeps those, and of each only what it is called', async () => {
    const r = await homes.page(dan, { find: '2131' }); assert.deepStrictEqual(r, { ok: true, rows: [{ h: 'L3', t: 'SFROOM 2131-R1', parent: 'SFROOM @ 2131', city: 'San Francisco', also: undefined, day: undefined, next: undefined }], total: 3, checkouts: undefined }); assert.ok(!/Pendrell|4417|Avenue|sunshine/i.test(JSON.stringify(await homes.page(dan))));
    assert.deepStrictEqual(asked, [[5, [70, 71, 80], true, [501]]], 'asked once, with the fields Mench says a listing is found by, and kept until something about these homes is written'); assert.deepStrictEqual([(await homes.page({ id: 9 })).total, await homes.page(null)], [0, { signin: true }]);
  });
  await test('a link names a home by its handle or its whole nickname, and nobody else\'s', async () => { assert.deepStrictEqual([(await homes.one(dan, 'l2')).id, (await homes.one(dan, ' sfroom 2131-r1 ')).id, await homes.one(dan, 'SFROOM'), await homes.one({ id: 9 }, 'L1'), await homes.one(dan, '')], [2, 3, null, null, null]); });
  await test('what is asked for a home goes to the nearest of a list of projects, of the home\'s own company', async () => {
    const us = await homes.one(dan, 'L3'), ca = await homes.one(dan, 'L1'); assert.deepStrictEqual([us.at, ca.at], [[11, 10], [10]]);
    assert.deepStrictEqual([await homes.goesTo(dan, us, new Set([15])), await homes.goesTo(dan, us, new Set([15, 16])), await homes.goesTo(dan, ca, new Set([15])), await homes.goesTo(dan, us, new Set())], [15, 16, 15, 0]);
  });
  await test('what a task names leads to its home, and a form that is for some homes alone finds only those', async () => {
    assert.deepStrictEqual([(await homes.among(dan, [999, 3])).h, await homes.among(dan, [999]), await homes.among(dan, []), await homes.among(null, [3])], ['L3', null, null, null]);
    assert.deepStrictEqual([[...await homes.called(dan, [999, 3, 1])].sort(), [...await homes.called(dan, [])], [...await homes.called(null, [3])]], [[[1, 'VAWEST-1168P-201'], [3, 'SFROOM 2131-R1']], [], []], 'what each is called');
    const only = new Set([2]), r = await homes.page(dan, { only }); assert.deepStrictEqual([r.rows.map(x => x.h), r.total, (await homes.page(dan, { is: 'l2', only })).rows.length, (await homes.page(dan, { is: 'l3', only })).rows.length], [['L2'], 1, 1, 0]);
  });
  await test('who comes next to the home of a task: how many, and from when to when; once the stay it names is over, or else on its day; and nothing of who they are', async () => {
    const real = Date.now; Date.now = () => Date.parse('2026-12-31T20:00:00Z');
    try {
      assert.deepStrictEqual([await homes.comes(dan, [3, 21]), await homes.comes(dan, [3]), await homes.comes(dan, [3], '2027-01-05 11:00'), await homes.comes(dan, [3], '2026-11-01')], [{ in: '2027-01-08', out: '2027-01-12', guests: 4 }, { in: '2027-01-02', out: '2027-01-08', guests: 2 }, { in: '2027-01-08', out: '2027-01-12', guests: 4 }, { in: '2027-01-02', out: '2027-01-08', guests: 2 }], 'not one that was called off, nor one before today');
      assert.deepStrictEqual([await homes.comes(dan, [3, 24]), await homes.comes(dan, [2]), await homes.comes(dan, [999]), await homes.comes({ id: 9 }, [3])], [{ sleeps: 0 }, { sleeps: 5 }, undefined, undefined], 'nobody is booked after it, and nothing for a home they do not look after');
      its.wrote(70); kept.set('unread', 1); const none = await homes.comes(dan, [3]); kept.clear(); assert.deepStrictEqual([none, (await homes.comes(dan, [3])).guests], [undefined, 2], 'while the stays are still being read nothing is said, and that is not kept');
    } finally { Date.now = real; }
  });
  await test('whose stay is on in a home, by the clock there: on a day one guest leaves and another comes, whoever leaves until the cleaning between them is due, and then whoever comes. A stay that is named goes before it, where it is one of that home', async () => {
    const stays = async (id, when, more) => homes.here(dan, await homes.one(dan, 'L' + id), { now: Date.parse(when), ...more }), at = async (...x) => { const s = await stays(...x); return s === undefined ? undefined : s ? s.id : 0; };      // (Vancouver is seven or eight hours behind: an older list of time zones says eight)
    assert.deepStrictEqual([await at(3, '2027-01-05T20:00:00Z'), await at(3, '2027-01-08T18:00:00Z'), await at(3, '2027-01-08T22:00:00Z'), await at(3, '2027-01-09T01:00:00Z'), await at(3, '2027-01-12T20:00:00Z'), await at(3, '2027-01-20T20:00:00Z'), await at(3, '2027-02-10T17:00:00Z'), await at(2, '2027-01-05T20:00:00Z')], [21, 21, 21, 22, 22, 0, 24, 0], 'one who was called off is never there');
    assert.deepStrictEqual(await stays(3, '2027-01-05T20:00:00Z', { is: '@stay24' }), { id: 24, h: 'Stay24', in: '2027-02-10', out: '2027-02-14' }); assert.deepStrictEqual([await at(3, '2027-01-05T20:00:00Z', { is: 'Stay31' }), await at(3, '2027-01-05T20:00:00Z', { is: 'Stay23' }), await at(3, '2027-01-05T20:00:00Z', { is: 'Nobody', only: true }), await at(3, '2027-01-05T20:00:00Z', { only: true })], [21, 21, 0, 0], 'one of another home, or called off, says nothing');
    its.wrote(70); kept.set('unread', 1); assert.strictEqual(await at(3, '2027-01-05T20:00:00Z'), undefined, 'not known while the stays are still being read'); kept.clear(); its.wrote(70);
  });
  await test('while the listings are still being read it says so, and asks again', async () => { its.wrote(5); kept.set('reading', 1); assert.deepStrictEqual(await homes.page(dan), { ok: true, loading: true, rows: [] }); kept.clear(); assert.strictEqual((await homes.page(dan)).total, 3); });

  /* Which of them are offered: both connections are shared with Company (10), over USA (11) with a project that cleans in San Francisco (13) and one in Los Angeles (14), Canada (12) with two that clean in Vancouver (17, 18), and Repairs (15) */
  {
    const people = { 10: { 4: 'member' }, 11: { 30: 'member' }, 12: { 31: 'member' }, 13: { 32: 'member', 36: 'member' }, 14: { 33: 'admin' }, 15: { 35: 'member' }, 17: { 34: 'member', 37: 'member' }, 20: { 32: 'admin', 38: 'member' } }, space = (id, handle, up) => ({ id, handle, name: handle, up, people: people[id] });
    spaces.stub([space(10, 'Company'), space(11, 'USA', 10), space(12, 'Canada', 10), space(13, 'CleanSF', 11), space(14, 'CleanLA', 11), space(15, 'Repairs', 10), space(17, 'CleanVan', 12), space(18, 'CLEANKits', 12), space(20, 'Camp')]);
    const row = (id, t, city, team) => ({ id, h: 'L' + id, t, city, by: [id < 3 ? 80 : 70], team }), rows = [row(1, 'SF-1', 'San Francisco', ['cleansf']), row(2, 'LA-2', 'Los Angeles', ['cleanla', 'zoe']), row(3, 'VA-3', 'Vancouver', ['cleanvan', 'vera']), row(4, 'VA-4', 'Vancouver', []), row(5, 'SQ-5', 'Squamish', ['goneproject']), row(6, 'VA-6', 'vancouver', ['cleankits']), row(7, 'VA-3M', 'Vancouver', ['cleankits']), { ...row(8, 'WAIT-8', 'Vancouver', []), waits: true }], ties = [{ a: 3, b: 7 }];
    const theirs = make({ q: its.q, around: async me => [{ id: 70, creator: 5, spaces: [10], kin: [] }, { id: 80, creator: 5, spaces: [10], kin: [] }], choices: async (me, conns, how) => { assert.ok(how.teams); return { rows, ties }; } }), of = async (id, handle = '') => (await theirs.page({ id, handle })).rows.map(x => x.t);
    await test('a member picks from the homes their own project cleans, or one under it, and from those of the same cities that name no project yet, without the listings that are no home; whoever is in the project the homes came in for, or in one that cleans none, from all', async () => {
      assert.deepStrictEqual([await of(33), await of(30), await of(34), await of(31)], [['LA-2'], ['SF-1', 'LA-2'], ['VA-3', 'VA-4'], ['VA-3', 'VA-4', 'VA-6']]);
      const all = ['SF-1', 'LA-2', 'VA-3', 'VA-4', 'SQ-5', 'VA-6', 'WAIT-8']; assert.deepStrictEqual([await of(4), await of(35), await of(5)], [all, all, all], 'the company, an office, and whoever made the connection');
      assert.deepStrictEqual([await of(36, 'Zoe'), await of(32), await of(38)], [['SF-1', 'LA-2'], ['SF-1'], []], 'whom a listing names is offered it, and a project these homes have nothing to do with adds none');
    });
    await test('a home of another project is not found by what is typed, which is said, and is there for whoever a task leads to it', async () => {
      const ask = async (query, who = 33) => { const r = await theirs.page({ id: who }, query); return [r.rows.map(x => x.t), r.total, r.part]; }; assert.deepStrictEqual([await ask({ find: 'va' }), await ask({ find: 'la' }), await ask({ find: 'va-' }, 4), await ask({ is: 'L3' }), await ask({ is: 'va-3m' }), await ask({ is: 'L3', only: new Set([2]) })], [[[], 1, true], [['LA-2'], 1, true], [['VA-3', 'VA-4', 'VA-6'], 7, undefined], [['VA-3'], 1, true], [['VA-3'], 1, true], [[], 1, undefined]]);
      assert.deepStrictEqual([(await theirs.among({ id: 33 }, [7])).t, [...await theirs.called({ id: 33 }, [3])], (await theirs.one({ id: 33 }, 'l3')).t, await theirs.offered(null, null), await theirs.offered({ id: 33 }, null)], ['VA-3', [[3, 'VA-3']], 'VA-3', [], []]);
    });
    await test('among the names offered after an @ stand the homes a member may pick from, by their nicknames: first where a number is typed or no name begins so, after the likeliest name otherwise, and last where only the address fits', async () => {
      const names = (...list) => list.map(x => ({ sign: '@', name: x, title: x, cover: '' })), ask = async (typed, had = [], who = 4) => (await theirs.beside({ id: who }, names(...had), typed)).map(x => (x.home === undefined ? '@' + x.name : x.title));
      assert.deepStrictEqual([await ask('va', ['Vancouver', 'Ava']), await ask('sq', ['Mosque']), await ask('3', ['R3']), await ask('va', ['VA', 'Vale']), await ask('squamish', ['SquamishTown'])], [['@Vancouver', 'VA-3', 'VA-4', 'VA-6', '@Ava'], ['SQ-5', '@Mosque'], ['VA-3', '@R3'], ['@VA', 'VA-3', 'VA-4', 'VA-6', '@Vale'], ['@SquamishTown', 'SQ-5']]);
      assert.deepStrictEqual([await ask('v', ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8']), await ask('va', [], 33), await ask('la', [], 33)], [['@V1', 'VA-3', 'VA-4', 'VA-6', '@V2', '@V3', '@V4', '@V5'], [], ['LA-2']], 'no more than the list holds, and none of a project that is not theirs');
      assert.deepStrictEqual((await theirs.beside({ id: 4 }, [], 'sq-5'))[0], { sign: '@', name: 'L5', title: 'SQ-5', cover: '', home: 'Squamish' }); const had = names('Ana'); for (const who of [null, { id: 4, viaKey: 1 }, { id: 4, viaLoop: 1 }]) assert.strictEqual(await theirs.beside(who, had, 'va'), had, 'only to a member on the site itself');
      const slow = make({ q: its.q, around: () => new Promise(() => {}), choices: async () => null }); const t0 = Date.now(); assert.deepStrictEqual(await slow.beside({ id: 77 }, had, 'va'), had, 'homes that are still being read hold no name up'); assert.ok(Date.now() - t0 < 2000);
      its.wrote(4); let come; const soon = make({ q: its.q, around: () => new Promise(done => { come = () => done([{ id: 70, creator: 5, spaces: [10], kin: [] }]); }), choices: async () => ({ rows, ties }) }), asks = soon.beside({ id: 4 }, [], 'sq'); setTimeout(() => come(), 700); assert.deepStrictEqual((await asks).map(x => x.title), ['SQ-5'], 'and where there is nothing else to show they are waited for');
    });
  }
  console.log('homes: ' + passed + ' tests passed');
})();
