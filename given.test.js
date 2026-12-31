// Who wrote an intent, who runs it, who does it (given.js)
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const given = require('./given');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const me = { handle: 'Shervin', id: 42, task: true };
test('a task its writer gives themselves says the work is theirs, and does not name them its admin', () => {
  assert.strictEqual(given.own('Call the bank\n\n@todo\n_@Shervin', me), 'Call the bank\n\n@todo\n+@Shervin');
  assert.strictEqual(given.own('Call\n_@shervin', me), 'Call\n+@shervin', 'however the handle is typed');
  assert.strictEqual(given.own('Call\n_@42', me), 'Call\n+@42', 'and by its number');
  assert.strictEqual(given.own('Ask _@Shervin first', me), 'Ask +@Shervin first', 'inside a sentence');
  assert.strictEqual(given.own('Call\n_@Shervin', { ...me, mark: '|@' }), 'Call\n|@Shervin', 'with the mark Mench has for it today');
});
test('anywhere else the line goes: the writer of an intent is its admin already', () => {
  assert.strictEqual(given.own('A thought\n_@Shervin\n@Books', { ...me, task: false }), 'A thought\n@Books');
  assert.strictEqual(given.own('Ask _@Shervin first', { ...me, task: false }), 'Ask @Shervin first', 'and words around it stay');
});
test('nobody else is touched', () => {
  for (const t of ['Clean\n@todo\n_@Cleo', 'Clean\n_@ShervinJr', 'Clean\n_@Shervin.guesty', 'Clean\n_@421', 'Clean\n;@Shervin', 'mail_@Shervin', 'Nothing here'])
    assert.strictEqual(given.own(t, me), t);
});
test('where Mench has no administrators of a task, a new one is given to everybody it names so; one that is changed keeps its lines', () => {
  assert.strictEqual(given.own('Clean\n@todo\n_@Cleo\n_@42 and _@Ana', { ...me, fresh: true }), 'Clean\n@todo\n+@Cleo\n+@42 and +@Ana');
  assert.strictEqual(given.own('Clean\n@todo\n_@Cleo', { ...me, fresh: true, mark: '$@' }), 'Clean\n@todo\n$@Cleo');
  assert.strictEqual(given.own('Books\n_@Cleo', { ...me, task: false, fresh: true }), 'Books\n_@Cleo', 'an intent that is no task goes on being run by whom it names');
  assert.strictEqual(given.own('mail_@Shervin a_@b', { ...me, fresh: true }), 'mail_@Shervin a_@b');
});
test('both marks put somebody on an intent: whoever is named with either reads it', () => assert.deepStrictEqual(given.TYPES(), [3453361, 7545]));
test('_@ names an administrator of a task, and gives its work where the link is older than the entity that says so', () => {
  const [RUNS, WORK] = given.TYPES(), l = (type, id) => ({ type, id }), of = f => [l(WORK, 5), l(RUNS, 99), l(RUNS, '100'), l(RUNS), l(31835, 5)].map(f);
  assert.deepStrictEqual([of(given.works), of(given.runs), given.WORKS('l')], [[true, true, true, true, false], Array(5).fill(false), '(l.entity_type IN (3453361, 7545))'], 'a Mench without that entity has one kind');
  given.now.line = 100;
  try {
    assert.deepStrictEqual([of(given.works), of(given.runs)], [[true, true, false, false, false], [false, false, true, true, false]]);
    assert.strictEqual(given.WORKS('c'), '(c.entity_type IN (3453361, 7545) AND (c.entity_type = 7545 OR c.id < 100))');
    assert.strictEqual(given.own('Clean\n@todo\n_@Cleo\n_@42', { ...me, fresh: true }), 'Clean\n@todo\n_@Cleo\n+@42', 'a new one names Cleo its administrator, and its writer has it');
    assert.strictEqual(given.own('Clean\n_@Cleo\n_@7\n_@Ana', { ...me, had: [{ handle: 'Cleo', id: 5 }, { handle: 'Dan', id: '7' }] }), 'Clean\n+@Cleo\n+@7\n_@Ana', 'an older one that is changed says +@ for whoever had it');
    assert.strictEqual(given.own('Books\n_@Cleo', { ...me, task: false, had: [{ handle: 'Cleo', id: 5 }] }), 'Books\n_@Cleo', 'of what is no task it says who runs it');
  } finally { given.now.line = Infinity; }
});
test('Tasks asks who runs an intent (_@ alone) in one place only, of what is no task; everywhere else it asks who has the task', () => {
  const lines = fs.readFileSync(path.join(__dirname, 'apps', '3897375.js'), 'utf8').split('\n').filter(l => /\bGRANT\b/.test(l.replace(/\/\/.*$/, '')));
  assert.deepStrictEqual(lines.map(l => /^const .*\} = ID;/.test(l) ? 'its number' : /return named && .*intent_in: intent\.id, entity_type: GRANT, entity_in: me\.id/.test(l) ? 'may this member change what is no task' : l.trim().slice(0, 120)),
    ['its number', 'may this member change what is no task'], 'a new line that reads _@ alone leaves out the tasks given with +@: ask given.TYPES()');
});
console.log(passed + ' who an intent is given to tests passed');
