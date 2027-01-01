// Tests for apps/3904955.domains.js: the sites at their addresses, the menus, the search, the code that runs and how quick pages are. Run: node apps/3904955.domains.test.js
'use strict';
const assert = require('assert'), { RUN, ROWS } = require('./3904955.domains');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const page = (name = 'Mench', status = 200) => ({ status, type: 'text/html', ms: 9, text: '<title>' + name + '</title><script src="/app.js?v=1"></script>' }), json = data => ({ status: 200, data, ms: 8 }), T0 = Date.parse('2026-12-31T20:00:00Z');
const world = (over = {}) => ({ now: () => T0, code: () => 'abc1234', site: async () => ({ handle: 'MENCH', name: 'Mench' }), sites: async () => [{ handle: 'MENCH', name: 'Mench', host: 'mench.test', hosts: ['mench.test', 'www.mench.test'] }, { handle: 'Tea', name: 'Tea & Co', host: 'tea.test' }],
  get: async (p, o = {}) => (p === '/' ? page(o.host === 'tea.test' ? 'Tea &amp; Co' : 'Mench') : p === '/site.json' ? json({ menu: { list: [{ href: '/feed' }, { href: 'https://else.test' }] } }) : p === '/api/me' ? json({ entity: { menu: { list: [{ href: '/tasks' }] } } }) : page()), outside: async () => ({ ok: true, status: 200, why: '', days: 61 }), apps: async () => [{ handle: 'Feed', about: 'What is new', data: '/api/feed' }], ...over });
const site = async (over, k = 0) => (await ROWS.sites(world(over)))[k].run();
(async () => {
  await test('a site answers as itself and from outside at each of its addresses. One that is unreachable, or whose certificate ends soon, fails', async () => {
    const ok = await site({}); assert.ok(ok.ok && /www\.mench\.test \(certificate for 61 more days\)/.test(ok.says), ok.says); assert.ok((await site({}, 1)).ok, 'a name with a sign in it');
    const gone = await site({ outside: async h => (h === 'www.mench.test' ? { ok: false, status: 0, why: 'ENOTFOUND', days: null } : { ok: true, days: 61 }) }); assert.ok(!gone.ok && /www\.mench\.test \(ENOTFOUND\)/.test(gone.says), gone.says); const soon = await site({ outside: async () => ({ ok: true, status: 200, days: 3 }) }); assert.ok(!soon.ok && /in 3 days/.test(soon.says), soon.says);
    assert.ok(!(await site({ get: async () => page('Another') })).ok, 'under another name'); assert.ok((await site({ outside: async () => ({ ok: true, status: 200, days: null }) })).ok, 'a certificate that could not be read is no fault');
  });
  await test('every entry of a left menu is opened at its own site, also those an administrator alone has', async () => {
    const asked = []; const ok = await RUN.TestSitesMenus(world({ get: async (p, o) => { asked.push(o.host + p); return world().get(p, o); } }), { me: { id: 1 } }); assert.ok(ok.ok && /^4 entries/.test(ok.says), ok.says); assert.ok(asked.includes('tea.test/tasks') && asked.includes('mench.test/feed') && !asked.some(a => /else/.test(a)));
    const off = await RUN.TestSitesMenus(world({ get: async (p, o) => (p === '/tasks' && o.host === 'tea.test' ? page('', 404) : world().get(p, o)) }), { me: { id: 1 } }); assert.ok(!off.ok && /tea\.test\/tasks 404/.test(off.says) && !/mench\.test/.test(off.says), off.says); assert.ok(/has nothing in its/.test((await RUN.TestSitesMenus(world({ get: async p => (p === '/site.json' ? json({}) : page()) }), {})).says)); await assert.rejects(RUN.TestSitesMenus(world({ get: async (p, o) => (p === '/api/me' ? { status: 0, error: 'no answer' } : world().get(p, o)) }), { me: { id: 1 } }), /\/api\/me: no answer/, 'an entry only an administrator has would go unseen');
  });
  await test('what is there is found, and an app that says nothing of itself is named', async () => {
    const get = found => async p => (p === '/api/v1/feed' ? json({ intents: [{ hashtag: 'FourWords', title: 'How four words are found' }] }) : json({ hits: found.map(h => ({ h })) })); assert.ok((await RUN.TestSearchFinds(world({ get: get(['MENCH', 'FourWords']) }))).ok); const off = await RUN.TestSearchFinds(world({ get: get(['MENCH']) })); assert.ok(!off.ok && /How four words are found/.test(off.says), off.says);
    assert.ok((await RUN.TestAppsSayWhatTheyAre(world())).ok); assert.ok(/@Bare/.test((await RUN.TestAppsSayWhatTheyAre(world({ apps: async () => [{ handle: 'Bare', about: ' ' }] }))).says));
  });
  await test('newer code that is on its way is no fault until it is late', async () => {
    const n = (...list) => RUN.TestNewestCodeIsLive(world({ newest: async () => (list.length ? list.map(([sha, min]) => ({ sha, at: T0 - min * 60000 })) : null) })), old = ['abc1234ff', 900]; assert.ok((await n(old)).ok); assert.ok((await n(['fff0000ff', 5], old)).ok); assert.ok(!(await n(['fff0000ff', 90], old)).ok); assert.ok((await n()).ok, 'GitHub did not say');
    const stuck = await n(['fff0000ff', 2], ['eee0000ff', 20], ['ddd0000ff', 95], old); assert.ok(!stuck.ok && /95 minutes/.test(stuck.says), 'what comes after it makes a stuck deploy no younger'); assert.ok(!(await n(['fff0000ff', 2], ['ddd0000ff', 95])).ok, 'nor does code that is further back than what was asked for');
  });
  await test('a page that was held up by the others is quick alone, and one that is slow alone fails', async () => {
    const m = { seen: [{ handle: 'Feed', ms: 7000, ok: true, listed: true }, { handle: 'Fast', ms: 30, ok: true, listed: true }, { handle: 'Broken', ms: 9000, ok: false, listed: true }] }; assert.ok(RUN.TestPagesAreQuick.last); const ok = await RUN.TestPagesAreQuick(world(), m); assert.ok(ok.ok && /quick alone: @Feed 7\.0 s/.test(ok.says), ok.says);
    const slow = await RUN.TestPagesAreQuick(world({ get: async () => ({ status: 200, data: {}, ms: 6500 }) }), m); assert.ok(!slow.ok && /@Feed/.test(slow.says) && !/Broken/.test(slow.says), slow.says); assert.ok((await RUN.TestPagesAreQuick(world(), { seen: [] })).ok);
  });
  console.log('the sites: ' + passed + ' tests passed');
})();
