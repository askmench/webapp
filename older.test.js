'use strict';
// What was kept in the older words is read in those of today (older.js). Run: node older.test.js. What Mench is: https://mench.com/about
const assert = require('assert'), older = require('./older');
assert.deepStrictEqual(older.read({ v: 1, post: 7, member: 3, by: { user: 'Ann' }, kinds: [{ posts: 2, users: 1, chains: 3 }], says: 'a post' }), { v: 1, intent: 7, member: 3, by: { entity: 'Ann' }, kinds: [{ intents: 2, entities: 1, chains: 3 }], says: 'a post' }, 'its keys at any depth, and never its words');
assert.deepStrictEqual([older.read(null), older.read('post'), older.read([1, { intent: 2 }])], [null, 'post', [1, { intent: 2 }]], 'what says it in the words of today already is itself');
assert.deepStrictEqual([older.marks('intent', '9'), older.marks('entity', 4)], [['intent:9', 'post:9'], ['entity:4', 'user:4']]);
console.log('older words: 3 checks passed');
