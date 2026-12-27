// The left menu's numbers (menucount.js): every page of its own says what its number is, or that it has none
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const menucount = require('./menucount');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
(async () => {
  const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), store = fs.readFileSync(path.join(__dirname, 'apps', '6287.js'), 'utf8');
  await test('every page of its own says what its number in the left menu is, or that it has none (an app added to the menu has its count worked out)', async () => {
    const from = store.indexOf('const DRAWN = {'), state = store.slice(from, store.indexOf("    inside: '", from));
    const pages = [...state.matchAll(/'([a-z0-9 ]+)'/g)].flatMap(m => m[1].trim().split(' ')), lines = Object.keys(menucount.KINDS);
    assert.ok(pages.length >= 25 && pages.includes('tasks') && pages.includes('pmsimporter'), 'the pages were not found in apps/6287.js');
    assert.deepStrictEqual(pages.filter(p => !lines.includes(p)), [], 'a page with no line in KINDS (menucount.js): say what its main count is, or null');
  });
  await test('the entries Shervin named have a number, and what is new is an alert', async () => {
    for (const k of ['search', 'notifications', 'messages', 'saved', 'tasks', 'apps', 'allaiagents', 'myprofile', 'pmsimporter', 'listings', 'people', 'reservations', 'listingchannels']) assert.ok(menucount.KINDS[k], k);
    assert.deepStrictEqual(Object.keys(menucount.KINDS).filter(k => menucount.KINDS[k] === 'new').sort(), ['messages', 'notifications', 'testcases']);
  });
  await test('the server reads each number it names, and the page asks for the entries it drew', async () => {
    const at = server.indexOf("require('./menucount')({"), block = server.slice(at, server.indexOf('\n});', at));
    for (const k of Object.keys(menucount.KINDS).filter(k => menucount.KINDS[k])) assert.ok(new RegExp('\\n  ' + k + ': async').test(block), 'no reader for ' + k);
  });
  await test('a member\'s numbers: only what was asked, zero as 0, kept while nothing is written, a failing reader is no number', async () => {
    let calls = 0;
    const mc = menucount({ saved: async () => { calls++; return 3; }, apps: async () => 0, tasks: async () => { throw new Error('x'); },
      messages: async () => ({ chats: [{ key: 'ann', ids: ['9', '8'] }] }) });
    const site = { id: 2 }, me = { id: 1 };
    const r = await mc.read(site, me, 'saved,apps,tasks,messages,unknown', '2026-12-10');
    assert.deepStrictEqual(r.counts, { saved: 3, apps: 0, tasks: null, messages: null }, 'zero is a number (shown 0); a reader that failed has none');
    assert.deepStrictEqual(r.chats, [{ key: 'ann', ids: ['9', '8'] }]);
    assert.strictEqual(r.kinds.messages, 'new');
    await mc.read(site, me, 'saved', '2026-12-10'); assert.strictEqual(calls, 1, 'counted again though nothing was written');
    assert.deepStrictEqual((await mc.read(site, null, 'saved')).counts, {});
  });
  // where the pointer rests, a number says what it is
  await test('every number says in words what it counts, and the page shows it where the pointer rests', async () => {
    for (const k of Object.keys(menucount.KINDS).filter(k => menucount.KINDS[k])) { const m = menucount.MEANS[k]; assert.ok(m && String(m()).trim().length > 5, 'no words for ' + k); }
    assert.ok(/Upcoming confirmed reservations/.test(menucount.MEANS.reservations()) && /Active entities and intents/.test(menucount.MEANS.search()));
    const r = await menucount({ saved: async () => 3 }).read({ id: 2 }, { id: 1 }, 'saved', '2026-12-10');
    assert.strictEqual(r.means.saved, menucount.MEANS.saved()); assert.ok(r.means.notifications);
    assert.strictEqual((await menucount({ saved: async () => 3 }).read({ id: 2 }, { id: 1 }, 'saved', '2026-12-10', { said: true })).means, undefined, 'said again to a page that holds the words');
  });

  /* when a number is counted again: a clock and a ledger of our own, and a reader that says how often it was asked */
  const site = { id: 2 }, me = { id: 1 }, day = '2026-12-10';
  const world = (more = {}) => { const w = { t: 1e6, v: 0, n: 0, slow: 0 };
    w.mc = menucount({ saved: async () => { w.t += w.slow; return ++w.n; }, ...more }, { pulse: () => w.v, now: () => w.t, ready: 25 });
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
  await test('what others wrote is counted once the ledger\'s own number of seconds has gone by, and where nobody wrote anything after a minute', async () => {
    const w = world(); await w.ask(); w.v = 'moved'; assert.strictEqual(await w.ask(3000), 1); assert.strictEqual(await w.ask(16000), 1); assert.strictEqual(await w.ask(1100), 2);
    const x = world(); await x.ask(); assert.strictEqual(await x.ask(59000), 1); assert.strictEqual(await x.ask(1100), 2);
  });
  await test('one that takes long keeps no other waiting: the page is told when to ask again, and At Work waits for all of them', async () => {
    let go; const mc = menucount({ saved: async () => 3, tasks: () => new Promise(r => { go = () => r(7); }) }, { ready: 25 }), first = await mc.read(site, me, 'saved,tasks', day);
    assert.deepStrictEqual(first.counts, { saved: 3 }); assert.ok(first.again >= 240 && first.again < 5000, String(first.again)); const whole = mc.read(site, me, 'saved,tasks', day, { whole: true }); go();
    assert.deepStrictEqual((await whole).counts, { saved: 3, tasks: 7 }); assert.ok((await mc.read(site, me, 'saved,tasks', day)).again > 50000, 'nothing is due, and the page is told to ask at once');
  });
  await test('the quickest are counted first, so that a number that takes long is not waited for by the one that was pressed', async () => {
    const w = { t: 1e6 }, order = [], takes = { tasks: 500, drive: 90, licenses: 200, saved: 5 }, mc = menucount(Object.fromEntries(Object.keys(takes).map(k => [k, async () => { order.push(k); w.t += takes[k]; return 1; }])), { now: () => w.t, ready: 25 }), ask = () => mc.read(site, me, 'tasks,drive,licenses,saved', day);
    await ask(); assert.deepStrictEqual(order.splice(0), ['tasks', 'drive', 'licenses', 'saved']); w.t += 30000; mc.wrote(me); w.t += 5; await ask(); assert.deepStrictEqual([order[0], order[3]], ['saved', 'tasks']);
  });
  await test('a page hears when its member did something, here or on another device', async () => {
    const w = world(); assert.strictEqual(w.mc.mark(1), 0); await w.ask(); assert.strictEqual(w.mc.mark(1), 0); w.t += 5; w.mc.wrote(me); assert.strictEqual(w.mc.mark(1), w.t); assert.strictEqual((await w.mc.read(site, me, 'saved', day)).mark, w.mc.mark(1));
    w.t += 5; w.mc.saw(me); assert.strictEqual(w.mc.mark(1), w.t); assert.deepStrictEqual(w.mc.watched(), [1]); w.t += 200000; assert.deepStrictEqual(w.mc.watched(), [], 'a member who asks no more is still looked for');
  });
  await test('a message seen counts the messages anew, and nothing else', async () => {
    let messages = 0; const w = world({ messages: async () => ({ pending: ++messages, chats: [] }) }), both = async () => (await w.mc.read(site, me, 'saved,messages', day)).counts; await both(); w.t += 5; w.mc.saw(me); w.t += 5; assert.deepStrictEqual(await both(), { saved: 1, messages: 2 });
  });
  await test('a pin is counted by where it leads', async () => {
    const asked = [], mc = menucount({ pin: async (s, m, { of }) => { asked.push(of); return 12; } }), r = await mc.read(site, me, '/@Omar,/About,/app/@Tasks/x,nothing', day);
    assert.deepStrictEqual(r.counts, { '/@omar': 12, '/about': 12 }); assert.deepStrictEqual(asked.sort(), ['@omar', 'about']); assert.strictEqual(r.kinds['/about'], 'total');
  });
  await test('every door that writes has the numbers counted anew, but for what is only seen, or asked for while writing', () => {
    const names = (code, from) => [...code.slice(code.indexOf(from), code.indexOf(']', code.indexOf(from))).matchAll(/'([^']+)'/g)].map(m => m[1]), still = [...names(server, 'const UNSAID = new Set(['), ...names(server, 'const STILL = new Set([')];      // (each is a door: doors.test.js)
    assert.ok(still.length > 8 && !still.some(k => ['act', 'react', 'intents', 'messages', 'tasks', 'spaces', 'manage', 'mymenu', 'vault'].includes(k)));
    assert.ok(/!STILL\.has\(door\.name\)[^\n]*countAnew\(me\)/.test(server) && /function countAnew\(me\) \{[^\n]* menuCount\.wrote\(me\);/.test(server));
    const page = fs.readFileSync(path.join(__dirname, 'page', 'start.js'), 'utf8'), list = names(page, 'const STILL = new Set(['); assert.ok(list.length > 5); assert.deepStrictEqual(list.filter(k => !still.includes(k)), [], 'the page does not ask after it, and the server counts anew');
    assert.ok(/if \(!STILL\.has\(path\)\) menuNums\(\);/.test(page), 'a page no longer asks for its numbers after what it writes');
  });
  console.log(passed + ' menucount tests passed');
})();
