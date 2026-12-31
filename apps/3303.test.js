// Tests for apps/3303.js: the sign-in, what is read, and how a commit is proposed and made. Run: node apps/3303.test.js
// How GitHub is asked is said by an intent on Mench: apps/3900164.said.test.json holds it, as it was on the day it was written.
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const github = require('./3303'), Said = require('./3900164.said');
const { PmsError } = require('./43017'), { about: of } = require('../tools/standin');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const refused = async (work, like) => { try { await work(); } catch (e) { assert.ok(e instanceof PmsError, 'refused in words, not with a fault: ' + e.message); assert.ok(like.test(e.message), e.message); return e; } assert.fail('it was not refused'); };

const b64 = s => Buffer.from(s, 'utf8').toString('base64'), hex = n => String(n).padStart(40, '0');
const CLIENT = { clientid: 'Ov23liABCDEFGHIJKLMN', clientsecret: '0123456789abcdef0123456789abcdef01234567' };
const said = Said.read(require('./3900164.said.test.json').GitHub, n => ({ id: n.length, born: n.toLowerCase() }));
// A pretend GitHub: one repository that may be written to, one that is archived, one that is read only; and what it was sent.
function pretend({ expires = false } = {}) {
  const state = { files: { 'README.md': 'Mench\n=====\n', 'web/app.js': "const greeting = 'Hello';\nconsole.log(greeting);\nconsole.log(greeting);\n", 'logo.png': '\u0000PNG' }, branches: { main: hex(1) }, sent: [], n: 10, tokens: 0, commit: null, refused: 0 };
  const blobs = new Map(), blobSha = c => { const h = crypto.createHash('sha1').update(c).digest('hex'); blobs.set(h, c); return h; };
  const j = (data, status = 200, headers = {}) => ({ status, data, headers });
  const repo = (id, full, more = {}) => ({ id, full_name: full, private: false, description: 'A repository', language: 'JavaScript', default_branch: 'main', html_url: 'https://github.com/' + full, archived: false, pushed_at: '2026-12-10T05:43:00Z', created_at: '2025-01-01T00:00:00Z', permissions: { push: true }, ...more });
  const call = async (url, o = {}) => {
    const u = new URL(url), p = u.pathname, body = o.form ? { ...o.form } : o.body || null;
    state.sent.push({ method: o.method, path: p, query: u.search, body, auth: (o.headers || {}).authorization, host: u.host });
    if (p === '/login/oauth/access_token') {
      if (body.client_secret !== CLIENT.clientsecret) return j({ error: 'incorrect_client_credentials' });
      if (body.grant_type === 'refresh_token') return body.refresh_token === 'ghr_1' ? j({ access_token: 'ghu_' + (++state.tokens), expires_in: 28800, refresh_token: 'ghr_1' }) : j({ error: 'bad_refresh_token' });
      return body.code === 'good' ? j({ access_token: 'gho_' + (++state.tokens), token_type: 'bearer', scope: 'repo', ...(expires ? { expires_in: 28800, refresh_token: 'ghr_1' } : {}) }) : j({ error: 'bad_verification_code' });
    }
    if (o.headers.authorization === 'Bearer stale' && state.refused++ < 5) return j({ message: 'Bad credentials' }, 401);
    if (!/^Bearer (gho_|ghu_|fresh)/.test(o.headers.authorization || '')) return j({ message: 'Bad credentials' }, 401);
    if (p === '/user') return j({ id: 4242, login: 'shervin', name: 'Shervin Enayati' });
    if (p === '/user/repos') return u.searchParams.get('page') !== '2' ? j([repo(99, 'askmench/webapp'), repo(100, 'askmench/old', { archived: true })], 200, { link: '<https://api.github.com/user/repos?per_page=100&sort=pushed&page=2>; rel="next", <https://api.github.com/user/repos?per_page=100&sort=pushed&page=2>; rel="last"' }) : j([repo(101, 'other/lib', { permissions: { push: false } }), { id: 5, full_name: 'not a name' }]);
    if (p === '/search/code') return j({ total_count: 1, items: [{ path: 'web/app.js', text_matches: [{ fragment: "const greeting = 'Hello';" }] }] });
    const m = /^\/repos\/askmench\/webapp(\/.*)?$/.exec(p); if (!m) return j({ message: 'Not Found' }, 404);
    const rest = m[1] || ''; let x;
    if ((x = /^\/git\/ref\/heads\/(.+)$/.exec(rest))) return state.branches[decodeURIComponent(x[1])] ? j({ object: { sha: state.branches[decodeURIComponent(x[1])] } }) : j({ message: 'Not Found' }, 404);
    if ((x = /^\/git\/trees\/(.+)$/.exec(rest)) && o.method === 'GET') return j({ sha: hex(7), tree: Object.entries(state.files).map(([path, c]) => ({ path, mode: '100644', type: 'blob', sha: blobSha(c), size: Buffer.byteLength(c) })), truncated: false });
    if ((x = /^\/git\/blobs\/(.+)$/.exec(rest))) return blobs.has(x[1]) ? j({ content: Buffer.from(blobs.get(x[1]), 'latin1').toString('base64'), encoding: 'base64' }) : j({ message: 'Not Found' }, 404);
    if (rest === '/git/trees' && o.method === 'POST') { for (const t of body.tree) { if (t.sha === null) delete state.files[t.path]; else state.files[t.path] = t.content; } return j({ sha: hex(++state.n) }, 201); }
    if (rest === '/git/commits' && o.method === 'POST') { state.commit = body; return j({ sha: hex(++state.n) }, 201); }
    if ((x = /^\/git\/refs\/heads\/(.+)$/.exec(rest)) && o.method === 'PATCH') { state.branches[decodeURIComponent(x[1])] = body.sha; return j({ object: { sha: body.sha } }); }
    if (rest === '/git/refs' && o.method === 'POST') { state.branches[body.ref.replace('refs/heads/', '')] = body.sha; return j({ ref: body.ref }, 201); }
    if (rest === '/pulls' && o.method === 'POST') return j({ number: 7, html_url: 'https://github.com/askmench/webapp/pull/7' }, 201);
    if (rest === '/pulls/7' && o.method === 'GET') return j({ number: 7, title: 'Greeting', state: 'open', draft: false, head: { ref: 'greet', sha: hex(5) }, base: { ref: 'main' }, mergeable_state: 'clean' });
    if (rest === '/pulls/8' && o.method === 'GET') return j({ number: 8, title: 'Draft', state: 'open', draft: true, head: { ref: 'd', sha: hex(6) }, base: { ref: 'main' } });
    if (rest === '/pulls/7/merge') return j({ merged: true, sha: hex(++state.n) });
    return j({ message: 'Not Found' }, 404);
  };
  const A = github.on(Said.adapter(said, { born: 'github', name: 'GitHub' }, { call, gap: 0, sleep: async () => {} }));
  return { A, state, client: A.open({ lane: 'conn:1', token: 'gho_first', creds: CLIENT }), act: k => A.acts.find(a => a.key === k), wrote: () => state.sent.filter(s => s.method !== 'GET' && s.path !== '/login/oauth/access_token') };
}

(async () => {
  await test('a repository becomes the one shape, and a path or a branch is taken only when it is one', () => {
    assert.deepStrictEqual(said.wrong, []); const { A } = pretend(), shape = A.kinds[0].shape, r = shape({ id: 99, full_name: 'askmench/webapp', private: true, description: ' Mench ', language: 'JavaScript', default_branch: 'main', html_url: 'https://github.com/askmench/webapp', archived: false, pushed_at: '2026-12-10T05:43:00Z', created_at: '2025-01-01T00:00:00Z' });
    assert.deepStrictEqual(r, { id: '99', name: 'askmench/webapp', fields: { Title: 'askmench/webapp', About: 'Mench', Visibility: 'Private', CodeLanguage: 'JavaScript', Branch: 'main', WebAddress: 'https://github.com/askmench/webapp', Active: 'Yes', PushedAt: '2026-12-10T05:43:00.000Z', CreatedAt: '2025-01-01T00:00:00.000Z' }, options: {}, links: {} });
    assert.strictEqual(shape({ id: 1, full_name: 'no/slash/here' }), null); for (const no of ['archived', 'disabled']) assert.strictEqual(shape({ id: 1, full_name: 'a/b', archived: false, [no]: true }).fields.Active, 'No');
    for (const bad of ['', '../x', 'a/../b', 'a/./b', '.git/config', 'a\\b', 'a/', 'a\nb', 'x'.repeat(301)]) assert.strictEqual(github.pathOf(bad), '', JSON.stringify(bad));
    assert.strictEqual(github.pathOf('/web/app.js'), 'web/app.js'); assert.strictEqual(github.pathOf('.github/workflows/ci.yml'), '.github/workflows/ci.yml');
    for (const bad of ['', 'a..b', 'a b', '-x', 'x.lock', 'a//b', 'a/', 'x@{1}']) assert.strictEqual(github.branchOf(bad), '', JSON.stringify(bad));
    assert.strictEqual(github.branchOf('feature/greet-1.2'), 'feature/greet-1.2');
    assert.strictEqual(github.wordsOf(b64('héllo\n')), 'héllo\n'); assert.strictEqual(github.wordsOf(Buffer.from([0x50, 0x00, 0x4e]).toString('base64')), null); assert.strictEqual(github.wordsOf(Buffer.from([0xff, 0xfe, 0x41]).toString('base64')), null);
    assert.strictEqual(github.times('a.b.a.b', 'a.b'), 2); assert.strictEqual(github.times('aaa', 'aa'), 1); assert.strictEqual(github.times('abc', 'x'), 0);
    assert.deepStrictEqual(github.goes('one\ntwo', 'three\n'), ['- one', '- two', '+ three']); assert.deepStrictEqual(github.goes(null, 'new'), ['+ new']);
  });

  await test('the documents of a repository: where its branch stands, what is written to be read, and the words of one', async () => {
    const { A, state, client } = pretend(), D = A.documents, t = { full: 'askmench/webapp', branch: 'main' }; Object.assign(state.files, { 'docs/how.md': '# How', 'LICENSE.md': 'MIT', 'node_modules/x/README.md': '# x', 'docs/empty.md': '' });
    assert.strictEqual(D.kind, 'PMSRepositories'); assert.strictEqual(await D.at(client, t), hex(1)); const got = await D.list(client, t, hex(1));
    assert.deepStrictEqual(got.files.map(f => [f.path, f.size, f.mark.length]), [['README.md', 12, 16], ['docs/how.md', 5, 16]]);
    state.branches.main = 'ab'.repeat(32); assert.strictEqual(await D.at(client, t), 'ab'.repeat(32), 'a repository made with SHA-256 names its commits with 64 letters'); state.branches.main = 'nonsense'; await refused(() => D.at(client, t), /did not say where/); state.branches.main = hex(1); assert.strictEqual(await D.read(client, t, got.files[1]), '# How');
  });

  await test('the sign-in: where the member is sent, and the code exchanged for a token that is kept', async () => {
    const { A, state } = pretend();
    const at = new URL(A.signin.url(CLIENT, 'https://mench.com/api/pms/oauth', 'STATE'));
    assert.strictEqual(at.origin + at.pathname, 'https://github.com/login/oauth/authorize');
    assert.deepStrictEqual(Object.fromEntries(at.searchParams), { client_id: CLIENT.clientid, redirect_uri: 'https://mench.com/api/pms/oauth', scope: 'repo offline_access', state: 'STATE', allow_signup: 'false', response_type: 'code' });
    assert.ok(!at.toString().includes(CLIENT.clientsecret), 'the secret is never part of an address');
    const t = await A.signin.exchange(CLIENT, 'good', 'https://mench.com/api/pms/oauth');
    assert.strictEqual(t.token, 'gho_1'); assert.strictEqual(t.refresh, undefined); assert.ok(t.until > Date.now() + 3000 * 86400000, 'a token that does not run out is kept');
    assert.strictEqual(A.signin.lasts, true);
    assert.deepStrictEqual(state.sent[0].body, { client_id: CLIENT.clientid, client_secret: CLIENT.clientsecret, grant_type: 'authorization_code', code: 'good', redirect_uri: 'https://mench.com/api/pms/oauth' });
    await refused(() => A.signin.exchange(CLIENT, 'bad', 'x'), /no longer takes this sign-in/);
    await refused(() => A.signin.exchange({ ...CLIENT, clientsecret: 'wrongwrongwrongwrongwrong' }, 'good', 'x'), /did not accept this client ID and secret/);
    assert.strictEqual(A.looksRight(CLIENT), ''); assert.ok(A.looksRight({ clientid: 'x', clientsecret: CLIENT.clientsecret })); assert.ok(A.looksRight({ clientid: CLIENT.clientid, clientsecret: 'short' }));
  });

  await test('a token that runs out is renewed with the one kept for it, and without one the member signs in again', async () => {
    const { A } = pretend({ expires: true });
    const t = await A.signin.exchange(CLIENT, 'good', 'x');
    assert.strictEqual(t.refresh, 'ghr_1'); assert.ok(t.until < Date.now() + 8 * 3600000 && t.until > Date.now() + 7 * 3600000);
    assert.strictEqual((await A.issue(CLIENT, { r: 'ghr_1' })).token, 'ghu_2');
    await refused(() => A.issue(CLIENT, { r: 'ghr_gone' }), /no longer takes this sign-in/);
    await refused(() => A.issue(CLIENT, {}), /not signed in at GitHub/);
  });

  await test('a token GitHub stops taking is renewed once, in the middle of a question', async () => {
    const { A } = pretend(); let asked = 0;
    const c = A.open({ lane: 'conn:2', token: 'stale', renew: async () => { asked++; return 'fresh'; } });
    assert.strictEqual((await A.account(c)).id, '4242'); assert.strictEqual(asked, 1);
    const never = A.open({ lane: 'conn:3', token: 'stale' });
    await refused(() => A.account(never), /no longer takes this sign-in/);
  });

  await test('the account is the login, and the one kind is the repositories it reaches', async () => {
    const { A, client, state } = pretend();
    assert.deepStrictEqual(await A.account(client), { id: '4242', name: 'shervin', raw: { id: '4242', name: 'shervin' } });
    const got = await A.kinds[0].read(client);
    assert.strictEqual(got.total, 3, 'one that is not a repository is left out'); assert.deepStrictEqual(state.sent.filter(s => s.path === '/user/repos').map(s => [s.host, s.query]), [['api.github.com', '?per_page=100&sort=pushed'], ['api.github.com', '?per_page=100&sort=pushed&page=2']], 'a page after the other, as GitHub says where the next one is'); assert.strictEqual(A.kinds[0].born, 'PMSRepositories'); assert.deepStrictEqual(A.sends, { PMSRepositories: true });
    assert.deepStrictEqual(await A.holds(client), ['askmench/webapp (public, JavaScript, default branch main)', 'askmench/old (public, JavaScript, default branch main, archived)', 'other/lib (public, JavaScript, default branch main, read only)']);
  });

  await test('what a model reads: files, a file by its lines, and where words are found', async () => {
    const { client, act } = pretend();
    assert.deepStrictEqual((await act('files').run(client, { repository: 'askmench/webapp', under: 'web/' })).files, ['web/app.js (72)']);
    const f = await act('read_file').run(client, { repository: 'webapp', path: 'web/app.js', from: 2, to: 2 });
    assert.deepStrictEqual([f.lines, f.from, f.to, f.content], [4, 2, 2, 'console.log(greeting);']);
    await refused(() => act('read_file').run(client, { repository: 'webapp', path: 'logo.png' }), /is not text/);
    await refused(() => act('read_file').run(client, { repository: 'webapp', path: 'nothing.js' }), /no such file/);
    await refused(() => act('read_file').run(client, { repository: 'nothing' }), /reaches no repository called nothing/);
    assert.deepStrictEqual((await act('search_code').run(client, { repository: 'webapp', words: 'greeting' })).files, [{ path: 'web/app.js', passages: ["const greeting = 'Hello';"] }]);
  });

  await test('a commit is proposed as passages that change, each found exactly once, and nothing is sent', async () => {
    const { client, act, wrote } = pretend(), go = given => act('commit_changes').plan(client, { repository: 'askmench/webapp', says: 'A change', ...given }, { signs: 'Proposed by @Model on Mench, asked by @Shervin.' });
    const plan = await go({ changes: [{ path: 'web/app.js', find: "'Hello'", replace: "'Salam'" }, { path: 'docs/new.md', content: '# New\n' }, { path: 'README.md', delete: true }] });
    assert.strictEqual(plan.says, 'Commit to main of askmench/webapp: A change');
    assert.deepStrictEqual(plan.shows, [{ path: 'web/app.js', what: 'changed', lines: ["- 'Hello'", "+ 'Salam'"] }, { path: 'docs/new.md', what: 'new', lines: ['+ # New'] }, { path: 'README.md', what: 'deleted', lines: [] }]);
    assert.strictEqual(plan.with.message, 'A change\n\nProposed by @Model on Mench, asked by @Shervin.');
    assert.ok(JSON.stringify(plan.with).length < 800, 'what is kept is the passages, never the files');
    assert.deepStrictEqual(wrote(), [], 'planning writes nothing at GitHub');
    await refused(() => go({ changes: [{ path: 'web/app.js', find: 'console.log(greeting);', replace: 'x' }] }), /found 2 times in web\/app\.js/);
    await refused(() => go({ changes: [{ path: 'web/app.js', find: 'not there', replace: 'x' }] }), /is not found in web\/app\.js as it stands/);
    await refused(() => go({ changes: [{ path: 'web/app.js', find: "'Hello'", replace: "'Hello'" }] }), /leave every file as it is/);
    await refused(() => go({ changes: [{ path: '.github/workflows/ci.yml', content: 'on: push' }] }), /holds the repository's secrets/);
    await refused(() => go({ changes: [{ path: '../outside', content: 'x' }] }), /not a path inside the repository/);
    await refused(() => go({ changes: [{ path: 'logo.png', find: 'P', replace: 'Q' }] }), /is not text/);
    await refused(() => go({ changes: [{ path: 'nothing.js', find: 'a', replace: 'b' }] }), /There is no nothing\.js to change/);
    await refused(() => go({ changes: [] }), /Say what to change/);
    await refused(() => go({ changes: Array.from({ length: 31 }, (_, i) => ({ path: 'f' + i, content: 'x' })) }), /more than 30 changes/);
    await refused(() => go({ says: '', changes: [{ path: 'a', content: 'x' }] }), /Say what the commit says/);
    await refused(() => act('commit_changes').plan(client, { repository: 'askmench/old', says: 'x', changes: [{ path: 'a', content: 'x' }] }), /is archived/);
    await refused(() => act('commit_changes').plan(client, { repository: 'other/lib', says: 'x', changes: [{ path: 'a', content: 'x' }] }), /may read other\/lib and not write/);
    assert.deepStrictEqual(wrote(), []);
  });

  await test('approved, the commit is made on the branch as it stands, signed by who proposed it', async () => {
    const { client, act, state, wrote } = pretend();
    const plan = await act('commit_changes').plan(client, { repository: 'askmench/webapp', says: 'Greet in Persian', changes: [{ path: 'web/app.js', find: "'Hello'", replace: "'Salam'" }] }, { signs: 'Proposed by @Model on Mench, asked by @Shervin.' });
    assert.deepStrictEqual(await act('commit_changes').run(client, plan.with), { said: 'GitHub took commit 0000000 on main of askmench/webapp' });
    assert.strictEqual(state.files['web/app.js'], "const greeting = 'Salam';\nconsole.log(greeting);\nconsole.log(greeting);\n");
    assert.deepStrictEqual(wrote().map(s => s.method + ' ' + s.path.replace('/repos/askmench/webapp', '')), ['POST /git/trees', 'POST /git/commits', 'PATCH /git/refs/heads/main']);
    assert.deepStrictEqual([state.commit.parents, state.commit.message], [[hex(1)], 'Greet in Persian\n\nProposed by @Model on Mench, asked by @Shervin.']);
    assert.strictEqual(wrote()[2].body.force, false, 'never a forced push');
  });

  await test('a file that changed at GitHub since the proposal is not written over; a branch that only moved on is committed to', async () => {
    const a = pretend();
    const p1 = await a.act('commit_changes').plan(a.client, { repository: 'askmench/webapp', says: 'One', changes: [{ path: 'web/app.js', find: "'Hello'", replace: "'Hi'" }] });
    a.state.files['web/app.js'] = "const greeting = 'Hello';\n// someone else was here\n"; a.state.branches.main = hex(2);
    await refused(() => a.act('commit_changes').run(a.client, p1.with), /web\/app\.js changed at GitHub since this was proposed/);
    assert.deepStrictEqual(a.wrote(), []);
    const b = pretend();
    const p2 = await b.act('commit_changes').plan(b.client, { repository: 'askmench/webapp', says: 'Two', changes: [{ path: 'web/app.js', find: "'Hello'", replace: "'Hi'" }] });
    b.state.files['README.md'] = 'Changed elsewhere\n'; b.state.branches.main = hex(3);
    await b.act('commit_changes').run(b.client, p2.with);
    assert.deepStrictEqual(b.state.commit.parents, [hex(3)], 'on top of where the branch is now');
  });

  await test('a branch that is not there yet is made from the default branch', async () => {
    const { client, act, state, wrote } = pretend();
    const plan = await act('commit_changes').plan(client, { repository: 'askmench/webapp', says: 'On a branch', branch: 'greet', changes: [{ path: 'docs/a.md', content: 'a\n' }] });
    assert.strictEqual(plan.says, 'Commit to greet, a new branch of askmench/webapp made from main: On a branch');
    await act('commit_changes').run(client, plan.with);
    assert.deepStrictEqual(wrote().map(s => s.method + ' ' + s.path.replace('/repos/askmench/webapp', '')), ['POST /git/trees', 'POST /git/commits', 'POST /git/refs']);
    assert.ok(state.branches.greet && state.branches.main === hex(1), 'the default branch is where it was');
    await refused(() => act('commit_changes').plan(client, { repository: 'askmench/webapp', says: 'x', branch: 'bad..name', changes: [{ path: 'a', content: 'x' }] }), /not the name of a branch/);
  });

  await test('a pull request is opened between two branches, and merged only while it is open and not a draft', async () => {
    const { client, act } = pretend();
    await refused(() => act('open_pull_request').plan(client, { repository: 'askmench/webapp', from: 'main', into: 'main', title: 'x' }), /which branch holds the changes/);
    await refused(() => act('open_pull_request').plan(client, { repository: 'askmench/webapp', from: 'nowhere', title: 'x' }), /GitHub does not have that/);
    const m = await act('merge_pull_request').plan(client, { repository: 'askmench/webapp', number: 7, method: 'squash' });
    assert.deepStrictEqual([m.says, m.with], ['Merge pull request #7 of askmench/webapp into main: Greeting', { full: 'askmench/webapp', number: 7, method: 'squash', sha: hex(5) }]);
    assert.deepStrictEqual(await act('merge_pull_request').run(client, m.with), { said: 'GitHub merged pull request #7 of askmench/webapp' });
    await refused(() => act('merge_pull_request').plan(client, { repository: 'askmench/webapp', number: 8 }), /is a draft/);
  });

  await test('what GitHub does not let a sign-in do is told apart from a sign-in it no longer takes, and it is not waited for long', async () => {
    const at = answers => { const sent = []; let t = 1800000000000; const A = github.on(Said.adapter(said, { born: 'github', name: 'GitHub' }, { gap: 0, sleep: async ms => { t += Math.max(1, ms); }, now: () => t, call: async (url, o) => { const p = new URL(url).pathname; sent.push(o.method + ' ' + p); return p === '/user' ? { status: 200, data: { id: 1, login: 'x' }, headers: {} } : answers(p, sent.length); } })); return { sent, client: A.open({ lane: 'l', token: 't', creds: CLIENT }) }; };
    const no = at(() => ({ status: 403, data: { message: 'Resource not accessible by integration' }, headers: {} })), e = await refused(() => no.client.one('a/b'), /GitHub does not let this connection do that/);
    assert.deepStrictEqual([e.kind, e.status, e.said, no.sent], ['refused', 403, 'Resource not accessible by integration', ['GET /repos/a/b', 'GET /user']], 'its account is asked for once, to be sure that the sign-in stands');
    const soon = at((p, n) => (n < 2 ? { status: 403, data: { message: 'You have exceeded a secondary rate limit' }, headers: { 'retry-after': '30' } } : { status: 200, data: { id: 7 }, headers: {} })); assert.strictEqual((await soon.client.one('a/b')).id, 7, 'half a minute is waited for');
    const late = at(() => ({ status: 403, data: { message: 'API rate limit exceeded' }, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800001800' } })); assert.strictEqual((await refused(() => late.client.one('a/b'), /asked too often/)).kind, 'busy'); assert.strictEqual(late.sent.length, 1, 'half an hour is not');
    const write = at(() => ({ status: 429, data: {}, headers: {} })); await refused(() => write.client.call('POST', '/repos/a/b/pulls', {}), /asked too often/); assert.strictEqual(write.sent.length, 1, 'what changes something is not sent again by itself');
    const clash = at(() => ({ status: 422, data: { message: 'Validation Failed' }, headers: {} })), c = await refused(() => clash.client.call('POST', '/repos/a/b/pulls', {}), /GitHub answered 422/); assert.deepStrictEqual([c.kind, c.said, Object.keys(c).includes('data')], ['refused', 'Validation Failed', false]);
  });

  await test('every action says what it is for, and one that changes something can only be planned and then run', () => {
    const { A, client } = pretend();
    for (const a of A.acts) { assert.ok(a.key && of(a).includes('pmsrepositories') && Array.isArray(a.takes) && typeof a.run === 'function', a.key); assert.strictEqual(of(a).at(-1), a.plan ? 'changes' : 'reads', a.key); }
    assert.deepStrictEqual(A.acts.filter(a => a.plan).map(a => a.key), ['commit_changes', 'open_pull_request', 'merge_pull_request']);
    assert.ok(!A.acts.some(a => /delete|force/i.test(a.key)) && !Object.keys(client).some(k => /delete|force/i.test(k)), 'nothing deletes a branch or a repository, or forces a push');
    assert.ok(!A.acts.find(a => a.key === 'commit_changes').takes.some(k => /^(message|error|note|why)\??$/.test(k)), 'what an action takes is not named as something said to a person (tools/words.js)');
  });

  console.log(process.exitCode ? 'github: some tests failed' : 'github: ' + passed + ' tests passed');
})();
