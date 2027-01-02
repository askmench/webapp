// Tests for apps/3904955.js (Mench Tests, born @TestCases). Run: node apps/3904955.test.js
// The server is stood in for by a few functions that answer as it would, so each case can be shown both passing and failing.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const health = require('./3904955');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const page = (more = {}) => ({ status: 200, type: 'text/html; charset=utf-8', bytes: 5000, ms: 12, text: '<html><head><title>Mench</title></head><body><script src="/app.js?v=1"></script></body></html>', data: null, location: '', ...more });
const json = (data, more = {}) => ({ status: 200, type: 'application/json', bytes: 200, ms: 9, text: '', data, location: '', ...more });

// The cases as Mench lists them: a group with a case for every check, and the three groups whose cases are the apps, the
// endpoints and the sites
const node = (h, kids = []) => ({ born: h.toLowerCase(), handle: h, name: 'Mench\'s name for ' + h, cover: '🔗', about: 'about ' + h, kids });
const TREE = node('TestCases', [node('TestInteractions', Object.keys(health.RUN).map(h => node(h))), node('TestPages'), node('TestAPI'), node('TestSites')]);

// A server where everything holds. `over` changes what one part answers; `asked` intents every question.
const NIGHT = (t, more = {}) => ({ at: new Date(t - 9 * 3600000).toISOString(), interactions: 4786026, blocks: [{ bytes: 200 * 1048576 }, { bytes: 40 * 1048576 }],
  caches: { at: new Date(t - 9 * 3600000).toISOString(), rows: ['entities', 'intents', 'links'].map((cache, i) => ({ cache, held: 100 + i, same: 100 + i, lacks: 0, extra: 0, differ: 0 })) }, ...more });
function world(over = {}) {
  const asked = { q: [], get: [] }, T0 = 1765270000000;
  let t = T0;
  const x = {
    now: () => t, started: T0 - 3600000, tick: ms => { t += ms; },
    state: { ready: true, trouble: '' },
    q: async (sql, args) => {
      asked.q.push({ sql, args });
      if (/pg_trigger/.test(sql)) return [{ on: 'O' }];
      // what came last keeps to the protocol (3904955.protocol.js), what is for some alone is there, and no key stands anywhere (3904955.access.js)
      if (/FROM \(SELECT l\.\* FROM mench\.active_links l ORDER BY l\.id DESC LIMIT \d+\) l WHERE|c\.replaces AS id|p\.body ~ \$1|l\.value ~ \$1/.test(sql)) return [];
      if (/lag\(time\)/.test(sql)) return [{ ahead: 0, back: 0, n: 20000 }];
      if (/FILTER \(WHERE c\.entity_app = 0\)/.test(sql)) return [{ n: 640, none: 0, last: null }];
      if (/pg_stat_user_tables/.test(sql)) return [{ name: 'active_links', live: 5000000, dead: 90000 }];
      if (/DISTINCT ON \(p\.entity_creator\)/.test(sql)) return [{ id: 77, hashtag: 'OnlyUs', body: 'What only the two of us are to read here' }];
      if (/FROM \(SELECT id FROM mench\.active_links ORDER BY id DESC LIMIT 3000\)/.test(sql)) return [{ links: 0, entities: 0, intents: 0 }];
      if (/pg_proc/.test(sql)) return [{ there: 3, held: 0 }];
      if (/SELECT id, time FROM mench\.interactions c ORDER BY id DESC LIMIT 1/.test(sql)) return [{ id: 507, time: new Date(T0 - 60000).toISOString() }];
      if (/NOT i\.indisvalid/.test(sql)) return [];
      if (/count\(\*\) AS n FROM pg_index/.test(sql)) return [{ n: 31 }];
      if (/max_connections/.test(sql)) return [{ used: 12, own: 9, most: 97, size: 3 * 1073741824 }];
      if (/pg_stat_activity/.test(sql)) return [];
      if (/SELECT p\.hashtag FROM mench\.active_intents/.test(sql)) return [{ hashtag: 'HelloWorld' }];
      if (/FROM mench\.interactions c WHERE c\.entity_creator = \$1 LIMIT 1/.test(sql)) return [];      // nothing of a trial is left
      return [{}];
    },
    get: async (p, opts = {}) => {
      asked.get.push({ path: p, ...opts });
      if (p === '/api/stats') return json({ total: { count: 1007 }, last: { id: 507, time: new Date(T0 - 60000).toISOString() } });
      if (p === '/mcp') return json({ error: 'sign in' }, { status: 401 });
      if (p === '/api/me') return json({ entity: opts.cookie ? { id: 1, handle: 'Shervin' } : null });
      if (p === '/site.json') return json({ menu: { list: [{ href: '/feed' }, { href: 'https://elsewhere.test' }] } });
      if (p === '/api/tasks' && !opts.me) return json({ signin: true });
      if (p === '/api/intents') return json({ ok: false, error: 'Sign in first' }, { status: 401 });
      if (p.startsWith('/api/phone/')) return json({ ok: true });
      if (/OnlyUs/.test(p)) return p.startsWith('/api/') ? json({ closed: true }) : page({ status: 404 });
      if (/^\/api\/search/.test(p)) return json({ entities: [{ handle: 'MENCH' }], intents: [{ hashtag: 'HelloWorld' }] });
      if (/^\/(api\.md|about\.md)$/.test(p)) return { status: 200, type: 'text/markdown; charset=utf-8', bytes: 900, ms: 5 };
      if (/^\/(llms\.txt|robots\.txt|healthz)$/.test(p)) return { status: 200, type: 'text/plain', bytes: 40, ms: 2 };
      if (p === '/api/v1/feed') return json({ intents: [{ hashtag: 'HelloWorld' }] });
      if (p === '/api/v1/intents/HelloWorld') return json({ hashtag: 'HelloWorld', lists: [{ list: 'Replies', name: 'Replies' }] });
      if (p === '/api/v1/entities/MENCH') return json({ handle: 'MENCH', lists: [] });
      if (/^\/api\/v1/.test(p)) return opts.method && opts.method !== 'GET' ? json({ error: 'This needs a key' }, { status: 401 }) : /\/(me|source)$/.test(p) ? json({ error: 'This needs a key' }, { status: 401 }) : json({ ok: true });
      if (/^\/(api\/|site\.json|numbers\.json|openapi\.json|\.well-known\/)/.test(p)) return json({ ok: true });
      if (p === '/' && opts.host) return page({ text: page().text.replace('Mench', opts.host === 'atlascamp.org' ? 'Atlas Camp' : 'Mench') });
      if (p === '/loops') return { status: 302, type: '', bytes: 0, ms: 1, text: '', data: null, location: '/login?next=%2Floops' };
      return page();
    },
    keys: async () => ({ root: Buffer.alloc(32, 1) }), limits: [43513], room: () => ({ total: 4, idle: 3, waiting: 0, most: 8 }),
    bareKeys: async () => 0, shared: async () => ({ groups: [], apart: 3 }), keyKept: () => 'setting', privates: async () => ({ id: 3600001, fields: 41 }),
    words: () => ({ want: 1087, held: 1087, lists: 47 }), icons: async () => ({ want: 57, missing: [] }), names: async () => ({ want: 240, missing: [], terms: 90, bare: [] }), types: async () => ({ want: 30, missing: [], loose: [] }),
    menuNumbers: async () => ({ counts: 53, unknown: [], silent: [] }), menu: async () => [{ says: {} }, { says: { profile: true } }, { says: { button: true } }, { says: { button: true, visitor: true } }],
    importer: async () => ({ ready: true, lacks: [], connections: 2, running: 0, troubled: [], looked: t - 60000, every: 300000 }),
    skills: () => ({ at: Date.now(), of: 47, held: 47, missing: [], troubles: [] }), whose: async () => ({ files: 900, entities: 170, strange: [], bare: [] }), lacking: () => [], pagesHeld: async () => ({ want: 32, missing: [] }), site: async () => ({ id: 1, handle: 'MENCH', name: 'Mench', host: 'mench.com' }),
    apps: async () => [{ handle: 'apps', name: 'Apps', cover: '🧩', about: 'The apps', path: '/apps', data: '/api/apps' }, { handle: 'Loops', name: 'Loops', cover: '', about: 'What runs by itself', path: '/loops', data: '/api/loops' }, { handle: 'login', name: 'Login', cover: '', about: 'The way in', path: '/login', data: null }],
    endpoints: async () => [{ handle: 'APINumbers', name: 'Mench in numbers', cover: '', about: '', method: 'GET', path: '/api/v1/numbers', needs: 'none' }, { handle: 'APIMe', name: 'Who a key acts as', cover: '', about: '', method: 'GET', path: '/api/v1/me', needs: 'read' },
      { handle: 'APIWritePost', name: 'Publish an intent', cover: '', about: '', method: 'POST', path: '/api/v1/intents', needs: 'write' }, { handle: 'APIPostList', name: 'Read a list of an intent', cover: '', about: '', method: 'GET', path: '/api/v1/intents/{hashtag}/{list}', needs: 'none' },
      { handle: 'APIUserList', name: 'Read a list of an entity', cover: '', about: '', method: 'GET', path: '/api/v1/entities/{handle}/{list}', needs: 'none' }, { handle: 'APIReply', name: 'Reply', cover: '', about: '', method: 'POST', path: '/api/v1/intents/{hashtag}/replies', needs: 'write' }],
    sites: async () => [{ handle: 'MENCH', name: 'Mench', cover: '', about: '', host: 'mench.com' }, { handle: 'AtlasCamp', name: 'Atlas Camp', cover: '', about: '', host: 'atlascamp.org' }],
    iphone: async () => ({ last: null, since: '', page: '' }), superpowers: async () => null, email: async () => ({ set: true, via: 'OurAWS', sending: true, sandbox: false, max: 50000, sent: 152 }), texts: async () => ({ set: true, via: 'OurTwilio', from: '+17785550123', status: 'active' }),
    files: () => ({ ok: true, at: new Date(T0 - 3590000).toISOString(), where: 'bucket (us-west-2)', why: '', off: '' }), ffmpeg: async () => true,
    loops: () => t - 20000,
    // the server finished its start, and took up what a restart cut short, fifty-eight minutes ago
    whole: () => T0 - 3500000, resumed: () => T0 - 3490000, wait: async () => {},
    jobs: async () => [{ key: 'JobLoops', called: '#RunEveryLoopInTime', state: 'ok', by: '', every: 20000, said: '' }, { key: 'JobAIBatches', called: '@JobAIBatches', state: 'running', by: '', every: 60000, said: '' }, { key: 'JobConnections', called: '@JobConnections', state: 'ok', by: '', every: 300000, said: '' }],
    loopsStand: async () => ({ loops: 4, paused: 1, open: 1, waiting: [], cut: 2, madeUp: 1 }),
    memory: () => ({ used: 310 * 1048576, heap: 140 * 1048576, most: 2048 * 1048576 }), lag: () => ({ mean: 4, max: 180, samples: 6 }),
    answers: () => ({ minutes: 15, total: 1200, bad: 0, last: [] }), errors: () => [],
    starts: async () => [{ at: new Date(T0 - 3500000).toISOString(), code: 'abc1234', server: 'x7k2p' }, { at: new Date(T0 - 9000000).toISOString(), code: '9f8e7d6', server: 'q1w2e' }], code: () => 'abc1234',
    // the journeys (apps/3904955.journeys.js), each part as the site answers when all is well
    trial: async work => work({ pool: {}, q: async sql => (/FROM mench\.active_entities/.test(sql) ? [{ id: 9, handle: 'TrialMember', name: 'Trial Member' }] : [{ hashtag: 'ATrial', refs: 1 }]) }), contact: async () => 'owner@example.com', app: async () => ({ id: 5, handle: 'TestCases' }),
    signIn: ({ sendEmail }) => ({ loginStart: async (site, { contact }) => { sendEmail(contact, 'Your code', '123456 is your code'); return { ok: true, ticket: 'slip' }; }, signup: async () => ({ ok: true, handle: 'TrialMember', cookie: 'mench_session=9' }),
      loginVerify: async (site, { contact, code, ticket }) => (code !== '123456' || ticket !== 'slip' ? { ok: false, error: 'wrong' } : contact === 'owner@example.com' ? { ok: true, cookie: 'mench_session=1; Path=/' } : { ok: true, fresh: true, ticket: 'pass' }) }),
    pub: { publish: async () => ({ id: 12, hashtag: 'ATrial' }) }, desk: () => { let done = false; return { create: async () => ({ ok: true, hashtag: 'ATask' }), setState: async () => { done = true; return { ok: true, state: 'Finished' }; }, list: async () => ({ tasks: [{ hashtag: 'ATask', done }] }) }; },
    copy: async () => ({ on: true, night: NIGHT(T0) }), numbers: async () => ({ asked: 466, held: 466, lost: [], missing: [] }), linksSay: async () => ({ asked: 95, held: 95, missing: [] }), chats: async () => [], opened: async () => null, untied: async () => ({ loops: { n: 31, bare: [] }, agents: { n: 406, bare: [] } }),
    answered: async () => ({ came: [4, 9, 31], missed: [{ kind: 'credit' }] }), guests: async () => ({ at: 0, list: 0 }),
    doors: () => ({ reads: [{ at: 'tasks', who: 'member' }, { at: 'feed', who: 'anyone' }], doors: [{ at: 'intents', who: 'member' }, { at: 'login', who: 'anyone' }] }), outsider: async () => ({ id: 8, handle: 'Newcomer' }), reachable: async () => [{ handle: 'Ada', ways: ['ada@example.com', '+17785550123'] }], keyForms: async () => ['sk- 32'],
    outside: async () => ({ ok: true, status: 200, why: '', days: 61 }), newest: async () => ({ sha: 'abc1234def', at: T0 - 3600000 }),
    tree: async () => TREE,
    ...over
  };
  return { x, asked };
}
const caseOf = (r, handle) => r.groups.flatMap(g => g.cases).find(c => c.handle === handle);

(async () => {

  await test('where everything holds, every case passes and the site is whole', async () => {
    const { x, asked } = world(), h = health(x), r = await h.run({ me: { id: 1 } });
    const failing = r.groups.flatMap(g => g.cases).filter(c => !c.ok).map(c => c.handle + ': ' + c.says);
    assert.deepStrictEqual(failing, []);
    assert.strictEqual(r.total, Object.keys(health.RUN).length + 3 + 6 + 2); assert.strictEqual(r.twice, 0); assert.strictEqual(r.passed, r.total); assert.strictEqual(r.failed, 0); assert.strictEqual(r.healthy, 100);
    assert.deepStrictEqual(r.groups.map(g => g.handle), ['TestInteractions', 'TestPages', 'TestAPI', 'TestSites']);
    assert.match(caseOf(r, 'TestNewestInteraction').says, /^1,007 /); assert.deepStrictEqual(r.groups.flatMap(g => g.cases).filter(c => /undefined|NaN|\[object/.test(c.says)).map(c => c.handle + ': ' + c.says), [], 'no test says a word of the machine');
    assert.strictEqual(caseOf(r, 'TestInteractionsKept').name, 'Mench\'s name for TestInteractionsKept');
    assert.ok(asked.get.every(g => !g.method || g.method === 'GET' || /^\/(mcp|api\/v1\/)/.test(g.path) || g.path === '/api/phone/page' || (!g.me && !g.cookie && g.path === '/api/intents')), 'only the API, the connector and the pages of a phone app are asked with anything but GET, and what turns a stranger away');
    assert.ok(asked.q.every(c => !/\b(INSERT|UPDATE|DELETE|mench\.append)\b/i.test(c.sql)), 'nothing is written');
  });

  await test('a run that goes on is there for whoever waits for it, and gone once it is done', async () => {
    const h = health(world().x); assert.strictEqual(h.going(), null); const r = h.run({ me: { id: 1 } }); assert.ok(h.going() instanceof Promise); assert.strictEqual(h.last(), null); const got = await r; assert.strictEqual(h.going(), null); assert.strictEqual(h.last(), got); assert.strictEqual(await h.run({ old: Infinity }), got, 'the last one is given however old it is');
  });
  await test('what everyone else is told: how many pass, and no case', async () => {
    const { x } = world(), h = health(x), b = h.brief(await h.run());
    assert.deepStrictEqual(Object.keys(b), ['ok', 'at', 'total', 'passed', 'failed', 'healthy', 'groups']);
    assert.ok(b.groups.every(g => !('cases' in g) && !('about' in g) && typeof g.passed === 'number'));
    assert.ok(!JSON.stringify(b).includes('never changed or deleted'));
  });

  await test('the interaction: the guard that keeps a written interaction as it is has to be there and on', async () => {
    let c = caseOf(await health(world().x).run(), 'TestInteractionsKept');
    assert.ok(c.ok && /an interaction, once written, is never changed or deleted/.test(c.says), c.says);
    let w = world(); let q = w.x.q; w.x.q = async (sql, args) => /pg_trigger/.test(sql) ? [] : q(sql, args);
    c = caseOf(await health(w.x).run(), 'TestInteractionsKept');
    assert.ok(!c.ok && /is not in the database/.test(c.says), c.says);
    w = world(); q = w.x.q; w.x.q = async (sql, args) => /pg_trigger/.test(sql) ? [{ on: 'D' }] : q(sql, args);
    c = caseOf(await health(w.x).run(), 'TestInteractionsKept');
    assert.ok(!c.ok && /is switched off/.test(c.says), c.says);
    w = world(); q = w.x.q; w.x.q = async (sql, args) => /pg_proc/.test(sql) ? [{ there: 2, held: 0 }] : q(sql, args);
    c = caseOf(await health(w.x).run(), 'TestInteractionWriter');
    assert.ok(!c.ok && /2 of append, takedown and interactions_guard were found/.test(c.says), c.says);
  });

  await test('each part that does not hold fails its own case, and says what it found', async () => {
    const fails = async (over, handle, says) => { const { x } = world(over), c = caseOf(await health(x).run({ me: { id: 1 } }), handle); assert.ok(!c.ok, handle + ' passed'); assert.ok(says.test(c.says), handle + ': ' + c.says); };
    const T = 1765270000000, copy = (over, on = true) => ({ copy: async () => ({ on, night: over && NIGHT(T, over) }) });
    await fails(copy({ at: new Date(T - 31 * 3600000).toISOString() }), 'TestInteractionsCopied', /^4,786,026 interactions lie locked in 2 files \(240 MB\), made 31 hours ago and read back\. A copy is made every night, so one is missing$/);
    await fails({ ...copy(null), started: T - 4 * 3600000 }, 'TestInteractionsCopied', /There is no copy of Mench in the bucket/);
    await fails(copy({ caches: { at: new Date(T).toISOString(), rows: [{ cache: 'links', held: 3000, same: 2999, lacks: 0, extra: 0, differ: 1 }] } }), 'TestInteractionCaches', /have come apart, .*links 2,999 \/ 3,000/);
    await fails(copy({ caches: { at: new Date(T).toISOString(), rows: [], open: ['SLetter', 'SPlan'] } }), 'TestClosedStays', /for is gone.*: #SLetter, #SPlan$/);
    await fails({ numbers: async () => ({ asked: 466, held: 465, lost: ['IntentsAnHour'], missing: [] }) }, 'TestNumbersThatDecide', /^@IntentsAnHour has no number on its list/); await fails({ numbers: async () => ({ asked: 466, held: 466, lost: [], missing: [], idle: ['oldlimit'] }) }, 'TestNumbersThatDecide', /nothing goes by them any more: @oldlimit$/);
    await fails({ untied: async () => ({ loops: { n: 31, bare: ['SendWhatIsDue'] }, agents: { n: 406, bare: ['PorterCarry'] } }) }, 'TestWhatWorksIsTied', /^2 intents of loops and agents name nothing of what they work with: #SendWhatIsDue, #PorterCarry\. Name there the app, the connector or the agent each needs, with what for$/);
    { const { x } = world(), at = h => new Date(x.now() - h * 3600000).toISOString(), chats = [{ handle: 'AChat', name: 'A Chat', active: at(2), knows: at(30) }, { handle: 'BChat', name: 'B Chat', active: at(2), knows: at(3) }, { handle: 'CChat', name: 'C Chat', active: at(300), knows: null }, { handle: 'DChat', name: 'D Chat', active: at(50), knows: null }];
      const r = caseOf(await health(world({ chats: async () => chats }).x).run({ me: { id: 1 } }), 'TestChatsKeepTheirMemory'); assert.ok(r.ok && r.waits && /^2 of the 3 chats that worked in the last 7 days did not write down what they know since: A Chat, D Chat$/.test(r.says), r.says);
      const fine = caseOf(await health(world({ chats: async () => chats.slice(1, 3) }).x).run({ me: { id: 1 } }), 'TestChatsKeepTheirMemory'); assert.ok(fine.ok && !fine.waits && /^All 1 chats/.test(fine.says), fine.says); }
    await fails({ linksSay: async () => ({ asked: 95, held: 94, missing: ['GenieAnswerSent'] }) }, 'TestWhatLinksSay', /^1 of the 95 entities that links say something by are not on Mench: @GenieAnswerSent$/);
    for (const over of [copy(null, false), copy(null)]) { const r = await health(world(over).x).run(); assert.ok(caseOf(r, 'TestInteractionsCopied').ok && caseOf(r, 'TestInteractionCaches').ok); }
    await fails({ bareKeys: async () => 3 }, 'TestNothingSealed', /^3 keys and tokens of connections are not locked$/);
    const two = { entities: ['Ann', 'Ann2'].map(handle => ({ handle })), share: ['Phone'] }, many = { entities: ['A', 'B', 'C', 'D', 'E'].map(handle => ({ handle })), share: [] };
    await fails({ shared: async () => ({ groups: [two, many], apart: 0 }) }, 'TestNobodyStandsTwice', /: @Ann = @Ann2, @A = @B = @C = @D …\. Merge each into one/);
    await fails({ bareKeys: async () => 1 }, 'TestNothingSealed', /^1 key or token of a connection is not locked$/);
    await fails({ keys: async () => null }, 'TestSiteKeyReady', /could not be read: the setting MENCH_SITE_KEY holds none/);
    await fails({ privates: async () => ({ id: 0, fields: 0 }) }, 'TestPrivateListed', /@PrivateValues is not on Mench yet/);
    await fails({ room: () => ({ total: 8, idle: 0, waiting: 3, most: 8 }) }, 'TestDatabaseRoom', /3 pages are waiting for a connection: all 8 are taken/);
    await fails({ words: () => ({ want: 1087, held: 1080, lists: 47 }) }, 'TestWordsHeld', /7 of the 1087 texts/);
    await fails({ icons: async () => ({ want: 57, missing: ['IconLock'] }) }, 'TestIconsHeld', /1 icon has no entity on Mench: @IconLock/);
    await fails({ names: async () => ({ want: 240, missing: ['AIApps', 'Follow'], terms: 90, bare: [] }) }, 'TestNamesHeld', /2 names the pages borrow have no entity.*@AIApps, @Follow/);
    await fails({ names: async () => ({ want: 240, missing: [], terms: 90, bare: ['Workspaces'] }) }, 'TestNamesHeld', /renaming changes nothing: @Workspaces/);
    await fails({ types: async () => ({ want: 30, missing: ['pin (34513)'], loose: [] }) }, 'TestTypesHeld', /pin \(34513\)/);
    await fails({ types: async () => ({ want: 30, missing: [], loose: ['@MergedInto', 'type 7666577'] }) }, 'TestTypesHeld', /@MergedInto, type 7666577/);
    await fails({ menu: async () => [] }, 'TestMenuHeld', /holds no @LeftMenu/);
    await fails({ menuNumbers: async () => ({ counts: 0, unknown: [], silent: ['stats'] }) }, 'TestMenuNumbers', /holds nothing the left menu could count/);
    await fails({ menuNumbers: async () => ({ counts: 53, unknown: ['CountSunnyDays'], silent: [] }) }, 'TestMenuNumbers', /nothing the server can count: @CountSunnyDays/);
    await fails({ menuNumbers: async () => ({ counts: 53, unknown: [], silent: ['newapp'] }) }, 'TestMenuNumbers', /nor among the apps without one: @newapp/);
    await fails({ menu: async () => [{ says: {} }, { says: { button: true } }] }, 'TestMenuHeld', /lacks the member's own profile, the button for a visitor/);
    await fails({ importer: async () => ({ ready: false, lacks: ['MinPrice', 'MaxPrice'], connections: 0, running: 0, troubled: [], looked: 0, every: 300000 }) }, 'TestModelHeld', /lacks 2 entities of the model: MinPrice, MaxPrice/);
    await fails({ importer: async () => ({ ready: true, lacks: [], connections: 2, running: 0, troubled: [{ handle: 'GuestyCanada', why: 'its last import stopped on an error' }], looked: 1765270000000, every: 300000 }) }, 'TestImportsWhole', /@GuestyCanada: its last import stopped on an error/);
    await fails({ importer: async () => ({ ready: true, lacks: [], connections: 2, running: 0, troubled: [], looked: 1765270000000 - 1200000, every: 300000 }) }, 'TestUpdatesLooked', /last looked at 20 minutes ago/);
    await fails({ pagesHeld: async () => ({ want: 32, missing: ['/calendar'] }) }, 'TestAppsHeld', /1 page has no app on Mench, so no address: \/calendar/);
    await fails({ skills: () => ({ at: Date.now(), of: 47, held: 46, missing: ['ReviewAnAnswer'], troubles: [{ skill: 'RankTheSameThings', why: 'it has to keep "ranks"' }] }) }, 'TestSkillsHeld', /#ReviewAnAnswer, #RankTheSameThings \(it has to keep "ranks"\)/);
    await fails({ lacking: () => ['nosuchsource'] }, 'TestSourcesHeld', /@nosuchsource/);
    await fails({ whose: async () => ({ files: 900, entities: 170, strange: ['apps/12.js'], bare: [] }) }, 'TestCodeMapped', /number of no entity on Mench: apps\/12\.js/); await fails({ whose: async () => ({ files: 900, entities: 170, strange: [], bare: ['treemap'] }) }, 'TestCodeMapped', /no file of it says their number: @treemap/);
    // the left menu on an iPhone, as GitHub pressed through it: what it found, and a night that tried nothing is no fault of the menu until there were a week of them
    const T0 = 1765270000000, night = (days, more = {}) => ({ page: 'https://gh/9', since: '', last: { at: new Date(T0 - days * 86400000).toISOString(), ok: true, page: 'https://gh/8', says: '7 of 7 work', ...more } }), on = async iphone => { const c = caseOf(await health(world({ iphone }).x).run(), 'TestMenuOnAnIPhone'); return [c.ok, c.says]; };
    await fails({ iphone: async () => night(.3, { ok: false, says: 'The handle on the bar brings up the whole menu: the whole menu did not come up' }) }, 'TestMenuOnAnIPhone', /it did not do as it should: The handle on the bar brings up the whole menu: .* What the iPhone showed: https:\/\/gh\/8$/); await fails({ iphone: async () => night(8) }, 'TestMenuOnAnIPhone', /It was not tried since \d{4}-\d\d-\d\d, as the iPhone did not answer: https:\/\/gh\/9$/); await fails({ iphone: async () => ({ last: null, since: new Date(T0 - 9 * 86400000).toISOString(), page: 'https://gh/9' }) }, 'TestMenuOnAnIPhone', /^It was not tried since/);
    assert.deepStrictEqual([(await on(async () => night(6))).join(' ').replace(/\d{4}-\d\d-\d\d/, 'a day'), (await on(async () => null))[0], (await on(async () => { throw new Error('GitHub answered 502'); })).join(' '), (await on(async () => ({ last: null, since: new Date(T0 - 86400000).toISOString(), page: 'https://gh/9' }))).join(' ')], ['true Tried on a day: 7 of 7 work', true, 'true GitHub did not say how the last night went: GitHub answered 502', 'true No night has tried it yet']);
    // ...and every superpower, as GitHub tried each
    await fails({ superpowers: async () => night(.3, { ok: false, says: 'Deleting: somebody does it who was not given it' }) }, 'TestEverySuperpower', /a door stood open that should be shut, or was shut that should be open: Deleting: somebody does it who was not given it\. All of it: https:\/\/gh\/8$/); await fails({ superpowers: async () => night(8) }, 'TestEverySuperpower', /^It was not tried since \d{4}-\d\d-\d\d: https:\/\/gh\/9$/); { const c = caseOf(await health(world({ superpowers: async () => night(1, { says: '66 superpowers were tried' }) }).x).run(), 'TestEverySuperpower'); assert.deepStrictEqual([c.ok, /: 66 superpowers were tried$/.test(c.says)], [true, true]); }
    await fails({ email: async () => ({ set: false }) }, 'TestEmailGoes', /No Amazon Web Services connection serves this site, so no sign-in code/);
    await fails({ email: async () => ({ set: true, via: 'OurAWS', sending: false }) }, 'TestEmailGoes', /stopped this account from sending/);
    await fails({ email: async () => ({ set: true, via: 'OurAWS', sending: true, max: 200, sent: 200 }) }, 'TestEmailGoes', /allowance of 200 emails is used up/);
    await fails({ texts: async () => ({ set: true, via: 'OurTwilio', from: '+17785550123', status: 'suspended' }) }, 'TestTextsGo', /account is suspended/);
    // through the connection the home site uses: what stands in its way is said with the connection's name
    await fails({ texts: async () => ({ set: false }) }, 'TestTextsGo', /No Twilio connection serves this site/);
    await fails({ texts: async () => ({ set: true, via: 'OurTwilio', error: 'its Texts & Calls are not set to Read and write, so nothing is sent through it' }) }, 'TestTextsGo', /@OurTwilio cannot send a text: its Texts & Calls are not set to Read and write/);
    await fails({ files: () => ({ ok: false, at: new Date(1765270000000 - 60000).toISOString(), where: 'bucket (us-west-2)', why: 'AccessDenied (403)', off: '' }) }, 'TestFilesKept', /could not write to bucket \(us-west-2\) when it tried 60 seconds ago: AccessDenied \(403\)/);
    await fails({ files: () => ({ ok: true, at: new Date(1765270000000).toISOString(), where: 'bucket (us-west-2)', why: '', off: '', keeps: 'The file store lets nothing be deleted' }) }, 'TestFilesKept', /lets nothing be deleted/);
    await fails({ ffmpeg: async () => false }, 'TestVideoRead', /ffmpeg is not on the server/);
    await fails({ loops: () => 1765270000000 - 600000 }, 'TestLoopsLooked', /last looked at 10 minutes ago/);
    const w = world(); w.x.state.ready = false; w.x.state.trouble = 'the database is connected but holds no Mench yet';
    assert.ok(/could not start whole: the database is connected but holds no Mench yet/.test(caseOf(await health(w.x).run(), 'TestStartedWhole').says));
  });

  await test('a key that may send but may not say how the account stands is no failure, and the sandbox is said', async () => {
    let c = caseOf(await health(world({ email: async () => ({ set: true, via: 'OurAWS', unasked: true }) }).x).run(), 'TestEmailGoes');
    assert.ok(c.ok && /not allowed to say how the account stands/.test(c.says), c.says);
    c = caseOf(await health(world({ email: async () => ({ set: true, via: 'OurAWS', sending: true, sandbox: true, max: 200, sent: 3 }) }).x).run(), 'TestEmailGoes');
    assert.ok(c.ok && /3 of 200 in the last day\. The account is still in the sandbox/.test(c.says), c.says);
  });

  await test('email and texts say which connection they go through', async () => {
    let c = caseOf(await health(world({ email: async () => ({ set: true, via: 'OurAWS', sending: true, max: 50000, sent: 12 }) }).x).run(), 'TestEmailGoes');
    assert.ok(c.ok && /Amazon SES is sending, through the connection @OurAWS: 12 of 50000 in the last day/.test(c.says), c.says);
    c = caseOf(await health(world({ texts: async () => ({ set: true, via: 'OurTwilio', from: '+17785550123', status: 'active' }) }).x).run(), 'TestTextsGo');
    assert.ok(c.ok && /account is active, through the connection @OurTwilio, and texts go out from \+17785550123/.test(c.says), c.says);
  });

  await test('private values: nothing encrypted is left, the site key is read, and what stays private is listed', async () => {
    const r = await health(world().x).run();
    assert.ok(/lies locked, older ones too/.test(caseOf(r, 'TestNothingSealed').says));
    assert.ok(/Read from the setting MENCH_SITE_KEY and kept nowhere in the database/.test(caseOf(await health(world({ keyKept: async () => 'setting' }).x).run(), 'TestSiteKeyReady').says));
    assert.ok(/A key for this run only/.test(caseOf(await health(world({ keyKept: async () => 'run' }).x).run(), 'TestSiteKeyReady').says));
    assert.ok(/@PrivateValues lists 41 fields/.test(caseOf(r, 'TestPrivateListed').says));
  });
  await test('the intent a visitor is shown is one everyone may read: a limited intent is never asked for', async () => {
    const { x, asked } = world(); await health(x).run();
    const a = asked.q.find(k => /SELECT p\.hashtag FROM mench\.active_intents/.test(k.sql));
    assert.ok(a && /NOT EXISTS \(SELECT 1 FROM mench\.active_links l WHERE l\.intent_in = p\.id AND l\.entity_type = ANY\(\$2::bigint\[\]\)\)/.test(a.sql) && a.args[1][0] === 43513, a && a.sql);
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
    assert.deepStrictEqual(rows(await health(x).run()).map(c => [c.handle, c.ok, c.says.replace(/ in \d+ ms/, '')]), [['APINumbers', true, 'GET /api/v1/numbers answered'], ['APIMe', true, 'GET /api/v1/me refuses a caller with no key'], ['APIWritePost', true, 'POST /api/v1/intents refuses a caller with no key'],
      ['APIPostList', true, 'GET /api/v1/intents/HelloWorld/Replies answered'], ['APIUserList', true, 'Nothing to ask for: /api/v1/entities/MENCH names no list'], ['APIReply', true, 'POST /api/v1/intents/{hashtag}/replies refuses a caller with no key']]);
    const none = world({ get: async (p, o) => p === '/api/v1/feed' ? json({ intents: [] }) : get(p, o) });
    assert.strictEqual(rows(await health(none.x).run()).find(c => c.handle === 'APIPostList').says, 'Nothing to ask for: the feed lists no intent');
    const open = world({ get: async (p, o) => p === '/api/v1/me' ? json({ handle: 'Shervin' }) : p === '/api/v1/numbers' ? json({ error: 'Mench is not ready yet' }, { status: 503 }) : get(p, o) });
    const got = rows(await health(open.x).run());
    assert.ok(!got[0].ok && /answered 503: Mench is not ready yet/.test(got[0].says), got[0].says);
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
    const { x } = world({ bareKeys: () => new Promise(() => {}), icons: async () => { throw new Error('relation "mench.active_entities" does not exist'); } });
    const r = await health(x, { each: 60 }).run();
    assert.ok(/did not come back within/.test(caseOf(r, 'TestNothingSealed').says) && !caseOf(r, 'TestNothingSealed').ok);
    assert.ok(/The check itself failed: relation "mench.active_entities" does not exist/.test(caseOf(r, 'TestIconsHeld').says));
    assert.strictEqual(r.failed, 2); assert.strictEqual(r.healthy, Math.floor((r.total - 2) * 1000 / r.total) / 10);
    assert.ok(r.healthy < 100, 'two failures are never rounded up to whole');
  });

  await test('a list of Mench that cannot be read fails its group, and the rest is still checked', async () => {
    const { x } = world({ sites: async () => { throw new Error('no sites'); } }), r = await health(x).run();
    const g = r.groups.find(x$ => x$.handle === 'TestSites');
    assert.strictEqual(g.failed, 1); assert.ok(/could not be read from Mench: no sites/.test(g.cases[0].says));
    assert.deepStrictEqual(r.groups.flatMap(g => g.cases).filter(c => !c.ok).map(c => c.handle), ['TestSitesMenus', 'TestSites'], 'and so does the case that opens the left menu of each');
  });

  await test('a case that fails is asked once more by itself: one held up by the run passes, and says what it found the first time', async () => {
    let n = 0;
    const base = world(), get = base.x.get, { x } = world({ get: async (p, o) => p === '/api/loops' && n++ === 0 ? { status: 0, error: 'no answer in five seconds' } : get(p, o) });
    const r = await health(x).run({ me: { id: 1 } }), c = r.groups.find(g => g.handle === 'TestPages').cases.find(k => k.handle === 'Loops');
    assert.ok(c.ok && c.again, c.says);
    assert.ok(/\/api\/loops in 9 ms\. Asked twice: the first time, Its address answers, but what the page asks for \(\/api\/loops\) was not answered: no answer in five seconds/.test(c.says), c.says);
    assert.strictEqual(r.twice, 1); assert.strictEqual(r.failed, 0); assert.strictEqual(r.healthy, 100);
    // one that fails both times is said as it was found the second time, and fails
    let asks = 0;
    const twice = world({ get: async (p, o) => p === '/api/loops' ? (asks++, json({ error: 'That did not work' }, { status: 500 })) : get(p, o) });
    const r2 = await health(twice.x).run({ me: { id: 1 } }), c2 = r2.groups.find(g => g.handle === 'TestPages').cases.find(k => k.handle === 'Loops');
    assert.ok(!c2.ok && !c2.again && /answered 500: That did not work/.test(c2.says) && !/Asked twice/.test(c2.says), c2.says);
    assert.strictEqual(asks, 2, 'asked a second time');
    assert.strictEqual(r2.twice, 0); assert.strictEqual(r2.failed, 1);
  });

  await test('a case that could not look yet is asked again when the others are done, and says that it was not looked at where it still could not', async () => {
    const { Later } = require('./3904955.says'), kids = ['Early', 'Never'].map(handle => ({ handle, name: handle, born: handle.toLowerCase(), cover: '', about: '' })), x = { now: () => 1, room: () => null, tree: async () => ({ kids: [{ handle: 'All', name: 'All', born: 'all', kids }] }) }; let n = 0, asked = [];
    const run = health(x, { cases: { Early: async () => { asked.push('Early'); if (!n++) throw new Later('Not looked at: still being read'); return { ok: false, says: 'Two are missing' }; }, Never: async () => { asked.push('Never'); throw new Later('Not looked at: still being read'); } } }), r = await run.run(), [early, never] = r.groups[0].cases;
    assert.deepStrictEqual(asked, ['Early', 'Never', 'Early', 'Never']); assert.deepStrictEqual([early.ok, early.unseen, early.says], [false, undefined, 'Two are missing'], 'what it finds then counts'); assert.deepStrictEqual([never.ok, never.unseen, never.says], [true, true, 'Not looked at: still being read']); assert.strictEqual(r.twice, 0, 'neither was held up by the others');
  });

  await test('what a run read is read afresh for the second asking, and many failures are not asked again', async () => {
    let looks = 0;
    const one = world({ importer: async () => (looks++ === 0 ? { ready: true, lacks: [], connections: 2, running: 0, troubled: [{ handle: 'GuestyCanada', cut: true, why: 'its import was cut short and has not been taken up again' }], looked: 1765270000000 - 60000, every: 300000 }
      : { ready: true, lacks: [], connections: 2, running: 1, troubled: [], looked: 1765270000000 - 60000, every: 300000 }) });
    const r = await health(one.x).run(), c = caseOf(r, 'TestImportsWhole');
    assert.ok(c.ok && c.again && /Imports under way: 1\. None stopped on an error\. Asked twice: the first time, @GuestyCanada: its import was cut short/.test(c.says), c.says);
    assert.strictEqual(looks, 2, 'the importer is asked once in the run and once more for the second asking');
    // a site where much fails is not asked everything twice: that is no moment's hold-up
    let asked = 0;
    const base = world(), get = base.x.get, many = world({ get: async (p, o) => /^\/api\/v1/.test(p) ? (p === '/api/v1/numbers' && asked++, { status: 0, error: 'no answer in five seconds' }) : get(p, o) });
    const r3 = await health(many.x, { again: 3 }).run();
    assert.ok(r3.failed > 3, 'failed: ' + r3.failed); assert.strictEqual(r3.twice, 0);
    assert.strictEqual(asked, 1, 'not asked again');
  });

  await test('the database has room: a wait for a connection that is over a second later was a moment\'s', async () => {
    let n = 0;
    const brief = world({ room: () => (n++ === 0 ? { total: 8, idle: 0, waiting: 2, most: 8 } : { total: 8, idle: 3, waiting: 0, most: 8 }) });
    let c = caseOf(await health(brief.x).run(), 'TestDatabaseRoom');
    assert.ok(c.ok && !c.again && /3 of 8 connections are free/.test(c.says), c.says);
    c = caseOf(await health(world({ room: () => ({ total: 8, idle: 0, waiting: 1, most: 8 }) }).x).run(), 'TestDatabaseRoom');
    assert.ok(!c.ok && /1 page is waiting for a connection: all 8 are taken/.test(c.says), c.says);
    // how many connections the database itself takes, and a change left half made
    const fails = async (rows, handle, says, hit) => { const w = world(), q = w.x.q; w.x.q = async (sql, args) => (hit.test(sql) ? rows : q(sql, args)); const k = caseOf(await health(w.x).run(), handle); assert.ok(!k.ok && says.test(k.says), handle + ': ' + k.says); };
    c = caseOf(await health(world().x).run(), 'TestDatabaseConnections');
    assert.ok(c.ok && /12 of 97 connections are in use, 9 of them this site's\. The database holds 3\.0 GB/.test(c.says), c.says);
    await fails([{ used: 90, own: 14, most: 97, size: 1073741824 }], 'TestDatabaseConnections', /90 of the 97 connections the database takes are in use, 14 of them this site's/, /max_connections/);
    assert.ok(caseOf(await health(world().x).run(), 'TestDatabaseTransactions').ok);
    await fails([{ min: 12, by: 'mench claims' }], 'TestDatabaseTransactions', /1 change to the database was left half made: 12 minutes ago, by mench claims/, /idle in transaction/);
  });

  await test('a server that is still starting: loops and the imports a restart cut short wait for the end of its start, and no longer', async () => {
    const T0 = 1765270000000, cutShort = async () => ({ ready: true, lacks: [], connections: 2, running: 0, troubled: [{ handle: 'GuestyCanada', cut: true, why: 'its import was cut short and has not been taken up again' }], looked: 0, every: 300000 });
    const starting = { started: T0 - 100000, whole: () => 0, resumed: () => 0, loops: () => 0, importer: cutShort, jobs: async () => [{ key: 'JobLoops', called: '#RunEveryLoopInTime', state: 'waiting', by: '', every: 20000, said: '' }] };
    let r = await health(world(starting).x).run();
    assert.ok(caseOf(r, 'TestLoopsLooked').ok && /still starting \(it began 2 minutes ago\): loops are looked at once it has, and a run whose minute came meanwhile is made up then/.test(caseOf(r, 'TestLoopsLooked').says), caseOf(r, 'TestLoopsLooked').says);
    assert.ok(caseOf(r, 'TestImportsWhole').ok && /Cut short by the restart, and taken up again as the server finishes starting: @GuestyCanada/.test(caseOf(r, 'TestImportsWhole').says), caseOf(r, 'TestImportsWhole').says);
    assert.ok(caseOf(r, 'TestJobsRun').ok && /1 wait for the server to finish starting/.test(caseOf(r, 'TestJobsRun').says), caseOf(r, 'TestJobsRun').says);
    assert.strictEqual(r.failed, 0, r.groups.flatMap(g => g.cases).filter(c => !c.ok).map(c => c.handle + ': ' + c.says).join('; '));
    // a start that does not end is a failure of each of them
    r = await health(world({ ...starting, started: T0 - 660000 }).x).run();
    assert.ok(!caseOf(r, 'TestLoopsLooked').ok && /has not finished starting \(it began 11 minutes ago\)/.test(caseOf(r, 'TestLoopsLooked').says), caseOf(r, 'TestLoopsLooked').says);
    assert.ok(!caseOf(r, 'TestImportsWhole').ok && /@GuestyCanada: its import was cut short/.test(caseOf(r, 'TestImportsWhole').says));
    assert.ok(!caseOf(r, 'TestJobsRun').ok && /#RunEveryLoopInTime were never set going, though the server started 11 minutes ago/.test(caseOf(r, 'TestJobsRun').says), caseOf(r, 'TestJobsRun').says);
    // once the server has taken up its imports, one still cut short is one; and an import that stopped on an error is one at any time
    r = await health(world({ importer: cutShort }).x).run();
    assert.ok(!caseOf(r, 'TestImportsWhole').ok);
    r = await health(world({ ...starting, importer: async () => ({ ready: true, lacks: [], connections: 1, running: 0, troubled: [{ handle: 'GuestyUSA', why: 'its last import stopped on an error' }], looked: 0, every: 300000 }) }).x).run();
    assert.ok(!caseOf(r, 'TestImportsWhole').ok && /@GuestyUSA: its last import stopped on an error/.test(caseOf(r, 'TestImportsWhole').says));
    // started, and still not looked at
    r = await health(world({ loops: () => 0, whole: () => T0 - 200000 }).x).run();
    assert.ok(!caseOf(r, 'TestLoopsLooked').ok && /have not been looked at since the server started/.test(caseOf(r, 'TestLoopsLooked').says));
  });

  await test('an error that came again and again is named with how often it did, and an interaction that names no app with which was the last', async () => {
    let c = caseOf(await health(world({ errors: () => [{ kind: '[ratings] no key for member …', times: 9 }] }).x).run(), 'TestErrorsQuiet');
    assert.ok(!c.ok && /9 times within a day: \[ratings\] no key for member …/.test(c.says), c.says);
    c = caseOf(await health(world({ errors: () => [{ kind: 'x is not a function, in taskRow (apps/1.page.js)', times: 3, app: ['Tasks'], on: ['iPhone', 'Mac'] }] }).x).run(), 'TestErrorsQuiet'); assert.ok(!c.ok && c.says.startsWith('Tasks broke 3 times within a day, on iPhone, Mac: x is not a function, in taskRow'), c.says);
    const w = world(), ask = w.x.q; w.x.q = async (sql, args) => (/WHERE c\.entity_app = 0/.test(sql) ? [{ n: '820', none: '2', last: '7931002' }] : ask(sql, args));
    c = caseOf(await health(w.x).run(), 'TestInteractionsNameTheirApp'); assert.ok(!c.ok && /^2 of the 820 interactions/.test(c.says) && /7931002/.test(c.says), c.says);
  });

  await test('background jobs: one that is late, stuck or failing is named with what it said; a paused one is said, and loops paused is a failure of its own', async () => {
    const job = (key, state, more = {}) => ({ key, called: '@' + key, state, by: '', every: 60000, said: '', ...more });
    let r = await health(world({ jobs: async () => [job('JobLoops', 'ok'), job('JobAIBatches', 'late'), job('JobGenieBilling', 'failing', { said: 'relation "mench.active_links" does not exist' }), job('JobTestCases', 'stuck')] }).x).run();
    let c = caseOf(r, 'TestJobsRun');
    assert.ok(!c.ok && /@JobAIBatches has not had its turn though its time came; @JobGenieBilling failed its last turns \(relation "mench.active_links" does not exist\); @JobTestCases has been at one turn for far too long/.test(c.says), c.says);
    r = await health(world({ jobs: async () => [job('JobLoops', 'ok'), job('JobAIBatches', 'paused', { by: 'Shervin' })] }).x).run();
    c = caseOf(r, 'TestJobsRun');
    assert.ok(c.ok && /1 jobs, each had its turn when it was due\. Paused in Background View: @JobAIBatches/.test(c.says), c.says);
    assert.ok(caseOf(r, 'TestLoopsLooked').ok);
    r = await health(world({ jobs: async () => [job('JobLoops', 'paused', { by: 'Shervin' })], loops: () => 1765270000000 - 900000 }).x).run();
    c = caseOf(r, 'TestLoopsLooked');
    assert.ok(!c.ok && /@Shervin paused loops in Background View: no loop runs by the clock until they are set going again/.test(c.says), c.says);
    assert.ok(!caseOf(await health(world({ jobs: async () => [] }).x).run(), 'TestJobsRun').ok);
    // a run that was cut off and is still not run again
    c = caseOf(await health(world().x).run(), 'TestLoopsWhole');
    assert.ok(c.ok && /4 loops, 1 paused, 1 running now\. Since this server started: 2 run again after being cut off, 1 made up after a restart/.test(c.says), c.says);
    c = caseOf(await health(world({ loopsStand: async () => ({ loops: 4, paused: 0, open: 2, waiting: ['MorningDigest', 'RentRoll'], cut: 0, madeUp: 0 }) }).x).run(), 'TestLoopsWhole');
    assert.ok(!c.ok && /2 runs were cut off and have not been run again: #MorningDigest, #RentRoll/.test(c.says), c.says);
    // a server that is still starting has not looked at its loops yet: the run the one before it left is taken up when it does
    c = caseOf(await health(world({ started: 1765270000000 - 100000, whole: () => 0, resumed: () => 0, loops: () => 0, jobs: async () => [job('JobLoops', 'waiting')], loopsStand: async () => ({ loops: 4, paused: 0, open: 1, waiting: ['MorningDigest'], cut: 0, madeUp: 0 }) }).x).run(), 'TestLoopsWhole');
    assert.ok(c.ok && /Cut off by the restart, and run again as the server finishes starting: #MorningDigest/.test(c.says), c.says);
    c = caseOf(await health(world({ loopsStand: async () => ({ loops: 4, paused: 0, open: 1, waiting: [], long: [{ hashtag: 'MorningDigest', minutes: 47 }], cut: 0, madeUp: 0 }) }).x).run(), 'TestLoopsWhole');
    assert.ok(!c.ok && /1 run has been going far longer than a run takes: #MorningDigest \(47 minutes\)/.test(c.says), c.says);
  });

  await test('the server itself: memory, how long it is held up, answers that are errors, and a start that holds', async () => {
    const T0 = 1765270000000, MB = 1048576, of = async (over, handle) => caseOf(await health(world(over).x).run(), handle);
    let c = await of({}, 'TestMemoryRoom');
    assert.ok(c.ok && /310 of 2048 MB in use \(15 %\), 140 MB of it what the code itself holds/.test(c.says), c.says);
    c = await of({ memory: () => ({ used: 490 * MB, heap: 300 * MB, most: 512 * MB }) }, 'TestMemoryRoom');
    assert.ok(!c.ok && /uses 490 of the 512 MB it may use \(96 %\)/.test(c.says), c.says);
    c = await of({}, 'TestServerPrompt');
    assert.ok(c.ok && /^At most 180 ms late in the last minute, 4 ms on average/.test(c.says), c.says);
    c = await of({ lag: () => ({ mean: 90, max: 7400, samples: 6 }) }, 'TestServerPrompt');
    assert.ok(!c.ok && /held up by its own work, and every page waited meanwhile: at most 7400 ms late in the last minute, 90 ms on average/.test(c.says), c.says);
    c = await of({ lag: () => ({ mean: 90, max: 7400, samples: 6 }), started: T0 - 80000, whole: () => 0, resumed: () => 0 }, 'TestServerPrompt');
    assert.ok(c.ok && /The server is starting, which holds it up: at most 7400 ms late/.test(c.says), c.says);
    c = await of({ lag: () => ({ mean: 0, max: 0, samples: 0 }) }, 'TestServerPrompt');
    assert.ok(c.ok && /Not measured yet/.test(c.says), c.says);
    c = await of({}, 'TestAnswersWhole');
    assert.ok(c.ok && /1200 answers in the last 15 minutes, 0 of them an error of the server/.test(c.says), c.says);
    c = await of({ answers: () => ({ minutes: 15, total: 1200, bad: 3, last: [{ at: '', path: '/api/timeline', status: 500 }] }) }, 'TestAnswersWhole');
    assert.ok(c.ok && /3 of them an error of the server \(500 \/api\/timeline\)/.test(c.says), 'a few among many are said, and are no failure: ' + c.says);
    c = await of({ answers: () => ({ minutes: 15, total: 900, bad: 0, early: 41, last: [] }) }, 'TestAnswersWhole');
    assert.ok(c.ok && /0 of them an error of the server\. 41 were told the server was not ready yet, while it started/.test(c.says), 'what a starting server answers is its start, and is counted apart: ' + c.says);
    c = await of({ answers: () => ({ minutes: 15, total: 200, bad: 31, last: [{ at: '', path: '/api/timeline', status: 500 }, { at: '', path: '/api/feed', status: 503 }] }) }, 'TestAnswersWhole');
    assert.ok(!c.ok && /31 of the 200 answers of the last 15 minutes were an error of the server\. The last: 500 \/api\/timeline, 503 \/api\/feed/.test(c.says), c.says);
    c = await of({}, 'TestServerSteady');
    assert.ok(c.ok && /Last started 58 minutes ago, on code abc1234\. Starts in the last hour: 1, 1 of them on the code running now/.test(c.says), c.says);
    const at = ms => new Date(T0 - ms).toISOString();
    c = await of({ starts: async () => [{ at: at(120000), code: 'abc1234', server: 'x7k2p' }, { at: at(900000), code: 'abc1234', server: 'x7k2p' }, { at: at(2400000), code: 'abc1234', server: 'x7k2p' }] }, 'TestServerSteady');
    assert.ok(!c.ok && /A server stopped by itself and was started again, in the last hour: x7k2p 3 times/.test(c.says), c.says);
    c = await of({ starts: async () => [1, 2, 3, 4, 5, 6].map(i => ({ at: at(i * 300000), code: 'abc1234', server: 's' + i })) }, 'TestServerSteady');
    assert.ok(!c.ok && /This code \(abc1234\) was started 6 times in the last hour/.test(c.says), c.says);
    c = await of({ starts: async () => [1, 2, 3, 4, 5, 6].map(i => ({ at: at(i * 300000), code: 'code' + i, server: 's' + i })) }, 'TestServerSteady');
    assert.ok(c.ok, 'six deploys in an hour are six starts on six codes: ' + c.says);
    c = await of({ starts: async () => [] }, 'TestServerSteady');
    assert.ok(c.ok && /No start is kept on Mench yet/.test(c.says), c.says);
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

  console.log('health: ' + passed + ' tests passed' + (process.exitCode ? ', some failed' : ''));
})();
