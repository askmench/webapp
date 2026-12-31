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
});
test('it starts: every line of it runs, and nothing is asked for a line before it is there', () => {
  const env = { ...process.env, MENCH_DEV: '1', PORT: '0' }; delete env.DATABASE_URL;      // (with no database it opens its port at once. What is handed to an app before it exists stops the start of the site, and no other test runs these lines)
  const { stdout, stderr } = require('child_process').spawnSync(process.execPath, ['-e', "process.argv[1] = 'server.js'; const log = console.log; console.log = (...a) => { log(...a); if (/is listening/.test(a[0])) process.exit(0); }; require('./server.js')"], { cwd: __dirname, env, timeout: 60000, encoding: 'utf8' });
  assert.match(stdout, /^Mench is listening/m, stderr.slice(0, 600));
});
console.log('server: ' + passed + ' tests passed');
