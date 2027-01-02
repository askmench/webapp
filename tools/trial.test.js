// Which of a loop's changes to the code hold (tools/trial.js), tried on a repository of its own. Run: node tools/trial.test.js . What Mench is, in full: https://mench.com/about
'use strict';
process.env.TRIAL_HELD = '';                                   // (no test asks mench.com what it holds)
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), { sift, laysOnly, sumOf } = require('./trial');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const TRAY = { by: 'Ann', entities: [{ handle: 'A' }], links: [], named: [], his: [], texts: { SayA: 'a' }, changes: [] };

test('one that fails costs none of the others its place, two that fail only together lose one, and what fails is found without trying the same twice', () => {
  const run = bad => { const tried = [], kept = sift(['1', '2', '3', '4', '5', '6', '7', '8'], list => { tried.push(list.join('')); return !bad.some(b => b.split('').every(x => list.includes(x))); }); assert.strictEqual(new Set(tried).size, tried.length); return [kept.join(''), tried.length]; };
  assert.deepStrictEqual(run([]), ['12345678', 1]); assert.deepStrictEqual(run(['6']), ['1234578', 5]); assert.deepStrictEqual(run(['1', '8']), ['234567', 9]); assert.deepStrictEqual(run(['27']), ['1234568', 5]);
  assert.strictEqual(run('12345678'.split(''))[0], ''); assert.deepStrictEqual(sift([], () => assert.fail()), []);
});
test('what nobody read lays an entity, a name and a text in the tray, and never a link, a skill or anything of somebody\'s', () => {
  const now = more => ({ ...TRAY, ...more }); assert.ok(laysOnly(TRAY, now({ entities: [{ handle: 'B' }, { handle: 'A' }], texts: { SayA: 'a', SayB: 'b' }, named: [['A', 'B']] })));
  for (const no of [{ links: [['Superpowers', 'A']] }, { entities: [] }, { entities: [{ handle: 'A', name: 'Other' }] }, { texts: { SayA: 'other' } }, { his: [['A', 'B']] }, { changes: [{ handle: 'A' }] }, { by: '' }, { skills: [] }]) assert.ok(!laysOnly(TRAY, now(no)), JSON.stringify(no));
});
test('a line leaves the tray only where mench.com says it holds it, and nothing comes in with it but what may be laid', () => {
  const was = { ...TRAY, entities: [{ handle: 'A' }, { handle: 'B' }], links: [['L', 'A', 1], ['L', 'B', 2]], moved: [['L', 'A', 1, 1, '9']], changes: [{ handle: 'A', was: 'x', now: 'y' }], apart: [['L', 'C']], named: [['A', 'B']] }, holds = (...of) => () => new Set(of.map(([k, x]) => sumOf(k, x)));
  const less = { ...was, entities: [{ handle: 'B' }], links: [['L', 'B', 2]], moved: [], changes: [], apart: [] }, all = [['entities', was.entities[0]], ['links', was.links[0]], ['moved', was.moved[0]], ['changes', was.changes[0]], ['apart', was.apart[0]]];
  assert.ok(laysOnly(was, less, holds(...all))); assert.ok(!laysOnly(was, less), 'where it cannot be asked nothing goes');
  for (const [i, [k]] of all.entries()) assert.ok(!laysOnly(was, less, holds(...all.filter((x, j) => j !== i))), k + ': one it does not hold stays');
  assert.ok(laysOnly(was, { ...less, entities: [{ handle: 'B' }, { handle: 'New' }] }, holds(...all)), 'a new entity may still be laid beside it');
  for (const no of [{ links: [['L', 'B', 2], ['Superpowers', 'A']] }, { changes: [{ handle: 'B', was: 'x', now: 'y' }] }, { named: [] }, { moved: [['L', 'A', 1, 1, '10']] }]) assert.ok(!laysOnly(was, { ...less, ...no }, holds(...all, ['named', was.named[0]])), JSON.stringify(no));
  assert.notStrictEqual(sumOf('links', ['L', 'A', 1]), sumOf('apart', ['L', 'A', 1]), 'a sum is of one part of the tray');
});
test('at GitHub: what passes stands on main as it is now, each a commit of its own, and the lines two of them add at one place of the tray both stand', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trial-')), at = path.join(dir, 'work'), git = (...a) => execFileSync('git', a, { cwd: at, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), out = path.join(dir, 'out');
  try {
    execFileSync('git', ['init', '-q', '--bare', '-b', 'main', path.join(dir, 'origin')]); execFileSync('git', ['clone', '-q', path.join(dir, 'origin'), at], { stdio: 'ignore' });
    const write = (f, w) => fs.writeFileSync(path.join(at, f), w), commit = says => { git('add', '-A'); git('commit', '-q', '-m', says); return git('rev-parse', 'HEAD'); };
    git('config', 'user.name', 'T'); git('config', 'user.email', 't@host.test'); git('checkout', '-q', '-B', 'main');
    const lay = list => 'module.exports = ' + '{\n  entities: [\n' + list.map(h => "    { handle: '" + h + "' },\n").join('') + '  ]\n};\n', number = list => write('numbers.test.json', '{\n' + list.map(h => '  "' + h + '": 1,\n').join('') + '  "First": 1\n}\n');
    number(['Old']); write('tray.js', lay(['Old'])); write('a.js', 'one\n\n\n\ntwo\n'); // (it stands in for tools/test.js: says at its end what failed, and writes down what it was asked to run)
    write('check.js', "const fs = require('fs'), bad = fs.readdirSync('.').some(f => f !== 'check.js' && f.endsWith('.js') && /BAD/.test(fs.readFileSync(f, 'utf8'))); fs.appendFileSync(process.env.ASKED, (process.argv.slice(2).join() || 'all') + '\\n'); console.log('\\n1 of 2 test files passed in 1 s' + (bad ? '. Failed: b.test.js, the types' : '')); process.exit(bad ? 1 : 0);\n"); commit('first'); git('push', '-q', 'origin', 'main');
    git('checkout', '-q', '-b', 'loop'); write('a.js', 'ONE\n\n\n\ntwo\n'); write('tray.js', lay(['X', 'Old'])); number(['X', 'Old']); commit('one, louder'); write('b.js', 'BAD\n'); write('tray.js', lay(['Y', 'X', 'Old'])); number(['Y', 'X', 'Old']); commit('breaks it'); write('a.js', 'ONE\n\n\n\nTWO\n'); write('tray.js', lay(['Z', 'Y', 'X', 'Old'])); number(['Z', 'Y', 'X', 'Old']); commit('two, louder');
    write('tray.js', lay(['Z', 'Y', 'X'])); const head = commit('takes something out of the tray');
    git('checkout', '-q', 'main'); write('c.js', 'more\n'); const main = commit('somebody else\'s'); git('push', '-q', 'origin', 'main'); git('reset', '-q', '--hard', 'HEAD~1');
    const trial = (args, env = {}) => execFileSync(process.execPath, [path.join(__dirname, 'trial.js'), ...args], { cwd: at, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, ASKED: path.join(dir, 'asked'), TRIAL_TESTS: process.execPath + ' check.js', GITHUB_OUTPUT: out, ...env } });
    trial(['try', head]); const said = Object.fromEntries(fs.readFileSync(out, 'utf8').trim().split('\n').map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])); assert.deepStrictEqual([said.state, said.on, said.of, said.kept.split(' ').length], ['success', main, '4', 2]);
    assert.deepStrictEqual(fs.readFileSync(path.join(dir, 'asked'), 'utf8').trim().split('\n'), ['all', ...Array(4).fill('b.test.js,the types'), 'all'], 'what does not fit is left out before a test runs; then only the tests that failed say which it was, and every test runs on what is left');
    git('checkout', '-q', 'main'); trial(['make', said.on, ...said.kept.split(' ')]); assert.deepStrictEqual(git('log', '--format=%s').split('\n'), ['two, louder', 'one, louder', 'somebody else\'s', 'first']);
    assert.strictEqual(fs.readFileSync(path.join(at, 'a.js'), 'utf8'), 'ONE\n\n\n\nTWO\n'); const held = fs.readFileSync(path.join(at, 'tray.js'), 'utf8'); for (const h of ['X', 'Z', 'Old']) assert.ok(held.includes("'" + h + "'"), h); assert.deepStrictEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(at, 'numbers.test.json'), 'utf8'))).filter(h => h !== 'Y').sort(), ['First', 'Old', 'X', 'Z'], 'and of the numbers the tests go by'); assert.ok(!fs.existsSync(path.join(at, 'b.js')));
    fs.writeFileSync(out, ''); git('checkout', '-q', 'main'); trial(['try', head], { TRIAL_TESTS: process.execPath + ' -e process.exit(1)' }); assert.match(fs.readFileSync(out, 'utf8'), /^state=error\non=.*\nkept=\nof=4\n$/, 'where main itself fails, that is said, and no change is to blame');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('at GitHub: the branch passes only where it holds what passed alone', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trial-')), step = fs.readFileSync(path.join(__dirname, '../.github/workflows/trial.yml'), 'utf8').split('run: |\n').pop();
  try {
    const stand = (name, words) => fs.writeFileSync(path.join(dir, name), '#!/bin/bash\n' + words + '\n', { mode: 0o755 });
    stand('git', 'case "$1" in push) exit $PUSHES;; rev-parse) echo made;; esac'); stand('node', 'exit $MAKES'); stand('gh', 'echo "$2 $4 $8"');
    const says = env => execFileSync('bash', ['-e', '-c', step], { encoding: 'utf8', env: { PATH: dir + ':' + process.env.PATH, GITHUB_REPOSITORY: 'a/b', HEAD: 'theirs', STATE: 'success', KEPT: '1 2', OF: '3', MAKES: '0', PUSHES: '0', ...env } }).trim();
    assert.strictEqual(says({}), 'repos/a/b/statuses/made state=success description=2 of 3 changes pass every test'); assert.strictEqual(says({ STATE: 'failure', KEPT: '' }), 'repos/a/b/statuses/theirs state=failure description=0 of 3 changes pass every test');
    for (const no of [{ MAKES: '1' }, { PUSHES: '1' }]) assert.strictEqual(says(no), 'repos/a/b/statuses/theirs state=error description=0 of 3 changes pass every test');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
console.log(process.exitCode ? 'trial: some tests failed' : 'trial: ' + passed + ' tests passed');
