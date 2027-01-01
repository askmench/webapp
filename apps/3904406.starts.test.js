// What starts a loop besides its times (apps/3904406.starts.js): what changed is looked at once, by the loops that do something for it, and is never lost.
'use strict';
const assert = require('assert'), test = require('node:test');
const make = require('./3904406.starts');

const LOOPS = [{ intent: 11, hashtag: 'Cleanings', refs: [70, 5] }, { intent: 12, hashtag: 'News', refs: [80] }, { intent: 13, hashtag: 'Paused', refs: [70] }];
function world(over = {}) {
  const w = { tip: 100, interactions: [], runs: [], asked: 0, taken: new Set(), paused: [13], trouble: [], ...over };
  const s = make({ log: () => {}, error: l => w.trouble.push(l), claims: { take: async k => !w.taken.has(k) && !!w.taken.add(k), free: async k => { w.taken.delete(k); } }, eventsOf: async () => w.events || [{ id: 60, born: 'x', works: [{ id: 70, born: 'cleanings' }] }], tip: async () => w.tip,
    changed: async (e, from, to) => { w.looked = [from, to]; if (w.broken) throw new Error('the database went away'); return [...new Set(w.interactions.filter(c => c[0] > from && c[0] <= to).map(c => c[1]))]; },
    loopsOf: async () => { w.asked++; return LOOPS; }, refsOf: async i => LOOPS.find(l => l.intent === i).refs, pausedOf: async () => new Map(w.paused.map(i => [i, {}])), sinceOf: async () => 40,
    run: async (l, e, works, ids) => { if (w.again) throw Object.assign(new Error('still being read'), { again: true }); if (w.fails) throw new Error('no'); w.runs.push([l.hashtag, works.map(x => x.born), ids]); return w.quiet ? '' : '1 created'; } });
  const turn = async (tip = w.tip) => { w.tip = tip; const said = await s.look(); await s.idle(); return said; };
  return { w, s, turn };
}
const write = (w, id, of) => { w.interactions.push([id, of]); w.tip = Math.max(w.tip, id); };

test('a server that starts takes up what changed since each loop last ran', async () => {
  const { w, turn } = world(); w.interactions = [[30, 1], [50, 2], [90, 3]];
  await turn(); assert.deepStrictEqual(w.runs, [], 'the first look only marks how far Mench has come'); await turn();
  assert.deepStrictEqual(w.runs, [['Cleanings', ['cleanings'], [2, 3]]], 'the loop that does something for it, and neither the one that does not nor the one that is paused');
});
test('nothing of the kind changed: one question, and no loop is looked for', async () => {
  const { w, turn } = world(); await turn(); await turn(); assert.strictEqual(w.asked, 1);
  await turn(110); await turn(120); assert.strictEqual(w.asked, 1); assert.deepStrictEqual(w.looked, [100, 110]); assert.deepStrictEqual(w.runs, []);
});
test('what came since the look before waits for the next, so that a booking told of in several calls is taken whole and once', async () => {
  const { w, turn } = world(); await turn(); await turn(); write(w, 101, 7); await turn(); assert.deepStrictEqual(w.runs, []);
  write(w, 102, 7); await turn(); assert.deepStrictEqual(w.runs.map(r => r[2]), [[7]]); await turn(); await turn(); assert.strictEqual(w.runs.length, 2, 'the second call is looked at by itself, and finds it done');
});
test('a loop that is running is looked at again after, from where it was; so is one whose bookings are still being read', async () => {
  const { w, turn, s } = world(); await turn(); await turn(); w.taken.add('mench-loop-11'); write(w, 101, 7); await turn(); await turn(); assert.deepStrictEqual(w.runs, []);
  w.taken.clear(); write(w, 130, 8); await turn(); await turn(); assert.deepStrictEqual(w.runs.map(r => r[2])[0].includes(7), true, 'what it could not be asked for then'); assert.ok(w.runs.flatMap(r => r[2]).includes(8));
  const n = w.runs.length; w.again = true; write(w, 140, 9); await turn(); await turn(); assert.strictEqual(w.runs.length, n); w.again = false; await turn(150); assert.deepStrictEqual(w.runs[n][2], [9]); assert.strictEqual(w.taken.size, 0); assert.strictEqual(s.busy(), false);
});
test('a loop that fails is said once and left to its times; a look that fails is made again', async () => {
  const { w, turn } = world(); await turn(); await turn(); w.fails = true; write(w, 101, 7); await turn(); await turn(); await turn(110); assert.strictEqual(w.trouble.length, 1); assert.match(w.trouble[0], /#Cleanings was not run for what changed/);
  w.fails = false; w.broken = true; write(w, 111, 8); await turn(); await turn(); assert.match(w.trouble[1], /not looked at/); w.broken = false; await turn(112); assert.deepStrictEqual(w.runs.map(r => r[2]), [[8]]);
});
test('an import brings many at once: the work is done whole. And what was done is said by the look after', async () => {
  const { w, turn } = world(); await turn(); await turn(); for (let i = 0; i <= make.MOST; i++) w.interactions.push([101, 1000 + i]); await turn(101); await turn(); assert.strictEqual(w.runs[0][2], null); assert.match(await turn(), /ran #Cleanings for 301 changed: 1 created/);
});
test('what is about every one of them, as the days off of somebody are, has the work done for all there is', async () => {
  const { w, turn } = world({ events: [{ id: 60, born: 'x', whole: true, works: [{ id: 70, born: 'cleanings' }] }] }); await turn(); await turn(); write(w, 101, 7); await turn(101); await turn(); assert.deepStrictEqual(w.runs, [['Cleanings', ['cleanings'], null]]); await turn(); assert.strictEqual(w.runs.length, 1, 'and once');
});
test('with nothing under it, nothing is started', async () => { const { w, turn } = world({ events: [] }); w.interactions = [[50, 2]]; await turn(); await turn(); assert.strictEqual(w.asked, 0); assert.deepStrictEqual(w.runs, []); });
