// The left menu's numbers (menucount.js): what waits for a member is drawn, how many an app holds is said on resting, and every page of its own says which it has
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const menucount = require('./menucount');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
(async () => {
  const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), store = fs.readFileSync(path.join(__dirname, 'apps', '6287.js'), 'utf8');
  const { KINDS, WAITS, MEANS } = menucount, totals = Object.keys(KINDS).filter(k => KINDS[k] === 'total');
  await test('every page of its own says what it holds in all, or that it has no such number (an app added to the menu has its count worked out)', () => {
    const from = store.indexOf('const APP_STATE = '), state = store.slice(from, store.indexOf('\n  };', from)), pages = [...state.matchAll(/([a-z0-9]+): \['live', '(?:self|tab)'/g)].map(m => m[1]);
    assert.ok(pages.length >= 25 && pages.includes('tasks') && pages.includes('pmsimporter'), 'the pages were not found in apps/6287.js');
    assert.deepStrictEqual(pages.filter(p => !(p in KINDS)), [], 'a page with no line in KINDS (menucount.js): say what it counts in all, or null; and what waits there in WAITS, if anything does');
    assert.deepStrictEqual(Object.keys(KINDS).filter(k => KINDS[k] === 'waits' && !WAITS[k]), [], 'an app whose one number is what waits, and nothing says what'); assert.deepStrictEqual(Object.keys(WAITS).filter(k => !(k in KINDS)), []);
  });
  // a number only where something waits, in the twelve apps that have something to wait for
  await test('twelve apps have a number where something waits, and no app has one for what it merely holds', () => {
    for (const k of ['notifications', 'messages', 'genieai', 'tasks', 'reservations', 'licenses', 'workspaces', 'payroll', 'geniebilling', 'pmsimporter', 'drive', 'loops']) assert.ok(WAITS[k], k);
    for (const k of ['search', 'saved', 'apps', 'myprofile', 'listings', 'people', 'channels', 'listingchannels', 'skill', 'calendar']) assert.ok(KINDS[k] === 'total' && !WAITS[k], k);
  });
  await test('each number is read somewhere, and said in words', () => {
    const at = server.indexOf("require('./menucount')({"), block = server.slice(at, server.indexOf('\n});', at)), [w, t] = [block.slice(block.indexOf('  waits: {'), block.indexOf('  totals: {')), block.slice(block.indexOf('  totals: {'))], read = s => [...s.matchAll(/\n    ([a-z0-9]+): async/g)].map(m => m[1]).sort();
    assert.deepStrictEqual(read(w), Object.keys(WAITS).filter(k => k !== 'notifications').sort(), 'what waits (the bell is counted on the page)'); assert.deepStrictEqual(read(t), totals.slice().sort(), 'how many there are'); assert.deepStrictEqual(Object.keys(MEANS).sort(), totals.slice().sort());
    for (const f of [...Object.values(WAITS), ...Object.values(MEANS)]) assert.ok(String(f()).trim().length > 5);
  });
  await test('what waits: only for the entries asked for and the apps that have such a number, kept a minute; one that could not be read is no number', async () => {
    let calls = 0; const site = { id: 2 }, me = { id: 1 };
    const mc = menucount({ waits: { tasks: async () => { calls++; return 3; }, loops: async () => 0, drive: async () => { throw new Error('x'); }, messages: async () => ({ pending: 2, chats: [{ key: 'ann', ids: ['9', '8'] }] }) }, totals: { tasks: async () => 106, search: async () => 5, channels: async () => 8.149 } });
    const r = await mc.read(site, me, 'tasks,loops,drive,messages,search,unknown', '2026-12-10'); assert.deepStrictEqual([r.counts, r.chats], [{ tasks: 3, loops: 0, drive: null, messages: 2 }, [{ key: 'ann', ids: ['9', '8'] }]]); assert.strictEqual(r.means.tasks, WAITS.tasks());
    await mc.read(site, me, 'tasks', '2026-12-10'); assert.strictEqual(calls, 1, 'read again within the minute'); mc.forget(me); await mc.read(site, me, 'tasks', '2026-12-10'); assert.strictEqual(calls, 2, 'what changed is read afresh');
    assert.deepStrictEqual([(await mc.read(site, null, 'tasks')).counts, await mc.total(site, null, 'tasks')], [{}, { totals: {}, means: {} }], 'nothing for a visitor');
    // how many there are: beside each tab of an app, and for the entry the pointer rests on. One that counts only what waits says that
    assert.deepStrictEqual(await mc.total(site, me, 'Tasks,channels,messages,stats,nothing'), { totals: { tasks: 106, channels: 8.1, messages: 2 }, means: { tasks: MEANS.tasks(), channels: MEANS.channels(), messages: WAITS.messages() } });
  });
  console.log(passed + ' menucount tests passed');
})();
