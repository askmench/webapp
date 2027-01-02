// Tests for apps/11550558.js (Genie Tests). Run: node apps/11550558.test.js
// The homes, their stays, their cleaners and their owners are made up here, once as they should be, and each case is then shown what it has to find. The cases run as they do on the site (apps/3904955.js).
'use strict';
const assert = require('assert'), run$ = require('./3904955'), { RUN, turn } = require('./11550558');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const T0 = Date.parse('2026-12-31T20:00:00Z'), TODAY = '2026-12-31', node = (h, kids = []) => ({ born: h.toLowerCase(), handle: h, name: h, cover: '', about: '', kids }), page = { status: 200, type: 'text/html', text: '<script src="/app.js?v=1"></script>', ms: 3 };
const json = (data, status = 200) => ({ status, type: 'application/json', data, ms: 4 });
// two homes in Vancouver, one of them listed twice; two cleaners in one team, one of them named for the first home; an owner of each
function world(over = {}) {
  const LIST = [{ id: 1, title: 'LOFT-1', home: 1, template: '#Clean', group: '@CleanVan @Eva' }, { id: 2, title: 'LOFT-1 again', home: 1, template: '#Clean', group: '@CleanVan @Eva' }, { id: 3, title: 'HOUSE', home: 3, template: '#Clean', group: '@CleanVan' }], STAYS = [{ id: 11, h: 'S11', code: 'AAA', in: '2026-12-29', out: '2027-01-02', taken: true, listing: 1 }, { id: 12, h: 'S12', code: 'BBB', in: '2027-01-02', out: '2027-01-05', taken: true, listing: 2 }, { id: 13, h: 'S13', code: 'CCC', in: '2027-01-01', out: '2027-01-04', taken: true, listing: 3 }];
  const TASKS = [{ id: 101, hashtag: 'T1', refs: [11, 1], day: '2027-01-02', people: [51], by: 7 }, { id: 102, hashtag: 'T2', refs: [12, 2], day: '2027-01-05', people: [51], by: 7 }, { id: 103, hashtag: 'T3', refs: [13, 3], day: '2027-01-04', people: [], by: 7 }], STATE = new Map(), w = { LIST, STAYS, TASKS, STATE, as: [], asked: [] };
  const mine = { 51: ['T1', 'T2', 'T3'], 52: ['T3'] }, g = {
    now: () => T0, room: () => null, prepare: async m => { m.today = TODAY; m.home = { id: 2, host: 'homes.test' }; m.host = 'homes.test'; m.agents = [9]; m.sites = [{ host: 'homes.test' }]; m.conns = new Set([99]); },
    tree: async () => node('GenieTests', [node('GenieTestsAll', Object.keys(RUN).map(h => node(h)))]), ids: async () => ({ todo: 1, startafter: 2 }),
    q: async (sql, args) => { w.asked.push(sql); return /entity_type = ANY|PMS/.test(sql) ? [] : /array_agg\(DISTINCT r\.entity_in\) AS refs/.test(sql) ? TASKS.filter(t => t.refs.some(r => args[0].includes(r))) : /FROM mench\.active_entities/.test(sql) ? [{ id: 51, handle: 'Eva' }, { id: 52, handle: 'Leo' }].filter(u => JSON.stringify(args).toLowerCase().includes('"' + u.handle.toLowerCase() + '"') || JSON.stringify(args).includes(String(u.id))) : []; },
    tasks: { states: async ids => new Map(ids.map(id => [id, { state: STATE.get(id) || 'Pending' }])) },
    portfolio: { stays: async () => ({ stays: STAYS.map(b => ({ ...b, home: LIST.find(l => l.id === b.listing).home })) }), checkoutBook: async () => ({ listings: LIST, bookings: STAYS }), checkouts: async () => ({ bookings: STAYS }),
      people: async () => ({ rows: [{ h: 'Olga', name: 'Olga', ls: 1 }] }) },
    cleanings: { page: async () => ({ days: 14, sums: { checkouts: 3 }, rows: [] }) }, unhoused: async () => [], spaces: async () => ({ byId: new Map([[5, { id: 5, handle: 'CleanVan', people: new Map([[51, 'member'], [52, 'member'], [1, 'admin']]) }]]) }),
    people: async () => [{ id: 60, handle: 'Sam', name: 'Sam' }, { id: 51, handle: 'Eva', name: 'Eva' }], reachable: async () => true, runs: async () => false, onlyIn: async () => true, homesOf: async () => ['L1'], pathsOf: async born => born.map(b => ({ path: '/' + b, data: '/api/' + b })),
    as: async (m, who, path) => { w.as.push([who, path, m.host]); return path === '/api/tasks' ? json({ tasks: (mine[who] || []).map(hashtag => ({ hashtag })) }) : path === '/api/listings' ? json({ listings: [{ h: 'L1' }] }) : json({ ok: true, rows: [] }); },
    get: async () => page, sources: async () => [{ id: 99, handle: 'Guesty', updates: true, checked: new Date(T0 - 600000).toISOString() }], changed: async () => STAYS.map(b => ({ code: b.code, in: b.in, out: b.out, sure: true, at: T0 - 7200000 })), homesThere: async () => ({ n: 3, lacks: 0 }),
    waiting: async () => [], packageOf: async (me, id) => new Set([id, 1, 2, 3]), guestPage: async () => ({ word: 'S11.abcD' }), openStay: async word => word === 'S11.abcD', loops: async () => [{ hashtag: 'Clean', trouble: false }], payrolls: async () => [{ hashtag: 'P1', sum: 100, said: 100 }], fee: async () => ({ month: 'December', homes: 2, rate: 2.5, sum: 10, said: 10.01 }), agents: async () => [{ handle: 'Concierge', stands: true }], ...over };
  return Object.assign(w, { g, mine });
}
const look = async w => { const r = await run$(w.g, { under: 'GenieTests', cases: RUN, keep: 0, again: 0 }).run({ me: { id: 1, handle: 'Ana' } }); return { r, of: h => r.groups[0].cases.find(c => c.handle === h) }; };
const one = async (h, change = () => {}, over = {}) => { const w = world(over); change(w); return { ...(await look(w)).of(h), w }; };

(async () => {
  await test('where everything is as it should be every case passes, and nothing waits for anybody', async () => {
    const w = world(), { r } = await look(w); assert.deepStrictEqual(r.groups[0].cases.filter(c => !c.ok || c.waits).map(c => c.handle + ': ' + c.says), []); assert.strictEqual(r.total, Object.keys(RUN).length); assert.strictEqual(r.waits, undefined);
    assert.ok(w.as.every(a => a[2] === 'homes.test'), 'everybody is asked for at the address of their company'); assert.ok(!w.asked.some(s => /INSERT|UPDATE|DELETE|append/.test(s)), 'no case writes');
  });
  await test('a checkout with no cleaning, and one with two, fail. One whose stay has no home yet does not', async () => {
    const rows = [{ state: 'missing', look: true, b: { h: 'S11', out: '2027-01-02' }, l: { t: 'LOFT-1' } }, { state: 'twice', look: true, b: { h: 'S13', out: '2027-01-04' }, l: { t: 'HOUSE' } }], page = async () => ({ days: 14, sums: { checkouts: 3 }, rows });
    const c = await one('GenieCheckoutsAreCleaned', () => {}, { cleanings: { page } }); assert.ok(!c.ok && /LOFT-1 2027-01-02 \(no cleaning\), HOUSE 2027-01-04 \(more than one\)/.test(c.says), c.says);
    const d = await one('GenieCheckoutsAreCleaned', () => {}, { cleanings: { page }, unhoused: async () => [{ h: 'S11', in: '2026-12-29' }, { h: 'S13', in: '2027-01-01' }] }); assert.ok(d.ok && /2 of them have no home yet/.test(d.says), d.says);
  });
  await test('a cleaning nobody needs any more, or on another day than the guest leaves, is said', async () => {
    const gone = await one('GenieCleaningsAreNeeded', w => { w.STAYS[0].taken = false; }); assert.ok(gone.ok && gone.waits && /#T1 \(nobody stays there any more\)/.test(gone.says), gone.says);
    const moved = await one('GenieCleaningsAreNeeded', w => { w.STAYS[2].out = '2027-01-06'; }); assert.ok(moved.waits && /#T3 \(2027-01-04, and the guest leaves 2027-01-06\)/.test(moved.says), moved.says);
    assert.ok(!(await one('GenieCleaningsAreNeeded', w => { w.STAYS[0].taken = false; w.STATE.set(101, 'Cancelled'); })).waits, 'one that was cancelled is no open cleaning');
    assert.ok(!(await one('GenieCleaningsAreNeeded', w => { w.STAYS[0].taken = false; w.TASKS[0].by = 99; })).waits, 'nor is what a connection brought in by itself');
  });
  await test('a cleaner who does not find a cleaning that is theirs fails the case, by name', async () => {
    const c = await one('GenieCleanersSeeTheirs', w => { w.mine[51] = ['T1']; }); assert.ok(!c.ok && /@Eva \(#T2\)/.test(c.says) && !/Leo/.test(c.says), c.says);
    const shut = await one('GenieCleanersSeeTheirs', () => {}, { as: async () => json({ error: 'no' }, 403) }); assert.ok(!shut.ok && /did not open/.test(shut.says), shut.says);
  });
  await test('a cleaning that is given to nobody is free for its team. With no team, or with somebody of none, it waits for whoever runs the homes', async () => {
    assert.ok(/2 cleanings are with somebody who cleans, and 1 are free/.test((await one('GenieCleaningsGoToTheirTeam')).says));
    const lost = await one('GenieCleaningsGoToTheirTeam', w => { w.LIST[2].group = '@Nowhere'; }); assert.ok(lost.waits && /HOUSE 2027-01-04/.test(lost.says), lost.says);
    const other = await one('GenieCleaningsGoToTheirTeam', w => { w.TASKS[2].people = [77]; }); assert.ok(other.waits && /HOUSE/.test(other.says), other.says); assert.ok(!(await one('GenieCleaningsGoToTheirTeam', w => { w.TASKS[2].people = [77]; }, { runs: async id => id === 77 })).waits, 'whoever runs the homes may take one');
  });
  await test('who cannot sign in is named, and whoever a home names that nobody is fails it', async () => {
    assert.ok(/@Leo/.test((await one('GenieCleanersCanSignIn', () => {}, { reachable: async id => id !== 52 })).says)); const ghost = await one('GenieCleanersCanSignIn', w => { w.LIST[0].group = '@CleanVan @Ghost'; }); assert.ok(!ghost.ok && /@ghost/.test(ghost.says), ghost.says);
    const t = await one('GenieTeamCanSignIn', () => {}, { reachable: async () => false }); assert.ok(t.waits && /Sam @Sam/.test(t.says) && !/Eva/.test(t.says), 'whoever cleans has a test of their own: ' + t.says);
  });
  await test('what the homes earn, shown to a cleaner, and a home of somebody else, shown to a homeowner, fail', async () => {
    const as = async (m, who, path) => (path === '/api/reservations' ? json({ rows: [{ listing: { h: 'L9' } }] }) : path === '/api/listings' ? json({ listings: [{ h: 'L1' }] }) : json({ tasks: [] }));
    const money = await one('GenieCleanersSeeNoMoney', () => {}, { as }); assert.ok(!money.ok && /@Eva \/api\/reservations/.test(money.says), money.says); const own = await one('GenieOwnersSeeOnlyTheirs', () => {}, { as }); assert.ok(!own.ok && /Olga @Olga \(@L9\)/.test(own.says), own.says);
    assert.ok((await one('GenieCleanersSeeNoMoney', () => {}, { as, onlyIn: async () => false })).ok, 'whoever is in the company itself may read it');
    const told = at => one('GenieCleanersSeeNoMoney', () => {}, { as: async (m, who, path) => (at[path] ? at[path] : json({ rows: [], companies: [] })) });
    assert.ok((await told({ '/api/directrentals': json({ ok: true, ready: true, may: false, months: ['2026-11', '2026-12'], rows: [], choices: [] }) })).ok, 'which months Arbitrage shows is no money, and everybody is told them');
    const billed = await told({ '/api/geniebilling': json({ companies: [{ id: 1 }], props: [], months: [] }) }); assert.ok(!billed.ok && /\/api\/geniebilling/.test(billed.says), 'what one list holds is found, whatever another says: ' + billed.says);
    const gone = await told({ '/api/reconciliation': json({ error: 'Not found' }, 404) }).catch(e => ({ ok: false, says: e.message })); assert.ok(!gone.ok && /\/api\/reconciliation/.test(gone.says), 'an address that is not there was not looked at: ' + gone.says);
    const served = require('fs').readFileSync(require('path').join(__dirname, '..', 'server.js'), 'utf8'); for (const path of Object.keys(require('./11550558').MONEY)) assert.ok(new RegExp('[ {]' + path.slice(5) + ': \\(site, me, arg\\) =>').test(served), path + ' is an address the server answers');
  });
  await test('two stays that share a night in one home are found, also where it is listed twice, and one that ends as the other begins is none', async () => {
    const c = await one('GenieNoNightIsSoldTwice', w => { w.STAYS[1].in = '2027-01-01'; }); assert.ok(c.ok && c.waits && /LOFT-1( again)? 2027-01-01/.test(c.says), c.says); assert.ok(!(await one('GenieNoNightIsSoldTwice', w => { w.STAYS[1].in = '2027-01-01'; w.STAYS[1].taken = false; })).waits, 'one that was cancelled holds no night');
  });
  await test('a stay that is another here than at the booking system is said, unless it changed just now', async () => {
    const there = more => ({ changed: async () => [{ code: 'BBB', in: '2027-01-02', out: '2027-01-07', sure: true, at: T0 - 7200000, ...more }] }); assert.ok((await one('GenieStaysAreTheSameThere', () => {}, there({}))).waits); assert.ok(!(await one('GenieStaysAreTheSameThere', () => {}, there({ at: T0 - 60000 }))).waits); assert.ok(!(await one('GenieStaysAreTheSameThere', () => {}, there({ sure: false }))).waits, 'an inquiry holds no night');
    const many = await one('GenieStaysAreTheSameThere', () => {}, { changed: async () => ['X1', 'X2', 'X3'].map(code => ({ code, in: '2027-01-02', out: '2027-01-07', sure: true, at: T0 - 7200000 })) }); assert.ok(!many.ok && /3 are not the same here/.test(many.says) && /not here/.test(many.says), many.says);
    const quiet = await one('GenieStaysAreTheSameThere', () => {}, { changed: async () => null }); assert.ok(quiet.ok && quiet.unseen && quiet.says === 'Did not answer: @Guesty', quiet.says);
    const two = { sources: async () => ['Guesty', 'Other'].map((handle, i) => ({ id: 99 + i, handle, updates: true, checked: new Date(T0).toISOString() })), changed: async c => (c.id === 99 ? [] : null), homesThere: async c => (c.id === 99 ? { n: 3, lacks: 0 } : null) }; for (const k of ['GenieStaysAreTheSameThere', 'GenieHomesAreAllHere']) { const c = await one(k, () => {}, two); assert.ok(c.ok && !c.unseen && /[03] (stays|homes) .*\. Did not answer: @Other$/.test(c.says), c.says); }
  });
  await test('guests who wait, and a page of a stay that opens by another link', async () => {
    const late = await one('GenieGuestsAreAnswered', () => {}, { waiting: async () => [{ time: new Date(T0 - 7200000).toISOString() }, { time: new Date(T0 - 60000).toISOString() }] }); assert.ok(late.waits && /^1 guest has been waiting/.test(late.says) && /2 hours|120 minutes/.test(late.says), late.says);
    const brings = sets => one('GenieAStayBringsItsHomeAndGuest', w => { w.STAYS[0].gid = 9; }, { packageOf: async (me, id) => new Set(sets[id] || []) });
    assert.ok((await brings({ 11: [11, 1, 9], 12: [12, 2], 13: [13, 3] })).ok); const lacks = await brings({ 11: [11, 1], 12: [12], 13: [13, 3] }); assert.ok(!lacks.ok && /@S11 \(its guest\)/.test(lacks.says) && /@S12 \(its home\)/.test(lacks.says) && !/S13/.test(lacks.says), lacks.says);
    assert.ok(!(await one('GenieGuestPagesHold', () => {}, { openStay: async () => true })).ok); assert.ok(!(await one('GenieGuestPagesHold', () => {}, { openStay: async () => false })).ok); assert.ok((await one('GenieGuestPagesHold', () => {}, { guestPage: async () => null, openStay: async () => { throw new Error('not asked'); } })).ok);
  });
  await test('what runs by itself, the sums, the agents and the sites', async () => {
    assert.ok(!(await one('GenieConnectionsAreAtWork', () => {}, { sources: async () => [{ id: 99, handle: 'Guesty', updates: true, checked: new Date(T0 - 3 * 3600000).toISOString() }] })).ok); assert.ok((await one('GenieConnectionsAreAtWork', () => {}, { sources: async () => [{ id: 99, handle: 'Guesty', updates: false }] })).waits);
    assert.ok(/@Guesty 2/.test((await one('GenieHomesAreAllHere', () => {}, { homesThere: async () => ({ n: 9, lacks: 2 }) })).says)); assert.ok(!(await one('GenieLoopsRan', () => {}, { loops: async () => [{ hashtag: 'Clean', trouble: true, why: 'no answer' }] })).ok);
    const pay = await one('GeniePayrollsAddUp', () => {}, { payrolls: async () => [{ hashtag: 'P1', sum: 100, said: 90 }] }); assert.ok(!pay.ok && /#P1 100\.00 \/ 90\.00/.test(pay.says), pay.says); assert.ok(!(await one('GenieFeeAddsUp', () => {}, { fee: async () => ({ month: 'December', homes: 2, rate: 2.5, sum: 10, said: 11 }) })).ok);
    assert.ok(!(await one('GenieAgentsAreAtHand', () => {}, { agents: async () => [{ handle: 'Idle', stands: false }] })).ok); const site = await one('GenieSitesOpen', () => {}, { get: async p => (p === '/login' ? { status: 500 } : page) }); assert.ok(!site.ok && /homes\.test\/login 500/.test(site.says), site.says);
    const shut = await one('GenieCleanersPagesOpen', () => {}, { as: async () => json({ error: 'Something went wrong' }, 500) }); assert.ok(!shut.ok && /@Eva \/tasks 500/.test(shut.says), shut.says);
  });
  await test('while the homes are still being read nothing is said of them, and that is no home and no connection', async () => {
    const w = world({ portfolio: { stays: async () => null, checkoutBook: async () => null, checkouts: async () => null, people: async () => ({ ok: true, loading: true }) }, cleanings: { page: async () => ({ ok: true, loading: true }) } }), { r, of } = await look(w), early = r.groups[0].cases.filter(c => c.unseen).map(c => c.handle);
    for (const h of ['GenieCheckoutsAreCleaned', 'GenieCleaningsAreNeeded', 'GenieCleanersSeeTheirs', 'GenieCleaningsGoToTheirTeam', 'GenieCleanersCanSignIn', 'GenieCleanersPagesOpen', 'GenieCleanersSeeNoMoney', 'GenieOwnersHaveHomes', 'GenieOwnersSeeOnlyTheirs', 'GenieNoNightIsSoldTwice', 'GenieStaysAreTheSameThere', 'GenieTeamCanSignIn', 'GenieTeamPagesOpen']) assert.ok(early.includes(h) && /^Not looked at/.test(of(h).says), h + ': ' + of(h).says);
    for (const k of ['GenieConnectionsAreAtWork', 'GenieHomesAreAllHere', 'GenieStaysAreTheSameThere']) assert.strictEqual((await one(k, () => {}, { sources: async () => [] })).says, 'No booking system is connected');
    for (const h of ['GenieCleanersSeeTheirs', 'GenieCleanersCanSignIn', 'GenieTeamCanSignIn', 'GenieTeamPagesOpen']) assert.ok(/^Nothing to look at/.test((await one(h, () => {}, { portfolio: { checkoutBook: async () => ({ none: true, listings: [], bookings: [] }) } })).says), h);
  });
  await test('whoever is asked for and gets no answer was shown nothing, which proves nothing', async () => {
    const as = async () => ({ status: 0, error: 'no answer in five seconds' }); for (const [k, who] of [['GenieCleanersSeeNoMoney', '@Eva'], ['GenieOwnersSeeOnlyTheirs', '@Olga']]) { const c = await one(k, () => {}, { as }); assert.ok(!c.ok && c.says.includes(who + ' /api/') && /no answer in five seconds/.test(c.says), c.says); }
  });
  await test('a few people are asked for at a time, and everybody has their turn', () => {
    const all = Array.from({ length: 12 }, (_, i) => i), seen = new Set(); for (let h = 0; h < 12; h++) for (const x of turn(all, T0 + h * 3600000, 5)) seen.add(x); assert.strictEqual(seen.size, 12); assert.strictEqual(turn(all, T0, 5).length, 5); assert.deepStrictEqual(turn([1, 2], T0, 5), [1, 2]);
  });
  console.log('Genie Tests: ' + passed + ' tests passed');
})();
