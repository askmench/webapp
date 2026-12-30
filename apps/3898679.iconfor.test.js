// An icon for a thing by its name (apps/3898679.iconfor.js). Run: node apps/3898679.iconfor.test.js. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { iconFor, KEY } = require('./3898679.iconfor'), skills = require('../skills');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const icon = name => iconFor(name).icon.replace('far fa-', '');

test('the first word of a name that a line has decides, whatever form it stands in', () => {
  assert.deepStrictEqual(['Our Beach House', 'Vancouver Cleaning Crew', 'RagdollCats', 'Sunrise Property Care', 'Credit Card Statements', 'The Ideas of 2027', 'Families'].map(icon), ['umbrella-beach', 'broom', 'cat', 'building', 'credit-card', 'lightbulb', 'people-group']);
});
test('what says nothing of how a thing looks is passed over, while the name has anything else', () => {
  assert.deepStrictEqual([iconFor('The Team of Kitchen Ltd'), iconFor('Team')], [{ words: ['kitchen'], icon: 'far fa-utensils' }, { words: ['team'], icon: 'far fa-users' }]);
  assert.deepStrictEqual([iconFor('Zorblax 42'), iconFor(''), iconFor(null)], [{ words: ['zorblax'], icon: '' }, { words: [], icon: '' }, { words: [], icon: '' }]);
});
test('a line that is added is followed from then on, and with no skill there is no icon', () => {
  skills.put(KEY, 'no picture: the\nsquid: zorblax/zorblaxes'); assert.strictEqual(icon('The Zorblaxes'), 'squid');
  skills.put(KEY, 'no picture: the'); assert.strictEqual(icon('The Zorblaxes'), '');
});
console.log(process.exitCode ? 'iconfor: some tests failed' : 'iconfor: ' + passed + ' tests passed');
