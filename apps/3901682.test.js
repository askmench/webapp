// Tests for apps/3901682.js. Run: node apps/3901682.test.js
// The site is stood in for by a function that answers as its own addresses do and notes every call, so what each endpoint
// asks of the site can be checked without a database: that reading never writes, that a removal is asked twice, and that
// a refusal of the site is passed on as it was given.
'use strict';
const assert = require('assert');
const api = require('./3901682');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

// what the site answers at each of its own addresses
const SITE = [
  [/^\/api\/user\//, { id: 7, handle: 'Cora', name: 'Cora Mendes', cover: '', bio: 'Hello', tabs: [{ key: 'posts', name: 'Prompts', count: 2 }, { key: 'Followers', name: 'Followers', about: 'The users under this one', count: 1 }, { key: 'Views', name: 'Views', count: 3, closed: true }],
    posts: [], rows: [{ id: '55', uid: 8, type: { name: 'Follow', mark: '+@' }, time: '2026-12-08T00:00:00.000Z', handle: 'Oz', name: 'Oz', cover: '', hidden: true, value: '' }], more: 54, social: { followers: 1, following: 2 } }],
  [/^\/api\/post\//, { id: 9, hashtag: 'Tag', title: 'A title', text: 'Its words', time: '2026-12-08T00:00:00.000Z', author: { handle: 'Cora', name: 'Cora Mendes' }, counts: { views: 1, next: 1, likes: 2, saves: 0, replies: 1, reposts: 0 },
    menu: [{ key: 'Quoted', name: 'Replies', count: 1 }], list: { posts: [{ hashtag: 'Reply', title: 'A reply' }], rows: [], more: null }, nexts: [{ hashtag: 'Next', title: 'Next step' }], above: [] }],
  [/^\/api\/contextserver\/remember$/, { ok: true, post: 'S4f1c2a9b7e3d10' }],      // Context Server (apps/7694841.js): a memory sent back
  [/^\/api\/contextserver\?give=1&for=/, { ok: true, on: true, kinds: [{ kind: 'instructions', level: 'all', name: 'AI Instructions' }], context: { instructions: [{ post: 'HouseStyle', title: 'House style', from: 'own', text: 'Answer plainly.' }] }, note: 'Follow them.' }],
  [/^\/api\/search/, { q: 'coffee', users: [{ handle: 'Cora', name: 'Cora Mendes' }], posts: [{ hashtag: 'Tag', title: 'A title' }] }],
  [/^\/api\/timeline/, { tab: 'foryou', seed: 'abc', tabs: [{ key: 'foryou', name: 'For You' }], posts: [{ hashtag: 'Tag', title: 'A title' }], more: 44 }],
  [/^\/api\/tree\//, { root: 'Tag', count: 2, posts: [{ hashtag: 'Tag', depth: 0, title: 'A title', next: ['Next'] }, { hashtag: 'Next', depth: 1, parent: 'Tag', closed: true, next: [] }] }],
  [/^\/api\/source\//, { id: 9, hashtag: 'Tag', text: 'A title\nIts words' }],
  [/^\/ledger\.json/, { chains: 10, users: 3, posts: 4, links: 3, last: { id: '10', hash: 'ab' } }],
  [/^\/api\/manage\/removal/, { kind: 'post', id: 9, name: 'Tag', may: true, links: 2, posts: 0 }],
  [/^\/api\/manage\/user\/[^/]+$/, { user: { id: 7, handle: 'Cora', name: 'Cora Mendes', cover: 'far fa-star', bio: 'Hello' } }]];
const WROTE = { ok: true, hashtag: 'Tag', handle: 'Cora', chains: 2, link: '77', on: true, count: 3, followers: 4 };
// one request as the gateway hands it to an endpoint, with a site that notes what it is asked
function request(method, path, { query = '', body = {}, me = { handle: 'Cora', name: 'Cora Mendes', scope: 'write', keyName: 'Test' }, site } = {}) {
  const found = api.find(method, path), calls = [];
  assert.ok(found && found.endpoint, method + ' ' + path + ' is an endpoint');
  const inner = async (m, p, data) => { calls.push({ method: m, path: p, data }); const over = site && site(m, p, data); if (over) return over;
    if (m !== 'GET') return { status: 200, data: WROTE }; const hit = SITE.find(([re]) => re.test(p)); return hit ? { status: 200, data: hit[1] } : { status: 404, data: { error: 'No such address' } }; };
  const c = { site: { name: 'MENCH' }, where: 'https://mench.com', page: '/api', me, method, params: found.params, query: new URLSearchParams(query), body, named: k => ({ handle: k, name: k, cover: '', about: '', on: false }),
    types: async () => ({ kinds: [{ key: 'ideas', name: 'Ideas', about: '', types: [{ id: 1, handle: 'Next', name: 'Next', group: '', about: 'Leads to', prefix: '', sign: '#' }, { id: 2, handle: 'View', name: 'View', about: '', prefix: null, sign: '' }] }] }), replyMark: async () => '+#', inner };
  return { endpoint: found.endpoint, calls, run: () => found.endpoint.run(c) };
}
const refused = async (run, status) => { try { await run(); } catch (e) { assert.ok(e instanceof api.Fail, 'a refusal is a Fail, not ' + e); assert.strictEqual(e.status, status); return e; } assert.fail('expected a refusal with ' + status); };
// a path with every {name} filled in
const filled = e => e.path.replace(/\{hashtag\}/, 'Tag').replace(/\{handle\}/, 'Cora').replace(/\{list\}/, e.path.startsWith('/posts') ? 'Quoted' : 'Followers').replace(/\{id\}/, '77');
const bodyOf = e => Object.fromEntries(e.params.filter(p => p.in === 'body').map(p => [p.name, p.eg || 'x']));

(async () => {
  await test('every endpoint says what it is, what it takes and what it answers', () => {
    assert.ok(api.ENDPOINTS.length >= 24);
    for (const e of api.ENDPOINTS) {
      for (const k of ['key', 'name', 'cover', 'about', 'path']) assert.ok(typeof e[k] === 'string' && e[k], e.key + ' has ' + k);
      assert.ok(['read', 'write'].includes(e.group) && ['none', 'read', 'write', 'admin'].includes(e.needs), e.key + ' says its group and what it needs');
      assert.ok(e.method ? !e.methods : Array.isArray(e.methods) && e.methods.length > 1, e.key + ' has a method, or several');
      assert.ok(Array.isArray(e.params) && e.answer && typeof e.run === 'function', e.key + ' has parameters, an example answer and a way to run');
      for (const n of e.path.match(/\{[a-z]+\}/g) || []) assert.ok(e.params.some(p => p.in === 'path' && p.required && '{' + p.name + '}' === n), e.key + ' explains ' + n);
      for (const p of e.params) assert.ok(['path', 'query', 'body'].includes(p.in) && p.about, e.key + ' explains ' + p.name);
      assert.ok(e.group !== 'read' || ['none', 'read'].includes(e.needs), e.key + ': a reading endpoint needs no more than a key');
      assert.ok(e.group !== 'write' || ['write', 'admin'].includes(e.needs), e.key + ': a writing endpoint needs a key that may write');
      assert.ok(!(e.methods || [e.method]).some(m => m !== 'GET') || e.needs !== 'none' && e.needs !== 'read', e.key + ': only GET is open to a key that may only read');
    }
  });

  await test('what the ledger is asked to hold: one user for the app, its lists and every name on its page', () => {
    const handles = api.SEED.map(w => w.handle), lower = handles.map(h => h.toLowerCase());
    assert.strictEqual(new Set(lower).size, lower.length, 'no handle twice');
    for (const w of api.SEED) {
      assert.ok(/^[A-Za-z][A-Za-z0-9]{1,39}$/.test(w.handle) && w.name && w.cover && w.by === 'Shervin', w.handle + ' has a handle, a name, a picture, and is written as @Shervin');
      const lists = w.under.map(u => Array.isArray(u) ? u[0] : u);
      assert.ok(w.handle === 'API' ? lists.includes('apps') : lists.every(l => handles.includes(l)), w.handle + ' sits under a list of the API app');
    }
    for (const e of api.ENDPOINTS) assert.ok(handles.includes(e.key), e.key + ' is a user');
    for (const [, h] of api.SCOPES) assert.ok(handles.includes(h));
    for (const k of Object.values(api.NEEDS)) assert.ok(handles.includes(k));
    assert.deepStrictEqual(api.SCOPES.map(s => s[0]), ['read', 'write', 'admin']);
    assert.ok(api.SEED.filter(w => w.name.includes('{}')).every(w => api.WORDS.some(x => x[0] === w.handle)), 'only the page\'s sentences carry a blank');
  });

  await test('an address finds its endpoint', () => {
    const at = (m, p) => { const f = api.find(m, p); return f && f.endpoint ? f.endpoint.key : f; };
    assert.strictEqual(at('GET', ''), 'APIIndex'); assert.strictEqual(at('GET', '/'), 'APIIndex');
    assert.strictEqual(at('GET', '/posts/Tag'), 'APIReadPost'); assert.strictEqual(at('GET', '/posts/Tag/'), 'APIReadPost');
    assert.strictEqual(at('GET', '/posts/Tag/tree'), 'APIPostTree'); assert.strictEqual(at('GET', '/posts/Tag/source'), 'APIPostSource');
    assert.strictEqual(at('GET', '/posts/Tag/replies'), 'APIPostList'); assert.strictEqual(at('POST', '/posts/Tag/replies'), 'APIReply');
    assert.strictEqual(at('PUT', '/posts/Tag/like'), 'APILike'); assert.strictEqual(at('DELETE', '/posts/Tag/like'), 'APILike'); assert.strictEqual(at('GET', '/posts/Tag/like'), 'APIPostList');
    assert.strictEqual(at('DELETE', '/users/Cora'), 'APIRemoveUser'); assert.strictEqual(at('PUT', '/users/Cora/follow'), 'APIFollow');
    assert.deepStrictEqual(at('PATCH', '/ledger'), { allow: ['GET'] }); assert.deepStrictEqual(at('POST', '/posts/Tag/like'), { allow: ['PUT', 'DELETE'] });
    assert.strictEqual(at('GET', '/nothing'), null); assert.deepStrictEqual(at('GET', '/posts'), { allow: ['POST'] });
    assert.deepStrictEqual(api.find('GET', '/users/C%C3%B3ra').params, { handle: 'Córa' });
    assert.strictEqual(api.find('GET', '/users/%E0%A4%A'), null, 'an address that cannot be read is no endpoint');
    assert.deepStrictEqual(at('POST', '/posts/a/b/c'), null);
  });

  await test('reading never writes: an endpoint open to a read key asks the site only for what it shows', async () => {
    for (const e of api.ENDPOINTS.filter(x => x.needs === 'none' || x.needs === 'read')) {
      const r = request('GET', filled(e), { query: 'q=coffee' });
      assert.strictEqual(r.endpoint.key, e.key);
      const out = await r.run();
      assert.ok(out && typeof out === 'object', e.key + ' answers');
      assert.ok(r.calls.every(c => c.method === 'GET' && c.data === undefined), e.key + ' only reads: ' + JSON.stringify(r.calls));
    }
  });

  await test('writing asks the site at its own addresses, and nowhere else', async () => {
    const MAY = [/^\/api\/posts$/, /^\/api\/act$/, /^\/api\/manage\/user$/, /^\/api\/manage\/user\/7$/, /^\/api\/manage\/link$/, /^\/api\/manage\/link\/77\/remove$/, /^\/api\/manage\/(post|user)\/9\/remove$/, /^\/api\/contextserver\/remember$/];
    for (const e of api.ENDPOINTS.filter(x => x.needs === 'write' || x.needs === 'admin')) for (const m of e.methods || [e.method]) {
      const r = request(m, filled(e), { body: bodyOf(e), query: 'confirm=' + (e.key === 'APIRemoveUser' ? 'Cora' : 'Tag') });
      const out = await r.run(), wrote = r.calls.filter(c => c.method !== 'GET');
      assert.ok(out && typeof out === 'object', e.key + ' answers');
      assert.strictEqual(wrote.length, 1, e.key + ' ' + m + ' writes once: ' + JSON.stringify(wrote));
      assert.ok(wrote[0].method === 'POST' && MAY.some(re => re.test(wrote[0].path)), e.key + ' writes at ' + wrote[0].path);
    }
  });

  await test('what is written is what was sent', async () => {
    let r = request('POST', '/posts', { body: { text: 'A title\nIts words', hashtag: '#Mine' } }); let out = await r.run();
    assert.deepStrictEqual(r.calls, [{ method: 'POST', path: '/api/posts', data: { text: 'A title\nIts words', hashtag: 'Mine' } }]);
    assert.deepStrictEqual(out, { hashtag: 'Tag', url: 'https://mench.com/Tag', chains: 2 });
    r = request('POST', '/posts/Tag/replies', { body: { text: 'I agree  \n' } }); out = await r.run();
    assert.deepStrictEqual(r.calls[1], { method: 'POST', path: '/api/posts', data: { text: 'I agree\n+#Tag' } }, 'a reply names the post it answers, with the mark the ledger gives a reply');
    assert.strictEqual(out.reply_to, 'Tag');
    r = request('POST', '/posts/Tag/replies', { body: { text: 'For everyone', public: true } }); await r.run();
    assert.strictEqual(r.calls[1].data.public, true, 'a reply its writer makes public is no longer sent as such: a reply to a limited post keeps its readers otherwise (readers.js)');
    r = request('PATCH', '/posts/Tag', { body: { text: 'A title\nNew words' } }); await r.run();
    assert.deepStrictEqual(r.calls[1], { method: 'POST', path: '/api/posts', data: { text: 'A title\nNew words', edit: '9' } }, 'a change is sent as an edit of the post, by its number');
    r = request('PUT', '/posts/Tag/like'); out = await r.run(); assert.deepStrictEqual(r.calls, [{ method: 'POST', path: '/api/act', data: { verb: 'like', post: 'Tag', on: true } }]); assert.deepStrictEqual(out, { on: true, likes: 3 });
    r = request('DELETE', '/users/@Cora/follow'); await r.run(); assert.deepStrictEqual(r.calls[0].data, { verb: 'follow', user: 'Cora', on: false });
    r = request('PATCH', '/users/Cora', { body: { about: 'New words' } }); await r.run();
    assert.deepStrictEqual(r.calls[1], { method: 'POST', path: '/api/manage/user/7', data: { name: 'Cora Mendes', handle: 'Cora', cover: 'far fa-star', bio: 'New words' } }, 'only what was sent changes');
    r = request('POST', '/links', { body: { under: 'Cora', user: '@Oz', place: 2 } }); out = await r.run();
    assert.deepStrictEqual(r.calls[1], { method: 'POST', path: '/api/manage/link', data: { of: '7', side: 'under', who: '@Oz', num: '2', value: '' } }); assert.deepStrictEqual(out, { link: '77', chains: 2 });
    for (const [m, p, body] of [['POST', '/posts', {}], ['POST', '/posts', { text: '   ' }], ['POST', '/posts', { text: 5 }], ['PATCH', '/users/Cora', {}], ['PATCH', '/users/Cora', { name: 5 }], ['POST', '/links', { under: 'Cora' }]]) {
      const bad = request(m, p, { body }); await refused(bad.run, 400); assert.ok(bad.calls.every(c => c.method === 'GET'), m + ' ' + p + ' with ' + JSON.stringify(body) + ' writes nothing');
    }
    await refused(request('DELETE', '/links/abc').run, 400);
  });

  await test('taking something back is asked twice', async () => {
    for (const [path, name] of [['/posts/Tag', 'Tag'], ['/users/Cora', 'Cora']]) {
      for (const query of ['', 'confirm=', 'confirm=Other', 'confirm=yes', 'confirm=true']) {
        const r = request('DELETE', path, { query }), e = await refused(r.run, 409);
        assert.ok(r.calls.every(c => c.method === 'GET'), 'nothing is removed without the name: ' + query);
        assert.strictEqual(e.more.confirm, name); assert.ok(/confirm=/.test(e.message));
      }
      for (const query of ['confirm=' + name, 'confirm=' + name.toLowerCase(), 'confirm=%23' + name, 'confirm=@' + name]) {
        const r = request('DELETE', path, { query }), out = await r.run(), wrote = r.calls.filter(c => c.method !== 'GET');
        assert.strictEqual(wrote.length, 1); assert.deepStrictEqual(wrote[0].data, { confirm: 'Tag', sure: true }, 'the site is told it was confirmed, with the name the site gave');
        assert.deepStrictEqual(out, { removed: (path.startsWith('/posts') ? '#' : '@') + name, chains: 2 });
      }
    }
    const no = request('DELETE', '/posts/Tag', { query: 'confirm=Tag', site: (m, p) => /removal/.test(p) ? { status: 200, data: { may: false, why: 'Only its author removes a post' } } : null }), e = await refused(no.run, 409);
    assert.strictEqual(e.message, 'Only its author removes a post'); assert.ok(no.calls.every(c => c.method === 'GET'), 'what the site will not remove is not asked for');
  });

  await test('what the site refuses, the API refuses in the same words', async () => {
    for (const status of [400, 401, 403, 404, 429]) {
      const e = await refused(request('POST', '/posts', { body: { text: 'A post' }, site: m => m === 'POST' ? { status, data: { ok: false, error: 'The site says no' } } : null }).run, status);
      assert.strictEqual(e.message, 'The site says no');
    }
    await refused(request('GET', '/posts/Tag', { site: () => ({ status: 200, data: null }) }).run, 502);
    const locked = await refused(request('GET', '/posts/Secret', { site: () => ({ status: 200, data: { locked: true, hashtag: 'Secret' } }) }).run, 403);
    assert.ok(/limited/.test(locked.message) && !/words/i.test(locked.message));
    for (const p of ['/posts/Secret/replies', '/posts/Secret/tree']) if (p.endsWith('replies')) await refused(request('GET', p, { site: () => ({ status: 200, data: { locked: true, hashtag: 'Secret' } }) }).run, 403);
    await refused(request('POST', '/posts/Secret/replies', { body: { text: 'A reply' }, site: (m, p) => /^\/api\/post\//.test(p) ? { status: 200, data: { locked: true, hashtag: 'Secret' } } : null }).run, 403);
  });

  await test('a list is asked for by its name on the ledger, and a closed one is not offered', async () => {
    let r = request('GET', '/users/Cora/followers'); let out = await r.run();
    assert.strictEqual(r.calls[1].path, '/api/user/Cora?tab=Followers'); assert.strictEqual(out.list, 'Followers'); assert.strictEqual(out.next, '54');
    assert.deepStrictEqual(out.rows[0], { link: '55', type: 'Follow', mark: '+@', time: '2026-12-08T00:00:00.000Z', user: { handle: 'Oz', url: 'https://mench.com/@Oz', name: 'Oz', cover: '', about: '', counts: undefined }, post: undefined, from: undefined, chose: undefined, other: undefined, value: undefined, hidden: true });
    r = request('GET', '/users/Cora/PROMPTS', { query: 'next=54' }); await r.run(); assert.strictEqual(r.calls[1].path, '/api/user/Cora?tab=posts&before=54', 'found by the name it is shown under, too');
    for (const list of ['Views', 'nothing']) { const e = await refused(request('GET', '/users/Cora/' + list).run, 404); assert.ok(/posts \(Prompts\), Followers/.test(e.message) && !/Views/.test(e.message.split('It has:')[1]), e.message); }
    await refused(request('GET', '/users/Cora/Followers', { query: 'next=1;drop' }).run, 400);
    out = await request('GET', '/users/Cora').run(); assert.deepStrictEqual(out.lists.map(l => l.list), ['posts', 'Followers']); assert.deepStrictEqual(out.counts, { followers: 1, following: 2 });
    out = await request('GET', '/posts/Tag').run(); assert.deepStrictEqual(out.leads_to, [{ hashtag: 'Next', title: 'Next step' }]); assert.strictEqual(out.counts.leads_to, 1); assert.strictEqual(out.private, false);
    out = await request('GET', '/feed').run(); assert.strictEqual(out.next, 'abc.44', 'the next page of a ranked list carries the order it was ranked in');
    r = request('GET', '/feed', { query: 'next=abc.44&list=ForYou' }); await r.run(); assert.strictEqual(r.calls[0].path, '/api/timeline?tab=foryou&seed=abc&before=44');
    out = await request('GET', '/posts/Tag/tree').run(); assert.strictEqual(out.posts[1].closed, true); assert.strictEqual(out.posts[1].under, 'Tag');
  });

  await test('a name a user had before leads on to the one it has now', async () => {
    const moved = (m, p) => /^\/api\/user\/Old/.test(p) ? { status: 200, data: { moved: 'Cora' } } : null;
    const r = request('GET', '/users/Old', { site: moved }), out = await r.run();
    assert.deepStrictEqual(r.calls.map(c => c.path), ['/api/user/Old', '/api/user/Cora']); assert.strictEqual(out.handle, 'Cora');
  });

  await test('lists follow the ledger\'s order, and what the ledger does not place comes last', () => {
    const at = { APILedger: 1, APIIndex: 2, APIReadUser: 3 }, named = k => ({ handle: k, name: k, cover: '', about: '', on: true, at: at[k] });
    const keys = api.listing('https://mench.com', named).map(e => e.key);
    assert.deepStrictEqual(keys.slice(0, 3), ['APILedger', 'APIIndex', 'APIReadUser']);
    assert.deepStrictEqual(keys.slice(3), api.ENDPOINTS.map(e => e.key).filter(k => !(k in at)), 'the rest keep the order of the table');
    assert.deepStrictEqual(api.ordered([['a'], ['b'], ['c']], k => ({ at: { c: 1, a: 2 }[k] }), x => x[0]).map(x => x[0]), ['c', 'a', 'b']);
    assert.deepStrictEqual(api.listing('https://mench.com', k => ({ handle: k, name: k, cover: '', about: '' })).map(e => e.key), api.ENDPOINTS.map(e => e.key), 'with nothing placed, the table\'s own order');
  });

  await test('the documentation is made from the same table', async () => {
    const named = k => { const w = api.SEED.find(x => x.handle === k); return w ? { handle: w.handle, name: w.name, cover: w.cover, about: w.bio, on: true } : { handle: k, name: k, cover: '', about: '', on: false }; };
    const d = { where: 'https://mench.com', page: '/api', site: { name: 'MENCH' }, named, limits: { open: 30, key: 120 }, aiApps: ['Claude'], ledger: { chains: 10, users: 3, posts: 4, links: 3, last: { id: '10', hash: 'ab' } },
      kinds: [{ key: 'ideas', name: 'Ideas', about: 'Post to post', types: [{ handle: 'Next', name: 'Next', about: 'Leads | on', prefix: '', sign: '#' }, { handle: 'Unview', name: 'Unview', about: '', prefix: '|', sign: '#' }] },
        { key: 'follows', name: 'Follows', about: 'User to user', types: [{ handle: 'Follow', name: 'Follow', about: '', prefix: '+', sign: '@' }] }, { key: 'views', name: 'Views', about: '', types: [{ handle: 'View', name: 'View', about: '', prefix: null, sign: '' }] }] };
    const md = api.markdown(d), spec = api.openapi(d), list = api.listing(d.where, named);
    assert.strictEqual(list.length, api.ENDPOINTS.length);
    for (const e of list) {
      assert.ok(md.includes('#### ' + e.name) && md.includes('`' + e.methods.join('` or `') + ' ' + e.path + '`'), e.key + ' is in the plain text');
      assert.ok(md.includes(e.curl) && e.curl.startsWith('curl ') && e.curl.includes('https://mench.com/api/v1'), e.key + ' has an example');
      assert.strictEqual(e.needs === 'none', !/Authorization/.test(e.curl), e.key + ': an example sends a key exactly when one is needed');
      const path = spec.paths[e.path.slice(api.BASE.length) || '/']; assert.ok(path && e.methods.every(m => path[m.toLowerCase()]), e.key + ' is in the OpenAPI document');
      for (const p of e.params.filter(x => x.in === 'path')) assert.ok(e.path.includes('{' + p.name + '}'));
    }
    assert.ok(!/\{[a-z]+\}/.test(list.map(e => e.curl).join(' ')), 'every example is a request that can be sent as it stands');
    assert.ok(md.includes('| `\\|#` | Unview | @Unview |') && md.includes('Leads \\| on'), 'a bar in a mark or a description does not break its table');
    assert.ok(md.indexOf('**Ideas**') < md.indexOf('The other kinds are not written in a post') && md.indexOf('The other kinds') < md.indexOf('**Follows**') && !md.includes('**Views**'), 'marks are listed by kind, the ones a post can carry first');
    assert.ok(md.includes('30 requests a minute') && md.includes('120 a minute') && md.includes('10 chains') && md.includes('`@Claude`'));
    assert.strictEqual(spec.openapi, '3.1.0'); assert.strictEqual(spec.servers[0].url, 'https://mench.com/api/v1'); assert.ok(spec.components.securitySchemes.key.scheme === 'bearer');
    assert.deepStrictEqual(spec.paths['/ledger'].get.security, [{}, { key: [] }], 'an open endpoint says it needs no key'); assert.strictEqual(spec.paths['/posts'].post.security, undefined);
    const ids = Object.values(spec.paths).flatMap(p => Object.values(p).map(o => o.operationId)); assert.strictEqual(new Set(ids).size, ids.length, 'no operation is named twice');
    assert.ok(JSON.parse(JSON.stringify(spec)), 'and it is plain JSON');
  });

  console.log(process.exitCode ? 'apiv1: some tests failed' : 'apiv1: ' + passed + ' tests passed');
})();
