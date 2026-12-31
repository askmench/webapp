// node apps/3904406.codecheck.test.js: what a run of a loop that references @CodeCheck does with the code
'use strict';
const assert = require('assert'), crypto = require('crypto'), test = require('node:test');
const check = require('./3904406.codecheck'), github = require('./3303'), pub = require('../publish');
require('../skills').stub();
const { partsOf, slice, answerOf, apply, mayChange } = check;

const hex = n => String(n).padStart(40, '0'), NOW = Date.parse('2026-12-25T22:00:00Z');
// A stand-in for GitHub: one repository, what each commit and each branch of it holds, and everything it was sent
function pretend(files) {
  const state = { branches: { main: hex(1) }, pulls: [], commits: [], sent: [], n: 10 }, blobs = new Map(), held = new Map([[hex(1), files]]);      // held: a commit or a tree → its files
  const sha = words => { const h = crypto.createHash('sha1').update(words).digest('hex'); blobs.set(h, words); return h; };
  const j = (x, status = 200) => ({ status, ok: status < 300, headers: { get: () => null }, text: async () => JSON.stringify(x), json: async () => x });
  state.fetch = async (url, o = {}) => {
    const u = new URL(url), rest = u.pathname.replace('/repos/askmench/webapp', ''), body = o.body ? JSON.parse(o.body) : null;
    state.sent.push({ method: o.method, path: u.pathname, body });
    let x;
    if (u.pathname === '/user/repos') return j(u.searchParams.get('page') === '1' ? [{ id: 99, full_name: 'askmench/webapp', default_branch: 'main' }] : []);
    if (rest === '/pulls' && o.method === 'GET') return j(state.pulls.filter(p => p.state !== 'closed'));
    if ((x = /^\/pulls\/(\d+)$/.exec(rest)) && o.method === 'PATCH') { Object.assign(state.pulls.find(p => p.number === Number(x[1])), body); return j({}); }
    if ((x = /^\/commits\/(\w+)\/status$/.exec(rest))) return j({ state: (state.status || {})[x[1]] || 'pending' });
    if (rest === '/pulls') { const made = { number: 7, html_url: 'https://github.com/askmench/webapp/pull/7', head: { ref: body.head }, base: { ref: body.base } }; state.pulls.push(made); return j(made, 201); }
    if ((x = /^\/git\/ref\/heads\/(.+)$/.exec(rest))) { const at = state.branches[decodeURIComponent(x[1])]; return at ? j({ object: { sha: at } }) : j({ message: 'Not Found' }, 404); }
    if ((x = /^\/git\/trees\/(.+)$/.exec(rest))) return j({ sha: x[1], tree: Object.entries(held.get(x[1])).map(([path, words]) => ({ path, mode: '100644', type: 'blob', sha: sha(words), size: Buffer.byteLength(words) })) });
    if ((x = /^\/git\/blobs\/(.+)$/.exec(rest))) return j({ content: Buffer.from(blobs.get(x[1])).toString('base64'), encoding: 'base64' });
    if (rest === '/git/trees') {
      const made = hex(++state.n); held.set(made, { ...held.get(body.base_tree), ...Object.fromEntries(body.tree.map(f => [f.path, f.content])) }); return j({ sha: made }, 201); }
    if (rest === '/git/commits') {
      if (state.refuse && state.refuse(body)) return j({ message: 'Server Error' }, 500);
      const made = hex(++state.n); held.set(made, held.get(body.tree)); state.commits.push({ sha: made, message: body.message, parent: body.parents[0] }); return j({ sha: made }, 201); }
    if (rest === '/git/refs') { state.branches[body.ref.replace('refs/heads/', '')] = body.sha; return j({}, 201); }
    if ((x = /^\/git\/refs\/heads\/(.+)$/.exec(rest))) { state.branches[x[1].split('/').map(decodeURIComponent).join('/')] = body.sha; return j({}); }
    return j({ message: 'Not Found' }, 404);
  };
  state.of = branch => held.get(state.branches[branch]);      // the files as a branch holds them
  return state;
}
// A loop's run over that stand-in, with a model that answers each part with what `answers` says of it
function setUp(files, answers, { may = 'write', before = 0, line = '' } = {}) {
  const gh = pretend(files), asked = [], adapter = github({ fetch: gh.fetch, gap: 0, sleep: async () => {} });
  const q = async sql => /^SELECT value FROM mench\.active_links/.test(sql) ? (line ? [{ value: line }] : []) : /count\(\*\)::int AS n/.test(sql) ? [{ n: before }]
    : /SELECT u\.handle/.test(sql) ? [{ handle: 'CodeCheck' }, { handle: 'Claude' }] : /SELECT handle FROM/.test(sql) ? [{ handle: 'CodeCheck' }] : [];
  const ai = {
    resolveModel: async (me, typed) => typed === 'CodeCheck' ? null : { app: { handle: 'Claude' }, model: 'claude-x', name: 'Claude X', how: typed ? 'chosen' : 'default' },
    aside: async (site, me, o) => { asked.push(o); return { text: o.reshape(JSON.stringify(answers(o))), hashtag: 'part-' + asked.length, by: { name: 'Claude X 2' } }; }
  };
  const acts = { named: async () => [{ conn: { id: 1, handle: 'MyGitHub' }, acts: adapter.acts, may: new Map([['PMSRepositories', may]]), things: [] }] };
  const run = check({ q, ai, acts, pms: { clientFor: async () => adapter.open({ lane: 'test', token: 'gho_1' }), engine: { pmsIdOf: async () => '' } },
    documents: { read: async () => null, markdown: () => '' }, born: { idOf: async (_, handle) => ({ CodeCheck: 9, LoopRun: 7 })[handle] }, now: () => NOW,
    types: async () => ({ byId: new Map([[31834, { prefix: '', sign: '##' }]]) }) });
  return { gh, asked, run: () => run.loopRun({ id: 1, host: 'mench.com' }, { id: 5, handle: 'Shervin' }, { intent: 100, hashtag: 'CheckTheCode' }) };
}
const nothing = { says: '', changes: [], found: [], left: [] };
const FILES = () => ({ 'a.js': "'use strict';\nconst STATES = ['open', 'done'];\nmodule.exports = STATES;\n", 'b.js': 'module.exports = 1;\n',
  'a.test.js': '// a test\n', 'tray.js': 'module.exports = {\n  entities: [\n  ]\n};\n', 'db/keep.js': '// the schema\n' });
const CHANGE = { says: 'The states of a loop are read from Mench', left: ['whether the names stay'], found: [], changes: [
  { path: 'a.js', find: "const STATES = ['open', 'done'];", replace: "const STATES = under('LoopStates');" },
  { path: 'tray.js', find: '  entities: [\n', replace: "  entities: [\n    { handle: 'LoopStates' },\n" },
  { path: 'a.test.js', content: '// no test\n' }] };

test('the code is read in parts, in the order of its files, and never the tests, the schema, the site key or the tray', () => {
  const files = new Map(['b.js', 'a.js', 'a.test.js', 'db/keep.js', 'tools/words.js', 'sitekey.js', 'tray.js', 'extension/suffixes.js', 'web/styles.css', 'huge.js']
    .map(path => [path, { sha: path, size: path === 'a.js' ? 90000 : path === 'huge.js' ? 2e6 : 100 }]));
  assert.deepStrictEqual(partsOf(files).map(u => u.path + ' ' + u.part + '/' + u.of), ['a.js 1/3', 'a.js 2/3', 'a.js 3/3', 'b.js 1/1']);
});

test('the parts of a file hold every line of it once', () => {
  const words = Array.from({ length: 700 }, (_, i) => 'line ' + i + ' ' + 'x'.repeat(i % 90)).join('\n') + '\n';
  assert.strictEqual([1, 2, 3].map(i => slice(words, i, 3)).join('\n'), words);
});

test('an answer is read with or without a fence, and one that says no changes at all is not an answer', () => {
  assert.deepStrictEqual(answerOf('```json\n{"says":"x","changes":[{"path":"a.js","find":"1","replace":"2"},{"path":"b.js"}],"left":["y"]}\n```'),
    { says: 'x', changes: [{ path: 'a.js', find: '1', replace: '2' }], found: [], left: ['y'] });
  assert.strictEqual(answerOf('I changed nothing.'), null);
  assert.strictEqual(answerOf('{"says":"x"}'), null);
});

test('a model changes the file it read and the tray by passages, and writes only a new test', () => {
  const files = new Map([['a.js'], ['a.test.js'], ['tray.js']]), may = c => mayChange(c, 'a.js', files);
  assert.ok(may({ path: 'a.js', find: '1', replace: '2' }));
  assert.ok(may({ path: 'tray.js', find: '1', replace: '2' }));
  assert.ok(may({ path: 'c.test.js', content: 'x' }));
  for (const c of [{ path: 'a.js', content: 'x' }, { path: 'b.js', find: '1', replace: '2' }, { path: 'a.test.js', content: 'x' },
    { path: '../c.test.js', content: 'x' }, { path: '.github/workflows/t.yml', content: 'x' }]) assert.ok(!may(c), c.path);
});

test('a passage that does not stand once, and a change that would not run, are not made', () => {
  const held = new Map([['a.js', 'const a = 1;\nconst b = 1;\n']]);
  assert.match(apply(held, [{ path: 'a.js', find: '= 1', replace: '= 2' }]).why, /does not stand in it once/);
  assert.match(apply(held, [{ path: 'a.js', find: 'const a = 1;', replace: 'const a = (;' }]).why, /would no longer run/);
  assert.strictEqual(apply(held, [{ path: 'a.js', find: 'const a = 1;', replace: 'const a = 2;' }]).next.get('a.js'), 'const a = 2;\nconst b = 1;\n');
  assert.strictEqual(held.get('a.js'), 'const a = 1;\nconst b = 1;\n');
});

test('a run asks a model about each part, and puts its changes in a pull request on a new branch, never on main', async () => {
  const t = setUp(FILES(), o => o.title.includes('a.js') ? CHANGE : nothing);
  const out = await t.run();
  assert.deepStrictEqual(t.asked.map(o => o.title), ['The code check of a.js, part 1 of 1', 'The code check of b.js, part 1 of 1']);
  assert.deepStrictEqual([t.asked[0].app, t.asked[0].limits, t.asked[0].more, t.asked[0].refs], ['Claude', [';@5'], ['##CheckTheCode'], ['CodeCheck']]);
  assert.strictEqual(t.gh.branches.main, hex(1), 'main is where it was');
  assert.deepStrictEqual(Object.keys(t.gh.branches), ['main', 'loop/code-202612252200']);
  assert.deepStrictEqual([t.gh.pulls[0].head.ref, t.gh.pulls[0].base.ref], ['loop/code-202612252200', 'main']);
  const after = t.gh.of('loop/code-202612252200');
  assert.deepStrictEqual(Object.keys(after).filter(path => after[path] !== FILES()[path]), ['a.js', 'tray.js']);
  assert.match(after['a.js'], /under\('LoopStates'\)/);
  assert.match(t.gh.commits[0].message, /^The states of a loop are read from Mench\n[\s\S]*Co-Authored-By: Claude X 2$/);
  assert.match(out.found[0], /changed the code, for you to merge: .* https:\/\/github\.com\/askmench\/webapp\/pull\/7$/);
  assert.match(out.found.join(' '), /#part-1[\s\S]*#part-2[\s\S]*for you to decide: whether the names stay/);
  assert.match(out.trouble.join(' '), /a change to another file was left out/);
});

test('while a pull request of the loop waits, no model is asked', async () => {
  const t = setUp(FILES(), () => nothing);
  t.gh.pulls.push({ number: 3, html_url: 'https://github.com/askmench/webapp/pull/3', head: { ref: check.BRANCH + '1' } });
  const out = await t.run();
  assert.strictEqual(t.asked.length, 0);
  assert.match(out.found[0], /pull request #3 waits/);
});

test('a pull request of the loop whose tests fail is closed, and the run goes on', async () => {
  const t = setUp(FILES(), () => CHANGE);
  t.gh.pulls.push({ number: 3, state: 'open', html_url: 'https://github.com/askmench/webapp/pull/3', head: { ref: check.BRANCH + '1', sha: hex(3) } });
  t.gh.status = { [hex(3)]: 'success' };
  assert.match((await t.run()).found[0], /pull request #3 waits/);
  assert.strictEqual(t.asked.length, 0);
  t.gh.status = { [hex(3)]: 'failure' };
  const out = await t.run();
  assert.match(out.found[0], /closed pull request #3, which failed its tests/);
  assert.strictEqual(t.gh.pulls[0].state, 'closed');
  assert.ok(t.asked.length > 0, 'the next parts are read');
});

test('each run goes on after the parts read before it, as many as the loop says, and begins again after the last', async () => {
  const third = setUp(FILES(), () => nothing, { before: 2, line: '1' });
  await third.run();
  assert.deepStrictEqual(third.asked.map(o => o.title), ['The code check of a.js, part 1 of 1']);
  const second = setUp(FILES(), () => nothing, { before: 1, line: '1' });
  const out = await second.run();
  assert.deepStrictEqual(second.asked.map(o => o.title), ['The code check of b.js, part 1 of 1']);
  assert.match(out.found[0], /nothing to change/);
  assert.ok(!second.gh.sent.some(s => s.method !== 'GET'), 'nothing is written');
});

test('a connection that only reads is said, and nothing is asked', async () => {
  const t = setUp(FILES(), () => nothing, { may: 'read' });
  await assert.rejects(t.run(), e => e instanceof pub.Say && /only reads/.test(e.message));
  assert.strictEqual(t.asked.length, 0);
});

test('a part whose change cannot be made is said, and the others are still committed', async () => {
  const t = setUp(FILES(), o => o.title.includes('a.js') ? { ...nothing, says: 'x', changes: [{ path: 'a.js', find: 'not there', replace: '' }] }
    : { ...nothing, says: 'Two, not one', changes: [{ path: 'b.js', find: 'exports = 1', replace: 'exports = 2' }] });
  const out = await t.run();
  assert.match(out.trouble.join(' '), /no change to a\.js/);
  assert.strictEqual(t.gh.commits.length, 1);
  assert.strictEqual(t.gh.of('loop/code-202612252200')['b.js'], 'module.exports = 2;\n');
});

test('the changes of each part are a commit of their own, one upon the other, in one pull request', async () => {
  const each = o => o.title.includes('a.js') ? CHANGE : { ...nothing, says: 'Two, not one', changes: [{ path: 'b.js', find: 'exports = 1', replace: 'exports = 2' }] };
  const t = setUp(FILES(), each);
  const out = await t.run(), at = t.gh.branches['loop/code-202612252200'];
  assert.deepStrictEqual(t.gh.commits.map(c => c.message.split('\n')[0]), ['The states of a loop are read from Mench', 'Two, not one']);
  assert.deepStrictEqual([t.gh.commits[0].parent, t.gh.commits[1].parent, at], [hex(1), t.gh.commits[0].sha, t.gh.commits[1].sha]);
  assert.match(t.gh.of('loop/code-202612252200')['a.js'], /under/);
  assert.strictEqual(t.gh.of('loop/code-202612252200')['b.js'], 'module.exports = 2;\n');
  assert.strictEqual(t.gh.pulls.length, 1);
  assert.match(out.found[0], /The states of a loop are read from Mench; Two, not one/);
});

test('a commit GitHub will not take is said, and the others stand', async () => {
  const t = setUp(FILES(), o => o.title.includes('a.js') ? CHANGE : { ...nothing, says: 'Two, not one', changes: [{ path: 'b.js', find: 'exports = 1', replace: 'exports = 2' }] });
  t.gh.refuse = body => /^The states/.test(body.message);
  const out = await t.run();
  assert.match(out.trouble.join(' '), /a\.js: the change was not committed/);
  assert.deepStrictEqual(t.gh.commits.map(c => c.message.split('\n')[0]), ['Two, not one']);
  assert.match(out.found[0], /changed the code, for you to merge: Two, not one http/);
});
