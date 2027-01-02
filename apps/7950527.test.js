// The left menu's numbers (apps/7950527.js): what each counts, as Mench says it, and when it is counted again
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const menucount = require('./7950527');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
(async () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), apps = require('./6287')({ ai: {} }), tray = require('../tray'), low = h => h.toLowerCase();
  // what the lists held on the day each line was written (apps/7950527.test.json), and what is laid to be written
  const held = require('./7950527.test.json'), laid = Object.fromEntries(['NumbersThatWait', 'NumbersOfHowMany'].map(list => [list, tray.entities.filter(e => (e.under || []).some(u => u[0] === list)).map(e => e.handle)])), under = count => tray.links.filter(l => l[0] === count).map(l => l[1]);
  const counts = [...new Set(['NumbersThatWait', 'NumbersOfHowMany'].flatMap(list => [...Object.keys(held[list]), ...laid[list]]))], at = server.indexOf('const menuCount = menuNumbers({'), block = server.slice(at, server.indexOf('\n}, { pulse', at)), read = [...block.matchAll(/(?:\n  |, )(Count[A-Z]\w+): /g)].map(m => m[1]);
  await test('every page of its own has a number in the left menu, or says that it has none (an app added to the menu has its count worked out)', async () => {
    const pages = apps.drawn().filter(b => apps.howOf(b) !== 'inside'), said = new Set([...Object.values(held.NumbersThatWait), ...Object.values(held.NumbersOfHowMany)].flatMap(x => x.apps.split(' ')).concat(held.AppsWithoutANumber.split(' '), counts.flatMap(under), under('AppsWithoutANumber')).map(low));
    assert.ok(pages.length >= 25 && pages.includes('tasks') && pages.includes('pmsimporter'), 'the pages were not found in apps/6287.js');
    assert.deepStrictEqual(pages.filter(p => !said.has(p)), [], 'a page with no number: lay what it counts in tray.js, under @NumbersOfHowMany or @NumbersThatWait, with the app under it, or the app under @AppsWithoutANumber; and say it in apps/7950527.test.json');
  });
  await test('each number the lists hold is counted by the server, and the server counts nothing they do not hold', () => { assert.ok(read.length > 50); assert.deepStrictEqual([...read].sort(), [...counts].sort()); });
  // what a menu's numbers are read from here, in place of the server's own readers
  const site = { id: 2 }, me = { id: 1 }, day = '2026-12-10';
  await test('a member\'s numbers: only what was asked, zero as 0, kept while nothing is written, a failing reader is no number', async () => {
    let calls = 0;
    const mc = menucount({ CountIntentsSaved: async () => { calls++; return 3; }, CountApps: async () => 0, CountTasksOpen: async () => { throw new Error('x'); }, CountConversationsWaiting: async () => 12, CountRatings: menucount.share(async () => 81.4), CountUpcomingIncome: menucount.dollars(async () => 59692.6) });
    const r = await mc.read(site, me, 'saved,apps,tasks,messages,channels,financials,unknown,stats', day);
    assert.deepStrictEqual(r.counts, { saved: 3, apps: 0, tasks: null, messages: 12, channels: 81, financials: 59693 }, 'zero is a number (shown 0); a reader that failed has none');
    assert.deepStrictEqual(r.kinds, { saved: 'total', apps: 'total', tasks: 'total', messages: 'new', channels: 'share', financials: 'dollars' });
    await mc.read(site, me, 'saved', day); assert.strictEqual(calls, 1, 'counted again though nothing was written');
    assert.deepStrictEqual(await mc.read(site, null, 'saved'), { counts: {} });
  });
  await test('two apps under one number show the same, counted once', async () => {
    let calls = 0; const mc = menucount({ CountReservationsUpcoming: async () => { calls++; return 7; } }), r = await mc.read(site, me, 'reservations,upcoming', day); assert.deepStrictEqual([r.counts, calls], [{ reservations: 7, upcoming: 7 }, 1]);
  });
  await test('a number may say what it is made of, which is told with it', async () => {
    let of = { n: 65, made: 'connectors: 14, views: 51' }; let t = 1e6; const mc = menucount({ CountApps: async () => of, CountIntentsSaved: async () => 3 }, { now: () => t }), r = await mc.read(site, me, 'apps,saved', day); assert.deepStrictEqual([r.counts, r.made], [{ apps: 65, saved: 3 }, { apps: 'connectors: 14, views: 51' }]);
    of = null; t += 10; mc.wrote(me); t += 10; assert.deepStrictEqual((await mc.read(site, me, 'apps', day)).counts, { apps: null }, 'one that could not be read says nothing');
  });
  // where the pointer rests, a number says what it is
  await test('every number says in words what it counts, and a page that holds the words is told them again once one of them changed', async () => {
    const mc = menucount({ CountIntentsSaved: async () => 3 }), r = await mc.read(site, me, 'saved', day); assert.strictEqual(r.means.saved, 'Intents you saved'); assert.ok(/^Upcoming confirmed reservations/.test(r.means.reservations) && r.means.messages && r.said);
    const again = await mc.read(site, me, 'saved', day, { said: r.said }); assert.deepStrictEqual([again.means, again.said], [undefined, undefined]); assert.ok((await mc.read(site, me, 'saved', day, { said: 'older' })).means);
    const more = await menucount({ said: { keys: () => ['supplies'], count: async () => 4 } }).read(site, me, 'supplies', day, { said: r.said }); assert.deepStrictEqual([more.counts, more.kinds, more.means.supplies], [{ supplies: 4 }, { supplies: 'total' }, 'What this app lists for you'], 'an app whose page is said on Mench');
  });
  await test('what the lists hold and nobody counts is named, and so is a page that stands in none of them', () => {
    const mc = menucount({ CountIntentsSaved: async () => 3, said: { keys: () => ['supplies'], count: async () => 4 } }).lacks(['saved', 'supplies', 'history', 'newapp', 'tasks']); assert.strictEqual(mc.counts, counts.length); assert.ok(mc.unknown.length === mc.counts - 1 && !mc.unknown.includes('CountIntentsSaved'));
    assert.deepStrictEqual(mc.silent, ['newapp', 'tasks'], 'one that counts, one that says so itself and one that stands among the apps without are not');
  });

  /* when a number is counted again: a clock and a Mench of our own, and a reader that says how often it was asked */
  const world = (more = {}) => { const w = { t: 1e6, v: 0, n: 0, slow: 0 };
    w.mc = menucount({ CountIntentsSaved: async () => { w.t += w.slow; return ++w.n; }, ...more }, { pulse: () => w.v, now: () => w.t, ready: 25 });
    w.ask = async (ms = 0) => { w.t += ms; return (await w.mc.read(site, me, 'saved', day)).counts.saved; }; return w; };
  await test('what the member does themselves is counted at once, however lately it was counted, and once more a few seconds later', async () => {
    const w = world(); assert.strictEqual(await w.ask(), 1); w.t += 10; w.mc.wrote(me); assert.strictEqual(await w.ask(10), 2, 'saved something, and the number stayed'); assert.strictEqual(await w.ask(1000), 2);
    assert.strictEqual(await w.ask(6000), 3, 'what it is read from may have been kept as it was'); assert.strictEqual(await w.ask(6000), 3); w.mc.wrote({ id: 9 }); assert.strictEqual(await w.ask(10), 3, 'somebody else\'s doing');
  });
  await test('so is what somebody else wrote about them, but for a number that takes long to count, which rests first', async () => {
    const w = world(); await w.ask(); w.t += 7000; w.mc.touched([9]); assert.strictEqual(await w.ask(10), 1); w.mc.touched([1]); assert.strictEqual(await w.ask(10), 2); w.t += 7000; w.mc.touched(null); assert.strictEqual(await w.ask(10), 3, 'everything may have changed');
    const x = world(); x.slow = 500; await x.ask(); x.t += 50; x.mc.touched([1]); assert.strictEqual(await x.ask(9000), 1); assert.strictEqual(await x.ask(21000), 2); x.t += 9000; x.mc.wrote(me); assert.strictEqual(await x.ask(10), 3, 'their own doing');
    x.mc.wrote(me); assert.strictEqual(await x.ask(100), 3, 'counted again and again while they press'); assert.strictEqual(await x.ask(1500), 4);
  });
  await test('what others wrote is counted once Mench\'s own number of seconds has gone by, and where nobody wrote anything after a minute', async () => {
    const w = world(); await w.ask(); w.v = 'moved'; assert.strictEqual(await w.ask(3000), 1); assert.strictEqual(await w.ask(16000), 1); assert.strictEqual(await w.ask(1100), 2);
    const x = world(); await x.ask(); assert.strictEqual(await x.ask(59000), 1); assert.strictEqual(await x.ask(1100), 2);
  });
  await test('what waits for the member is counted as soon as anybody wrote anything, and a page that waits for it hears when it is another number', async () => {
    let k = 4, asked = 0; const w = world({ CountConversationsWaiting: async () => { asked++; w.t += 2; return k; } }), hears = (nums = { messages: 4 }) => w.mc.others(site, me, nums, day); assert.strictEqual(await hears(), false); w.t += 1000; assert.strictEqual(await hears(), false); assert.strictEqual(asked, 1, 'nobody wrote anything');
    w.v = 'moved'; k = 5; assert.strictEqual(await hears(), true); assert.strictEqual(asked, 2); assert.strictEqual(await hears({ messages: 5 }), false); assert.strictEqual(asked, 2); w.v = 'again'; w.t += 10; assert.strictEqual(await hears({ messages: 5 }), false); assert.strictEqual(asked, 2, 'it rests as long as twelve countings'); w.t += 20; k = 6; assert.strictEqual(await hears({ messages: 5 }), true);
    assert.strictEqual(await hears({ saved: 99 }), false, 'how many there are is nothing anybody waits for'); const todo = world({ CountIntentsSaved: menucount.soon(async () => 7) }); assert.strictEqual(await todo.mc.others(site, me, { saved: 6 }, day), true, 'but what they have to do is, whichever list it stands in'); assert.strictEqual(w.n, 0); assert.strictEqual(await hears({}), false);
  });
  await test('one that takes long keeps no other waiting: the page is told when to ask again, and At Work waits for all of them', async () => {
    let go; const mc = menucount({ CountIntentsSaved: async () => 3, CountTasksOpen: () => new Promise(r => { go = () => r(7); }) }, { ready: 25 }), first = await mc.read(site, me, 'saved,tasks', day);
    assert.deepStrictEqual([first.counts, first.late], [{ saved: 3 }, ['tasks']], 'the one that is still being counted is said to be'); assert.ok(first.again >= 240 && first.again < 5000, String(first.again)); const whole = mc.read(site, me, 'saved,tasks', day, { whole: true }); go();
    assert.deepStrictEqual((await whole).counts, { saved: 3, tasks: 7 }); assert.ok((await mc.read(site, me, 'saved,tasks', day)).again > 50000, 'nothing is due, and the page is told to ask at once');
  });
  await test('the quickest are counted first, so that a number that takes long is not waited for by the one that was pressed', async () => {
    const w = { t: 1e6 }, order = [], takes = { CountTasksOpen: 500, CountFiles: 90, CountLicensed: 200, CountIntentsSaved: 5 }, mc = menucount(Object.fromEntries(Object.keys(takes).map(k => [k, async () => { order.push(k); w.t += takes[k]; return 1; }])), { now: () => w.t, ready: 25 }), ask = () => mc.read(site, me, 'tasks,drive,licenses,saved', day);
    await ask(); assert.deepStrictEqual(order.splice(0), Object.keys(takes)); w.t += 30000; mc.wrote(me); w.t += 5; await ask(); assert.deepStrictEqual([order[0], order[3]], ['CountIntentsSaved', 'CountTasksOpen']);
  });
  await test('a page hears when its member did something, here or on another device', async () => {
    const w = world(); assert.strictEqual(w.mc.mark(1), 0); await w.ask(); assert.strictEqual(w.mc.mark(1), 0); w.t += 5; w.mc.wrote(me); assert.strictEqual(w.mc.mark(1), w.t); assert.strictEqual((await w.mc.read(site, me, 'saved', day)).mark, w.mc.mark(1));
    w.t += 5; w.mc.saw(me); assert.strictEqual(w.mc.mark(1), w.t); assert.deepStrictEqual(w.mc.watched(), [1]); w.t += 200000; assert.deepStrictEqual(w.mc.watched(), [], 'a member who asks no more is still looked for');
  });
  await test('a message seen counts the messages anew, and nothing else', async () => {
    let messages = 0; const w = world({ CountConversationsWaiting: menucount.seen(async () => ++messages) }), both = async () => (await w.mc.read(site, me, 'saved,messages', day)).counts; await both(); w.t += 5; w.mc.saw(me); w.t += 5; assert.deepStrictEqual(await both(), { saved: 1, messages: 2 });
  });
  await test('a pin is counted by where it leads', async () => {
    const asked = [], mc = menucount({ pin: async (s, m, { of }) => { asked.push(of); return 12; } }), r = await mc.read(site, me, '/@Omar,/About,/app/@Tasks/x,nothing', day);
    assert.deepStrictEqual(r.counts, { '/@omar': 12, '/about': 12 }); assert.deepStrictEqual(asked.sort(), ['@omar', 'about']); assert.strictEqual(r.kinds['/about'], 'new', 'what is new under it, which waits as any other does'); assert.ok(r.means['/'], 'and what that is, is said once for every pin');
  });
  await test('every door that writes has the numbers counted anew, but for what is only seen, or asked for while writing', () => {
    const names = (code, from) => [...code.slice(code.indexOf(from), code.indexOf(']', code.indexOf(from))).matchAll(/'([^']+)'/g)].map(m => m[1]), still = [...names(server, 'const UNSAID = new Set(['), ...names(server, 'const STILL = new Set([')];      // (each is a door: doors.test.js)
    assert.ok(still.length > 8 && !still.some(k => ['act', 'react', 'intents', 'messages', 'tasks', 'spaces', 'manage', 'leftmenu', 'pins', 'vault'].includes(k)));
    assert.ok(/!STILL\.has\(door\.name\)[^\n]*countAnew\(me\)/.test(server) && /function countAnew\(me\) \{[^\n]* menuCount\.wrote\(me\);/.test(server));
    const page = fs.readFileSync(path.join(__dirname, '..', 'page', 'start.js'), 'utf8'); assert.ok(/if \(STILL\.has\(door\.name\)\) res\.setHeader\('x-mench-still', '1'\);/.test(server) && /if \(!got\.headers\.get\('x-mench-still'\)\) \{[^}]* setTimeout\(menuNums\); \}/.test(page), 'the answer says that nothing changed a number, and the page asks for its numbers after everything else it writes');
  });
  await test('read from Mench: an app shows the number it was placed under last, and a number placed in the other list as well is of that one', async () => {
    const E = { 1: 'NumbersThatWait', 2: 'NumbersOfHowMany', 3: 'AppsWithoutANumber', 10: 'CountTasksOpen', 11: 'CountIntentsSaved', 12: 'CountSunnyDays', 20: 'Tasks', 21: 'Saved', 22: 'Stats' }, of = [[2, 10, 99], [1, 10, 100], [2, 11, 101], [2, 12, 102], [10, 20, 103], [11, 21, 104], [12, 21, 105], [3, 22, 106]];
    const q = async (sql, p = []) => (/AS live/.test(sql) ? Object.entries(E).filter(([, h]) => p[0].includes('@' + low(h))).map(([id, h]) => ({ id, born: low(h), live: true })) : /^SELECT min/.test(sql) ? [] : of.filter(([list]) => p.some(x => [].concat(x).map(Number).includes(list))).map(([list, id, link]) => ({ list: String(list), id: String(id), born: low(E[id]), handle: E[id], name: 'About ' + E[id], link })));
    const was = await menucount.look(q); assert.deepStrictEqual([...was.of].map(([a, c]) => [a, c.born, c.kind]), [['tasks', 'counttasksopen', 'new'], ['saved', 'countsunnydays', 'total']]); assert.deepStrictEqual([...was.none], ['stats']);
    const mc = menucount({ CountTasksOpen: async () => 5, CountIntentsSaved: async () => 6 }), r = await mc.read(site, me, 'tasks,saved,stats', day); assert.deepStrictEqual([r.counts, r.kinds, r.means.tasks], [{ tasks: 5 }, { tasks: 'new' }, 'About CountTasksOpen']); assert.deepStrictEqual(mc.lacks(['tasks', 'saved', 'stats']), { counts: 3, unknown: ['CountSunnyDays'], silent: ['saved'] });
  });
  console.log(passed + ' menucount tests passed');
})();
