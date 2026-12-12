// Tests for health.js (Test Cases). Run: node health.test.js
// The server is stood in for by a few functions that answer as it would, so each case can be shown both passing and failing.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const health = require('./health');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const page = (more = {}) => ({ status: 200, type: 'text/html; charset=utf-8', bytes: 5000, ms: 12, text: '<html><head><title>Mench</title></head><body><script src="/app.js?v=1"></script></body></html>', data: null, location: '', ...more });
const json = (data, more = {}) => ({ status: 200, type: 'application/json', bytes: 200, ms: 9, text: '', data, location: '', ...more });

// A server where everything holds. `over` changes what one part answers; `asked` notes every question.
function world(over = {}) {
  const asked = { q: [], get: [] }, T0 = 1765270000000;
  let t = T0;
  const x = {
    now: () => t, started: T0 - 3600000, tick: ms => { t += ms; },
    state: { ready: true, trouble: '' },
    q: async (sql, args) => {
      asked.q.push({ sql, args });
      if (/pg_trigger/.test(sql)) return [{ on: 'O' }];
      if (/FROM \(SELECT id FROM mench\.links ORDER BY id DESC LIMIT 3000\)/.test(sql)) return [{ links: 0, users: 0, posts: 0 }];
      if (/pg_proc/.test(sql)) return [{ there: 3, held: 0 }];
      if (/SELECT id, time FROM mench\.chains ORDER BY id DESC LIMIT 1/.test(sql)) return [{ id: 507, time: new Date(T0 - 60000).toISOString() }];
      if (/NOT i\.indisvalid/.test(sql)) return [];
      if (/count\(\*\) AS n FROM pg_index/.test(sql)) return [{ n: 31 }];
      if (/pg_stat_activity/.test(sql)) return [];
      if (/SELECT p\.hashtag FROM mench\.posts/.test(sql)) return [{ hashtag: 'HelloWorld' }];
      return [{}];
    },
    get: async (p, opts = {}) => {
      asked.get.push({ path: p, ...opts });
      if (p === '/api/stats') return json({ chains: 1007, last: { id: 507, time: new Date(T0 - 60000).toISOString() } });
      if (p === '/mcp') return json({ error: 'sign in' }, { status: 401 });
      if (/^\/(api\.md|about\.md)$/.test(p)) return { status: 200, type: 'text/markdown; charset=utf-8', bytes: 900, ms: 5 };
      if (/^\/(llms\.txt|robots\.txt|healthz)$/.test(p)) return { status: 200, type: 'text/plain', bytes: 40, ms: 2 };
      if (p === '/api/v1/feed') return json({ posts: [{ hashtag: 'HelloWorld' }] });
      if (p === '/api/v1/posts/HelloWorld') return json({ hashtag: 'HelloWorld', lists: [{ list: 'Replies', name: 'Replies' }] });
      if (p === '/api/v1/users/MENCH') return json({ handle: 'MENCH', lists: [] });
      if (/^\/api\/v1/.test(p)) return opts.method && opts.method !== 'GET' ? json({ error: 'This needs a key' }, { status: 401 }) : /\/(me|source)$/.test(p) ? json({ error: 'This needs a key' }, { status: 401 }) : json({ ok: true });
      if (/^\/(api\/|site\.json|ledger\.json|openapi\.json|\.well-known\/)/.test(p)) return json({ ok: true });
      if (p === '/' && opts.host) return page({ text: page().text.replace('Mench', opts.host === 'atlascamp.org' ? 'Atlas Camp' : 'Mench') });
      if (p === '/loops') return { status: 302, type: '', bytes: 0, ms: 1, text: '', data: null, location: '/login?next=%2Floops' };
      return page();
    },
    keys: async () => ({ root: Buffer.alloc(32, 1) }), limits: [43513], room: () => ({ total: 4, idle: 3, waiting: 0, most: 8 }),
    sealedLeft: async () => 0, privates: async () => ({ id: 3600001, fields: 41 }),
    words: () => ({ want: 1087, held: 1087, lists: 47 }), icons: async () => ({ want: 57, missing: [] }), names: async () => ({ want: 240, missing: [] }), types: async () => ({ want: 30, missing: [] }),
    menu: async () => [{ says: {} }, { says: { follow: true } }, { says: { profile: true } }, { says: { button: true } }, { says: { button: true, visitor: true } }],
    importer: async () => ({ ready: true, lacks: [], connections: 2, running: 0, troubled: [], looked: t - 60000, every: 300000 }),
    pagesHeld: async () => ({ want: 32, missing: [] }), site: async () => ({ id: 1, handle: 'MENCH', name: 'Mench', host: 'mench.com' }),
    apps: async () => [{ handle: 'apps', name: 'Apps', cover: '🧩', about: 'The apps', path: '/apps', data: '/api/apps' }, { handle: 'Loops', name: 'Loops', cover: '', about: '', path: '/loops', data: '/api/loops' }, { handle: 'login', name: 'Login', cover: '', about: '', path: '/login', data: null }],
    endpoints: async () => [{ handle: 'APILedger', name: 'The ledger in numbers', cover: '', about: '', method: 'GET', path: '/api/v1/ledger', needs: 'none' }, { handle: 'APIMe', name: 'Who a key acts as', cover: '', about: '', method: 'GET', path: '/api/v1/me', needs: 'read' },
      { handle: 'APIWritePost', name: 'Publish a post', cover: '', about: '', method: 'POST', path: '/api/v1/posts', needs: 'write' }, { handle: 'APIPostList', name: 'Read a list of a post', cover: '', about: '', method: 'GET', path: '/api/v1/posts/{hashtag}/{list}', needs: 'none' },
      { handle: 'APIUserList', name: 'Read a list of a user', cover: '', about: '', method: 'GET', path: '/api/v1/users/{handle}/{list}', needs: 'none' }, { handle: 'APIReply', name: 'Reply', cover: '', about: '', method: 'POST', path: '/api/v1/posts/{hashtag}/replies', needs: 'write' }],
    sites: async () => [{ handle: 'MENCH', name: 'Mench', cover: '', about: '', host: 'mench.com' }, { handle: 'AtlasCamp', name: 'Atlas Camp', cover: '', about: '', host: 'atlascamp.org' }],
    email: async () => ({ set: true, sending: true, sandbox: false, max: 50000, sent: 152 }), texts: async () => ({ set: true, status: 'active' }),
    files: () => ({ ok: true, at: new Date(T0 - 3590000).toISOString(), where: 'bucket (us-west-2)', why: '', off: '' }), ffmpeg: async () => true,
    loops: () => t - 20000,
    named: async handles => Object.fromEntries(handles.filter(h => h !== 'TestChainRead').map(h => [h.toLowerCase(), { handle: h, name: h === 'TestChain' ? 'The Chain, renamed' : 'the ledger\'s name for ' + h, cover: '🔗', about: 'about ' + h }])),
    ...over
  };
  return { x, asked };
}
const caseOf = (r, handle) => r.groups.flatMap(g => g.cases).find(c => c.handle === handle);

(async () => {
  await test('what the ledger is asked to hold: the app, its two buttons, nine groups in order and a case for every check', async () => {
    const s = health.spec(), handles = s.users.map(u => u.handle.toLowerCase());
    assert.strictEqual(new Set(handles).size, handles.length, 'a handle is written twice');
    assert.strictEqual(s.users.length, 3 + health.GROUPS.length + health.GROUPS.reduce((n, g) => n + g[4].length, 0));
    assert.deepStrictEqual(s.users[0].under, [['apps'], ['InputsNothing'], ['RequireMemberApps'], ['SuperpowerOfAdministration']], 'the app is a page for administrators');
    health.GROUPS.forEach(([handle, , , , cases], i) => {
      assert.deepStrictEqual(s.users.find(u => u.handle === handle).under, [['TestCases', i + 1]]);
      cases.forEach(([h, name, cover, about], k) => { assert.deepStrictEqual(s.users.find(u => u.handle === h).under, [[handle, k + 1]]); assert.ok(name && cover && about.length > 20, h + ' says what it is'); assert.strictEqual(typeof health.RUN[h], 'function', h + ' has no check'); });
    });
    assert.deepStrictEqual(Object.keys(health.RUN).filter(h => !health.GROUPS.some(g => g[4].some(c => c[0] === h))), [], 'a check with no case');
    for (const u of s.users) assert.ok(/^[A-Za-z0-9]+$/.test(u.handle) && u.name && u.cover && u.bio, u.handle);
    assert.deepStrictEqual(health.GROUPS.filter(g => g[5]).map(g => g[5]), ['apps', 'endpoints', 'sites']);
  });

  await test('where everything holds, every case passes and the site is whole', async () => {
    const { x, asked } = world(), h = health(x), r = await h.run({ me: { id: 1 } });
    const failing = r.groups.flatMap(g => g.cases).filter(c => !c.ok).map(c => c.handle + ': ' + c.says);
    assert.deepStrictEqual(failing, []);
    assert.strictEqual(r.total, 31 + 3 + 6 + 2); assert.strictEqual(r.passed, r.total); assert.strictEqual(r.failed, 0); assert.strictEqual(r.healthy, 100);
    assert.deepStrictEqual(r.groups.map(g => g.handle), health.GROUPS.map(g => g[0]));
    assert.strictEqual(r.groups[0].name, 'The Chain, renamed', 'a group is called what the ledger calls it today');
    assert.strictEqual(caseOf(r, 'TestChainKept').name, 'the ledger\'s name for TestChainKept');
    assert.strictEqual(caseOf(r, 'TestChainRead').name, 'What the pages read is what the chain says', 'until the ledger holds a case it is called what the code calls it');
    assert.ok(asked.get.every(g => !g.method || g.method === 'GET' || /^\/(mcp|api\/v1\/)/.test(g.path)), 'only the API and the connector are asked with anything but GET');
    assert.ok(asked.q.every(c => !/\b(INSERT|UPDATE|DELETE|mench\.append)\b/i.test(c.sql)), 'nothing is written');
  });

  await test('what everyone else is told: how many pass, and no case', async () => {
    const { x } = world(), h = health(x), b = h.brief(await h.run());
    assert.deepStrictEqual(Object.keys(b), ['ok', 'at', 'total', 'passed', 'failed', 'healthy', 'groups']);
    assert.ok(b.groups.every(g => !('cases' in g) && !('about' in g) && typeof g.passed === 'number'));
    assert.ok(!JSON.stringify(b).includes('never changed or deleted'));
  });

  await test('the chain: the guard that keeps a written chain as it is has to be there and on', async () => {
    let c = caseOf(await health(world().x).run(), 'TestChainKept');
    assert.ok(c.ok && /a chain, once written, is never changed or deleted/.test(c.says), c.says);
    let w = world(); let q = w.x.q; w.x.q = async (sql, args) => /pg_trigger/.test(sql) ? [] : q(sql, args);
    c = caseOf(await health(w.x).run(), 'TestChainKept');
    assert.ok(!c.ok && /is not on the ledger/.test(c.says), c.says);
    w = world(); q = w.x.q; w.x.q = async (sql, args) => /pg_trigger/.test(sql) ? [{ on: 'D' }] : q(sql, args);
    c = caseOf(await health(w.x).run(), 'TestChainKept');
    assert.ok(!c.ok && /is switched off/.test(c.says), c.says);
    w = world(); q = w.x.q; w.x.q = async (sql, args) => /pg_proc/.test(sql) ? [{ there: 2, held: 0 }] : q(sql, args);
    c = caseOf(await health(w.x).run(), 'TestChainWriter');
    assert.ok(!c.ok && /2 of append, takedown and chains_guard were found/.test(c.says), c.says);
  });

  await test('each part that does not hold fails its own case, and says what it found', async () => {
    const fails = async (over, handle, says) => { const { x } = world(over), c = caseOf(await health(x).run({ me: { id: 1 } }), handle); assert.ok(!c.ok, handle + ' passed'); assert.ok(says.test(c.says), handle + ': ' + c.says); };
    await fails({ sealedLeft: async () => 3 }, 'TestNothingSealed', /3 member keys are still kept: something written before 10 December is still encrypted/);
    await fails({ sealedLeft: async () => 1 }, 'TestNothingSealed', /^1 member key is still kept/);
    await fails({ keys: async () => null }, 'TestSiteKeyReady', /could not be read: neither the setting MENCH_SITE_KEY nor a keyring/);
    await fails({ privates: async () => ({ id: 0, fields: 0 }) }, 'TestPrivateListed', /@PrivateValues is not on the ledger yet/);
    await fails({ room: () => ({ total: 8, idle: 0, waiting: 3, most: 8 }) }, 'TestDatabaseRoom', /3 pages are waiting for a connection: all 8 are taken/);
    await fails({ words: () => ({ want: 1087, held: 1080, lists: 47 }) }, 'TestWordsHeld', /7 of the 1087 texts/);
    await fails({ icons: async () => ({ want: 57, missing: ['IconLock'] }) }, 'TestIconsHeld', /1 icon has no user on the ledger: @IconLock/);
    await fails({ names: async () => ({ want: 240, missing: ['AIApps', 'Follow'] }) }, 'TestNamesHeld', /2 names the pages borrow have no user.*@AIApps, @Follow/);
    await fails({ types: async () => ({ want: 30, missing: ['pin (34513)'] }) }, 'TestTypesHeld', /pin \(34513\)/);
    await fails({ menu: async () => [] }, 'TestMenuHeld', /holds no @LeftMenu/);
    await fails({ menu: async () => [{ says: {} }, { says: { button: true } }] }, 'TestMenuHeld', /lacks the member's own profile, the button for a visitor/);
    await fails({ importer: async () => ({ ready: false, lacks: ['MinPrice', 'MaxPrice'], connections: 0, running: 0, troubled: [], looked: 0, every: 300000 }) }, 'TestModelHeld', /lacks 2 users of the model: MinPrice, MaxPrice/);
    await fails({ importer: async () => ({ ready: true, lacks: [], connections: 2, running: 0, troubled: [{ handle: 'GuestyCanada', why: 'its last import stopped on an error' }], looked: 1765270000000, every: 300000 }) }, 'TestImportsWhole', /@GuestyCanada: its last import stopped on an error/);
    await fails({ importer: async () => ({ ready: true, lacks: [], connections: 2, running: 0, troubled: [], looked: 1765270000000 - 1200000, every: 300000 }) }, 'TestUpdatesLooked', /last looked at 20 minutes ago/);
    await fails({ pagesHeld: async () => ({ want: 32, missing: ['/calendar'] }) }, 'TestAppsHeld', /1 page has no app on the ledger, so no address: \/calendar/);
    await fails({ email: async () => ({ set: false }) }, 'TestEmailGoes', /No AWS connection serves this site and no AWS key is set/);
    await fails({ email: async () => ({ set: true, sending: false }) }, 'TestEmailGoes', /stopped this account from sending/);
    await fails({ email: async () => ({ set: true, sending: true, max: 200, sent: 200 }) }, 'TestEmailGoes', /allowance of 200 emails is used up/);
    await fails({ texts: async () => ({ set: true, status: 'suspended' }) }, 'TestTextsGo', /account is suspended/);
    // through the connection the home site uses (Shervin, 12 December 2026): what stands in its way is said with the connection's name
    await fails({ texts: async () => ({ set: false }) }, 'TestTextsGo', /No Twilio connection serves this site/);
    await fails({ texts: async () => ({ set: true, via: 'OurTwilio', error: 'its Texts & Calls are not set to Read and write, so nothing is sent through it' }) }, 'TestTextsGo', /@OurTwilio cannot send a text: its Texts & Calls are not set to Read and write/);
    await fails({ files: () => ({ ok: false, at: new Date(1765270000000 - 60000).toISOString(), where: 'bucket (us-west-2)', why: 'AccessDenied (403)', off: '' }) }, 'TestFilesKept', /could not write to bucket \(us-west-2\) when it tried 60 seconds ago: AccessDenied \(403\)/);
    await fails({ ffmpeg: async () => false }, 'TestVideoRead', /ffmpeg is not on the server/);
    await fails({ loops: () => 1765270000000 - 600000 }, 'TestLoopsLooked', /last looked at 10 minutes ago/);
    const w = world(); w.x.state.ready = false; w.x.state.trouble = 'the database is connected but holds no ledger yet';
    assert.ok(/could not start whole: the database is connected but holds no ledger yet/.test(caseOf(await health(w.x).run(), 'TestStartedWhole').says));
  });

  await test('a key that may send but may not say how the account stands is no failure, and the sandbox is said', async () => {
    let c = caseOf(await health(world({ email: async () => ({ set: true, unasked: true }) }).x).run(), 'TestEmailGoes');
    assert.ok(c.ok && /not allowed to say how the account stands/.test(c.says), c.says);
    c = caseOf(await health(world({ email: async () => ({ set: true, sending: true, sandbox: true, max: 200, sent: 3 }) }).x).run(), 'TestEmailGoes');
    assert.ok(c.ok && /3 of 200 in the last day\. The account is still in the sandbox/.test(c.says), c.says);
  });

  await test('email and texts say what they go through: the connection the home site uses, or what the server was set up with', async () => {
    let c = caseOf(await health(world({ email: async () => ({ set: true, via: 'OurAWS', sending: true, max: 50000, sent: 12 }) }).x).run(), 'TestEmailGoes');
    assert.ok(c.ok && /Amazon SES is sending, through the connection @OurAWS: 12 of 50000 in the last day/.test(c.says), c.says);
    c = caseOf(await health(world({ email: async () => ({ set: true, sending: true, max: 50000, sent: 12 }) }).x).run(), 'TestEmailGoes');
    assert.ok(c.ok && /Amazon SES is sending, with the key set on the server: 12 of 50000/.test(c.says), c.says);
    c = caseOf(await health(world({ texts: async () => ({ set: true, via: 'OurTwilio', from: '+17785550123', status: 'active' }) }).x).run(), 'TestTextsGo');
    assert.ok(c.ok && /account is active, through the connection @OurTwilio, and texts go out from \+17785550123/.test(c.says), c.says);
    c = caseOf(await health(world({ texts: async () => ({ set: true, status: 'active' }) }).x).run(), 'TestTextsGo');
    assert.ok(c.ok && /account is active, with the account set on the server/.test(c.says), c.says);
  });

  await test('private values: nothing encrypted is left, the site key is read, and what stays private is listed', async () => {
    const r = await health(world().x).run();
    assert.ok(/Nothing on the ledger is encrypted/.test(caseOf(r, 'TestNothingSealed').says));
    assert.ok(/Read from the table mench\.keyring/.test(caseOf(r, 'TestSiteKeyReady').says), 'a ledger that still holds the table says so');
    // the key is a setting, and the table is gone (Shervin, 12 December 2026)
    assert.ok(/Read from the setting MENCH_SITE_KEY and kept nowhere in the database/.test(caseOf(await health(world({ keyKept: async () => 'setting' }).x).run(), 'TestSiteKeyReady').says));
    assert.ok(/A key for this run only/.test(caseOf(await health(world({ keyKept: async () => 'run' }).x).run(), 'TestSiteKeyReady').says));
    assert.ok(/@PrivateValues lists 41 fields and link types/.test(caseOf(r, 'TestPrivateListed').says));
  });
  await test('the post a visitor is shown is one everyone may read: a limited post is never asked for', async () => {
    const { x, asked } = world(); await health(x).run();
    const a = asked.q.find(k => /SELECT p\.hashtag FROM mench\.posts/.test(k.sql));
    assert.ok(a && /NOT EXISTS \(SELECT 1 FROM mench\.links l WHERE l\.post_in = p\.id AND l\.type = ANY\(\$1::bigint\[\]\)\)/.test(a.sql) && a.args[0][0] === 43513, a && a.sql);
  });

  await test('a page is its address answered as a page, or leading a visitor on', async () => {
    const s = health.shell;
    assert.ok(s(page(), '/apps').ok);
    assert.ok(s({ status: 302, location: '/login?next=%2Floops', ms: 2 }, '/loops').ok && /Leads on to \/login/.test(s({ status: 302, location: '/login?next=%2Floops', ms: 2 }, '/loops').says));
    assert.ok(/answered 500/.test(s(page({ status: 500 }), '/apps').says) && !s(page({ status: 500 }), '/apps').ok);
    assert.ok(/not as a page/.test(s(json({}), '/apps').says));
    assert.ok(/without the page's own script/.test(s(page({ text: '<html></html>' }), '/apps').says));
    assert.ok(s(page({ ms: 3500 }), '/apps').ok && /Answered in 3500 ms/.test(s(page({ ms: 3500 }), '/apps').says), 'how long it took is said, and is no failure');
    assert.ok(/was not answered: no answer in five seconds/.test(s({ status: 0, error: 'no answer in five seconds' }, '/apps').says));
  });

  await test('an app is a case: its address, and what its page reads, asked as the administrator who is looking', async () => {
    const { x, asked } = world(), me = { id: 1 }, r = await health(x).run({ me });
    const pages = r.groups.find(g => g.handle === 'TestPages').cases.filter(c => c.listed);
    assert.deepStrictEqual(pages.map(c => [c.handle, c.ok]), [['apps', true], ['Loops', true], ['login', true]]);
    assert.ok(/Answered in 12 ms; \/api\/apps in 9 ms/.test(pages[0].says), pages[0].says);
    assert.ok(/Leads on to \/login\?next=%2Floops, in 1 ms; \/api\/loops in 9 ms/.test(pages[1].says), pages[1].says);
    assert.strictEqual(asked.get.find(g => g.path === '/api/loops').me, me);
    assert.strictEqual(asked.get.find(g => g.path === '/loops').me, undefined, 'the address is asked as a visitor');
    const get = x.get, w = world({ get: async (p, o) => p === '/api/loops' ? json({ error: 'That did not work' }, { status: 500 }) : get(p, o) });
    const bad = (await health(w.x).run({ me })).groups.find(g => g.handle === 'TestPages').cases.find(c => c.handle === 'Loops');
    assert.ok(!bad.ok && /Its address answers, but \/api\/loops answered 500: That did not work/.test(bad.says), bad.says);
  });

  await test('an endpoint is a case: one that needs no key answers, one that needs a key refuses a caller without one', async () => {
    const { x } = world(), get = x.get, rows = r => r.groups.find(g => g.handle === 'TestAPI').cases.filter(c => c.listed);
    assert.deepStrictEqual(rows(await health(x).run()).map(c => [c.handle, c.ok, c.says.replace(/ in \d+ ms/, '')]), [['APILedger', true, 'GET /api/v1/ledger answered'], ['APIMe', true, 'GET /api/v1/me refuses a caller with no key'], ['APIWritePost', true, 'POST /api/v1/posts refuses a caller with no key'],
      ['APIPostList', true, 'GET /api/v1/posts/HelloWorld/Replies answered'], ['APIUserList', true, 'Nothing to ask for: /api/v1/users/MENCH names no list'], ['APIReply', true, 'POST /api/v1/posts/{hashtag}/replies refuses a caller with no key']]);
    const none = world({ get: async (p, o) => p === '/api/v1/feed' ? json({ posts: [] }) : get(p, o) });
    assert.strictEqual(rows(await health(none.x).run()).find(c => c.handle === 'APIPostList').says, 'Nothing to ask for: the feed lists no post');
    const open = world({ get: async (p, o) => p === '/api/v1/me' ? json({ handle: 'Shervin' }) : p === '/api/v1/ledger' ? json({ error: 'The ledger is not ready yet' }, { status: 503 }) : get(p, o) });
    const got = rows(await health(open.x).run());
    assert.ok(!got[0].ok && /answered 503: The ledger is not ready yet/.test(got[0].says), got[0].says);
    assert.ok(!got[1].ok && /answered 200 to a caller with no key, where it should refuse/.test(got[1].says), got[1].says);
  });

  await test('a site is a case: its home page answers under its own address, as itself', async () => {
    const { x, asked } = world(), rows = r => r.groups.find(g => g.handle === 'TestSites').cases;
    const got = rows(await health(x).run());
    assert.deepStrictEqual(got.map(c => [c.handle, c.ok]), [['MENCH', true], ['AtlasCamp', true]]);
    assert.ok(/atlascamp\.org answered as Atlas Camp/.test(got[1].says));
    assert.deepStrictEqual(asked.get.filter(g => g.path === '/' && g.host).map(g => g.host).sort(), ['atlascamp.org', 'mench.com']);
    const w = world({ sites: async () => [{ handle: 'Kazbah', name: 'Kazbah', cover: '', about: '', host: 'kazbah.io' }, { handle: 'Lost', name: 'Lost', cover: '', about: '', host: '' }] });
    const bad = rows(await health(w.x).run());
    assert.ok(!bad[0].ok && /kazbah\.io answered, but not under its own name, Kazbah/.test(bad[0].says), bad[0].says);
    assert.ok(!bad[1].ok && /gives @Lost no address/.test(bad[1].says), bad[1].says);
  });

  await test('a case that does not come back, or breaks, fails by itself and stops nothing else', async () => {
    const { x } = world({ sealedLeft: () => new Promise(() => {}), icons: async () => { throw new Error('relation "mench.users" does not exist'); } });
    const r = await health(x, { each: 60 }).run();
    assert.ok(/did not come back within/.test(caseOf(r, 'TestNothingSealed').says) && !caseOf(r, 'TestNothingSealed').ok);
    assert.ok(/The check itself failed: relation "mench.users" does not exist/.test(caseOf(r, 'TestIconsHeld').says));
    assert.strictEqual(r.failed, 2); assert.strictEqual(r.healthy, Math.floor((r.total - 2) * 1000 / r.total) / 10);
    assert.ok(r.healthy < 100, 'two failures are never rounded up to whole');
  });

  await test('a list of the ledger that cannot be read fails its group, and the rest is still checked', async () => {
    const { x } = world({ sites: async () => { throw new Error('no sites'); } }), r = await health(x).run();
    const g = r.groups.find(x$ => x$.handle === 'TestSites');
    assert.strictEqual(g.failed, 1); assert.ok(/could not be read from the ledger: no sites/.test(g.cases[0].says));
    assert.strictEqual(r.failed, 1);
  });

  await test('a run is kept for a while: two readers share one, Run Again makes another, and nobody else starts one', async () => {
    const { x, asked } = world(), h = health(x, { keep: 20000 }), runs = () => asked.q.filter(a => /pg_proc/.test(a.sql)).length;
    assert.strictEqual(h.last(), null);
    const [a, b] = await Promise.all([h.run(), h.run()]);
    assert.strictEqual(a, b); assert.strictEqual(runs(), 1);
    x.tick(10000); assert.strictEqual(await h.run(), a, 'still fresh');
    assert.strictEqual(await h.run({ fresh: true }) === a, false, 'Run Again'); assert.strictEqual(runs(), 2);
    x.tick(1000); await h.run({ fresh: true }); assert.strictEqual(runs(), 2, 'not more often than every three seconds');
    x.tick(30000); await h.run(); assert.strictEqual(runs(), 3);
    assert.strictEqual(h.last().total, a.total);
  });

  await test('every page this code draws says what it reads, or that it reads nothing', async () => {
    const src = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), from = src.indexOf('const APP_STATE = '), state = src.slice(from, src.indexOf('\n', from) + 20000);
    const pages = [...state.matchAll(/([a-z0-9]+): \['live', 'self'/g)].map(m => m[1]);
    const at = src.indexOf('const PAGE_DATA = '), table = src.slice(at, src.indexOf('function healthGet', at)), reads = [...table.matchAll(/([a-z0-9]+): (null|'\/api\/[^']*'|\(\) =>)/g)].map(m => m[1]);
    assert.ok(pages.length >= 30 && pages.includes('testcases'), 'the pages were not found in server.js');
    assert.deepStrictEqual(pages.filter(p => !reads.includes(p)), [], 'a page with no line in PAGE_DATA');
    assert.deepStrictEqual(reads.filter(p => !pages.includes(p)), [], 'a line in PAGE_DATA for a page that is not one');
  });

  await test('the page is given the ledger\'s names for the app and its two buttons, and has a view for it', async () => {
    const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), app = fs.readFileSync(path.join(__dirname, 'web', 'app.js'), 'utf8');
    for (const h of [health.APP.handle, health.AGAIN.handle, health.COPY.handle]) assert.ok(new RegExp('\\b' + h + ': 0\\b').test(server.slice(server.indexOf('const WORDS = '), server.indexOf('const WORDS = ') + 3000)), h + ' is not among the names the pages borrow');
    assert.ok(/testcases: 'TestCases'/.test(app) && /async testcases\(\) \{/.test(app) && /const PAGES = \[[^\]]*'testcases'/.test(app), 'the page does not draw it');
  });

  console.log('health: ' + passed + ' tests passed' + (process.exitCode ? ', some failed' : ''));
})();
