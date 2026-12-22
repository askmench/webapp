// Who wrote a note, who runs it, who does it (given.js; Shervin, 22 December 2026, 1:30 pm: "Stop naming me as admin of my own tasks")
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const given = require('./given');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const me = { handle: 'Shervin', id: 42, task: true };
test('a task its writer gives themselves says the work is theirs, and does not name them its admin', () => {
  assert.strictEqual(given.own('Call the bank\n\n@todo\n_@Shervin', me), 'Call the bank\n\n@todo\n=@Shervin');
  assert.strictEqual(given.own('Call\n_@shervin', me), 'Call\n=@shervin', 'however the handle is typed');
  assert.strictEqual(given.own('Call\n_@42', me), 'Call\n=@42', 'and by its number');
  assert.strictEqual(given.own('Ask _@Shervin first', me), 'Ask =@Shervin first', 'inside a sentence');
  assert.strictEqual(given.own('Call\n_@Shervin', { ...me, mark: '|@' }), 'Call\n|@Shervin', 'with the mark the ledger has for it today');
});
test('anywhere else the line goes: the writer of a note is its admin already', () => {
  assert.strictEqual(given.own('A thought\n_@Shervin\n@Books', { ...me, task: false }), 'A thought\n@Books');
  assert.strictEqual(given.own('Ask _@Shervin first', { ...me, task: false }), 'Ask @Shervin first', 'and words around it stay');
});
test('nobody else is touched', () => {
  for (const t of ['Clean\n@todo\n_@Cleo', 'Clean\n_@ShervinJr', 'Clean\n_@Shervin.guesty', 'Clean\n_@421', 'Clean\n;@Shervin', 'mail_@Shervin', 'Nothing here'])
    assert.strictEqual(given.own(t, me), t);
});
test('both marks give a task; until the ledger holds the new one, only the old', () => {
  const was = given.type.id; given.type.id = 0; assert.deepStrictEqual(given.TYPES(), [3453361]);
  given.type.id = 77; assert.deepStrictEqual(given.TYPES(), [3453361, 77]); given.type.id = was;
});
test('it is asked where every note is written, where a note is read, and where a member is told', () => {
  const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  assert.ok(/editRules\.own/.test(read('publish.js')), 'the function every note is written through');
  assert.ok(/given\.TYPES\(\)/.test(read('server.js')), 'who may read a limited note');
  assert.ok(/given\.TYPES\(\)/.test(read('apps/3897375.js')), 'who has a task');
  assert.ok(/given\.TYPES\(\)/.test(read('apps/3898351.js')), 'who is told, and which tasks nobody has');
  assert.ok(/givenTo\.TYPES\(\)/.test(read('apps/3900164.pmsimport.js')), 'who had it, when an import writes it again');
});
test('Tasks asks who runs a note (_@ alone) in two places only; everywhere else it asks who has the task', () => {
  const lines = fs.readFileSync(path.join(__dirname, 'apps', '3897375.js'), 'utf8').split('\n').filter(l => /\bGRANT\b/.test(l.replace(/\/\/.*$/, '')));
  assert.deepStrictEqual(lines.map(l => /const NAMED = /.test(l) ? 'its number' : /const admins = by\(\[GRANT\]\)/.test(l) ? 'its admins' : /\[post\.id, GRANT, me\.id/.test(l) ? 'may this member change it' : l.trim().slice(0, 120)),
    ['its number', 'its admins', 'may this member change it'], 'a new line that reads _@ alone leaves out the tasks given with =@: ask given.TYPES()');
});
console.log(passed + ' who a note is given to tests passed');
