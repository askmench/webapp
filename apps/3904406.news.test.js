// What a connected app brought in or changed, as a loop is told it (apps/3904406.news.js). Run: node apps/3904406.news.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), test = require('node:test'), mench = require('../interactions'), make = require('./3904406.news');

// connection 600 (Guesty West) brought in the home 900 (Beach House, in the city of Tofino), its guest 901 and the reviews 50 and 51, each of the home 900
const ENTITIES = { 600: ['West', 'Guesty West'], 900: ['S900', 'Listing'], 901: ['S901', 'Guest'], 20: ['Status', 'Status'], 21: ['Phone', 'Phone'], 22: ['City', 'City'], 30: ['Live', 'Live'] }, INTENTS = { 50: ['R50', 'Ann, 5 of 5\n\nLovely'], 51: ['R51', 'Bob, 2 of 5\n\nCold'] };
const FIELDS = { FullName: 10, Nickname: 11, Email: 12, Phone: 21, City: 22 }, SAID = { 900: { 11: 'Beach House' }, 901: { 12: 'ann@example.com' } };
const stand = over => { const was = [mench.entities, mench.intents, mench.links]; mench.entities = async (q, w) => w.id.map(id => ENTITIES[id] && { id, handle: ENTITIES[id][0], name: ENTITIES[id][1] }).filter(Boolean); mench.intents = async (q, w) => w.id.map(id => ({ id, hashtag: INTENTS[id][0], body: INTENTS[id][1] })); mench.links = async (q, w) => w.intent_in.map(id => ({ intent_in: id, entity_in: 900 }));
  return [make({ q: async () => [], readBy: async () => [1, 2], hidden: l => [12, 21].includes(Number(l.entity_in)), engine: { ids: async () => ({ kind: new Map([['GuestReviews', 300], ['Listings', 301], ['Guests', 302]]), field: new Map(Object.entries(FIELDS)) }), valuesHeld: async (c, ids, fields) => new Map(ids.filter(id => SAID[id]).map(id => [id, new Map(Object.entries(SAID[id]).map(([f, v]) => [Number(f), v]).filter(([f]) => fields.includes(f)))])) }, ...over }), () => { [mench.entities, mench.intents, mench.links] = was; }]; };
const at = async work => { const [n, back] = stand(); try { return await work(n); } finally { back(); } };

test('a few of one reading are told one by one, and more than these together', () => at(async n => {
  const one = (id, made) => ({ intent: id, made }), list = k => Array.from({ length: k }, (_, i) => one(i + 1, true));
  assert.deepStrictEqual(n.split({ conn: 600, born: 'GuestReviews', list: [one(50, true), one(51, false)] }).map(e => [e.made, e.list.length]), [[true, 1], [false, 1]]); assert.deepStrictEqual(n.split({ conn: 600, born: 'GuestReviews', list: list(40) }).map(e => e.list.length), [40]);
}));
test('an intent is told as any other, with the connection and the kind it came as', () => at(async n => {
  assert.deepStrictEqual(await n.thing({ conn: 600, born: 'GuestReviews', made: true, list: [{ intent: 50, made: true }] }), { intent: 50, by: 600, from: 600, kind: 300 });
  const two = await n.thing({ conn: 600, born: 'GuestReviews', made: false, list: [{ intent: 50 }, { intent: 51 }] }); assert.deepStrictEqual([two.for, two.needs, two.rows.map(r => r.names)], [[1, 2], 'some', [[900], [900]]]); assert.deepStrictEqual(JSON.parse(two.rows[1].says), { kind: 'Guest Review', called: 'Bob, 2 of 5', address: '/R51', through: 'Guesty West (@West)' });
}));
test('any other thing is told by what it says, and of what is private only that it is there', () => at(async n => {
  const x = await n.thing({ conn: 600, born: 'Listings', made: true, list: [{ id: 900, made: true, says: [{ f: 22, text: 'Tofino' }, { f: 21, text: '604' }, { f: 20, a: 30 }], of: [901] }] }), says = JSON.parse(x.rows[0].says);
  assert.deepStrictEqual([x.who, x.for, x.from, x.kind, x.needs, x.rows[0].names], [600, [1, 2], 600, 301, undefined, [900, 901]]); assert.deepStrictEqual(says, { kind: 'Listing', called: 'Beach House', address: '@S900', through: 'Guesty West (@West)', belongs_to: ['Guest (@S901)'], says: { City: 'Tofino', Phone: true, Status: 'Live' } }, 'nobody is called by an email address');
  const was = await n.thing({ conn: 600, born: 'Listings', made: false, list: [{ id: 900, made: false, gone: true, says: [], of: [] }] }); assert.strictEqual(was.needs, 'some'); assert.strictEqual(JSON.parse(was.rows[0].says).deleted_there, true);
  assert.strictEqual((await n.thing({ conn: 600, born: 'Guests', made: true, list: [{ id: 901, made: true, says: [], of: [] }] })).needs, 'kind', 'a guest comes along with their reservation');
}));
