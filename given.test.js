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
  assert.strictEqual(given.own('Call\n_@Shervin', { ...me, mark: '|@' }), 'Call\n|@Shervin', 'with the mark the ledger has for it today');
});
test('anywhere else the line goes: the writer of an intent is its admin already', () => {
  assert.strictEqual(given.own('A thought\n_@Shervin\n@Books', { ...me, task: false }), 'A thought\n@Books');
  assert.strictEqual(given.own('Ask _@Shervin first', { ...me, task: false }), 'Ask @Shervin first', 'and words around it stay');
});
test('nobody else is touched', () => {
  for (const t of ['Clean\n@todo\n_@Cleo', 'Clean\n_@ShervinJr', 'Clean\n_@Shervin.guesty', 'Clean\n_@421', 'Clean\n;@Shervin', 'mail_@Shervin', 'Nothing here'])
    assert.strictEqual(given.own(t, me), t);
});
test('a new task is given to everybody it names as an admin, whatever was typed; one that is changed keeps its lines', () => {
  assert.strictEqual(given.own('Clean\n@todo\n_@Cleo\n_@42 and _@Ana', { ...me, fresh: true }), 'Clean\n@todo\n+@Cleo\n+@42 and +@Ana');
  assert.strictEqual(given.own('Clean\n@todo\n_@Cleo', { ...me, fresh: true, mark: '$@' }), 'Clean\n@todo\n$@Cleo');
  assert.strictEqual(given.own('Books\n_@Cleo', { ...me, task: false, fresh: true }), 'Books\n_@Cleo', 'an intent that is no task goes on being run by whom it names');
  assert.strictEqual(given.own('mail_@Shervin a_@b', { ...me, fresh: true }), 'mail_@Shervin a_@b');
});
test('both marks give a task', () => assert.deepStrictEqual(given.TYPES(), [3453361, 7545]));
test('Tasks asks who runs an intent (_@ alone) in one place only, of what is no task; everywhere else it asks who has the task', () => {
  const lines = fs.readFileSync(path.join(__dirname, 'apps', '3897375.js'), 'utf8').split('\n').filter(l => /\bGRANT\b/.test(l.replace(/\/\/.*$/, '')));
  assert.deepStrictEqual(lines.map(l => /^const .*\} = ID;/.test(l) ? 'its number' : /return any && .*intent_in: intent\.id, type: GRANT, entity_in: me\.id/.test(l) ? 'may this member change what is no task' : l.trim().slice(0, 120)),
    ['its number', 'may this member change what is no task'], 'a new line that reads _@ alone leaves out the tasks given with +@: ask given.TYPES()');
});
console.log(passed + ' who an intent is given to tests passed');
