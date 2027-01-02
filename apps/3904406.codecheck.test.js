// node apps/3904406.codecheck.test.js: what a run of a loop that references @CodeCheck does with the code
'use strict';
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), path = require('path'), test = require('node:test');
const check = require('./3904406.codecheck'), make = require('./3904406.coding'), github = require('./3303'), Said = require('./3900164.said'), pub = require('../publish');
require('../skills').stub();
const { codeOf, answerOf } = check, { cut, sum, wrongIn, apply, mayChange, guards } = make;

const N = Number, hex = n => String(n).padStart(40, '0'), NOW = Date.parse('2026-12-25T22:00:00Z'), ago = minutes => new Date(NOW - minutes * 60000).toISOString();
// A stand-in for GitHub: one repository, what each commit and each branch of it holds, and everything it was sent
function pretend(files) {
  const state = { branches: { main: hex(1) }, pulls: [], commits: [], sent: [], n: 10 }, blobs = new Map(), held = new Map([[hex(1), files]]);      // held: a commit or a tree → its files
  const sha = words => { const h = crypto.createHash('sha1').update(words).digest('hex'); blobs.set(h, words); return h; };
  const j = (data, status = 200) => ({ status, data, headers: {} });
  state.call = async (url, o = {}) => {
    const u = new URL(url), rest = u.pathname.replace('/repos/askmench/webapp', ''), body = o.body || null;
    state.sent.push({ method: o.method, path: u.pathname, body });
    let x;
    if (u.pathname === '/user/repos') return j([{ id: 99, full_name: 'askmench/webapp', default_branch: 'main' }]);
    if (rest === '/pulls' && o.method === 'GET') return j(state.pulls.filter(p => p.state !== 'closed'));
    if ((x = /^\/compare\/main\.\.\.(.+)$/.exec(rest))) { const all = []; for (let c = state.commits.find(y => y.sha === state.branches[x[1]]); c; c = state.commits.find(y => y.sha === c.parent)) all.unshift({ sha: c.sha, commit: { message: c.message } }); return j({ commits: all }); }
    if ((x = /^\/pulls\/(\d+)$/.exec(rest)) && o.method === 'GET') return j(state.pulls.find(p => p.number === Number(x[1])));
    if ((x = /^\/pulls\/(\d+)\/commits$/.exec(rest))) return j((state.left || []).map(message => ({ commit: { message } })));
    if ((x = /^\/pulls\/(\d+)\/merge$/.exec(rest))) { if (state.unfit) return j({ message: 'Pull Request is not mergeable' }, 405); const was = state.branches.main; state.branches.main = hex(500); held.set(hex(500), state.merges || held.get(was)); state.parents = { [hex(500)]: was }; state.pulls[0].state = 'closed'; return j({ merged: true, sha: hex(500) }); }
    if ((x = /^\/commits\/(\w+)\/check-runs$/.exec(rest))) return j({ check_runs: (state.runs || {})[x[1]] || [] });
    if ((x = /^\/git\/commits\/(\w+)$/.exec(rest)) && o.method === 'GET') return j({ sha: x[1], committer: { date: state.at }, parents: [{ sha: (state.parents || {})[x[1]] }] });
    if ((x = /^\/pulls\/(\d+)$/.exec(rest)) && o.method === 'PATCH') { Object.assign(state.pulls.find(p => p.number === Number(x[1])), body); return j({}); }
    if ((x = /^\/commits\/(\w+)\/status$/.exec(rest))) { const s = (state.status || {})[x[1]]; return j({ state: s === 'success' ? 'failure' : s || 'pending', statuses: s ? [{ context: 'another', state: 'failure' }, { context: 'trial', state: s, description: state.told || '' }] : [] }); }
    if (rest === '/pulls') { const made = { number: 7, state: 'open', title: body.title, body: body.body, html_url: 'https://github.com/askmench/webapp/pull/7', head: { ref: body.head, sha: state.branches[body.head] }, base: { ref: body.base } }; state.pulls.push(made); return j(made, 201); }
    if ((x = /^\/git\/ref\/heads\/(.+)$/.exec(rest))) { const at = state.branches[decodeURIComponent(x[1])]; return at ? j({ object: { sha: at } }) : j({ message: 'Not Found' }, 404); }
    if ((x = /^\/git\/trees\/(.+)$/.exec(rest))) return j({ sha: x[1], tree: Object.entries(held.get(x[1])).map(([path, words]) => ({ path, mode: '100644', type: 'blob', sha: sha(words), size: Buffer.byteLength(words) })) });
    if ((x = /^\/git\/blobs\/(.+)$/.exec(rest))) return j({ content: Buffer.from(blobs.get(x[1])).toString('base64'), encoding: 'base64' });
    if (rest === '/git/trees') {
      const made = hex(++state.n); held.set(made, { ...held.get(body.base_tree), ...Object.fromEntries(body.tree.map(f => [f.path, f.sha ? blobs.get(f.sha) : f.content])) }); for (const f of body.tree) if (f.sha === null) delete held.get(made)[f.path]; return j({ sha: made }, 201); }
    if (rest === '/git/commits') {
      if (state.refuse && state.refuse(body)) return j({ message: 'Server Error' }, 500);
      const made = hex(++state.n); held.set(made, held.get(body.tree)); state.commits.push({ sha: made, message: body.message, parent: body.parents[0] }); return j({ sha: made }, 201); }
    if (rest === '/git/refs') { state.branches[body.ref.replace('refs/heads/', '')] = body.sha; return j({}, 201); }
    if ((x = /^\/git\/refs\/heads\/(.+)$/.exec(rest))) { state.branches[x[1].split('/').map(decodeURIComponent).join('/')] = body.sha; return j({}); }
    return j({ message: 'Not Found' }, 404);
  };
  state.of = branch => held.get(state.branches[branch]);      // the files as a branch holds them
  state.push = files => { held.set(hex(++state.n), files); state.branches.main = hex(state.n); };      // somebody else's push
  return state;
}
// A loop's run over that stand-in, with a model that answers each part with what `answers` says of it, and a second look with what `looks` does. `read`: what stands on the list of what was read,
// [file, what the part adds up to, minutes ago, what was written of it]; `still`: how many minutes ago there was @StillInTheCode, and the model was last told more, which replies hold it, and the words of each; `laying`: what lays a number; `line`: how many the loop says a run reads; `live`: it says that its changes go live by themselves; `way`: what is on its way
function setUp(files, answers, { may = 'write', read = [], line = '', live = false, way = [], looks = () => ({ wrong: [] }), said = [], still = null, laying = undefined, cost = undefined, trayOut = undefined } = {}) {
  const gh = pretend(files), asked = [], wrote = [], gone = [], puts = [], github$ = Said.read(require('./3900164.said.test.json').GitHub, n => ({ id: n.length, born: n.toLowerCase() })), adapter = github.on(Said.adapter(github$, { born: 'github', name: 'GitHub' }, { call: gh.call, gap: 0, sleep: async () => {} }));
  const q = async (sql, args) => /^SELECT mench\.append\(\$1, \$2, \$3/.test(sql) ? (wrote.push(Object.fromEntries([...sql.matchAll(/p_(\w+) => \$(\d+)/g)].map(m => [m[1], args[m[2] - 1]]))), [{ id: 900 + wrote.length }]) : /^SELECT mench\.append\(/.test(sql) ? (gone.push(args[2]), [{ id: 1 }])
    : /^SELECT l\.id, l\.num, l\.value, c\.time/.test(sql) ? read.map(([value, num, ago = 9999, did = 0], i) => ({ id: 10 + i, num: String(num), value, did, time: new Date(NOW - ago * 60000).toISOString() })) : /^SELECT l\.id, l\.intent_out, l\.num/.test(sql) ? way
    : /^SELECT id FROM mench\.active_links/.test(sql) ? (live ? [{ id: 1 }] : []) : /^SELECT value FROM mench\.active_links/.test(sql) ? (line ? [{ value: line }] : []) : /SELECT u\.handle/.test(sql) ? [{ handle: 'CodeCheck' }, { handle: 'Claude' }] : /SELECT handle FROM/.test(sql) ? [{ handle: N(args[0]) === 13 ? 'StillInTheCode' : 'CodeCheck' }]
    : still && /^SELECT time FROM mench\.interactions/.test(sql) ? [{ time: ago(still.began) }] : still && /^SELECT c\.time FROM mench\.active_intents/.test(sql) ? [{ time: ago(still.told) }] : still && /^SELECT l\.intent_in FROM/.test(sql) ? still.holds.map(id => ({ intent_in: String(id) })) : still && /^SELECT id, body FROM/.test(sql) ? Object.entries(still.words).map(([id, body]) => ({ id, body })) : [];
  const ai = {
    resolveModel: async (me, typed) => typed === 'CodeCheck' ? null : { app: { handle: 'Claude' }, model: 'claude-x', name: 'Claude X', how: typed ? 'chosen' : 'default' },
    aside: async (site, me, o) => { asked.push(o); const text = o.reshape(JSON.stringify((/^A second look/.test(o.title) ? looks : answers)(o))); if (!text) throw new pub.Say('an answer that could not be read'); return { text, id: 700 + asked.length, hashtag: 'part-' + asked.length, by: { id: 33, name: 'Claude X 2' }, cost }; }
  };
  const acts = { named: async () => [{ conn: { id: 1, handle: 'MyGitHub' }, acts: adapter.acts, may: new Map([['PMSRepositories', may]]), things: [] }] }, HAS = { codecheck: 9, loops: 21, goesliveoncetested: 11, codeonitsway: 12, loopstates: 15, ...(still ? { stillinthecode: 13 } : {}) };
  const base = { q, born: { idsOf: async (_, list) => Object.fromEntries(list.map(h => [h.toLowerCase(), HAS[h.toLowerCase()]])), intentsOf: async (_, list) => new Map(list.map(h => [h.toLowerCase(), 14])) }, now: () => NOW }, coding = make({ ...base, ai, acts, pms: { clientFor: async () => adapter.open({ lane: 'test', token: 'gho_1' }), engine: { pmsIdOf: async () => '' } },
    documents: { read: async () => null, markdown: () => '' }, types: async () => ({ byId: new Map([[31834, { prefix: '', sign: '##' }]]) }) });
  const it = check({ ...base, coding, laying, trayOut, asks: { under: async () => said, put: async (site, me, o) => { puts.push(o); return said.some(x => x.title === o.title) ? '' : 'Asked' + puts.length; } } }), site = { id: 1, host: 'mench.com' }, me = { id: 5, handle: 'Shervin' }, loop = { intent: 100, hashtag: 'CheckTheCode' };
  return { gh, asked, wrote, gone, puts, run: () => it.loopRun(site, me, loop), waiting: coding.waiting, settle: (sha = '') => coding.settle(site, me, loop, { link: 77, intent: 100, by: 5, pull: 7, sha }) };
}
test('a second look is told where each name is made that a change brings into its file, and which stands nowhere', () => {
  const files = new Map([['apps/1.js', "use('Dropdown');\nfunction later() {}"]]), change = { path: 'apps/1.js', find: "'Dropdown'", replace: "ID.DROPDOWN, missing(later(1)), x.field, Sx('', \"Some Words here\"), { entity: 5 }, MAY.most, dayOf(x), Math.max(1)" }, names = make.newNames([change], files);
  assert.deepStrictEqual(names, ['ID.DROPDOWN', 'missing', 'MAY', 'dayOf'], 'no field, no word of a text, nothing it had, and nothing every program has'); const lines = [['apps/2.js', "const MAY = require('../numbers')({ most: 'LinesOfADay' });"], ['apps/2.js', 'const ID = { DROPDOWN: 1 };'], ['ids.js', '  DROPDOWNS: 1, DROPDOWN: 11047,'], ['page/alike.js', '  const dayOf = d => d;']];
  assert.deepStrictEqual(make.madeAt(names, lines), ["MAY | apps/2.js | const MAY = require('../numbers')({ most: 'LinesOfADay' });", 'ID.DROPDOWN | ids.js | DROPDOWNS: 1, DROPDOWN: 11047,', 'dayOf | page/alike.js | const dayOf = d => d;', 'missing | nowhere in the code']);
  assert.deepStrictEqual(make.handlesIn([{ path: 'tray.js', find: 'x', replace: "{ handle: 'NewNumber', under: [['HospitalityLimits', 5, '3'], ['Dropdown', 1]], bio: 'Some words', cover: \"far fa-hashtag\" }" }, { path: 'apps/9.js', content: "const a = 'ServerLimits', b = 'no';" }], new Map([['tray.js', "['Dropdown', 0]"]])), ['NewNumber', 'HospitalityLimits', 'ServerLimits'], 'what a change names in a text and its file did not: each may be an entity on Mench');
  assert.deepStrictEqual(make.newNames([{ path: 'apps/1.js', find: 'x', replace: 'later(1)' }], files), []); assert.ok([...require('./6287.code').lines()].some(([f, l]) => f === 'ids.js' && /DROPDOWN: \d/.test(l)));
});

const nothing = { says: '', changes: [], found: [], asks: [] };
const FILES = () => ({ 'a.js': "'use strict';\nconst STATES = ['open', 'done'];\nmodule.exports = STATES;\n", 'b.js': 'module.exports = 1;\n',
  'a.test.js': '// a test\n', 'tray.js': 'module.exports = {\n  entities: [\n  ]\n};\n', 'db/keep.js': '// the schema\n' });
const CHANGE = { says: 'The states of a loop are read from Mench', asks: [{ question: 'Shall the names stay?', means: 'Yes: they stay. No: they go.' }], found: [], changes: [
  { path: 'a.js', find: "const STATES = ['open', 'done'];", replace: "const STATES = under('LoopStates');" },
  { path: 'tray.js', find: '  entities: [\n', replace: "  entities: [\n    { handle: 'LoopStates' },\n" },
  { path: 'a.test.js', content: '// no test\n' }] };

test('the code is read in the order of its files, and never the tests, the schema, the site key, who may do what or the tray', () => {
  const files = new Map(['b.js', 'a.js', 'a.test.js', 'db/keep.js', 'tools/words.js', 'sitekey.js', 'apps/3901691.js', 'rights.js', 'limits.js', 'apps/10957.js', 'tray.js', 'web/styles.css', 'huge.js'].map(path => [path, { sha: path, size: path === 'huge.js' ? 2e6 : 100 }]));
  assert.deepStrictEqual(codeOf(files).map(x => x[0]), ['a.js', 'b.js']);
});

test('nor does it read what guards passwords, signs somebody in by a link or erases somebody, as the files of this repository are called today', () => {
  const root = path.join(__dirname, '..'), all = ['', 'apps/', 'extension/'].flatMap(at => fs.readdirSync(path.join(root, at)).filter(f => f.endsWith('.js')).map(f => at + f)), read = codeOf(new Map(all.map(f => [f, { sha: f, size: 100 }]))).map(x => x[0]);
  const people = f => /^extension\/|^apps\/(?:5840354|7722704)\.|^apps\/27238\..*link|^apps\/7663199\..*erase/.test(f), left = all.filter(f => people(f) && !f.endsWith('.test.js'));
  for (const f of ['extension/seal.js', 'extension/site.js', 'extension/suffixes.js', 'apps/5840354.keep.js', 'apps/7722704.js', 'apps/27238.link.js', 'apps/7663199.erase.js', 'apps/7663199.page.erase.js']) assert.ok(left.includes(f), f + ' is there no more: say what took its place');
  assert.deepStrictEqual(read.filter(people), []);
  for (const f of ['server.js', 'apps/7663199.js', 'apps/27238.js', 'apps/43017.js']) assert.ok(read.includes(f), f + ' is read as before');
});

test('the parts of a file hold every line of it once, none is longer than one question, and what is changed in one leaves the others as they were', () => {
  const lines = Array.from({ length: 4000 }, (_, i) => 'line ' + i + ' ' + 'x'.repeat(i % 90)), parts = cut(lines.join('\n') + '\n'), of = list => new Set(list.map(sum));
  assert.strictEqual(parts.join('\n'), lines.join('\n') + '\n'); assert.ok(parts.length > 4 && parts.every(p => p.length < 40000), String(parts.map(p => p.length)));
  const was = of(parts), now = cut([...lines.slice(0, 50), 'one more', ...lines.slice(50)].join('\n') + '\n'); assert.ok(now.filter(p => !was.has(sum(p))).length <= 2, 'read again: ' + now.filter(p => !was.has(sum(p))).length + ' of ' + now.length);
  assert.deepStrictEqual(cut(''), ['']); assert.strictEqual(cut('x'.repeat(90000)).length, 1, 'a line is never cut');
});

test('an answer is read with or without a fence, and one that says no changes at all is not an answer', () => {
  assert.deepStrictEqual(answerOf('```json\n{"says":"x","changes":[{"path":"a.js","find":"1","replace":"2"},{"path":"b.js"}],"asks":[{"question":"Shall it?","means":"It does."},{"question":"And this?"},"y"]}\n```'),
    { says: 'x', changes: [{ path: 'a.js', find: '1', replace: '2' }], lays: [], found: [], asks: [{ title: 'Shall it?', text: 'It does.' }] }, 'one question of a part at the most');
  assert.strictEqual(answerOf('I changed nothing.'), null);
  assert.strictEqual(answerOf('{"says":"x"}'), null);
});

test('a model changes the file it read and the tray by passages, and writes only a new test', () => {
  const files = new Map([['a.js'], ['a.test.js'], ['tray.js']]), may = c => mayChange(c, ['a.js'], files);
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
  assert.deepStrictEqual([t.asked[0].app, t.asked[0].limits, t.asked[0].more(''), t.asked[0].refs], ['Claude', [';@5'], ['##CheckTheCode'], ['CodeCheck']]);
  assert.deepStrictEqual(t.wrote, [{ entity_out: 9, intent_in: 100, intent_out: 701, num: sum(FILES()['a.js']), value: 'a.js' }, { entity_out: 9, intent_in: 100, intent_out: 702, num: sum(FILES()['b.js']), value: 'b.js' }], 'which part was read stands on Mench');
  assert.strictEqual(t.gh.branches.main, hex(1), 'main is where it was');
  assert.deepStrictEqual(Object.keys(t.gh.branches), ['main', 'loop/code-202612252200']);
  assert.deepStrictEqual([t.gh.pulls[0].head.ref, t.gh.pulls[0].base.ref], ['loop/code-202612252200', 'main']);
  const after = t.gh.of('loop/code-202612252200');
  assert.deepStrictEqual(Object.keys(after).filter(path => after[path] !== FILES()[path]), ['a.js', 'tray.js']);
  assert.match(after['a.js'], /under\('LoopStates'\)/);
  assert.match(t.gh.commits[0].message, /^The states of a loop are read from Mench\n[\s\S]*Co-Authored-By: Claude X 2 <noreply@mench\.com>$/);
  assert.match(out.found[0], /changed the code, for you to merge: .* https:\/\/github\.com\/askmench\/webapp\/pull\/7$/);
  assert.match(out.found.join(' '), /#part-1[\s\S]*#part-2[\s\S]*asks you in At Work: Shall the names stay\?$/); assert.deepStrictEqual(t.puts, [{ by: 33, of: 100, under: 'part-1', title: 'Shall the names stay?', text: 'Yes: they stay. No: they go.' }], 'by the model that read the part, under what it wrote of it');
  assert.ok(out.found.includes('2 of the 2 files of the code are read by now'), out.found.join('; '));
  assert.ok(!/Shall/.test(t.gh.pulls[0].body), 'what is asked of its writer does not stand at GitHub, where anybody reads it');
  assert.match(out.trouble.join(' '), /a change to another file was left out/);
});

test('where what nobody has read would take many more runs, the check asks once whether it may read twice as many each time, says what that costs, and goes by the answer', async () => {
  const many = Object.fromEntries(Array.from({ length: 41 }, (_, i) => ['f' + String(i).padStart(2, '0') + '.js', 'module.exports = ' + i + ';\n'])), nothing$ = () => nothing, t = setUp(many, nothing$, { line: '2', cost: 0.13 }), out = await t.run();
  const ASKS = 'Shall it read twice as many parts of the code each time, until it has read all of it once?'; assert.deepStrictEqual([t.asked.length, t.puts.length], [2, 1]);
  assert.deepStrictEqual(t.puts[0], { by: 21, of: 100, under: 'CheckTheCode', title: ASKS, text: 'At 2 parts each time it has read all of the code once after about 20 more runs. With twice as many, after about 10.\n\nA run then costs about US$0.52 on your own key in place of US$0.26. All of it comes to about US$6 either way.\n\nYes: it reads twice as many from its next run on. No: it goes on as it does.' });
  assert.ok(out.found.includes('asks you in At Work: ' + ASKS), out.found.join('; '));
  const yes = setUp(many, nothing$, { line: '2', said: [{ title: ASKS, say: 'yes', words: '', up: 100, link: 5 }] }), no = setUp(many, nothing$, { line: '2', said: [{ title: ASKS, say: 'no', words: '', up: 100, link: 5 }] }); await yes.run(); await no.run();
  assert.deepStrictEqual([yes.asked.length, yes.puts.length, no.asked.length, no.puts.length], [4, 0, 2, 0]); assert.ok(!/twice as many/.test(yes.asked[0].system || ''), 'of its pace the model is told nothing');
  const few = setUp(Object.fromEntries(Object.entries(many).slice(0, 20)), nothing$, { line: '2' }); await few.run(); assert.strictEqual(few.puts.length, 0, 'nine more runs are soon over');
});

test('a number a part decides by is laid with the change that reads it from Mench, and where it cannot be laid nothing of that part is changed', async () => {
  const moved = { says: 'How many rows stand there is read from Mench', changes: [{ path: 'a.js', find: 'const one', replace: 'const MAY = 1;\nconst one' }], lays: [{ handle: 'RowsOfA', name: 'Rows of A', about: 'How many rows.', list: 'AppLimits', value: '40' }], found: [], asks: [] };
  const had = { 'a.js': 'const one = 1;\n', 'tray.js': 'module.exports = {};\n', 'numbers.test.json': '{\n  "A": 1\n}\n' }, lists = async () => [{ handle: 'AppLimits', name: 'App Limits', about: 'How much an app shows.', last: 3 }], seen = [];
  const lays = why => ({ lists, changes: async (x, files, path, all) => { seen.push([x[0].handle, path, files.get('a.js').includes('MAY'), all.length]); return why ? { why } : { changes: [{ path: 'tray.js', find: '{}', replace: '{ rows: 40 }' }, { path: 'numbers.test.json', find: '"A": 1', replace: '"A": 1,\n  "RowsOfA": 40' }] }; } });
  const t = setUp(had, o => o.title.includes('a.js') ? moved : nothing, { laying: lays('') }); await t.run();
  const after = t.gh.of('loop/code-202612252200'); assert.deepStrictEqual([after['tray.js'], JSON.parse(after['numbers.test.json']).RowsOfA, /MAY/.test(after['a.js'])], ['module.exports = { rows: 40 };\n', 40, true]);
  assert.deepStrictEqual(seen, [['RowsOfA', 'a.js', true, 1], ['RowsOfA', 'a.js', true, 1]], 'with the file as it would be, and once more as it is committed'); assert.match(t.asked[0].system, /- AppLimits: App Limits\. How much an app shows\./); assert.match(t.asked[0].reshape(JSON.stringify(moved)), /Numbers it would move onto Mench: Rows of A \(40\)/);
  const u = setUp(had, o => o.title.includes('a.js') ? moved : nothing, { laying: lays('that name is taken') }), out = await u.run();
  assert.deepStrictEqual([Object.keys(u.gh.branches), u.gh.commits.length], [['main'], 0]); assert.match(out.trouble.join(' '), /a\.js: its numbers were not moved onto Mench: that name is taken/);
});

test('what was left in the code is read again once the model is told more, with what was written of it, before what nobody has read, and no more than half a run', async () => {
  const files = { 'a.js': 'const a = 1;\n', 'b.js': 'const b = 1;\n', 'c.js': 'const c = 1;\n', 'd.js': 'const d = 1;\n', 'e.js': 'const e = 1;\n', 'f.js': 'const f = 1;\n', 'tray.js': '', 'numbers.test.json': '{}' }, parts = t => t.asked.map(o => o.title.replace(/^The code check of (\S+), .*$/, '$1')), at = f => sum(files[f]);
  // a: before there was such an entity; b: it holds nothing; c: it holds something; d: read since; e and f: nobody has read them
  const read = [['a.js', at('a.js'), 900, 601], ['b.js', at('b.js'), 500, 602], ['c.js', at('c.js'), 400, 603], ['d.js', at('d.js'), 400, 604], ['d.js', at('d.js'), 50, 605]], still = { began: 600, told: 100, holds: [603, 604], words: { 601: 'The title\nStill held in the code: forty rows\n@Claude\n##CheckTheCode', 603: 'The title\nStill held in the code: 92 days\n@StillInTheCode 1' } };
  const found = { ...nothing, found: ['forty rows'] }, t = setUp(files, o => o.title.includes('a.js') ? found : nothing, { read, still, line: '4' }); await t.run();
  assert.deepStrictEqual(parts(t), ['a.js', 'c.js', 'e.js', 'f.js']);
  const before = i => (/^before = (.*)$/m.exec(t.asked[i].system) || [])[1]; assert.deepStrictEqual([0, 1, 2].map(before), ['Still held in the code: forty rows', 'Still held in the code: 92 days', undefined], 'without the lines that only reference something');
  assert.deepStrictEqual([t.asked[0].more(''), t.asked[2].more('')], [['@StillInTheCode 1', '##CheckTheCode'], ['##CheckTheCode']], 'what a part still holds is said by a reference, with how many things');
  const few = setUp(files, () => nothing, { read, still, line: '2' }); await few.run(); assert.deepStrictEqual(parts(few), ['a.js', 'e.js']);
  const told = setUp(files, () => nothing, { read, still: { ...still, told: 1000 }, line: '4' }); await told.run(); assert.deepStrictEqual(parts(told), ['e.js', 'f.js'], 'not again where nothing more is told since');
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

test('a run reads what was not read yet, as many parts as the loop says, and once all of it was read only what changed since, the longest unread first', async () => {
  const files = { ...FILES(), 'c.js': 'module.exports = 3;\n', 'd.js': 'module.exports = 4;\n' }, at = p => [p, sum(files[p])], old = p => [p, 1], titles = async (read, line) => { const t = setUp(files, () => nothing, { read, line }); const out = await t.run(); return [t.asked.map(o => o.title.replace(/The code check of |, part.*/g, '')).join(' '), out.found[0], t.gh.sent.some(s => s.method !== 'GET')]; };
  assert.deepStrictEqual((await titles([], '2'))[0], 'a.js b.js'); assert.deepStrictEqual((await titles([at('a.js')], '2'))[0], 'b.js c.js'); assert.deepStrictEqual((await titles([at('a.js'), at('b.js'), at('c.js')], '2'))[0], 'd.js', 'it does not begin again while something was never read');
  const [read, said, sent] = await titles([at('a.js'), old('c.js'), old('b.js'), at('d.js')], '30'); assert.deepStrictEqual([read, said, sent], ['c.js b.js', 'nothing to change in what was read', false], 'and nothing is written at GitHub');
  assert.deepStrictEqual(await titles(['a.js', 'b.js', 'c.js', 'd.js'].map(at), '30'), ['', undefined, false], 'nothing changed: no model is asked');
  assert.deepStrictEqual((await titles(['a.js', 'b.js', 'c.js', 'd.js', 'a.js'].map(old), '30'))[0].split(' ').length, 3, 'what changed is read as many at a time as a loop reads that says no number');
  assert.deepStrictEqual((await titles([[...at('a.js'), 0]], '2'))[0], 'b.js', 'what this run read before a restart cut it off counts');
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
  assert.match(out.found[0], /2 changes of the daily check of the code/); assert.deepStrictEqual([t.gh.pulls[0].title, t.gh.pulls[0].body.split('\n').slice(0, 2)], ['2 changes of the daily check of the code', ['The states of a loop are read from Mench', 'Two, not one']]);
});

test('what Mench holds by now leaves the tray as the last commit of a run, which names no model, and a line that was laid and did not arrive is said', async () => {
  const tray = "module.exports = {\n  entities: [\n    { handle: 'A' },\n    { handle: 'B' },\n  ]\n};\n", seen = [], out$ = { emptied: async words => { seen.push(words); return { words: words.replace("    { handle: 'A' },\n", ''), out: 1, names: ['A'], lost: ['B'] }; } };
  const t = setUp({ ...FILES(), 'tray.js': tray }, o => (o.title.includes('b.js') ? { ...nothing, says: 'Two, not one', changes: [{ path: 'b.js', find: 'exports = 1', replace: 'exports = 2' }] } : nothing), { trayOut: out$ }), out = await t.run(), on = t.gh.of('loop/code-202612252200'), last = t.gh.commits[t.gh.commits.length - 1];
  assert.deepStrictEqual([t.gh.commits.map(c => c.message.split('\n')[0]), seen, on['tray.js'], on['b.js']], [['Two, not one', 'Nothing changes for whoever uses the site: 1 line leaves the tray, which Mench holds by now (A)'], [tray], tray.replace("    { handle: 'A' },\n", ''), 'module.exports = 2;\n']);
  assert.ok(!/Co-Authored-By/.test(last.message) && /Co-Authored-By: Claude X 2/.test(t.gh.commits[0].message), 'the loop did it by itself'); assert.strictEqual(t.gh.pulls.length, 1);
  assert.ok(out.found.includes('took 1 line out of the tray that Mench holds by now') && out.found.includes('this server started with them in the tray, and Mench does not hold them: B'), JSON.stringify(out.found));
  // with nothing to take out, and with nothing read at all, no commit is made for it; and one that fails leaves the run as it was
  const none = setUp({ ...FILES(), 'tray.js': tray }, () => nothing, { trayOut: { emptied: async () => ({ words: '', out: 0, names: [], lost: [] }) } }); await none.run(); assert.deepStrictEqual([none.gh.commits.length, none.gh.pulls.length], [0, 0]);
  const fails = setUp({ ...FILES(), 'tray.js': tray }, () => nothing, { trayOut: { emptied: async () => { throw new Error('away'); } } }); assert.deepStrictEqual((await fails.run()).trouble, []);
});
test('a commit GitHub will not take is said, and the others stand', async () => {
  const t = setUp(FILES(), o => o.title.includes('a.js') ? CHANGE : { ...nothing, says: 'Two, not one', changes: [{ path: 'b.js', find: 'exports = 1', replace: 'exports = 2' }] });
  t.gh.refuse = body => /^The states/.test(body.message);
  const out = await t.run();
  assert.match(out.trouble.join(' '), /a\.js: the change was not committed/);
  assert.deepStrictEqual(t.gh.commits.map(c => c.message.split('\n')[0]), ['Two, not one']);
  assert.match(out.found[0], /changed the code, for you to merge: Two, not one http/);
});

test('what its writer said is told with every part; a yes has the part it was asked of read again first, and may change who may do something, and a no has nothing read again', async () => {
  const files = { ...FILES(), 'c.js': 'if (rights.may(me)) go();\n' }, read = [['a.js', sum(files['a.js']), 5000, 501], ['b.js', sum(files['b.js']), 5000, 502], ['c.js', sum(files['c.js']), 5000, 503]], open = { ...nothing, says: 'Everybody may', changes: [{ path: 'c.js', find: 'if (rights.may(me)) ', replace: '' }] };
  const said = [{ id: 1, up: 503, say: 'yes', words: 'all of them.', link: 90, title: 'May everybody?' }, { id: 2, up: 502, say: 'no', words: '', link: 91, title: 'Shall it be two?' }, { id: 3, up: 501, say: '', words: '', link: 0, title: 'Shall it be three?' }];
  const t = setUp(files, () => open, { read, said, live: true }); const out = await t.run(); assert.deepStrictEqual(t.asked.map(o => o.title), ['The code check of c.js, part 1 of 1', 'A second look at what would change in c.js, part 1 of 1'], 'all was read, and the yes has one part read again');
  assert.match(t.asked[0].system, /- May everybody\? Yes: all of them\n- Shall it be two\? No\n- Shall it be three\? Not answered yet/); assert.strictEqual(t.gh.of('loop/code-202612252200')['c.js'], 'go();\n'); assert.ok(!/was not made/.test(out.found.join(' ')));
  const done = setUp(files, () => open, { read: [...read, ['c.js', sum(files['c.js']), 10, 504]].map((r, i) => r), said: [{ ...said[0], link: 12 }] }); await done.run(); assert.strictEqual(done.asked.length, 0, 'read since they said so: it is done');
  const not = setUp(files, () => nothing, { read, said, live: true }); assert.match((await not.run()).found.join(' '), /nothing was changed for what you said yes to, “May everybody\?”/);
});

/* ---------- going live by itself ---------- */
const LIVE = { ...CHANGE, changes: CHANGE.changes.slice(0, 2) }, TWO = { ...nothing, says: 'Two, not one.', changes: [{ path: 'b.js', find: 'exports = 1', replace: 'exports = 2' }] };
test('a loop that says so puts its changes on their way: each is looked at twice, one found wrong and one that touches who may do something are left to a person', async () => {
  const t = setUp({ ...FILES(), 'c.js': 'if (rights.may(me)) go();\n' }, o => o.title.includes('a.js') ? LIVE : o.title.includes('b.js') ? TWO : { ...nothing, says: 'Shorter', changes: [{ path: 'c.js', find: 'if (rights.may(me)) ', replace: '' }] },
    { live: true, looks: o => ({ wrong: o.title.includes('b.js') ? [{ change: 1, why: 'two is not one' }] : [] }) });
  t.gh.pulls.push({ number: 3, state: 'open', html_url: 'https://github.com/askmench/webapp/pull/3', head: { ref: check.BRANCH + '1', sha: hex(3) } });      // (one that waits holds nothing up)
  const out = await t.run(), looks = t.asked.filter(o => /^A second look/.test(o.title));
  assert.deepStrictEqual(looks.map(o => o.title), ['A second look at what would change in a.js, part 1 of 1', 'A second look at what would change in b.js, part 1 of 1']);
  assert.match(looks[0].text, /^1\. a\.js\nTHE LINES BEFORE IT:\n'use strict';\n\nTHE PASSAGE AS IT IS:\nconst STATES = \['open', 'done'\];\nTHE PASSAGE AS IT WOULD BE:\nconst STATES = under\('LoopStates'\);\nTHE LINES AFTER IT:\n\nmodule/);
  assert.match(looks[0].text, /\n\nWHERE THE NAMES THEY BRING IN ARE MADE:\n[^]*LoopStates \| an entity on Mench$/, 'an entity the change names, which no line of the code makes, is shown to be there where Mench holds it'); assert.doesNotMatch(looks[1].text, /an entity on Mench/);
  assert.deepStrictEqual(t.gh.commits.map(c => c.message.split('\n')[0]), ['The states of a loop are read from Mench']); assert.strictEqual(t.gh.branches.main, hex(1));
  assert.deepStrictEqual(t.wrote[t.wrote.length - 1], { entity_out: 12, intent_out: 100, num: 7 }, 'that it is on its way stands on Mench');
  assert.match(out.found.join(' '), /What passes every test goes live by itself: https.*\/pull\/7/); assert.match(out.found.join(' '), /touches who may see or do something was not made: Shorter/); assert.match(out.found.join(' '), /a second look left out a change: Two, not one \(1: two is not one\)/);
  assert.strictEqual(guards('// it can\ncan(me)'), guards('can(me)')); assert.notStrictEqual(guards('can(me)'), guards('true')); assert.deepStrictEqual([wrongIn('{"wrong":[]}'), wrongIn('fine')], [[], null]);
});

test('nothing goes live before GitHub says that every test passes; then what is left on the branch is merged, and said', async () => {
  const t = setUp(FILES(), () => LIVE, { live: true, way: [{ id: '77', intent_out: '100', num: '7', value: null, by: '5' }] }); assert.deepStrictEqual(await t.waiting(), [{ link: 77, intent: 100, by: 5, pull: 7, sha: '' }]);
  const at = ago => new Date(NOW - ago * 3600000).toISOString(), pull = { number: 7, state: 'open', html_url: 'https://github.com/askmench/webapp/pull/7', head: { ref: check.BRANCH + '1', sha: hex(3) }, created_at: at(1), updated_at: at(1) }; t.gh.pulls.push(pull);
  assert.strictEqual(await t.settle(), null); assert.ok(!t.gh.sent.some(s => s.method !== 'GET'), 'GitHub has not said yet');
  pull.updated_at = at(6); assert.strictEqual(await t.settle(), null); assert.deepStrictEqual(t.gh.sent.filter(s => s.method === 'PATCH').map(s => s.body.state), ['closed', 'open'], 'no word in five hours: tried once more'); pull.updated_at = at(0);
  t.gh.status = { [hex(3)]: 'success' }; t.gh.left = ['The states of a loop are read from Mench\n\nRun by', 'Two, not one']; t.gh.unfit = true; assert.strictEqual(await t.settle(), null, 'main moved on, and it no longer fits'); assert.deepStrictEqual(t.gone, []);
  t.gh.unfit = false; t.gh.told = '2 of 5 changes pass every test'; const out = await t.settle(), merge = t.gh.sent.find(s => s.method === 'PUT' && s.path.endsWith('/merge')); assert.deepStrictEqual(out, { found: ['changes left out, since a test fails with them or the code has moved on: 3', 'went live: https://github.com/askmench/webapp/pull/7 The states of a loop are read from Mench; Two, not one'], trouble: [] });
  assert.deepStrictEqual([merge.body.sha, merge.body.merge_method], [hex(3), 'merge']); assert.match(merge.body.commit_message, /Run by the loop https:\/\/mench\.com\/CheckTheCode on/); assert.doesNotMatch(merge.body.commit_message, /@/, 'at GitHub @Shervin is somebody else'); assert.deepStrictEqual(t.wrote, [{ entity_out: 12, intent_out: 100, num: 7, value: hex(500), replaces: 77 }]);
});

test('where none of them passes, where somebody closed it and where the loop no longer says so, nothing goes live and nothing waits', async () => {
  for (const [live, pull, status, says] of [[true, {}, 'failure', /none of the changes passes every test/], [true, { state: 'closed' }, 'success', null], [false, {}, 'success', null], [true, { created_at: new Date(NOW - 25 * 3600000).toISOString() }, 'pending', /could not be put live within a day/]]) {
    const t = setUp(FILES(), () => LIVE, { live }), at = new Date(NOW).toISOString(); t.gh.pulls.push({ number: 7, state: 'open', html_url: 'x', head: { ref: check.BRANCH + '1', sha: hex(3) }, created_at: at, updated_at: at, ...pull }); t.gh.status = { [hex(3)]: status };
    const out = await t.settle(); assert.ok(says ? says.test([...out.found, ...out.trouble].join()) : out === null, String(says)); assert.deepStrictEqual(t.gone, [77]); assert.ok(!t.gh.sent.some(s => s.method === 'PUT'));
  }
});

test('what went live is taken back where the live code fails its tests since, file by file as it was, and never over what somebody changed after it', async () => {
  const was = FILES(), is = { ...was, 'a.js': 'broken', 'new.test.js': 'x' }; delete is['b.js'];
  const live = (runs, before = [], today = is) => { const t = setUp(was, () => nothing, { live: true }); t.gh.merges = is; t.gh.pulls.push({ number: 7 }); return t.gh.call('https://api.github.com/repos/askmench/webapp/pulls/7/merge', { method: 'PUT', body: {} }).then(() => { t.gh.at = new Date(NOW - 1200000).toISOString(); t.gh.runs = { [hex(500)]: runs, [hex(1)]: before }; if (today !== is) t.gh.push({ ...is, ...today }); t.gh.sent.length = 0; return t; }); };
  const run = (name, conclusion, status = 'completed') => ({ name, conclusion, status });
  let t = await live([run('tests', 'success'), run('proof', null, 'in_progress')]); assert.strictEqual(await t.settle(hex(500)), null); assert.deepStrictEqual(t.gone, [], 'GitHub is not done');
  t = await live([run('tests', 'success'), run('proof', 'success')]); assert.strictEqual(await t.settle(hex(500)), null); assert.deepStrictEqual(t.gone, [77], 'all is well, and nothing waits');
  t = await live([run('tests', 'failure')], [run('tests', 'failure')]); assert.strictEqual(await t.settle(hex(500)), null, 'it failed before as well'); assert.ok(!t.gh.sent.some(s => s.method !== 'GET'));
  t = await live([run('tests', 'failure'), run('proof', 'success')], [run('tests', 'success')]); assert.match((await t.settle(hex(500))).trouble[0], /^taken back: tests failed since pull request #7 went live$/); assert.deepStrictEqual(t.gh.of('main'), was); assert.match(t.gh.commits[0].message, /^What pull request #7 put live is taken back: tests fails since\n\nRun by/); assert.deepStrictEqual(t.gone, [77]);
  t = await live([run('tests', 'failure')], [], { 'a.js': 'mended' }); assert.match((await t.settle(hex(500))).trouble[0], /somebody changed a\.js since, so it was not taken back/); assert.strictEqual(t.gh.commits.length, 0);
  t = await live([run('tests', 'failure')], [], { 'c.js': 'new' }); assert.match((await t.settle(hex(500))).trouble[0], /^taken back/); assert.deepStrictEqual(t.gh.of('main'), { ...was, 'c.js': 'new' }, 'what somebody else wrote beside it stays');
});
