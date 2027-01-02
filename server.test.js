// Tests for server.js, read as text: what has to hold for the site to stay up, whoever changes it. Run: node server.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
const files = ['.', 'apps', 'db'].flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(f => f.endsWith('.js') && !f.endsWith('.test.js') && !f.includes('.page')).map(f => path.join(d, f)));

test('no question to the database runs without a limit (18 to 22 December 2026: one count held every connection for hours)', () => {
  const pools = [...server.matchAll(/new Pool\(\{([^}]*)\}\)/g)].map(m => m[1]); assert.ok(pools.length >= 5);
  for (const p of pools) { const m = /statement_timeout: (\w+)/.exec(p); assert.ok(m, 'this pool has no limit: ' + p.trim()); const ms = Number(m[1]) || Number((new RegExp('\\b' + m[1] + ' = (\\d+)').exec(server) || [])[1]); assert.ok(ms > 0 && ms <= 300000, 'five minutes at the most: ' + p.trim()); }
  // whoever needs longer says so where it is needed, and nobody else
  const freed = files.filter(f => /statement_timeout = 0/.test(fs.readFileSync(path.join(__dirname, f), 'utf8'))).map(f => f.replace(/\\/g, '/')).sort(); assert.deepStrictEqual(freed, ['apps/5705313.js', 'db/keep.js', 'db/measure.js'], 'reading all of Mench, a fork, an index');
});
test('the database lets go of a server that is gone, with what it was asked', () => {
  const [, options] = /const options = '([^']*)'/.exec(server) || []; for (const [name, most] of [['client_connection_check_interval', 30000], ['tcp_user_timeout', 120000], ['tcp_keepalives_idle', 120]]) { const at = Number((new RegExp(name + '=(\\d+)').exec(options) || [])[1]); assert.ok(at > 0 && at <= most, name); }
  for (const m of server.matchAll(/new Pool\(\{([^}]*)\}\)/g)) assert.ok(/\boptions\b/.test(m[1]), 'this pool does not say so: ' + m[1].trim());
});
test('what reads never waits behind who writes, each of whom holds a connection until the writer lock is theirs, and every connection that ends is heard', () => {
  const said = [], via = name => ({ idleCount: 1, options: {}, query: async () => { said.push(name); return { rows: [] }; } }), made = /const ask = (async \(sql, args = \[\]\) => \{[^\n]*\n[^\n]*\n[^\n]*\} \});/.exec(server); assert.ok(made, 'ask, as server.js has it'); let lane = '';
  const ask = new Function('pool', 'firstPool', 'pagePool', 'ownPool', 'workPool', 'behindPool', 'reading', 'applayer', 'asking', 'asOne', 'slow', 'return ' + made[1])(via('who writes'), via('what comes first'), via('a page'), via('the site itself'), via('work'), via('behind'), { getStore: () => lane }, require('./apps/6287.layer'), () => () => {}, a => a, () => {});
  for (lane of ['page', '']) for (const sql of ['SELECT 1', ' WITH x AS (SELECT 1) SELECT * FROM x', 'SELECT mench.append($1)', 'WITH x AS (SELECT 1) SELECT mench.append(x.a) FROM x', 'SELECT mench.takedown($1)', 'INSERT INTO x VALUES (1)']) ask(sql);
  assert.deepStrictEqual(said, ['a page', 'a page', ...Array(4).fill('who writes'), 'work', 'work', ...Array(4).fill('who writes')]);
  said.length = 0; for (lane of ['first', 'own', 'behind', undefined]) for (const sql of ['SELECT 1', 'SELECT mench.append($1)']) ask(sql); assert.deepStrictEqual(said, ['what comes first', 'who writes', 'the site itself', 'who writes', 'behind', 'who writes', 'work', 'who writes']);
  assert.deepStrictEqual([...server.matchAll(/(.{6})new Pool\(/g)].map(m => m[1]).filter(x => x !== 'heard('), [], 'a connection in use that the database ends, and nobody hears, ends the server');
});
test('what a page waits for before it draws anything stands behind no other question, and nobody behind what the site asks itself (31 December 2026: a page stayed black for 22 seconds)', () => {
  const at = server.indexOf('const BEFORE = new Set('), src = server.slice(at, server.indexOf('\nconst answer = ', at)), state = { warm: 0 }, lane = new Function('state', 'healthPass', src + '\nreturn laneOf;')(state, new Set(['its own word'])), of = (url, more = {}) => lane({ method: 'GET', url, headers: {}, ...more });
  for (const url of ['/', '/tasks', '/@Ann?tab=Followers', '/S0123', '/documents/about', '/api', '/api/me', '/site.json?x=1', '/api/pulse', '/api/legend?menus=1', '/words.js?v=1']) assert.strictEqual(of(url), 'first', url);
  for (const url of ['/api/tasks', '/api/menucounts?for=tasks', '/api/meetings', '/fork.sql', '/about.md', '/manifest.webmanifest', '/app.js']) assert.strictEqual(of(url), 'page', url);
  const own = { headers: { 'x-mench-health': 'its own word' } }; assert.deepStrictEqual([of('/api/tasks', own), of('/', own)], ['page', 'first'], 'while it starts nobody waits'); state.warm = 1;
  assert.deepStrictEqual([of('/api/tasks', own), of('/', own), of('/api/tasks', { headers: { 'x-mench-health': 'somebody\'s' } }), of('/api/tasks', { method: 'POST' }), of('/', { method: 'HEAD' })], ['own', 'own', 'page', '', 'first']);
});
test('a question nobody waits for takes one processor of the database: what is made again behind a page, what the site asks itself and what works by itself (1 January 2027: a page waited four seconds for what takes a fifth of one)', () => {
  assert.match(server, /const alone = options \+ ' -c max_parallel_workers_per_gather=0';/); const given = Object.fromEntries([...server.matchAll(/(\w+Pool) = heard\(new Pool\(\{([^}]*)\}\)/g)].map(m => [m[1], /options: alone\b/.test(m[2])]));
  assert.deepStrictEqual([given.ownPool, given.workPool, given.behindPool, given.firstPool, given.pagePool], [true, true, true, false, false]); assert.match(server, /memory\.use\(memory\(\{[^\n]*aside: behind,/); assert.match(server, /const behind = work => reading\.run\('behind', work\);/);
});
test('the newest link between two entities is found among the few there are, never by walking Mench back from its end', () => {
  const P = /`(SELECT(?:[^`$]|\$(?!\{)|\$\{[^}]*\})*?FROM mench\.active_links(?:[^`$]|\$(?!\{)|\$\{[^}]*\})*?ORDER BY (?:\w+\.)?id(?: \+ 0)?) DESC LIMIT 1`/g, wrong = [];
  for (const f of files) for (const m of fs.readFileSync(path.join(__dirname, f), 'utf8').matchAll(P)) {
    let flat = m[1], was = ''; while (was !== flat) { was = flat; flat = flat.replace(/\((?!\$\d)(?:[^()]|\$\{[^}]*\})*\)/g, '~'); }      // what the outer question asks
    const ends = new Set([...flat.matchAll(/\b(entity_in|entity_out|intent_in|intent_out) = (?:\$\d|ANY)/g)].map(x => x[1]));
    if (ends.size >= 2 && !m[1].endsWith('+ 0')) wrong.push(f + ': ' + m[1].slice(0, 120));
  }
  assert.deepStrictEqual(wrong, [], 'write "ORDER BY id + 0 DESC LIMIT 1": where both ends are popular PostgreSQL reads every link there is to find that none matches (up to 7.6 seconds, 22 December 2026)');
});
test('what the server does by itself in a member\'s name it reads as them: a loop, a batch, an agent\'s task, an answer asked again', () => {
  for (const call of ['ai.batchLook(', 'ai.agentLook(', 'ai.askAgain(']) { const at = server.indexOf(call); assert.ok(at > 0 && server.lastIndexOf(call) === at, call); assert.ok(server.lastIndexOf('inNameOf(', at) > at - 1700, call + ' is not done in anybody\'s name'); }
  assert.ok(/return reader\.run\(\{ me \}/.test(server)); assert.ok(/return inNameOf\(loop\.creator/.test(fs.readFileSync(path.join(__dirname, 'apps/3904406.run.js'), 'utf8')));
});
test('the port opens once what everybody asks for is in memory, and in the end whatever happened', () => {
  assert.strictEqual((server.match(/\.listen\(/g) || []).length, 2, 'the door of its own, and the port'); assert.ok(/inner\.listen\(0, '127\.0\.0\.1'/.test(server), 'nobody else reaches the first one');
  assert.ok(/setTimeout\(openDoors, DOORS_BY\); start\(\)\.finally\(openDoors\);/.test(server)); assert.ok(server.indexOf('await warmUp()') > server.indexOf('state.whole = Date.now()'));
  assert.ok(/for \(const id of await openLately\('tasks'\)\) \{ const me = await wholeMember\(\{ id \}\);/.test(server), 'whoever works with Tasks has their list read ahead, with the rights they have, by which it is kept');
});
test('no other name hides a function where that function is called (31 December 2026: for three minutes nothing could be written on the site)', () => {
  const acorn = require('acorn'), isFn = n => !!n && /^(Function|Arrow|Class)/.test(n.type), names = p => (!p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(x => names(x.value || x.argument)) : p.type === 'ArrayPattern' ? p.elements.flatMap(names) : names(p.left || p.argument));
  // what the lines of a block declare: 'fn' a function, 'is' something that is no function as it is written, '' what cannot be told from here (a parameter, a part of something)
  const says = body => { const s = new Map(); for (const n of body) { if (/^(Function|Class)Declaration$/.test(n.type)) s.set(n.id.name, 'fn'); if (n.type === 'VariableDeclaration') for (const d of n.declarations) for (const x of names(d.id)) s.set(x, d.id.type !== 'Identifier' ? '' : isFn(d.init) ? 'fn' : 'is'); } return s; };
  const hidden = (file, text) => { const wrong = []; (function walk(n, around) {
    if (Array.isArray(n)) return n.forEach(x => walk(x, around)); if (!n || typeof n !== 'object') return; let at = around;
    if (n.type === 'Program' || n.type === 'BlockStatement') at = [...at, says(n.body)]; else if (isFn(n) && n.params) at = [...at, new Map(n.params.flatMap(names).map(x => [x, '']))]; else if (/^For/.test(n.type)) at = [...at, says([n.init, n.left].filter(Boolean))];
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier') { const i = at.findLastIndex(s => s.has(n.callee.name)); if (i > 0 && at[i].get(n.callee.name) === 'is' && at.slice(0, i).some(s => s.get(n.callee.name) === 'fn')) wrong.push(file + ':' + n.loc.start.line + ' calls ' + n.callee.name); }
    for (const k in n) if (k !== 'loc') walk(n[k], at); })(acorn.parse(text, { ecmaVersion: 'latest', locations: true, allowHashBang: true }), []); return wrong; };
  assert.deepStrictEqual(hidden('x', 'function go() {} function f(a) { const go = a ? 1 : 2; { go(); } } function g() { go(); }'), ['x:1 calls go']);
  assert.deepStrictEqual(files.flatMap(f => hidden(f, fs.readFileSync(path.join(__dirname, f), 'utf8'))), []);
});
test('what goes wrong while a request is answered is answered too, and never stops the server', () => {
  // a promise that is given back as it is fails outside of the try it stands in: nobody catches it, and the whole server ends with it
  const serve = require('acorn').parse(server, { ecmaVersion: 'latest' }).body.flatMap(n => n.declarations || []).find(d => d.id.name === 'serve').init, bare = [], AT_ONCE = /^(json|refuse|no|res\.end|fs\.createReadStream\(.*\)\.pipe)$/;
  const given = n => { if (!n) return; if (n.type === 'ConditionalExpression') { given(n.consequent); given(n.alternate); } else if (n.type === 'LogicalExpression') { given(n.left); given(n.right); } else if (n.type === 'CallExpression') { const f = server.slice(n.callee.start, n.callee.end); if (!AT_ONCE.test(f)) bare.push(f); } };
  (function walk(n) { if (!n || typeof n.type !== 'string' || (n !== serve && /Function/.test(n.type))) return; if (n.type === 'ReturnStatement') given(n.argument); for (const k in n) [].concat(n[k]).forEach(x => { if (x && typeof x === 'object') walk(x); }); })(serve);
  assert.deepStrictEqual(bare, [], 'write: return await');
});
test('it starts: every line of it runs, and nothing is asked for a line before it is there', () => {
  const env = { ...process.env, MENCH_DEV: '1', PORT: '0' }; delete env.DATABASE_URL;      // (with no database it opens its port at once. What is handed to an app before it exists stops the start of the site, and no other test runs these lines)
  const { stdout, stderr } = require('child_process').spawnSync(process.execPath, ['-e', "process.argv[1] = 'server.js'; const log = console.log; console.log = (...a) => { log(...a); if (/is listening/.test(a[0])) process.exit(0); }; require('./server.js')"], { cwd: __dirname, env, timeout: 60000, encoding: 'utf8' });
  assert.match(stdout, /^Mench is listening/m, stderr.slice(0, 600));
});
// whoever stands in an answer several times, such as somebody in three spaces, is one object there, and what is kept in memory may be in two answers at once
(async () => {
  const name = 'a photo by reference is there for everybody in an answer, however often they stand in it, and whoever else is told of them at that moment', cut = (a, b) => { const i = server.indexOf(a), j = server.indexOf(b, i); assert.ok(i > 0 && j > i, a); return server.slice(i, j); };
  try {
    let asked = 0; const entities = async (q, { named }) => { asked++; await new Promise(r => setTimeout(r, 5)); return named.filter(h => h !== 'gone').map(h => ({ h, cover: 'https://x.test/' + h + '.png' })); };
    const answer = new Function('mench', 'q', cut('const coverMemo = new Map();', '// Sent small:') + cut('const covered = ', '\nconst json = ') + '\nreturn (body, code = 200) => new Promise(sent => { const send = () => sent(JSON.parse(JSON.stringify(body))); ' + cut('  const wears = code === 200', '\n};') + ' });')({ entities });
    const ana = { handle: 'Ana', cover: '@ImageA' }, bo = { handle: 'Bo', cover: 'far fa-deer' }, body = () => ({ spaces: [{ members: [ana, bo] }, { members: [ana] }, { members: [ana] }], gone: { cover: '@Gone' }, cover: '' });
    for (const got of [...await Promise.all([answer(body()), answer(body())]), await answer(body())]) { assert.deepStrictEqual(got.spaces.flatMap(w => w.members).map(m => [m.handle, m.cover, m.coverRef]), [['Ana', 'https://x.test/imagea.png', '@ImageA'], ['Bo', 'far fa-deer', undefined], ['Ana', 'https://x.test/imagea.png', '@ImageA'], ['Ana', 'https://x.test/imagea.png', '@ImageA']]); assert.deepStrictEqual(got.gone, { cover: '', coverRef: '@Gone' }); }
    assert.ok(asked <= 3); assert.strictEqual((await answer({ cover: '@ImageA' }, 404)).cover, '@ImageA'); passed++;
  } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; }
  console.log('server: ' + passed + ' tests passed');
})();
