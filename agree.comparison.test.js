'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { tableOf, groupsOf } = require('./agree');

test('first places count ranked answers once, not unordered mentions or repeated names', () => {
  const a = { id: 1, name: 'A' }, b = { id: 2, name: 'B' };
  const t = tableOf([
    { ranked: true, named: [a, a, b] },
    { ranked: true, named: [b, a] },
    { ranked: true, named: [a, b] },
    { ranked: false, named: [b, a] },
    { ranked: true, named: [] }
  ]);
  assert.equal(t.of, 3);
  assert.deepEqual(t.first.map(x => [t.things[x.at].id, x.n]), [[1, 2], [2, 1]]);
  assert.deepEqual(t.things.find(x => x.id === 1).ranks, [1, 2, 1, 0, null]);
});

test('an invalid comparison is distinct from a valid comparison with no groups', () => {
  assert.equal(groupsOf('{}', 3), null);
  assert.deepEqual(groupsOf('{"same":[]}', 3), []);
  assert.deepEqual(groupsOf('{"same":[[1,2,2],[2,3,4]]}', 4), [[0, 1], [2, 3]]);
});
