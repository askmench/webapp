// Tests for apps/5700030.js: what Render's answers become, what is asked of it, and what never leaves this file. Run: node apps/5700030.test.js
// How Render is asked is said by an intent on Mench: apps/3900164.said.test.json holds it, as it was on the day it was written.
'use strict';
const assert = require('assert');
const render = require('./5700030'), Said = require('./3900164.said');
const { PmsError } = require('./43017'), { about: of } = require('../tools/standin');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

const said = Said.read(require('./3900164.said.test.json').Render, n => ({ id: n.length, born: n.toLowerCase() }));
const KEY = 'rnd_abcdefghijklmnopqrstuvwx', SECRET = 'postgres://the-value-that-must-not-leave';
const svc = (id, name, more = {}) => ({ id, name, ownerId: 'tea-1', type: 'web_service', repo: 'https://github.com/askmench/webapp', branch: 'main', autoDeploy: 'yes', suspended: 'not_suspended', createdAt: '2026-12-03T10:00:00Z', updatedAt: '2026-12-09T17:33:00Z',
  serviceDetails: { url: 'https://' + name + '.onrender.com', plan: 'starter', region: 'oregon', runtime: 'node' }, ...more });
// A pretend Render: what it holds, what it was asked, and how it answers.
function pretend({ services = [svc('srv-1', 'mench'), svc('srv-2', 'genie')], fails = {} } = {}) {
  const domains = [], sent = [], deploys = [{ id: 'dep-2', status: 'live', trigger: 'new_commit', commit: { id: 'd8fcbb9' + '0'.repeat(33), message: 'Second\n\nbody' }, createdAt: '2026-12-09T17:32:40Z', finishedAt: '2026-12-09T17:33:10Z' }, { id: 'dep-1', status: 'deactivated', commit: { id: '5fee373' + '0'.repeat(33), message: 'First' }, createdAt: '2026-12-09T17:04:20Z' }];
  const j = (data, status = 200, headers = {}) => ({ status, data: data === undefined ? null : data, headers });
  const call = async (url, o) => {
    const u = new URL(url), p = u.pathname.replace(/^\/v1/, ''); sent.push({ method: o.method, path: p, query: u.search, body: o.body, auth: o.headers.authorization });
    if (fails[o.method + ' ' + p]) { const f = fails[o.method + ' ' + p]; if (f === 'silent') return { status: 0, data: null }; return typeof f === 'function' ? f(sent) : j(f.body, f.status, f.headers || {}); }
    if (o.headers.authorization !== 'Bearer ' + KEY) return j({ message: 'Unauthorized' }, 401);
    if (p === '/owners') return j([{ owner: { id: 'tea-2', name: 'Second', email: 'b@example.test', type: 'team' }, cursor: 'o2' }, { owner: { id: 'tea-1', name: 'First', email: 'a@example.test', type: 'entity' }, cursor: 'o1' }]);
    if (p === '/services') { const from = services.findIndex(s => s.id === u.searchParams.get('cursor')) + 1; return j(services.slice(from, from + 100).map(s => ({ service: s, cursor: s.id }))); }
    let m;
    if ((m = /^\/services\/([^/]+)$/.exec(p))) return j(services.find(s => s.id === m[1]));
    if (/\/deploys$/.test(p) && o.method === 'GET') return j(deploys.map(d => ({ deploy: d, cursor: d.id })));
    if (/\/deploys$/.test(p) && o.method === 'POST') return j({ id: 'dep-3', status: 'build_in_progress' }, 201);
    if (/\/env-vars$/.test(p)) return j([{ envVar: { key: 'DATABASE_URL', value: SECRET }, cursor: 'e1' }, { envVar: { key: 'MENCH_SECRET', value: SECRET }, cursor: 'e2' }]);
    if ((m = /^\/services\/srv-1\/custom-domains(?:\/([^/]+))?(\/verify)?$/.exec(p))) {      // a root domain brings its www, which is sent on to it
      const out = d => ({ id: 'cdm-' + d.name, name: d.name, domainType: d.name.startsWith('www.') ? 'subdomain' : 'apex', redirectForName: d.name.startsWith('www.') ? d.name.slice(4) : '', verificationStatus: d.ok ? 'verified' : 'unverified', createdAt: '2026-12-22T20:00:00Z' }), had = domains.find(d => d.name === m[1]);
      if (!m[1] && o.method === 'GET') return j(domains.map(d => ({ customDomain: out(d), cursor: d.name })));
      if (!m[1] && o.method === 'POST') { const name = o.body.name; if (domains.some(d => d.name === name)) return j({ message: 'custom domain already exists' }, 409); const made = [{ name }, { name: 'www.' + name }]; domains.push(...made); return j(made.map(out), 201); }
      if (!had) return j({ message: 'not found' }, 404);
      if (m[2]) { had.ok = true; return j(undefined, 202); }
      if (o.method === 'DELETE') { domains.splice(domains.indexOf(had), 1); return j(undefined, 204); }
      return j(out(had));
    }
    if (p === '/logs') return j({ hasMore: true, logs: [{ id: 'l1', timestamp: '2026-12-09T17:33:52Z', message: 'clientIP="203.0.113.7" requestID="b9" responseTimeMS=37', labels: [{ name: 'type', value: 'request' }, { name: 'method', value: 'GET' }, { name: 'path', value: '/api/intent/x?secret=1' }, { name: 'statusCode', value: '200' }] }] });
    if (/\/(restart|suspend|resume|rollback|cancel)$/.test(p)) return j(/rollback|cancel/.test(p) ? { id: 'dep-4', status: /cancel/.test(p) ? 'canceled' : 'update_in_progress' } : undefined, /restart/.test(p) ? 200 : 202);
    return j({ message: 'not found' }, 404);
  };
  const A = render.on(Said.adapter(said, { born: 'render', name: 'Render' }, { call, gap: 0, sleep: async () => {} }));
  return { A, sent, client: A.open({ lane: 'test', creds: { pmsapikey: KEY } }), act: k => A.acts.find(a => a.key === k) };
}
const refused = async (work, like) => { try { await work(); } catch (e) { assert.ok(e instanceof PmsError, 'refused in words, not with a fault: ' + e.message); assert.ok(like.test(e.message), e.message); return e; } assert.fail('it was not refused'); };

(async () => {
  await test('a service becomes the one shape, and its repository is its owner and name alone', () => {
    assert.deepStrictEqual(said.wrong, []); const service = pretend().A.kinds[0].shape, r = service({ service: svc('srv-1', 'mench'), cursor: 'c' });
    assert.deepStrictEqual(r.fields, { Title: 'mench', ServiceType: 'Web service', ServicePlan: 'starter', Region: 'oregon', Runtime: 'node', WebAddress: 'https://mench.onrender.com', Repository: 'askmench/webapp', Branch: 'main', AutoDeploy: 'Yes', Active: 'Yes', CreatedAt: '2026-12-03T10:00:00.000Z', UpdatedAt: '2026-12-09T17:33:00.000Z' });
    assert.deepStrictEqual([r.id, r.name], ['srv-1', 'mench']);
    const off = service(svc('srv-9', 'x', { suspended: 'suspended', autoDeploy: 'no', type: 'cron_job' })).fields; assert.deepStrictEqual([off.Active, off.AutoDeploy, off.ServiceType], ['No', 'No', 'Cron job']); assert.strictEqual(service(svc('srv-8', 'y', { type: 'something_new' })).fields.ServiceType, 'something_new', 'a word nothing is said of stands as it is');
    assert.strictEqual(service({}), null); assert.strictEqual(service(null), null); const repoOf = repo => service(svc('srv-1', 'x', { repo })).fields.Repository;
    // an address that carries a token keeps nothing of it; one that is not a code host is not kept at all
    assert.strictEqual(repoOf('https://x-access-token:ghs_secret@github.com/askmench/webapp.git'), 'askmench/webapp');
    assert.strictEqual(repoOf('git@github.com:askmench/webapp.git'), 'askmench/webapp');
    assert.strictEqual(repoOf('https://example.test/a/b'), undefined);
  });

  await test('a line of a log loses the address of whoever asked, and a request is said by its method, path and status', () => {
    const l = render.line({ timestamp: '2026-12-09T17:33:52Z', message: 'clientIP="203.0.113.7" requestID="b9" responseTimeMS=37', labels: [{ name: 'type', value: 'request' }, { name: 'method', value: 'GET' }, { name: 'path', value: '/api/intent/x?token=abc' }, { name: 'statusCode', value: '200' }] });
    assert.strictEqual(l.says, 'GET /api/intent/x 200 requestID="b9" responseTimeMS=37'); assert.ok(!/203\.0\.113\.7|token=abc/.test(JSON.stringify(l)));
    assert.strictEqual(render.line({ timestamp: 'x', message: '\u001b[32m==>\u001b(B\u001b[m Running' }).says, '==> Running');
    assert.strictEqual(render.line({}), null);
  });

  await test('a key is tried by how it looks before anything is asked', () => {
    const { A } = pretend();
    assert.strictEqual(A.looksRight({ pmsapikey: KEY }), ''); assert.strictEqual(A.looksRight({ pmsapikey: 'sk-something-else-0000000000' }), 'That does not look like a key of Render: one begins with rnd_'); assert.ok(A.looksRight({ pmsapikey: '' }));
    assert.strictEqual(A.keyed, true); assert.deepStrictEqual(A.asks.map(a => [a.key, a.born]), [['pmsapikey', 'pmsapikey']]); assert.deepStrictEqual([A.born, A.hosts, A.before, A.pace], ['Render', ['api.render.com'], ['api.render.com'], { PMSServices: 30 }]);
  });

  await test('the account is the workspaces the key opens, known by the first of them', async () => {
    const { A, client } = pretend();
    assert.deepStrictEqual(await A.account(client), { id: 'tea-1', name: 'First, Second', email: 'a@example.test', raw: { workspaces: 2, type: 'entity' } });
  });

  await test('every service is read, a hundred at a time, and the one kind is services', async () => {
    const many = Array.from({ length: 130 }, (_, i) => svc('srv-' + i, 's' + i)), { A, client, sent } = pretend({ services: many });
    const got = await A.kinds[0].read(client);
    assert.strictEqual(got.total, 130); assert.strictEqual(got.exact, true); assert.strictEqual(A.kinds[0].born, 'PMSServices'); assert.strictEqual(A.kinds.length, 1);
    assert.deepStrictEqual(sent.filter(s => s.path === '/services').map(s => s.query), ['?includePreviews=false&limit=100', '?includePreviews=false&limit=100&cursor=srv-99', '?includePreviews=false&limit=100&cursor=srv-129'], 'until nothing more comes');
    assert.deepStrictEqual(A.sends, { PMSServices: true });
  });

  await test('the value of an environment variable never leaves this file', async () => {
    const { client, act, A } = pretend(), all = [];
    assert.deepStrictEqual(await act('environment_names').run(client, { service: 'mench' }), { service: 'mench', names: ['DATABASE_URL', 'MENCH_SECRET'] });
    for (const a of A.acts.filter(x => !x.plan)) all.push(await a.run(client, { service: 'mench' }));
    all.push(await A.holds(client), await client.envNames('srv-1'));
    assert.ok(!JSON.stringify(all).includes(SECRET) && !/the-value/.test(JSON.stringify(all)));
    assert.ok(!Object.keys(client).some(k => /env/i.test(k) && k !== 'envNames'), 'nothing of the client reads the values');
  });

  await test('what a model reads: services, one service, deploys and logs', async () => {
    const { client, act } = pretend();
    assert.deepStrictEqual((await act('services').run(client, {})).services.map(s => [s.id, s.name, s.repository, s.suspended]), [['srv-1', 'mench', 'askmench/webapp', false], ['srv-2', 'genie', 'askmench/webapp', false]]);
    const d = await act('deploys').run(client, { service: 'srv-1' });
    assert.deepStrictEqual(d.deploys[0], { id: 'dep-2', status: 'live', trigger: 'new_commit', commit: 'd8fcbb9' + '0'.repeat(33), message: 'Second', created: '2026-12-09T17:32:40.000Z', finished: '2026-12-09T17:33:10.000Z' });
    const l = await act('logs').run(client, { service: 'MENCH', minutes: 5, type: 'request', level: 'nonsense' });
    assert.strictEqual(l.older_lines_left, true); assert.ok(!/203\.0\.113\.7|secret=1/.test(JSON.stringify(l)));
  });

  await test('a service is meant by its id, or by its name when one alone goes by it', async () => {
    const { client, act } = pretend({ services: [svc('srv-1', 'mench'), svc('srv-2', 'Mench'), svc('srv-3', 'other')] });
    await refused(() => act('service').run(client, { service: 'mench' }), /2 services are called mench/);
    await refused(() => act('service').run(client, { service: 'nothing' }), /holds no service called nothing/);
    await refused(() => act('service').run(client, {}), /Say which service/);
    assert.strictEqual((await act('service').run(client, { service: 'srv-2' })).service.id, 'srv-2');
  });

  await test('a deploy is planned in one line and sent only when it is run', async () => {
    const { client, act, sent } = pretend();
    const plan = await act('deploy').plan(client, { service: 'mench', clear_cache: true });
    assert.deepStrictEqual(plan, { on: 'mench', with: { id: 'srv-1', commit: '', clear: true }, says: 'Deploy mench from the newest commit of main, building without the cache' });
    assert.ok(!sent.some(s => s.method !== 'GET'), 'planning sends nothing that changes anything');
    assert.deepStrictEqual(await act('deploy').run(client, plan.with), { said: 'Render started deploy dep-3: build_in_progress' });
    assert.deepStrictEqual(sent.filter(s => s.method === 'POST').map(s => [s.path, s.body]), [['/services/srv-1/deploys', { clearCache: 'clear' }]]);
    const named = await act('deploy').plan(client, { service: 'mench', commit: 'ABCDEF1234567' });
    assert.strictEqual(named.says, 'Deploy mench from commit abcdef1'); assert.strictEqual(named.with.commit, 'abcdef1234567');
    await refused(() => act('deploy').plan(client, { service: 'mench', commit: 'not a commit; rm -rf' }), /not the id of a commit/);
  });

  await test('a rollback names a deploy the service had, a deploy that is over is not cancelled, and a service is suspended once', async () => {
    const { client, act, sent } = pretend();
    assert.strictEqual((await act('rollback').plan(client, { service: 'mench', deploy: 'dep-1' })).says, 'Roll mench back to deploy dep-1 (5fee373, First, 2026-12-09)');
    await refused(() => act('rollback').plan(client, { service: 'mench', deploy: 'dep-99' }), /not one of the newest deploys/);
    await refused(() => act('cancel_deploy').plan(client, { service: 'mench' }), /Deploy dep-2 of mench is over: live/);
    await refused(() => act('resume').plan(client, { service: 'mench' }), /is not suspended/);
    const s = await act('suspend').plan(client, { service: 'mench' }); await act('suspend').run(client, s.with);
    assert.deepStrictEqual(sent.filter(x => x.method === 'POST').map(x => x.path), ['/services/srv-1/suspend']);
  });

  await test('a change that gets no answer is not sent again, and a reading is', async () => {
    let n = 0;
    const a = pretend({ fails: { 'POST /services/srv-1/restart': 'silent' } });
    await refused(() => a.act('restart').run(a.client, { id: 'srv-1' }), /Render did not answer/);
    assert.strictEqual(a.sent.filter(s => s.method === 'POST').length, 1);
    const b = pretend({ fails: { 'GET /owners': () => { return ++n < 3 ? { status: 0, data: null } : { status: 200, headers: {}, data: [{ owner: { id: 'tea-1', name: 'First' } }] }; } } });
    assert.strictEqual((await b.A.account(b.client)).id, 'tea-1'); assert.strictEqual(n, 3);
  });

  await test('a key Render refuses is said in words, and the key is in nothing that is said', async () => {
    const { A } = pretend(), wrong = A.open({ lane: 'w', creds: { pmsapikey: 'rnd_wrongwrongwrongwrongwrong' } });
    const e = await refused(() => A.account(wrong), /Render did not accept this key\. Open Account Settings, then API Keys/); assert.strictEqual(e.kind, 'pair');
    const echo = pretend({ fails: { 'GET /services/srv-1': { status: 400, body: { message: 'bad request for ' + KEY } } } });
    const said = await refused(() => echo.client.one('srv-1'), /Render answered 400/); assert.ok(!String(said.said).includes(KEY) && /bad request for …/.test(said.said));
  });

  await test('every action says what it is for, and one that changes something can only be planned and then run', () => {
    const { A } = pretend();
    for (const a of A.acts) { assert.ok(a.key && of(a).includes('pmsservices') && Array.isArray(a.takes) && typeof a.run === 'function', a.key); assert.strictEqual(of(a).at(-1), a.plan ? 'changes' : 'reads', a.key + ': a plan for a change, and for nothing else'); }
    assert.deepStrictEqual(A.acts.filter(a => a.plan).map(a => a.key), ['deploy', 'restart', 'rollback', 'cancel_deploy', 'suspend', 'resume']);
    assert.ok(!A.acts.some(a => /delete|create|scale|env|plan$/i.test(a.key) && a.plan), 'nothing makes, deletes or resizes, and no variable is written');
    assert.ok(!Object.keys(A.open({ lane: 'x', creds: { pmsapikey: KEY } })).some(k => /delete|create|scale|update|patch/i.test(k)));
  });

  await test('a domain is added to a service, looked at, and taken off again', async () => {
    const { client, sent } = pretend();
    assert.strictEqual(await client.oneDomain('srv-1', 'mybrand.com'), null, 'one that is not there is no fault');
    assert.deepStrictEqual((await client.addDomain('srv-1', 'mybrand.com')).map(d => [d.name, d.root, d.verified, d.goesTo]), [['mybrand.com', true, false, ''], ['www.mybrand.com', false, false, 'mybrand.com']]);
    assert.strictEqual((await client.checkDomain('srv-1', 'mybrand.com')).verified, true); assert.deepStrictEqual((await client.domains('srv-1')).map(d => d.name), ['mybrand.com', 'www.mybrand.com']);
    const e = await client.addDomain('srv-1', 'mybrand.com').catch(x => x); assert.ok(e instanceof PmsError && e.said === 'custom domain already exists', 'what Render refuses is said in its own words');
    assert.strictEqual(await client.dropDomain('srv-1', 'mybrand.com'), true); assert.strictEqual(await client.dropDomain('srv-1', 'mybrand.com'), false, 'taken off twice is no fault');
    assert.deepStrictEqual(sent.filter(x => x.method !== 'GET').map(x => x.method + ' ' + x.path), ['POST /services/srv-1/custom-domains', 'POST /services/srv-1/custom-domains/mybrand.com/verify', 'POST /services/srv-1/custom-domains', 'DELETE /services/srv-1/custom-domains/mybrand.com', 'DELETE /services/srv-1/custom-domains/mybrand.com']);
  });

  console.log(process.exitCode ? 'render: some tests failed' : 'render: ' + passed + ' tests passed');
})();
