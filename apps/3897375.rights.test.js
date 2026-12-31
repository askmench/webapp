'use strict';
// App 3897375 on mench.com: Tasks. Who may do what with a task (rightsOf), asked of how a member stands with it.  What Mench is, in full: https://mench.com/about
const assert = require('assert'), { rightsOf } = require('./3897375');
let n = 0; const test = (name, f) => { f(); n++; };
const at = (over = {}) => ({ who: [5], forMe: false, mine: false, circle: true, priv: false, kept: false, leads: false, ...over }), me = { id: 9 }, can = (s, who = me) => { const r = rightsOf(s, who); return Object.keys(r).filter(k => r[k]).sort().join(' '); };

test('the people it is given to do the work of it, track their time on it, say when it is due and step off it: what the work is and what it pays is not theirs to change', () => {
  assert.strictEqual(can(at({ who: [9], forMe: true })), 'due leave state time');
  assert.strictEqual(can(at({ who: [9], forMe: true, kept: true })), 'leave state time', 'the dates of one a connection brought in are changed where it came from');
});
test('its writer changes everything about it, and gives it to anybody; its status and its clock are for whoever has it', () => {
  assert.strictEqual(can(at({ mine: true })), 'due edit give set shelve'); assert.strictEqual(can(at({ mine: true, forMe: true, who: [9] })), 'due edit give leave set shelve state time');
});
test('whom it names its administrator changes it as its writer does, and does not have it by that', () => {
  assert.strictEqual(can(at({ admin: true })), 'due edit give set shelve'); assert.strictEqual(can(at({ admin: true, who: [] })), 'due edit give pick set shelve'); assert.strictEqual(can(at({ admin: true, forMe: true, who: [9] })), 'due edit give leave set shelve state time');
  assert.strictEqual(can(at({ admin: true, kept: true })), 'give shelve', 'one a connection brought in is changed where it came from');
});
test('whoever runs its space, or a space above it, does all of that and sets its status, and gives it to somebody of the space; its clock is not theirs', () => {
  assert.strictEqual(can(at({ leads: true })), 'due edit give group set shelve state');
  assert.strictEqual(can(at({ leads: true, who: [], circle: true })), 'due edit give group pick set shelve state');
  assert.strictEqual(can(at({ leads: true, kept: true })), 'give group shelve state');
});
test('while nobody has it, anyone who has it in front of them takes it, for themselves; after that they only read it', () => {
  assert.strictEqual(can(at({ who: [] })), 'pick'); assert.strictEqual(can(at()), ''); assert.strictEqual(can(at({ who: [], circle: false })), '');
});
test('whoever may change any intent changes one that is not private as any; whoever may run every space gives any they read to the people of its space; an administrator may both', () => {
  const words = { id: 9, powers: ['maychangeintents'] }, runs = { id: 9, powers: ['mayruneveryspace'] }, boss = { id: 9, admin: true };
  for (const who of [words, boss]) assert.strictEqual(can(at({ circle: false }), who), 'due edit give set shelve'); assert.strictEqual(can(at({ priv: true }), words), '');
  for (const who of [runs, boss]) assert.strictEqual(can(at({ priv: true }), who), 'give group'); assert.strictEqual(can(at({ circle: false }), runs), 'give group'); assert.strictEqual(can(at({ priv: true }), { ...boss, viaKey: true }), '', 'never through a key');
});
console.log('rights of a task: ' + n + ' tests passed');
