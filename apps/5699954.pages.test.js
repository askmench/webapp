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
let paid = { ok: false, error: 'Only whoever runs a project reads its payroll' }; let slow = 0; const PAGES = {
  channels: a => ({ ok: true, total: 61, more: 21, rolling: { of: 10, rating: 9.4 }, mix: { perfect: 80 }, rows: [{ rating: 8, at: '2026-12-20T10:00:00Z', channel: 'Airbnb', listing: { t: '1206', parent: '188 Keefer' }, guest: 'Bo', words: 'Cold at night. Write me at bo@x.test or +1 604 555 0101.', reasons: [{ name: 'Heating' }], reservation: { code: 'HM1' } }, { rating: 10, at: '2026-12-21T10:00:00Z', channel: 'Vrbo', listing: { t: '1207' }, guest: 'Cy', words: 'Lovely' }], asked: a }),
  inbox: () => ({ ok: true, pending: 2, done: 5, threads: [{ title: 'Bo', tag: 'in:S1', listing: { name: '1206' }, done: false, read: false, time: '2026-12-29T18:04:00Z', last: { way: 'in', text: 'The door code 4471 does not work' } }, { title: 'Cy', tag: 'in:S2', done: true, read: true, time: '2026-12-28T09:00:00Z', last: { way: 'out', text: 'Have a good trip' } }] }),
  'messages/in%3AS1': () => ({ ok: true, title: 'Bo', done: false, about: [{ kind: 'Reservation', name: 'HM1' }], items: [{ time: '2026-12-29T18:00:00Z', way: 'out', text: 'The door code is 4471' }, { time: '2026-12-29T18:04:00Z', way: 'in', who: 'Bo', text: 'It does not work. Call +1 604 555 0101' }, { time: '2026-12-29T18:05:00Z', type: 'act', said: 'A task was made' }] }),
  homefile: a => (a.home ? { ok: true, fields: FIELDS, file: { h: 'L1', t: '1206', parent: { h: 'M1', t: '188 Keefer' }, where: 'Vancouver', known: 50, lacks: [{ i: 2 }], differs: [], says: [{ i: 0, v: '4471' }, { i: 3, v: 'Turn the dial to 3' }], amenities: ['Pool'], tags: [], skills: [{ name: 'Where to park' }], asks: [{ asked: 'Is there a crib?' }], fixes: [{ title: 'Tap drips' }] } } : { ok: true, known: 70, fields: FIELDS, rows: HOMES }),
  'app/fix': a => ({ ok: true, pending: 1, settled: 4, columns: [{ name: 'Home' }, { name: 'Since' }], rows: [{ title: 'Tap drips', hashtag: 'TapDrips', cells: [{ t: '1206' }, { w: '2026-12-22T00:00:00Z' }] }], asked: a }),
  financials: () => ({ ok: true, today: '2026-12-30', n: 1, now: 0, currencies: [{ code: 'CAD', n: 1, own: { total: 40000, cleaning: 8000, taxes: 5200, owner: 20000 } }], channels: [{ name: 'Airbnb', n: 1 }], rows: [{ listing: { t: '1206' }, guest: 'Bo', code: 'HM1', in: '2027-01-02', out: '2027-01-04', nights: 2, ch: 'Airbnb', total: 40000, cur: 'CAD', cleaning: 8000 }] }),
  'sheet/Survey': () => ({ ok: true, title: 'Who joins', count: 2, columns: [{ key: 'a', title: 'Do you drive?', count: 2 }, { key: 'b', title: 'Left out', hidden: true, count: 0 }], rows: [{ name: 'Bo', c: { a: 1 } }, { name: 'Cy', c: { a: 'no' } }] }),
  search: () => ({ ok: true, entities: [{ handle: 'Guesty', name: 'Guesty', bio: 'A PMS' }], intents: [{ hashtag: 'ParkHere', title: 'Where to park', text: 'Level 2', author: { name: 'Ann' } }, { hashtag: 'S9', limited: true, title: 'Door', text: 'The door code is 4471', author: { name: 'Ann' } }] }),
  payroll: () => paid, licenses: () => ({ signin: true }), inventory: () => ({ ok: true, ready: false }), pacereport: () => null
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
  await test('pay is told to whoever runs a payroll by its periods, and to whoever is paid by one as what each period paid them', async () => {
    const was = paid, own = { ok: true, space: { handle: 'Clean', name: 'Clean' }, pending: 1, settled: 3, next: { start: '2026-12-16', end: '2026-12-31', seen: '2027-01-01' }, history: [{ start: '2026-12-01', end: '2026-12-15', pay: '2026-12-22', tasks: [{ title: 'Clean 1206', place: '1206', amount: 90, cur: 'CAD', hours: 2.5 }], items: [{ title: 'Soap', amount: 12.5, cur: 'CAD', back: true }],
      breakdown: { hours: 0, fixed: { count: 1, paid: { CAD: 90 } }, back: { count: 1, paid: { CAD: 12.5 } }, added: { count: 0, paid: {} }, off: { count: 0, paid: {} }, net: { CAD: 102.5 } } }] };
    try {
      paid = { ok: true, pending: 1, settled: 2, rows: [{ space: { name: 'Clean' }, start: '2026-12-01', end: '2026-12-15', pay: '2026-12-22', team: 5, people: 3, hours: 40, expenses: { CAD: 12.5 }, net: { CAD: 900 }, hashtag: 'Pay1' }] };
      assert.deepStrictEqual((await run('pay')).rows, [{ project: 'Clean', from: '2026-12-01', to: '2026-12-15', paid_on: '2026-12-22', team: 5, people_with_work_in_it: 3, hours: 40, expenses: '12.50 CAD', to_pay: '900.00 CAD', address: '/Pay1' }]); assert.deepStrictEqual(last()[3], { view: 'all' });
      PAGES.payroll = a => (a.view === 'mine' ? own : { ok: true, none: true }); const got = await run('pay', { done: true }); assert.deepStrictEqual(asked.slice(-2).map(x => x[3]), [{ view: 'all', done: '1' }, { view: 'mine', done: '1' }], 'whoever runs none is told their own');
      assert.deepStrictEqual([got.whose, got.period_that_is_running, got.rows], ['their own', { from: '2026-12-16', to: '2026-12-31', can_be_seen_from: '2027-01-01' }, [{ from: '2026-12-01', to: '2026-12-15', paid_by: '2026-12-22', tasks_with_a_fixed_payout: 1, paid_back: '12.50 CAD', in_all: '102.50 CAD', for: [{ what: 'Clean 1206', home: '1206', hours: 2.5, amount: '90.00 CAD' }, { what: 'Soap', amount: '12.50 CAD' }] }]]);
      const n = asked.length; await run('pay', { mine: true }); assert.deepStrictEqual(asked.slice(n).map(x => x[3]), [{ view: 'mine' }], 'and so is whoever asks for it'); PAGES.payroll = () => ({ ok: true, none: true }); await refused(() => run('pay'));
    } finally { paid = was; PAGES.payroll = () => paid; }
  });
  await test('the agent that does a piece of work is found by its words, the one that fits best first, or by its group; asked for nothing it says which groups there are', async () => {
    const list = [['CleaningPlanner', 'Cleaning Planner', 'Plans every cleaning of the week.', 'CleaningAgents'], ['LinenCounter', 'Linen Counter', 'Counts the linen each cleaner needs.', 'CleaningAgents'], ['Bookkeeper', 'Bookkeeper', 'Keeps the books of the week.', 'MoneyAgents'], ['BillPayer', 'Bill Payer', 'Pays the bills.', 'MoneyAgents']].map(([handle, name, about, group]) => ({ handle, name, about, group }));
    const at = pages({ sleep: async () => {}, page: async () => null, entity: async () => null, intent: async () => null, skills: async () => [], agents: async who => ({ groups: [{ handle: 'CleaningAgents', name: 'Cleaning' }, { handle: 'MoneyAgents', name: 'Money and books' }], list: who.id === 1 ? list : [] }) }).find(a => a.key === 'agents'), ask = async (given, who = me) => at.run({ me: who, site }, given), names = r => r.rows.map(x => x.agent);
    assert.ok(at.agents && !at.any && !at.changes, 'only an agent is offered it'); assert.deepStrictEqual(names(await ask({ words: 'plan the week' })), ['@CleaningPlanner', '@Bookkeeper']); assert.deepStrictEqual([names(await ask({ words: 'cleaners linen' })), names(await ask({ words: 'clean linen' }))], [['@LinenCounter'], ['@LinenCounter', '@CleaningPlanner']]);
    assert.deepStrictEqual((await ask({ words: 'books' })).rows[0], { agent: '@Bookkeeper', name: 'Bookkeeper', does: 'Keeps the books of the week.', group: 'Money and books' }); assert.deepStrictEqual([names(await ask({ group: '@CleaningAgents' })), names(await ask({ group: 'money and books' }))], [['@CleaningPlanner', '@LinenCounter'], ['@Bookkeeper', '@BillPayer']]);
    const all = await ask({}); assert.deepStrictEqual([all.found, all.groups], [4, ['Cleaning (@CleaningAgents)', 'Money and books (@MoneyAgents)']]); assert.strictEqual((await ask({ words: 'cleaning' }, { id: 9 })).found, 0);
  });
  await test('whom somebody would like to win, whether a guest said yes to offers, and which pages bring them in: an address only of one that is open', async () => {
    PAGES['people/leads'] = a => ({ ok: true, open: 2, stages: { new: 1, won: 1 }, rows: [{ h: 'S1', name: 'Ann Ode', kind: 'Guests', stage: 'new', email: 'ann@x.test', phone: '+1 604 555 0101', hears: { k: 'yes', at: '2026-12-20T09:00:00Z', words: 'Yes' } }, { h: 'S2', name: 'Bo', kind: 'TeamUsers', stage: 'new' }], asked: a });
    const got = await run('leads'); assert.deepStrictEqual(got.rows, [{ who: 'Ann Ode', would_be: 'guest', stage: 'new', said_yes_to_offers: true, said_it_on: '2026-12-20', can_be_reached: ['by email', 'by phone'], address: '/S1' }, { who: 'Bo', would_be: 'teammate', stage: 'new', address: '/S2' }]);
    PAGES['people/pages'] = () => ({ ok: true, ready: true, space: 'Crew', hear: 3, spaces: [{ h: 'Crew' }, { h: 'Town' }], pages: [{ k: 'join', name: 'Join Our Team', on: true, says: 'We look after homes', at: 'https://crew.test/join' }, { k: 'earn', name: 'What Would My Home Earn?', on: false, says: '', at: 'https://crew.test/earn' }] });
    const open = await run('lead_pages', { space: '@Crew' }); assert.deepStrictEqual(last()[3], { space: 'Crew' }); assert.deepStrictEqual([open.project, open.projects, open.guests_who_said_yes_to_offers, open.rows], ['@Crew', ['@Crew', '@Town'], 3, [{ page: 'Join Our Team', open: true, address: 'https://crew.test/join', says: 'We look after homes' }, { page: 'What Would My Home Earn?', open: false }]]);
  });
  await test('a skill there is already is found by its words and its app', async () => { assert.deepStrictEqual(await run('skills', { words: 'gaps', app: '@Tasks' }), { found: 1, rows: [{ skill: '#FindGaps', name: 'Find gaps gaps', says: 'Finds what is free', app: '@Tasks' }] }); });
  await test('of a long list as many as Mench says are told, and how many are left out', async () => { const many = pages.some(Array.from({ length: pages.MOST.rows + 5 }, (x, i) => ({ i }))); assert.deepStrictEqual([many.rows.length, many.found, many.left_out], [pages.MOST.rows, pages.MOST.rows + 5, 5]); });
  console.log(process.exitCode ? 'look-ups by the pages of the apps: some tests failed' : 'look-ups by the pages of the apps: ' + passed + ' tests passed');
})();
