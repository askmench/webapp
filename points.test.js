'use strict';
// What discovering is worth (points.js), against a stand-in for the ledger.
const assert = require('assert'), of = require('./points');
let asked = 0, key = 1, values = { 11: '1', 12: '1' };
const NOTES = { 100: 1, 101: 1, 102: 2, 103: 3 }, WENT = [[2, 100], [2, 100], [2, 101], [3, 100], [1, 100], [1, 102], [2, 102]];      // [who, which note]: @2 came back to a note once, and @1 went through their own
const q = async (sql, args) => {
  if (/DISTINCT ON/.test(sql)) return Object.entries(values).map(([id, value]) => ({ user_out: id, value }));
  asked++;
  const own = /p\.creator = \$1/.test(sql), id = args[0];
  return [{ n: new Set(WENT.filter(([m, p]) => own ? NOTES[p] === id && m !== id : m === id && NOTES[p] !== id).map(([m, p]) => own ? m + ':' + p : p)).size }];
};
const idsOf = async () => ({ points: 10, pointsdiscovering: 11, pointsdiscovered: 12 }), make = (o = {}) => of({ q, idsOf, names: async () => key, ...o });
(async () => {
  const p = make();
  assert.deepStrictEqual(await p.of(1), { points: 4, reading: 1, written: 3 }, 'one note of another discovered, and three discoveries of theirs: a second visit and their own do not count');
  assert.deepStrictEqual(await p.of(2), { points: 3, reading: 2, written: 1 });
  assert.deepStrictEqual(await p.of(3), { points: 1, reading: 1, written: 0 });
  // a writer's notes are counted once in ten minutes; what a member discovered themselves, every time
  const was = asked; await p.of(1); assert.strictEqual(asked - was, 1);
  // how many each side earns is the ledger's to say, and everybody's points follow
  values = { 11: '2', 12: '0.5' }; key = 2; assert.deepStrictEqual(await p.of(1), { points: 4, reading: 2, written: 2 });
  values = { 11: 'many', 12: '-3' }; key = 3; assert.deepStrictEqual(await p.of(1), { points: 0, reading: 0, written: 0 }, 'a value that is no number above zero is worth nothing');
  assert.strictEqual(await make({ idsOf: async () => ({}) }).of(1), null, 'a ledger without @Points has none');
  // what the registry writes: the list, and the two sides under it with their numbers
  const held = new Set(of.SPEC.users.map(u => u.handle)); for (const [list, u, , v] of of.SPEC.place) assert(held.has(list) && held.has(u) && Number(v) > 0);
  console.log('points: 8 checks passed');
})().catch(e => { console.error(e); process.exit(1); });
