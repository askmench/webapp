// Tests for apps/3904955.access.js: who may see what, each case shown what it has to find. Run: node apps/3904955.access.test.js
'use strict';
const assert = require('assert'), { RUN, formOf } = require('./3904955.access');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const json = (data, status = 200) => ({ status, data, text: '' }), ROWS = [{ id: 5, hashtag: 'OnlyUs', body: 'What only the two of us are to read here\nand more of it' }];
const world = (over = {}) => ({ limits: [7], q: async sql => (/DISTINCT ON/.test(sql) ? ROWS : []), get: async p => (/\/api\/(intent|source)/.test(p) ? json({ closed: true }) : json({ signin: true })), outsider: async () => ({ id: 8 }), reachable: async () => [{ handle: 'Ada', ways: ['Ada@example.com', '+1 (778) 555-0123'] }], keyForms: async () => ['sk- 32', 'sk_live_ 20, AKIA 16'],
  doors: () => ({ reads: [{ at: 'tasks', who: 'member' }, { at: 'feed', who: 'anyone' }, { at: 'me/key', who: 'known' }], doors: [{ at: 'intents', who: 'member' }, { at: 'login', who: 'anyone' }] }), ...over });
(async () => {
  await test('an address that answers a stranger with anything but "sign in" is named, and one that is open to all is not asked', async () => {
    const asked = [], get = async (p, o = {}) => { asked.push((o.method || 'GET') + ' ' + p); return p === '/api/tasks' ? json({ signin: true }) : json({ error: 'no' }, 401); }; const ok = await RUN.TestStrangersAreTurnedAway(world({ get })); assert.ok(ok.ok && /2 addresses that give something and 1 that change something/.test(ok.says), ok.says); assert.deepStrictEqual(asked.sort(), ['GET /api/me/key', 'GET /api/tasks', 'POST /api/intents']);
    const open = await RUN.TestStrangersAreTurnedAway(world({ get: async p => (p === '/api/tasks' ? json({ signin: true, tasks: [1] }) : p === '/api/intents' ? json({ ok: true }) : json({}, 401)) })); assert.ok(!open.ok && /GET \/api\/tasks 200/.test(open.says) && /POST \/api\/intents 200/.test(open.says) && !/me\/key/.test(open.says), open.says);
  });
  await test('an intent that is for some alone is found wherever it is shown, and only its hashtag is said', async () => {
    assert.ok((await RUN.TestClosedToStrangers(world())).ok); const page = await RUN.TestClosedToStrangers(world({ get: async p => (p === '/OnlyUs.md' ? { status: 200, data: null, text: '# What only the two of us are to read here' } : json({ closed: true })) })); assert.ok(!page.ok && /#OnlyUs/.test(page.says) && !/two of us/.test(page.says), page.says);
    const other = await RUN.TestClosedToOthers(world({ get: async (p, o) => (o.me ? json({ intent: { title: 'What only the two of us are to read here' } }) : json({ closed: true })) })); assert.ok(!other.ok && /#OnlyUs/.test(other.says), other.says); assert.ok((await RUN.TestClosedToOthers(world({ outsider: async () => null }))).ok, 'with nobody to ask as, it is not tried');
  });
  await test('an address or a number on a page of its member is found, however the number is written, and never said', async () => {
    assert.ok((await RUN.TestContactsStayPrivate(world())).ok); for (const text of ['write to ada@EXAMPLE.com', 'call 778 555 0123']) { const r = await RUN.TestContactsStayPrivate(world({ get: async () => ({ status: 200, text, data: null }) })); assert.ok(!r.ok && /@Ada/.test(r.says) && !/example|555/i.test(r.says), r.says); }
  });
  await test('a phone app that is asked to sign in before anybody can, or that turns away whoever is in no space, is named by what it asked', async () => {
    const asked = [], ok = await RUN.TestPhonesAreAnswered(world({ outsider: async () => ({ id: 8, handle: 'Bo' }), get: async (p, o) => { asked.push([o.method || 'GET', p, o.me && o.me.handle].join(' ').trim()); return json({ ok: true }); } })); assert.ok(ok.ok, ok.says); assert.deepStrictEqual(asked.sort(), ['GET /api/phone/site', 'GET /api/phone/store', 'POST /api/phone/page', 'POST /api/phone/page Bo']);
    const shut = await RUN.TestPhonesAreAnswered(world({ outsider: async () => ({ id: 8, handle: 'Bo' }), get: async (p, o) => (p.endsWith('/site') ? json({ ok: true }) : p.endsWith('/store') ? json({ signin: true }) : o.me ? json({ ok: false }, 403) : json({ ok: true })) })); assert.ok(!shut.ok && /GET \/api\/phone\/store 200/.test(shut.says) && /POST \/api\/phone\/page 403 @Bo/.test(shut.says) && !/phone\/site/.test(shut.says), shut.says);
  });
  await test('a page that did not answer has shown nothing, and is no proof that it would not', async () => {
    const get = async () => ({ status: 0, error: 'no answer in five seconds' }); for (const [k, of] of [['TestClosedToStrangers', '#OnlyUs'], ['TestClosedToOthers', '#OnlyUs'], ['TestContactsStayPrivate', '@Ada']]) await assert.rejects(RUN[k](world({ get })), e => e.message === of + ': no answer in five seconds', k);
  });
  await test('a key is told from words by how it begins and how long it is, and where one stands is said without it', async () => {
    const form = new RegExp('(^|[^A-Za-z0-9_])(' + formOf(['sk- 32', 'sk_live_ 20, AKIA 16', 'PRIVATE KEY----- 0']) + ')'), a = n => 'a1B2'.repeat(20).slice(0, n); for (const k of ['sk-' + a(40), 'sk_live_' + a(24), 'AKIA' + 'A1B2'.repeat(4), '-----BEGIN RSA PRIVATE KEY-----']) assert.ok(form.test('see ' + k + ' here') && form.test(k), k); for (const w of ['sk-learn is a library', 'a skill of mine', 'task-' + a(40), 'my private key', 'AKIA is a word']) assert.ok(!form.test(w), w);
    const r = await RUN.TestNoKeyInTheOpen(world({ q: async (sql, args) => { if (/l\.value ~/.test(sql)) assert.ok(/NOT l\.value = ANY\(\$2/.test(sql) && args[1].length > 0, 'the forms themselves are no key'); return /p\.body ~/.test(sql) ? [{ hashtag: 'MyNotes' }] : []; } })); assert.ok(!r.ok && /#MyNotes/.test(r.says), r.says); assert.ok((await RUN.TestNoKeyInTheOpen(world({ q: async () => [] }))).ok); assert.ok((await RUN.TestNoKeyInTheOpen(world({ keyForms: async () => [], q: async () => { throw new Error('not asked'); } }))).ok);
  });
  console.log('who may see what: ' + passed + ' tests passed');
})();
