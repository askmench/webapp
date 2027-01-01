// What is new in a sheet since it was read (apps/13790.live.js): what is given, how long a question waits, and how often the sheet is read for it. Run: node --test apps/13790.live.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), live = require('./13790.live'), memory = require('../memory');

const row = (id, v) => ({ id, c: { a: v } }), BOTH = { title: 'Join', columns: ['a'], rows: [row(1, 'x'), row(2, 'y')] };
/* a sheet that is written to, as its server has it: its clock goes on while a question waits (`then`: what happens at which second of it), and while it is read, which takes `took` milliseconds */
function sheet(s, { then = {}, stopping = () => false, took = 0 } = {}) {
  let clock = 0, n = 0; const mem = memory({ q: async () => [], now: () => clock }), at = { s, reads: 0 }, write = x => { at.s = x; mem.touched([1]); };
  const { open, sheets } = live({ now: () => clock, stopping, keep: mem.made, rest: async ms => { clock += ms; n++; const does = then[clock / 1000] || then.each; if (does) await does(write); } });
  return { at, sheets, write, rests: () => n, ask: (since, more = {}) => open('Join 1', async () => { at.reads++; clock += took; return at.s; }, { id: r => r.id, of: () => [1], since, ...more }) };
}

test('the first answer is the whole sheet with its mark, and asked again it says that nothing is new, having read it once', async () => {
  const s = sheet(BOTH), first = await s.ask(); assert.deepStrictEqual({ ...first, at: '' }, { ok: true, at: '', ...BOTH }); assert.match(first.at, /^[\w-]{14}$/);
  assert.deepStrictEqual(await s.ask(first.at), { ok: true, at: first.at, since: first.at, same: true }); assert.deepStrictEqual([s.at.reads, s.rests()], [1, 0]);
});
test('a question waits until something is written, and then gives the lines that say something else and nothing more', async () => {
  const s = sheet(BOTH, { then: { 3: write => write({ ...BOTH, rows: [row(1, 'x'), row(2, 'z')] }) } }), { at } = await s.ask(), got = await s.ask(at, { wait: 20 });
  assert.deepStrictEqual({ ...got, at: '' }, { ok: true, at: '', since: at, rows: [row(2, 'z')], gone: undefined, order: undefined, head: undefined }); assert.ok(got.at !== at); assert.deepStrictEqual([s.at.reads, s.rests()], [2, 3]);
});
test('where nothing is written it ends after the time that was asked for, twenty-five seconds at the most, with nothing read anew', async () => {
  const s = sheet(BOTH), { at } = await s.ask(); assert.strictEqual((await s.ask(at, { wait: 4 })).same, true); assert.strictEqual(s.rests(), 4); await s.ask(at, { wait: 900 }); assert.strictEqual(s.rests(), 29); await s.ask(at, { wait: 'x' }); assert.strictEqual(s.rests(), 29); assert.strictEqual(s.at.reads, 1);
});
test('a question whose page is gone, or whose server is asked to go, is let go at once', async () => {
  const s = sheet(BOTH), { at } = await s.ask(); assert.strictEqual((await s.ask(at, { wait: 20, gone: () => true })).same, true); assert.strictEqual(s.rests(), 0); const t = sheet(BOTH, { stopping: () => true }), b = await t.ask(); await t.ask(b.at, { wait: 20 }); assert.strictEqual(t.rests(), 0);
});
test('a sheet that is written to all the time is read no more often than it rests, and whoever wrote to it themselves does not wait for that', async () => {
  let k = 0; const s = sheet(BOTH, { took: 500, then: { each: write => write({ ...BOTH, rows: [row(1, 'x'), row(2, k++)] }) } }); let { at } = await s.ask(); const old = at;
  for (let i = 0; i < 5; i++) ({ at } = await s.ask(at, { wait: 20 })); assert.deepStrictEqual([s.at.reads, s.rests()], [6, 20], 'four seconds after each reading of half a second');
  const rests = s.rests(); s.write({ ...BOTH, rows: [row(1, 'mine'), row(2, k)] }); assert.deepStrictEqual((await s.ask(old, { wait: 20 })).rows[0], row(1, 'mine')); assert.strictEqual(s.rests(), rests);
});
test('lines that came and went are told with the order they all stand in, and what stands over them only where it changed', async () => {
  const s = sheet(BOTH), { at } = await s.ask(); s.write({ ...BOTH, rows: [row(3, 'n'), row(1, 'x')] }); const got = await s.ask(at); assert.deepStrictEqual([got.rows, got.gone, got.order, got.head], [[row(3, 'n')], [2], [3, 1], undefined]);
  s.write({ title: 'Join us', columns: ['a'], rows: [row(3, 'n'), row(1, 'x')] }); const said = await s.ask(got.at); assert.deepStrictEqual([said.rows, said.gone, said.order, said.head], [[], undefined, undefined, { title: 'Join us', columns: ['a'] }]);
});
test('a mark that is not known here is answered with the whole sheet: one from before this server began, or too many changes ago', async () => {
  const s = sheet(BOTH), { at } = await s.ask(); const all = await s.ask('fromBefore1234'); assert.deepStrictEqual([all.rows.length, all.since], [2, undefined]);
  for (let i = 0; i < 8; i++) { s.write({ ...BOTH, rows: [row(1, 'x' + i), row(2, 'y')] }); await s.ask(); } const got = await s.ask(at); assert.deepStrictEqual([got.since, got.rows.length], [undefined, 2]); assert.ok(s.sheets.get('Join 1').marks.size <= 6);
});
test('no sheet is given as it is said and never kept: not theirs, gone, or still being read', async () => {
  for (const no of [null, { locked: true }, { ok: true, loading: true }]) { const s = sheet(no); assert.deepStrictEqual([await s.ask(), await s.ask('abc', { wait: 0 })], [no, no]); assert.strictEqual(s.at.reads, 2); s.at.s = BOTH; assert.strictEqual((await s.ask()).rows.length, 2, 'and there once it is'); }
});
