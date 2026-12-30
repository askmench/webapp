// What an AI model may look up by the pages of the apps (apps/5699954.pages.js). Run: node apps/5699954.pages.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const pages = require('./5699954.pages'), { PmsError } = require('./43017');
require('../skills').put('KnowWhatLetsSomebodyIn', 'lets somebody in: code/codes, wifi, wi-fi, lock box*');      // the words of a skill on Mench
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.log('FAILED: ' + name + '\n  ' + String(e.message).slice(0, 1200)); } };
const me = { id: 1, handle: 'Ann' }, site = { id: 2738 }, asked = [], refused = (run, says) => assert.rejects(run, e => e instanceof PmsError && e.kind === 'asked' && (!says || says.test(e.message)));

// what the site's addresses give, in the shapes its pages are made of
const FIELDS = [{ name: 'Door Code' }, { name: 'Wi-Fi Password' }, { name: 'Parking' }, { name: 'Heating' }];
const HOMES = [{ h: 'L1', t: '1206', parent: '188 Keefer', known: 50, lacks: [2], differs: [] }, { h: 'L2', t: '1207', parent: '188 Keefer', known: 90, lacks: [], differs: [3] }];
let slow = 0; const PAGES = {
  channels: a => ({ ok: true, total: 61, more: 21, rolling: { of: 10, rating: 9.4 }, mix: { perfect: 80 }, rows: [{ rating: 8, at: '2026-12-20T10:00:00Z', channel: 'Airbnb', listing: { t: '1206', parent: '188 Keefer' }, guest: 'Bo', words: 'Cold at night. Write me at bo@x.test or +1 604 555 0101.', reasons: [{ name: 'Heating' }], reservation: { code: 'HM1' } }, { rating: 10, at: '2026-12-21T10:00:00Z', channel: 'Vrbo', listing: { t: '1207' }, guest: 'Cy', words: 'Lovely' }], asked: a }),
  inbox: () => ({ ok: true, pending: 2, done: 5, threads: [{ title: 'Bo', tag: 'in:S1', listing: { name: '1206' }, done: false, read: false, time: '2026-12-29T18:04:00Z', last: { way: 'in', text: 'The door code 4471 does not work' } }, { title: 'Cy', tag: 'in:S2', done: true, read: true, time: '2026-12-28T09:00:00Z', last: { way: 'out', text: 'Have a good trip' } }] }),
  'messages/in%3AS1': () => ({ ok: true, title: 'Bo', done: false, about: [{ kind: 'Reservation', name: 'HM1' }], items: [{ time: '2026-12-29T18:00:00Z', way: 'out', text: 'The door code is 4471' }, { time: '2026-12-29T18:04:00Z', way: 'in', who: 'Bo', text: 'It does not work. Call +1 604 555 0101' }, { time: '2026-12-29T18:05:00Z', type: 'act', said: 'A task was made' }] }),
  homefile: a => (a.home ? { ok: true, fields: FIELDS, file: { h: 'L1', t: '1206', parent: { h: 'M1', t: '188 Keefer' }, where: 'Vancouver', known: 50, lacks: [{ i: 2 }], differs: [], says: [{ i: 0, v: '4471' }, { i: 3, v: 'Turn the dial to 3' }], amenities: ['Pool'], tags: [], skills: [{ name: 'Where to park' }], asks: [{ asked: 'Is there a crib?' }], fixes: [{ title: 'Tap drips' }] } } : { ok: true, known: 70, fields: FIELDS, rows: HOMES }),
  'app/fix': a => ({ ok: true, pending: 1, settled: 4, columns: [{ name: 'Home' }, { name: 'Since' }], rows: [{ title: 'Tap drips', hashtag: 'TapDrips', cells: [{ t: '1206' }, { w: '2026-12-22T00:00:00Z' }] }], asked: a }),
  financials: () => ({ ok: true, today: '2026-12-30', n: 1, now: 0, currencies: [{ code: 'CAD', n: 1, own: { total: 40000, cleaning: 8000, taxes: 5200, owner: 20000 } }], channels: [{ name: 'Airbnb', n: 1 }], rows: [{ listing: { t: '1206' }, guest: 'Bo', code: 'HM1', in: '2027-01-02', out: '2027-01-04', nights: 2, ch: 'Airbnb', total: 40000, cur: 'CAD', cleaning: 8000 }] }),
  'sheet/Survey': () => ({ ok: true, title: 'Who joins', count: 2, columns: [{ key: 'a', title: 'Do you drive?', count: 2 }, { key: 'b', title: 'Left out', hidden: true, count: 0 }], rows: [{ name: 'Bo', c: { a: 1 } }, { name: 'Cy', c: { a: 'no' } }] }),
  search: () => ({ ok: true, entities: [{ handle: 'Guesty', name: 'Guesty', bio: 'A PMS' }], intents: [{ hashtag: 'ParkHere', title: 'Where to park', text: 'Level 2', author: { name: 'Ann' } }, { hashtag: 'S9', limited: true, title: 'Door', text: 'The door code is 4471', author: { name: 'Ann' } }] }),
  law: a => (a.where === 'Atlantis' ? { ok: false, error: 'Genie Law holds no law of Atlantis' } : { ok: true, where: a.where === 'BC' ? 'British Columbia' : 'Vancouver, British Columbia', cities: a.where === 'BC' ? ['Vancouver', 'Victoria'] : undefined, also: ['Charge the GST'], rows: [{ h: 'LicenseInVancouver', t: 'Get the city’s licence first', x: 'The city licenses each home.', cite: 'Licence By-law No. 4450', at: 'Vancouver', who: [{ h: 'CityOfVancouver', name: 'City of Vancouver' }], url: 'https://vancouver.ca/x', read: 'Read on 30 December 2026' }] }),
  payroll: () => ({ ok: false, error: 'Only whoever runs a project reads its payroll' }), licenses: () => ({ signin: true }), inventory: () => ({ ok: true, ready: false }), pacereport: () => null
};
const it = pages({ sleep: async () => {},
  page: async (who, s, path, args) => { asked.push([who.id, s.id, path, args]); if (slow-- > 0) return { ok: true, loading: true }; return PAGES[path] ? PAGES[path](args) : null; },
  entity: async (who, s, handle) => (handle === 'Guesty' ? { text: '@Guesty: A PMS', open: true } : null), intent: async (who, s, tag) => (tag === 'ParkHere' ? { text: 'Where to park\nLevel 2. Call 604 555 0101 x', open: true } : tag === 'Kept' ? { text: 'How to get in\nThe door code is 4471\nBring a towel', open: false } : null),
  skills: async (who, s, { words, app }) => [{ tag: 'FindGaps', name: 'Find gaps ' + words, about: 'Finds what is free', app }] });
const act = key => it.find(a => a.key === key), run = (key, given = {}) => act(key).run({ me, site }, given), last = () => asked[asked.length - 1];

(async () => {
  await test('every look-up only reads, has a skill of its own, and is of an app, but for the three any answer may use', async () => {
    assert.ok(it.length >= 35); assert.strictEqual(new Set(it.map(a => a.key)).size, it.length, 'each once'); assert.strictEqual(new Set(it.map(a => a.is)).size, it.length, 'and each a skill of its own');
    for (const a of it) { assert.ok(!a.changes && typeof a.run === 'function' && /^[A-Z]\w+$/.test(a.is) && a.kind && Array.isArray(a.takes), a.key); } assert.deepStrictEqual(it.filter(a => a.any).map(a => a.key), ['search', 'read', 'skills']);
    assert.deepStrictEqual([act('repairs').also, act('repairs').kind, act('orders').kind], [['operations'], 'fix', 'supplyorders']);
  });
  await test('it is asked at the address of the page itself, as the member who asks, and says each thing by what it is', async () => {
    const got = await run('ratings', { highest: '8', page: 2 }); assert.deepStrictEqual(last(), [1, 2738, 'channels', { tab: 'ratings', max: '8', skip: 40 }], 'what is empty is not asked');
    assert.deepStrictEqual([got.out_of, got.ratings, got.average_of_the_last, got.share_that_is_perfect, got.found], [10, 61, { how_many: 10, rating: 9.4 }, '80%', 2]);
    assert.deepStrictEqual(got.rows[1], { rating: 10, day: '2026-12-21', channel: 'Vrbo', home: '1207', guest: 'Cy', wrote: 'Lovely' }, 'and leaves out what holds nothing'); assert.strictEqual(got.rows[0].home, '1206 (188 Keefer)');
    const money = await run('income'); assert.deepStrictEqual([money.in_all[0].total, money.rows[0].total, money.rows[0].of_it_cleaning], ['400.00', '400.00 CAD', '80.00']);
    const fix = await run('repairs', { done: true }); assert.deepStrictEqual(last()[3], { done: '1' }); assert.deepStrictEqual(fix.rows, [{ title: 'Tap drips', Home: '1206', Since: '2026-12-22', address: '/TapDrips' }], 'a list of an app is told by the names of its own columns');
  });
  await test('words narrow what is found to the lines that hold all of them', async () => { assert.deepStrictEqual((await run('ratings', { words: 'cold KEEFER' })).rows.map(r => r.guest), ['Bo']); assert.strictEqual((await run('ratings', { words: 'cold vrbo' })).found, 0); });
  await test('how somebody is reached, and what lets somebody in, are told in no look-up', async () => {
    const all = JSON.stringify([await run('ratings'), await run('conversations'), await run('conversation', { open_as: 'S1' }), await run('home_file', { home: '1206' }), await run('search', { words: 'door' }), await run('read', { what: '#Kept' }), await run('read', { what: '#ParkHere' })]); assert.ok(!/4471|604 555|x\.test/.test(all), all.slice(0, 1200));
    const file = await run('home_file', { home: '1206' }); assert.ok('Door Code' in file.facts && file.facts.Heating === 'Turn the dial to 3', 'that it is known is said'); assert.deepStrictEqual([file.not_known, file.guests_asked_and_nobody_knew, file.being_repaired], [['Parking'], ['Is there a crib?'], ['Tap drips']]); assert.ok(/Bring a towel/.test((await run('read', { what: '#Kept' })).says), 'and the rest of an intent is told');
  });
  await test('a conversation is opened as the list of them says, and is told who said what', async () => {
    const list = await run('conversations'); assert.deepStrictEqual([list.waiting, list.rows.map(r => [r.with, r.open_as, r.waits, r.unread])], [2, [['Bo', 'in:S1', true, true], ['Cy', 'in:S2', undefined, undefined]]]); assert.strictEqual(list.rows[1].last, 'you: Have a good trip');
    const got = await run('conversation', { open_as: 'in:S1' }); assert.deepStrictEqual(got.said.map(x => x.who), ['you or a teammate', 'Bo', 'what happened']); assert.deepStrictEqual(got.about, ['Reservation: HM1']); await refused(() => run('conversation', {}));
  });
  await test('a home is named as its owner calls it: one that fits several is asked for again', async () => {
    assert.deepStrictEqual((await run('home_file')).rows.map(r => [r.home, r.known, r.not_known, r.says_two_things]), [['1206 (188 Keefer)', '50%', ['Parking'], undefined], ['1207 (188 Keefer)', '90%', undefined, 1]]); await refused(() => run('home_file', { home: 'Keefer' }), /1206 \(188 Keefer\), 1207 \(188 Keefer\)/); await refused(() => run('home_file', { home: 'Elm Street' }), /Elm Street/);
  });
  await test('the answers of a form, without the columns nobody is shown', async () => { const got = await run('answers', { form: '#Survey' }); assert.deepStrictEqual([got.form, got.people, got.asked, got.rows], ['Who joins', 2, ['Do you drive?: 2'], [{ who: 'Bo', 'Do you drive?': 'yes' }, { who: 'Cy', 'Do you drive?': 'no' }]]); });
  await test('what is still being read is waited for, and not for ever; what is closed to the member stays closed', async () => {
    slow = 3; assert.strictEqual((await run('ratings')).found, 2); slow = 99; await refused(() => run('ratings')); slow = 0;
    await refused(() => run('pay'), /Only whoever runs a project/); for (const key of ['licences', 'stock', 'pace']) await refused(() => run(key)); await refused(() => run('read', { what: '@Nobody' }), /@Nobody/); await refused(() => run('search', { words: ' ' }));
  });
  await test('the law of a place is told rule by rule, with whose each is and where it stands, and a place that has none is said to have none', async () => {
    const got = await run('law', { place: 'Vancouver, BC', about: 'licence' }); assert.deepStrictEqual(last(), [1, 2738, 'law', { where: 'Vancouver, BC', about: 'licence' }]); assert.deepStrictEqual([got.place, got.cities_whose_own_rules_are_held, got.also_holds_there, got.information_and_no_legal_advice], ['Vancouver, British Columbia', undefined, ['Charge the GST'], true]);
    assert.deepStrictEqual(got.rows, [{ rule: 'Get the city’s licence first', says: 'The city licenses each home.', whose: 'Vancouver', section: 'Licence By-law No. 4450', enforced_by: 'City of Vancouver', official_text: 'https://vancouver.ca/x', read: 'Read on 30 December 2026', address: '/LicenseInVancouver' }]);
    assert.strictEqual((await run('law', { place: 'BC' })).cities_whose_own_rules_are_held, 'Vancouver, Victoria'); await refused(() => run('law', { place: 'Atlantis' }), /Atlantis/); assert.strictEqual(act('law').kind, 'GenieLaw');
  });
  await test('a skill there is already is found by its words and its app', async () => { assert.deepStrictEqual(await run('skills', { words: 'gaps', app: '@Tasks' }), { found: 1, rows: [{ skill: '#FindGaps', name: 'Find gaps gaps', says: 'Finds what is free', app: '@Tasks' }] }); });
  await test('of a long list as many as Mench says are told, and how many are left out', async () => { const many = pages.some(Array.from({ length: pages.MOST.rows + 5 }, (x, i) => ({ i }))); assert.deepStrictEqual([many.rows.length, many.found, many.left_out], [pages.MOST.rows, pages.MOST.rows + 5, 5]); });
  console.log(process.exitCode ? 'look-ups by the pages of the apps: some tests failed' : 'look-ups by the pages of the apps: ' + passed + ' tests passed');
})();
