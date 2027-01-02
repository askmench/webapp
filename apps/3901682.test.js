// Tests for apps/3901682.js. Run: node apps/3901682.test.js
// The site is stood in for by a function that answers as its own addresses do and notes every call, so what each endpoint
// asks of the site can be checked without a database: that reading never writes, that a removal is asked twice, and that
// a refusal of the site is passed on as it was given.
'use strict';
const assert = require('assert');
const api = require('./3901682');

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

// what the site answers at each of its own addresses. A page says which of its lists it opened, and whether that is the one asked for, by its handle or its name
const opens = (tabs, asked) => { const t = tabs.find(x => [x.key, x.name].some(w => w.toLowerCase() === String(asked || '').toLowerCase())); return { tab: (t || tabs[0]).key, asked: !!t || undefined }; };
const entity$ = { id: 7, handle: 'Cora', name: 'Cora Mendes', cover: '', bio: 'Hello', tabs: [{ key: 'intents', name: 'Prompts', count: 2 }, { key: 'Followers', name: 'Followers', about: 'The entities under this one', count: 1 }, { key: 'Views', name: 'Views', count: 3, closed: true }],
    intents: [], rows: [{ id: '55', uid: 8, type: { name: 'Follow', mark: '+@' }, time: '2026-12-08T00:00:00.000Z', handle: 'Oz', name: 'Oz', cover: '', hidden: true, value: '' }], more: 54, social: { followers: 1, following: 2 } };
const intent$ = { id: 9, hashtag: 'Tag', title: 'A title', text: 'Its words', time: '2026-12-08T00:00:00.000Z', author: { handle: 'Cora', name: 'Cora Mendes' }, counts: { views: 1, next: 1, likes: 2, saves: 0, replies: 1, reposts: 0 },
    menu: [{ key: 'Quoted', name: 'Replies', count: 1 }], list: { intents: [{ hashtag: 'Reply', title: 'A reply' }], rows: [], more: null }, nexts: [{ hashtag: 'Next', title: 'Next step' }], above: [] };
const SITE = [[/^\/api\/daybyday\?told=1&on=/, { day: '2026-12-08', time_zone: 'America/Phoenix', asked: [{ what: 'A title', at: '09:30' }] }], 
  [/^\/api\/entity\//, q => ({ ...entity$, ...opens(entity$.tabs, q.get('tab')) })], [/^\/api\/intent\//, q => ({ ...intent$, list: { ...intent$.list, ...opens(intent$.menu, q.get('links')) } })],
  [/^\/api\/contextserver\/remember$/, { ok: true, intent: 'S4f1c2a9b7e3d10', waits: true }],      // Context Server (apps/7694841.js): a line sent back, which waits
  [/^\/api\/contextserver\?give=1&for=/, { ok: true, text: '@BlueHeron: Twelve rooms', entities: [{ handle: 'BlueHeron', name: 'Blue Heron', intents: 1, of: 1 }], intents: 1, connections: 0, intent: 'What they wrote holds.' }],
  [/^\/api\/tasks$/, { tasks: [{ hashtag: 'Paint', title: 'Paint the roof', state: 'Working', space: { handle: 'Heron', name: 'Heron' }, people: [{ handle: 'Oz' }], due: '2026-12-31', private: true, steps: [1, 3] }, { hashtag: 'Alone', title: 'In no space', people: [] }] }],      // Tasks (apps/3897375.js)
  [/^\/api\/tasks\/Plain$/, { hashtag: 'Plain', isTask: false }], [/^\/api\/tasks\/Shut$/, { hashtag: 'Shut', locked: true }],
  [/^\/api\/tasks\//, { hashtag: 'Paint', title: 'Paint the roof', isTask: true, state: 'Pending', people: [], progress: [0, 1], text: 'Before winter', steps: [{ hashtag: 'Buy', title: 'Buy paint', text: 'Blue', depth: 1, in: 'Paint', state: 'Finished', by: { handle: 'Oz' }, at: '2026-12-08' }, { hashtag: 'Ladder', title: 'Hire a ladder', depth: 1, in: 'Paint', state: 'Pending', said: 'yes', saidBy: { handle: 'Oz' } }], yn: true, comments: [{ hashtag: 'Reply', title: 'A reply' }] }],
  [/^\/api\/search/, { q: 'coffee', entities: [{ handle: 'Cora', name: 'Cora Mendes' }], intents: [{ hashtag: 'Tag', title: 'A title' }] }],
  [/^\/api\/timeline/, { tab: 'foryou', seed: 'abc', tabs: [{ key: 'foryou', name: 'For You' }], intents: [{ hashtag: 'Tag', title: 'A title' }], more: 44 }],
  [/^\/api\/tree\//, { root: 'Tag', count: 2, intents: [{ hashtag: 'Tag', depth: 0, title: 'A title', next: ['Next'] }, { hashtag: 'Next', depth: 1, parent: 'Tag', closed: true, next: [] }] }],
  [/^\/api\/source\//, { id: 9, hashtag: 'Tag', text: 'A title\nIts words' }],
  [/^\/numbers\.json/, { interactions: 10, entities: 3, intents: 4, links: 3, last: { id: '10', hash: 'ab' } }],
  [/^\/api\/manage\/removal/, { kind: 'intent', id: 9, name: 'Tag', may: true, links: 2, intents: 0 }],
  [/^\/api\/manage\/entity\/[^/]+$/, { entity: { id: 7, handle: 'Cora', name: 'Cora Mendes', cover: 'far fa-star', bio: 'Hello' } }]];
const WROTE = { ok: true, hashtag: 'Tag', handle: 'Cora', interactions: 2, link: '77', on: true, count: 3, followers: 4 };
// one request as the gateway hands it to an endpoint, with a site that notes what it is asked
function request(method, path, { query = '', body = {}, me = { handle: 'Cora', name: 'Cora Mendes', scope: 'write', keyName: 'Test' }, site } = {}) {
  const found = api.find(method, path), calls = [];
  assert.ok(found && found.endpoint, method + ' ' + path + ' is an endpoint');
  const inner = async (m, p, data) => { calls.push({ method: m, path: p, data }); const over = site && site(m, p, data); if (over) return over;
    if (m !== 'GET') return { status: 200, data: WROTE }; const hit = SITE.find(([re]) => re.test(p)); return hit ? { status: 200, data: typeof hit[1] === 'function' ? hit[1](new URLSearchParams(p.split('?')[1])) : hit[1] } : { status: 404, data: { error: 'No such address' } }; };
  const c = { site: { name: 'MENCH' }, where: 'https://mench.com', page: '/api', me, method, params: found.params, query: new URLSearchParams(query), body, named: k => ({ handle: k, name: k, cover: '', about: '', on: false }),
    types: async () => ({ kinds: [{ key: 'ideas', name: 'Ideas', about: '', types: [{ id: 1, handle: 'Next', name: 'Next', group: '', about: 'Leads to', prefix: '', sign: '#' }, { id: 2, handle: 'View', name: 'View', about: '', prefix: null, sign: '' }] }] }), replyMark: async () => '+#', inner };
  return { endpoint: found.endpoint, calls, run: () => found.endpoint.run(c) };
}
const refused = async (run, status) => { try { await run(); } catch (e) { assert.ok(e instanceof api.Fail, 'a refusal is a Fail, not ' + e); assert.strictEqual(e.status, status); return e; } assert.fail('expected a refusal with ' + status); };
// a path with every {name} filled in
const filled = e => e.path.replace(/\{hashtag\}/, 'Tag').replace(/\{handle\}/, 'Cora').replace(/\{list\}/, e.path.startsWith('/intents') ? 'Quoted' : 'Followers').replace(/\{id\}/, '77');
const bodyOf = e => JSON.parse(JSON.stringify(Object.fromEntries(e.params.filter(p => p.in === 'body').map(p => [p.name, (typeof p.eg === 'function' ? p.eg(X) : p.eg) || 'x']))));
// what the examples are made of (3901682.keys.js, apiExamples), from the stand-in for the site: `said` is filled by asking it
const X = { where: 'https://mench.com', scopes: 'APIScopes', gone: '55', want: { hashtag: 'Tag', title: 'Get the heat back' }, said: {} };
const examples = async () => { for (const [key, path] of [['APIIndex', ''], ['APINumbers', '/numbers'], ['APITypes', '/types'], ['APIReadPost', '/intents/Tag'], ['APIPostTree', '/intents/Tag/tree'], ['APIPostList', '/intents/Tag/Quoted'], ['APIReadUser', '/entities/Cora'], ['APIUserList', '/entities/Cora/Followers']]) X.said[key] = await request('GET', path, { me: null }).run();
  Object.assign(X, { intent: { ...X.said.APIReadPost, links: 3, interactions: 2 }, reply: { ...X.said.APIReadPost, hashtag: 'Reply', title: 'A reply', url: 'https://mench.com/Reply', to: 'Next' }, entity: { ...X.said.APIReadUser, links: 5, named: 4 } }); };

(async () => {
  await examples();
  await test('every endpoint says what it is, what it takes and what it answers', () => {
    assert.ok(api.ENDPOINTS.length >= 24);
    for (const e of api.ENDPOINTS) {
      for (const k of ['key', 'path']) assert.ok(typeof e[k] === 'string' && e[k], e.key + ' has ' + k);
      for (const k of ['name', 'cover', 'about']) assert.ok(!(k in e), e.key + ' says its ' + k + ' here, and it is Mench\'s to say');
      assert.ok(['read', 'write'].includes(e.group) && ['none', 'read', 'write', 'admin'].includes(e.needs), e.key + ' says its group and what it needs');
      assert.ok(e.method ? !e.methods : Array.isArray(e.methods) && e.methods.length > 1, e.key + ' has a method, or several');
      assert.ok(Array.isArray(e.params) && typeof e.answer === 'function' && typeof e.run === 'function', e.key + ' has parameters, an example answer and a way to run');
      for (const n of e.path.match(/\{[a-z]+\}/g) || []) assert.ok(e.params.some(p => p.in === 'path' && p.required && '{' + p.name + '}' === n), e.key + ' explains ' + n);
      for (const p of e.params) assert.ok(['path', 'query', 'body'].includes(p.in) && p.about(), e.key + ' explains ' + p.name);
      assert.ok(e.group !== 'read' || ['none', 'read'].includes(e.needs), e.key + ': a reading endpoint needs no more than a key');
      assert.ok(e.group !== 'write' || ['write', 'admin'].includes(e.needs), e.key + ': a writing endpoint needs a key that may write');
      assert.ok(!(e.methods || [e.method]).some(m => m !== 'GET') || e.needs !== 'none' && e.needs !== 'read', e.key + ': only GET is open to a key that may only read');
    }
  });

  await test('an address finds its endpoint', () => {
    const at = (m, p) => { const f = api.find(m, p); return f && f.endpoint ? f.endpoint.key : f; };
    assert.strictEqual(at('GET', ''), 'APIIndex'); assert.strictEqual(at('GET', '/'), 'APIIndex');
    assert.strictEqual(at('GET', '/intents/Tag'), 'APIReadPost'); assert.strictEqual(at('GET', '/intents/Tag/'), 'APIReadPost');
    assert.strictEqual(at('GET', '/intents/Tag/tree'), 'APIPostTree'); assert.strictEqual(at('GET', '/intents/Tag/source'), 'APIPostSource');
    assert.strictEqual(at('GET', '/intents/Tag/replies'), 'APIPostList'); assert.strictEqual(at('POST', '/intents/Tag/replies'), 'APIReply');
    assert.strictEqual(at('PUT', '/intents/Tag/like'), 'APILike'); assert.strictEqual(at('DELETE', '/intents/Tag/like'), 'APILike'); assert.strictEqual(at('GET', '/intents/Tag/like'), 'APIPostList');
    assert.strictEqual(at('DELETE', '/entities/Cora'), 'APIRemoveUser'); assert.strictEqual(at('PUT', '/entities/Cora/follow'), 'APIFollow');
    assert.deepStrictEqual(at('PATCH', '/numbers'), { allow: ['GET'] }); assert.deepStrictEqual(at('POST', '/intents/Tag/like'), { allow: ['PUT', 'DELETE'] });
    assert.strictEqual(at('GET', '/nothing'), null); assert.deepStrictEqual(at('GET', '/intents'), { allow: ['POST'] });
    assert.deepStrictEqual(api.find('GET', '/entities/C%C3%B3ra').params, { handle: 'Córa' });
    assert.strictEqual(api.find('GET', '/entities/%E0%A4%A'), null, 'an address that cannot be read is no endpoint');
    assert.deepStrictEqual(at('POST', '/intents/a/b/c'), null);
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
    const MAY = [/^\/api\/intents$/, /^\/api\/act$/, /^\/api\/manage\/entity$/, /^\/api\/manage\/entity\/7$/, /^\/api\/manage\/link$/, /^\/api\/manage\/link\/77\/remove$/, /^\/api\/manage\/(intent|entity)\/9\/remove$/, /^\/api\/contextserver\/remember$/, /^\/api\/signin$/, /^\/api\/genieai\/guest$/, /^\/api\/tasks\/state$/];
    for (const e of api.ENDPOINTS.filter(x => x.needs === 'write' || x.needs === 'admin')) for (const m of e.methods || [e.method]) {
      const r = request(m, filled(e), { body: bodyOf(e), query: 'confirm=' + (e.key === 'APIRemoveUser' ? 'Cora' : 'Tag') });
      const out = await r.run(), wrote = r.calls.filter(c => c.method !== 'GET');
      assert.ok(out && typeof out === 'object', e.key + ' answers');
      assert.strictEqual(wrote.length, 1, e.key + ' ' + m + ' writes once: ' + JSON.stringify(wrote));
      assert.ok(wrote[0].method === 'POST' && MAY.some(re => re.test(wrote[0].path)), e.key + ' writes at ' + wrote[0].path);
    }
  });

  await test('what is written is what was sent', async () => {
    let r = request('POST', '/intents', { body: { text: 'A title\nIts words', hashtag: '#Mine' } }); let out = await r.run();
    assert.deepStrictEqual(r.calls, [{ method: 'POST', path: '/api/intents', data: { text: 'A title\nIts words', hashtag: 'Mine' } }]);
    assert.deepStrictEqual(out, { hashtag: 'Tag', url: 'https://mench.com/Tag', interactions: 2 });
    r = request('POST', '/intents/Tag/replies', { body: { text: 'I agree  \n' } }); out = await r.run();
    assert.deepStrictEqual(r.calls[1], { method: 'POST', path: '/api/intents', data: { text: 'I agree\n+#Tag' } }, 'a reply names the intent it answers, with the mark Mench gives a reply');
    assert.strictEqual(out.reply_to, 'Tag');
    r = request('POST', '/intents/Tag/replies', { body: { text: 'For everyone', public: true } }); await r.run();
    assert.strictEqual(r.calls[1].data.public, true, 'a reply its writer makes public is no longer sent as such: a reply to a limited intent keeps its readers otherwise (readers.js)');
    r = request('POST', '/intents', { body: { text: 'For everyone', public: true } }); await r.run();
    assert.strictEqual(r.calls[0].data.public, true, 'a new intent the program was told to publish is not sent as such: what a key writes is read by its member alone otherwise (readers.js)');
    r = request('PATCH', '/intents/Tag', { body: { text: 'A title\nNew words' } }); await r.run();
    assert.deepStrictEqual(r.calls[1], { method: 'POST', path: '/api/intents', data: { text: 'A title\nNew words', edit: '9' } }, 'a change is sent as an edit of the intent, by its number');
    r = request('PUT', '/intents/Tag/like'); out = await r.run(); assert.deepStrictEqual(r.calls, [{ method: 'POST', path: '/api/act', data: { verb: 'like', intent: 'Tag', on: true } }]); assert.deepStrictEqual(out, { on: true, likes: 3 });
    r = request('DELETE', '/entities/@Cora/follow'); await r.run(); assert.deepStrictEqual(r.calls[0].data, { verb: 'follow', entity: 'Cora', on: false });
    r = request('PATCH', '/entities/Cora', { body: { about: 'New words' } }); await r.run();
    assert.deepStrictEqual(r.calls[1], { method: 'POST', path: '/api/manage/entity/7', data: { name: 'Cora Mendes', handle: 'Cora', cover: 'far fa-star', bio: 'New words' } }, 'only what was sent changes');
    r = request('POST', '/links', { body: { under: 'Cora', entity: '@Oz', place: 2 } }); out = await r.run();
    assert.deepStrictEqual(r.calls[1], { method: 'POST', path: '/api/manage/link', data: { of: '7', side: 'under', who: '@Oz', num: '2', value: '' } }); assert.deepStrictEqual(out, { link: '77', interactions: 2 });
    for (const [m, p, body] of [['POST', '/intents', {}], ['POST', '/intents', { text: '   ' }], ['POST', '/intents', { text: 5 }], ['PATCH', '/entities/Cora', {}], ['PATCH', '/entities/Cora', { name: 5 }], ['POST', '/links', { under: 'Cora' }]]) {
      const bad = request(m, p, { body }); await refused(bad.run, 400); assert.ok(bad.calls.every(c => c.method === 'GET'), m + ' ' + p + ' with ' + JSON.stringify(body) + ' writes nothing');
    }
    await refused(request('DELETE', '/links/abc').run, 400);
  });

  await test('the tasks of a member are read as Tasks shows them, and a step is set by its hashtag', async () => {
    let out = await request('GET', '/tasks').run(); assert.deepStrictEqual(out.tasks.map(t => t.hashtag), ['Paint', 'Alone']);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(out.tasks)), [{ hashtag: 'Paint', url: 'https://mench.com/Paint', title: 'Paint the roof', status: 'Working', space: { handle: 'Heron', name: 'Heron' }, given_to: ['Oz'], due: '2026-12-31', progress: { done: 1, of: 3 }, private: true },
      { hashtag: 'Alone', url: 'https://mench.com/Alone', title: 'In no space', status: 'Pending', given_to: [], private: false }]);
    out = await request('GET', '/tasks', { query: 'space=@heron' }).run(); assert.deepStrictEqual(out.tasks.map(t => t.hashtag), ['Paint'], 'of one space alone');
    out = await request('GET', '/tasks/Paint').run(); assert.deepStrictEqual([out.text, out.progress, out.steps, out.comments.map(p => p.hashtag)], ['Before winter', { done: 0, of: 1 }, [{ hashtag: 'Buy', title: 'Buy paint', text: 'Blue', depth: 1, in: 'Paint', status: 'Finished', by: 'Oz', at: '2026-12-08' }, { hashtag: 'Ladder', title: 'Hire a ladder', text: '', depth: 1, in: 'Paint', status: 'Pending', said: 'yes', by: undefined, at: undefined }], ['Reply']]); assert.strictEqual(out.asks_yes_or_no, true, 'what its owner said to a step is told to whatever reads the task');
    await refused(request('GET', '/tasks/Plain').run, 404); await refused(request('GET', '/tasks/Shut').run, 403);
    const set = (body, says) => request('PUT', '/tasks/Paint/status', { body, site: (m, p) => m === 'POST' ? { status: 200, data: says } : null });
    let r = set({ status: 'Finished', step: '#Buy' }, { ok: true, hashtag: 'Paint', state: 'Finished', step: 'Finished', closed: ['Paint'], interactions: 2 }); out = await r.run();
    assert.deepStrictEqual(r.calls, [{ method: 'POST', path: '/api/tasks/state', data: { task: 'Paint', step: 'Buy', state: 'Finished' } }]);
    assert.deepStrictEqual([out.status, out.step, out.done_with_it, out.interactions], ['Finished', { hashtag: 'Buy', status: 'Finished' }, ['Paint'], 2]);
    const open = await refused(set({ status: 'Finished' }, { ok: false, open: 1, error: 'One of its steps is still open' }).run, 409); assert.strictEqual(open.message, 'One of its steps is still open', 'a refusal of the site is passed on as it was given');
    assert.ok(/#Roof/.test((await refused(set({ status: 'Working' }, { ok: false, busy: { hashtag: 'Roof', since: '' } }).run, 409)).message), 'one clock at a time: which task it runs on is said');
  });

  await test('taking something back is asked twice', async () => {
    for (const [path, name] of [['/intents/Tag', 'Tag'], ['/entities/Cora', 'Cora']]) {
      for (const query of ['', 'confirm=', 'confirm=Other', 'confirm=yes', 'confirm=true']) {
        const r = request('DELETE', path, { query }), e = await refused(r.run, 409);
        assert.ok(r.calls.every(c => c.method === 'GET'), 'nothing is removed without the name: ' + query);
        assert.strictEqual(e.more.confirm, name); assert.ok(/confirm=/.test(e.message));
      }
      for (const query of ['confirm=' + name, 'confirm=' + name.toLowerCase(), 'confirm=%23' + name, 'confirm=@' + name]) {
        const r = request('DELETE', path, { query }), out = await r.run(), wrote = r.calls.filter(c => c.method !== 'GET');
        assert.strictEqual(wrote.length, 1); assert.deepStrictEqual(wrote[0].data, { confirm: 'Tag', sure: true }, 'the site is told it was confirmed, with the name the site gave');
        assert.deepStrictEqual(out, { removed: (path.startsWith('/intents') ? '#' : '@') + name, interactions: 2 });
      }
    }
    const no = request('DELETE', '/intents/Tag', { query: 'confirm=Tag', site: (m, p) => /removal/.test(p) ? { status: 200, data: { may: false, why: 'Only its author removes an intent' } } : null }), e = await refused(no.run, 409);
    assert.strictEqual(e.message, 'Only its author removes an intent'); assert.ok(no.calls.every(c => c.method === 'GET'), 'what the site will not remove is not asked for');
  });

  await test('what the site refuses, the API refuses in the same words', async () => {
    for (const status of [400, 401, 403, 404, 429]) {
      const e = await refused(request('POST', '/intents', { body: { text: 'An intent' }, site: m => m === 'POST' ? { status, data: { ok: false, error: 'The site says no' } } : null }).run, status);
      assert.strictEqual(e.message, 'The site says no');
    }
    await refused(request('GET', '/intents/Tag', { site: () => ({ status: 200, data: null }) }).run, 502);
    const locked = await refused(request('GET', '/intents/Secret', { site: () => ({ status: 200, data: { locked: true, hashtag: 'Secret' } }) }).run, 403);
    assert.ok(/limited/.test(locked.message) && !/words/i.test(locked.message));
    for (const p of ['/intents/Secret/replies', '/intents/Secret/tree']) if (p.endsWith('replies')) await refused(request('GET', p, { site: () => ({ status: 200, data: { locked: true, hashtag: 'Secret' } }) }).run, 403);
    await refused(request('POST', '/intents/Secret/replies', { body: { text: 'A reply' }, site: (m, p) => /^\/api\/intent\//.test(p) ? { status: 200, data: { locked: true, hashtag: 'Secret' } } : null }).run, 403);
  });

  await test('a list is asked for by its name on Mench, and a closed one is not offered', async () => {
    let r = request('GET', '/entities/Cora/followers'); let out = await r.run();
    assert.deepStrictEqual(r.calls.map(c => c.path), ['/api/entity/Cora?tab=followers'], 'in one question, so that a list the menu of its page leaves out is read as well'); assert.strictEqual(out.list, 'Followers'); assert.strictEqual(out.next, '54');
    assert.deepStrictEqual(out.rows[0], { link: '55', type: 'Follow', mark: '+@', time: '2026-12-08T00:00:00.000Z', entity: { handle: 'Oz', url: 'https://mench.com/@Oz', name: 'Oz', cover: '', about: '', counts: undefined }, intent: undefined, from: undefined, chose: undefined, other: undefined, value: undefined, hidden: true });
    r = request('GET', '/entities/Cora/PROMPTS', { query: 'next=54' }); out = await r.run(); assert.deepStrictEqual([r.calls[0].path, out.list], ['/api/entity/Cora?tab=PROMPTS&before=54', 'intents'], 'found by the name it is shown under, too');
    r = request('GET', '/entities/Cora/Followers', { query: 'find=night%20crew&next=54' }); await r.run(); assert.deepStrictEqual(r.calls.map(c => c.path), ['/api/entity/Cora?tab=Followers&before=54&find=night%20crew'], 'narrowed to what holds these words');
    r = request('GET', '/intents/Tag/Mentions', { query: 'find=keys' }); await r.run().catch(() => {}); assert.ok(/^\/api\/intent\/Tag\?links=Mentions&find=keys$/.test(r.calls[0].path), r.calls[0].path);
    for (const list of ['Views', 'nothing']) { const e = await refused(request('GET', '/entities/Cora/' + list).run, 404); assert.ok(/intents \(Prompts\), Followers/.test(e.message) && !/Views/.test(e.message.split('It has:')[1]), e.message); }
    await refused(request('GET', '/entities/Cora/Followers', { query: 'next=1;drop' }).run, 400);
    out = await request('GET', '/entities/Cora').run(); assert.deepStrictEqual(out.lists.map(l => l.list), ['intents', 'Followers']); assert.deepStrictEqual(out.counts, { followers: 1, following: 2 });
    out = await request('GET', '/intents/Tag').run(); assert.deepStrictEqual(out.leads_to, [{ hashtag: 'Next', title: 'Next step' }]); assert.strictEqual(out.counts.leads_to, 1); assert.strictEqual(out.private, false);
    out = await request('GET', '/feed').run(); assert.strictEqual(out.next, 'abc.44', 'the next page of a ranked list carries the order it was ranked in');
    r = request('GET', '/feed', { query: 'next=abc.44&list=ForYou' }); await r.run(); assert.strictEqual(r.calls[0].path, '/api/timeline?tab=foryou&seed=abc&before=44');
    out = await request('GET', '/intents/Tag/tree').run(); assert.strictEqual(out.intents[1].closed, true); assert.strictEqual(out.intents[1].under, 'Tag');
  });

  await test('a name an entity had before leads on to the one it has now', async () => {
    const moved = (m, p) => /^\/api\/entity\/Old/.test(p) ? { status: 200, data: { moved: 'Cora' } } : null;
    const r = request('GET', '/entities/Old', { site: moved }), out = await r.run();
    assert.deepStrictEqual(r.calls.map(c => c.path), ['/api/entity/Old', '/api/entity/Cora']); assert.strictEqual(out.handle, 'Cora');
  });

  await test('lists follow Mench\'s order, and what Mench does not place comes last', () => {
    const at = { APINumbers: 1, APIIndex: 2, APIReadUser: 3 }, named = k => ({ handle: k, name: k, cover: '', about: '', on: true, at: at[k] });
    const keys = api.listing('https://mench.com', named).map(e => e.key);
    assert.deepStrictEqual(keys.slice(0, 3), ['APINumbers', 'APIIndex', 'APIReadUser']);
    assert.deepStrictEqual(keys.slice(3), api.ENDPOINTS.map(e => e.key).filter(k => !(k in at)), 'the rest keep the order of the table');
    assert.deepStrictEqual(api.ordered([['a'], ['b'], ['c']], k => ({ at: { c: 1, a: 2 }[k] }), x => x[0]).map(x => x[0]), ['c', 'a', 'b']);
    assert.deepStrictEqual(api.listing('https://mench.com', k => ({ handle: k, name: k, cover: '', about: '' })).map(e => e.key), api.ENDPOINTS.map(e => e.key), 'with nothing placed, the table\'s own order');
  });

  await test('the documentation is made from the same table', async () => {
    const named = k => ({ handle: k, name: k === 'APISayOpen' ? 'open: {} requests a minute, with a key {} a minute' : k, cover: '', about: 'About ' + k, on: true });
    const d = { where: 'https://mench.com', page: '/api', site: { name: 'MENCH' }, named, limits: { open: 30, key: 120 }, aiApps: ['Claude'], counts: { interactions: 10, entities: 3, intents: 4, links: 3, last: { id: '10', hash: 'ab' } },
      kinds: [{ key: 'ideas', name: 'Ideas', about: 'Intent to intent', types: [{ handle: 'Next', name: 'Next', about: 'Leads | on', prefix: '', sign: '#' }, { handle: 'Unview', name: 'Unview', about: '', prefix: '|', sign: '#' }] },
        { key: 'follows', name: 'Follows', about: 'Entity to entity', types: [{ handle: 'Follow', name: 'Follow', about: '', prefix: '+', sign: '@' }] }, { key: 'views', name: 'Views', about: '', types: [{ handle: 'View', name: 'View', about: '', prefix: null, sign: '' }] }] };
    d.examples = X; const md = api.markdown(d), spec = api.openapi(d), list = api.listing(d.where, named, X);
    assert.strictEqual(list.length, api.ENDPOINTS.length);
    for (const e of list) {
      assert.ok(md.includes('#### ' + e.name) && md.includes('`' + e.methods.join('`, `') + ' ' + e.path + '`'), e.key + ' is in the plain text');
      assert.ok(md.includes(e.curl) && e.curl.startsWith('curl ') && e.curl.includes('https://mench.com/api/v1'), e.key + ' has an example');
      assert.strictEqual(e.needs === 'none', !/Authorization/.test(e.curl), e.key + ': an example sends a key exactly when one is needed');
      const path = spec.paths[e.path.slice(api.BASE.length) || '/']; assert.ok(path && e.methods.every(m => path[m.toLowerCase()]), e.key + ' is in the OpenAPI document');
      for (const p of e.params.filter(x => x.in === 'path')) assert.ok(e.path.includes('{' + p.name + '}'));
    }
    assert.ok(!/\{[a-z]+\}/.test(list.map(e => e.curl).join(' ')), 'every example is a request that can be sent as it stands');
    assert.ok(md.includes('| `\\|#` | Unview | @Unview |') && md.includes('Leads \\| on'), 'a bar in a mark or a description does not break its table');
    assert.ok(md.indexOf('**Ideas**') < md.indexOf('The other kinds are not written in an intent') && md.indexOf('The other kinds') < md.indexOf('**Follows**') && !md.includes('**Views**'), 'marks are listed by kind, the ones an intent can carry first');
    assert.ok(md.includes('30 requests a minute') && md.includes('120 a minute') && md.includes('10 interactions') && md.includes('`@Claude`'));
    assert.strictEqual(spec.openapi, '3.1.0'); assert.strictEqual(spec.servers[0].url, 'https://mench.com/api/v1'); assert.ok(spec.components.securitySchemes.key.scheme === 'bearer');
    assert.deepStrictEqual(spec.paths['/numbers'].get.security, [{}, { key: [] }], 'an open endpoint says it needs no key'); assert.strictEqual(spec.paths['/intents'].post.security, undefined);
    const ids = Object.values(spec.paths).flatMap(p => Object.values(p).map(o => o.operationId)); assert.strictEqual(new Set(ids).size, ids.length, 'no operation is named twice');
    assert.ok(ids.includes('readIntent') && ids.includes('createEntity') && !ids.some(i => /post|user/i.test(i)), 'an operation is called by the words of its address: ' + ids);
    assert.ok(JSON.parse(JSON.stringify(spec)), 'and it is plain JSON');
  });

  await test('every example is real: it names only what Mench was asked for, and nothing is said where Mench lacks it', () => {
    const named = k => ({ handle: k, name: k, cover: '', about: '' }), list = api.listing('https://mench.com', named, X), of = k => list.find(e => e.key === k), ours = new Set(['Tag', 'Reply', 'Next', 'Cora', 'Oz', 'APIScopes', 'S4f1c2a9b7e3d10']);
    for (const e of list) {
      assert.ok(e.answer && Object.keys(e.answer).length, e.key + ' shows an answer'); const asked = decodeURIComponent(e.curl);
      for (const m of asked.matchAll(/(?:intents|entities)\/([^/"?]+)|[@#]([A-Za-z0-9]+)|"(?:under|entity|handle)":"([^"]+)"/g)) assert.ok(ours.has(m[1] || m[2] || m[3]), e.key + ' asks for ' + m[0]);
      JSON.stringify(e.answer, (k, v) => { if (['hashtag', 'handle', 'root', 'reply_to', 'under'].includes(k) && v) assert.ok(ours.has(v) || e.key === 'APITypes', e.key + ' answers with ' + v); return v; });
    }
    assert.ok(of('APIWritePost').curl.includes(JSON.stringify({ text: 'A title\nIts words' })), 'a writing example carries the whole text of an intent there is'); assert.ok(of('APIReply').curl.includes('/intents/Next/replies"') && of('APIReply').answer.reply_to === 'Next');
    assert.ok(of('APIContext').curl.includes('?for=') && of('APIContext').curl.includes('&about=@Cora')); assert.deepStrictEqual(of('APIUnlink').answer, { unlinked: '55', interactions: 1 }); assert.deepStrictEqual(of('APITypes').answer.kinds.map(k => k.kind), ['ideas'], 'a kind of link is shown by its marks');
    const long = api.listing('', named, { ...X, said: { ...X.said, APIReadPost: { ...X.said.APIReadPost, text: 'word '.repeat(90), leads_to: [1, 2, 3], lists: [] } } }).find(e => e.key === 'APIReadPost').answer;
    assert.ok(long.text.length < 125 && long.text.endsWith('word …') && long.leads_to.length === 2 && !('lists' in long), 'shortened: a long text where a word ends, the first of a list, and nothing empty');
    // a new Mench that holds none of it: the requests are there, their answers are not made up
    const bare = api.listing('https://mench.com', named, { where: 'https://mench.com', said: {} }), none = bare.find(e => e.key === 'APIReadPost'); assert.strictEqual(none.answer, undefined); assert.ok(none.curl.endsWith('/intents/{hashtag}"')); assert.ok(bare.every(e => e.curl));
  });

  console.log(process.exitCode ? 'apiv1: some tests failed' : 'apiv1: ' + passed + ' tests passed');
})();
