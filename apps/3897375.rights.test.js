'use strict';
// App 3897375 on mench.com: Tasks. Who may do what with a task (rightsOf), asked of how a member stands with it.  What Mench is, in full: https://mench.com/about
const assert = require('assert'), { rightsOf } = require('./3897375');
let n = 0; const test = (name, f) => { f(); n++; };
const at = (over = {}) => ({ who: [5], forMe: false, admin: false, mine: false, circle: true, priv: false, kept: false, leads: false, ...over }), me = { id: 9 }, can = (s, who = me, sup) => { const r = rightsOf(s, who, sup); return Object.keys(r).filter(k => r[k]).sort().join(' '); };

test('the people it is given to do the work of it, track their time on it and hand it on', () => {
  assert.strictEqual(can(at({ who: [9], forMe: true })), 'give set shelve state time');
});
test('whoever runs its space, or a space above it, gives it to somebody of the space, and changes its dates and its status; its words and its clock are not theirs', () => {
  assert.strictEqual(can(at({ leads: true })), 'give group set state');
  assert.strictEqual(can(at({ leads: true, who: [], circle: true })), 'give pick set state', 'nobody has taken it: they give it like anyone who has it in front of them');
  assert.strictEqual(can(at({ leads: true, kept: true })), 'give group state', 'the dates of one a connection brought in are changed where it came from');
});
test('its writer changes its words and its dates, not its status; a member of its space takes it while nobody has it, and only reads it after', () => {
  assert.strictEqual(can(at({ mine: true })), 'edit set shelve'); assert.strictEqual(can(at({ who: [] })), 'give pick'); assert.strictEqual(can(at()), '');
});
test('a site administrator changes one that is not private as any intent; a super admin gives any they read to the people of its space', () => {
  assert.strictEqual(can(at({ circle: false }), { id: 9, admin: true }), 'edit give set shelve'); assert.strictEqual(can(at({ priv: true }), { id: 9, admin: true }), ''); assert.strictEqual(can(at({ priv: true }), me, true), 'give group');
});
console.log('rights of a task: ' + n + ' tests passed');
