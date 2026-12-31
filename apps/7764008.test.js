'use strict';
// What discovering is worth (apps/7764008.js), against a stand-in for Mench.
const assert = require('assert'), of = require('./7764008'), { remembers } = require('../tools/standin');
let asked = 0, values = { 11: '1', 12: '1' };
const INTENTS = { 100: 1, 101: 1, 102: 2, 103: 3 }, WENT = [[2, 100], [2, 100], [2, 101], [3, 100], [1, 100], [1, 102], [2, 102]];      // [who, which intent]: @2 came back to an intent once, and @1 went through their own
const q = async (sql, args) => {
  if (/DISTINCT ON/.test(sql)) return Object.entries(values).map(([id, value]) => ({ entity_out: id, value }));
  asked++;
  const own = /p\.entity_creator = \$1/.test(sql), id = args[0];
  return [{ n: new Set(WENT.filter(([m, p]) => own ? INTENTS[p] === id && m !== id : m === id && INTENTS[p] !== id).map(([m, p]) => own ? m + ':' + p : p)).size }];
};
const it = remembers(q, () => 1000), idsOf = async () => ({ points: 10, pointsdiscovering: 11, pointsdiscovered: 12 }), make = (o = {}) => of({ q: it.q, idsOf, ...o });
(async () => {
  const p = make();
  assert.deepStrictEqual(await p.of(1), { points: 4, reading: 1, written: 3 }, 'one intent of another discovered, and three discoveries of theirs: a second visit and their own do not count');
  assert.deepStrictEqual(await p.of(2), { points: 3, reading: 2, written: 1 });
  assert.deepStrictEqual(await p.of(3), { points: 1, reading: 1, written: 0 });
  // how often a writer's intents were gone through is counted again once somebody goes through one; what a member discovered themselves, every time
  const was = asked; await p.of(1); assert.strictEqual(asked - was, 1); it.wrote(9); await p.of(1); assert.strictEqual(asked - was, 2); it.wrote(1); await p.of(1); await new Promise(r => setTimeout(r, 5)); assert.strictEqual(asked - was, 4);
  // how many each side earns is Mench's to say, and everybody's points follow
  values = { 11: '2', 12: '0.5' }; it.wrote(10); assert.deepStrictEqual(await p.of(1), { points: 4, reading: 2, written: 2 });
  values = { 11: 'many', 12: '-3' }; it.wrote(10); assert.deepStrictEqual(await p.of(1), { points: 0, reading: 0, written: 0 }, 'a value that is no number above zero is worth nothing');
  it.wrote(); assert.strictEqual(await make({ idsOf: async () => ({}) }).of(1), null, 'a Mench without @Points has none');
  console.log('points: 7 checks passed');
})().catch(e => { console.error(e); process.exit(1); });
