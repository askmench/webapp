// The left menu's numbers (menucount.js): every page of its own says what its number is, or that it has none
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const menucount = require('./menucount');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
(async () => {
  const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), store = fs.readFileSync(path.join(__dirname, 'apps', '6287.js'), 'utf8'), page = require('./pageparts').code();
  await test('every page of its own says what its number in the left menu is, or that it has none (an app added to the menu has its count worked out)', async () => {
    const from = store.indexOf('const APP_STATE = '), state = store.slice(from, store.indexOf('\n  };', from));
    const pages = [...state.matchAll(/([a-z0-9]+): \['live', 'self'/g)].map(m => m[1]), lines = Object.keys(menucount.KINDS);
    assert.ok(pages.length >= 25 && pages.includes('tasks') && pages.includes('pmsimporter'), 'the pages were not found in apps/6287.js');
    assert.deepStrictEqual(pages.filter(p => !lines.includes(p)), [], 'a page with no line in KINDS (menucount.js): say what its main count is, or null');
  });
  await test('the entries Shervin named have a number, and what is new is an alert', async () => {
    for (const k of ['search', 'notifications', 'messages', 'saved', 'tasks', 'apps', 'allaiagents', 'myprofile', 'pmsimporter', 'listings', 'people', 'reservations', 'listingchannels']) assert.ok(menucount.KINDS[k], k);
    assert.deepStrictEqual(Object.keys(menucount.KINDS).filter(k => menucount.KINDS[k] === 'new').sort(), ['messages', 'notifications', 'testcases']);
  });
  await test('the server reads each number it names, and the page asks for the entries it drew', async () => {
    const at = server.indexOf("require('./menucount')({"), block = server.slice(at, server.indexOf('\n});', at));
    for (const k of Object.keys(menucount.KINDS).filter(k => menucount.KINDS[k] && k !== 'notifications')) assert.ok(new RegExp('\\n  ' + k + ': async').test(block), 'no reader for ' + k);
    assert.ok(/name === 'menucounts'\) return json\(res, 200, me && !me\.viaKey \? await menuCount\.read\(site, me, arg\('for'\), arg\('day'\)\)/.test(server));
    assert.ok(/ask\('\/api\/menucounts\?for=' \+ keys\.map\(encodeURIComponent\)\.join\(','\) \+ '&day=' \+ pfToday\(\)\)/.test(page));
  });
  await test('a member\'s numbers: only what was asked, zero as 0, kept a minute, a failing reader is no number', async () => {
    let calls = 0;
    const mc = menucount({ saved: async () => { calls++; return 3; }, apps: async () => 0, tasks: async () => { throw new Error('x'); },
      messages: async () => ({ chats: [{ key: 'ann', ids: ['9', '8'] }] }) });
    const site = { id: 2 }, me = { id: 1 };
    const r = await mc.read(site, me, 'saved,apps,tasks,messages,unknown', '2026-12-10');
    assert.deepStrictEqual(r.counts, { saved: 3, apps: 0, tasks: null, messages: null }, 'zero is a number (shown 0); a reader that failed has none');
    assert.deepStrictEqual(r.chats, [{ key: 'ann', ids: ['9', '8'] }]);
    assert.strictEqual(r.kinds.messages, 'new');
    await mc.read(site, me, 'saved', '2026-12-10'); assert.strictEqual(calls, 1, 'read again within the minute');
    assert.deepStrictEqual((await mc.read(site, null, 'saved')).counts, {});
  });
  // Shervin, 10 December, 4:21 pm: where the pointer rests, a number says what it is
  await test('every number says in words what it counts, and the page shows it where the pointer rests', async () => {
    for (const k of Object.keys(menucount.KINDS).filter(k => menucount.KINDS[k])) { const m = menucount.MEANS[k]; assert.ok(m && String(m()).trim().length > 5, 'no words for ' + k); }
    assert.ok(/Upcoming confirmed reservations/.test(menucount.MEANS.reservations()) && /Active sources and notes/.test(menucount.MEANS.search()));
    const r = await menucount({ saved: async () => 3 }).read({ id: 2 }, { id: 1 }, 'saved', '2026-12-10');
    assert.strictEqual(r.means.saved, menucount.MEANS.saved()); assert.ok(r.means.notifications, 'the bell is counted on the page, and still said');
    assert.ok(/g\.means\[k\] \? g\.means\[k\] \+ ': ' \+ Number\(v\)\.toLocaleString\(\)/.test(page) && /b\.title = said; b\.setAttribute\('aria-label', said\)/.test(page));
  });
  console.log(passed + ' menucount tests passed');
})();
