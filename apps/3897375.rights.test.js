'use strict';
// App 3897375 on mench.com: Tasks. Who may do what with a task (rightsOf), asked of how a member stands with it.  What Mench is, in full: https://mench.com/about
const assert = require('assert'), { rightsOf } = require('./3897375');
let n = 0; const test = (name, f) => { f(); n++; };
const at = (over = {}) => ({ who: [5], forMe: false, mine: false, circle: true, priv: false, kept: false, leads: false, ...over }), me = { id: 9 }, can = (s, who = me) => { const r = rightsOf(s, who); return Object.keys(r).filter(k => r[k]).sort().join(' '); };

test('the people it is given to do the work of it, track their time on it, say when it is due and leave it: what the work is and what it pays is not theirs to change', () => {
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
test('whoever runs its space, or a space above it, does all of that and sets its status, gives it to somebody of the space and corrects the time others tracked on it; its clock is not theirs', () => {
  assert.strictEqual(can(at({ leads: true })), 'due edit give group hours set shelve state');
  assert.strictEqual(can(at({ leads: true, who: [], circle: true })), 'due edit give group hours pick set shelve state');
  assert.strictEqual(can(at({ leads: true, kept: true })), 'give group hours shelve state');
});
test('whoever is in its space does the one thing of these they were given, and nothing of a task of another space', () => {
  const given = (...powers) => ({ id: 9, powers }), here = at({ there: true }); assert.strictEqual(can(here), '');
  assert.deepStrictEqual(['mayassigntasks', 'mayarchivetasks', 'maycorrecttime'].map(p => [can(here, given(p)), can(at(), given(p)), can(here, { ...given(p), viaLoop: true })]), [['give group', '', ''], ['shelve', '', ''], ['hours', '', '']]);
  assert.strictEqual(can(at({ there: true, mine: true }), given('mayassigntasks')), 'due edit give set shelve', 'their own they give to anybody');
});
test('while nobody has it, anyone who has it in front of them takes it, for themselves; after that they only read it', () => {
  assert.strictEqual(can(at({ who: [] })), 'pick'); assert.strictEqual(can(at()), ''); assert.strictEqual(can(at({ who: [], circle: false })), '');
});
test('whoever may change any intent changes one that is not private as any; whoever may run every space gives any they read to the people of its space; an administrator may both', () => {
  const words = { id: 9, powers: ['maychangeintents'] }, runs = { id: 9, powers: ['mayruneveryspace'] }, boss = { id: 9, admin: true };
  assert.deepStrictEqual([words, boss].map(who => can(at({ circle: false }), who)), ['due edit give set shelve', 'due edit give hours set shelve']); assert.strictEqual(can(at({ priv: true }), words), '');
  assert.deepStrictEqual([runs, boss].map(who => can(at({ priv: true }), who)), ['give group', 'give group hours']); assert.strictEqual(can(at({ circle: false }), runs), 'give group'); assert.strictEqual(can(at({ priv: true }), { ...boss, viaKey: true }), 'hours', 'through a key nobody gives them');
});
console.log('rights of a task: ' + n + ' tests passed');
