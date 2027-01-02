// What an open page waits for (apps/4341.live.js): when its question is answered, with what, and how seldom it is looked at meanwhile. Run: node --test apps/4341.live.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), live = require('./4341.live');

/* a server on which things happen while a question waits: `then`, by the second they happen at. Each is given the server: `v` the pulse, `says` what each address answers, `nums` what its numbers say, `n` when its member last did something */
function server({ then = {}, stopping = () => false, took = 0, v = '10', says = { '/api/tasks': 'a' }, nums = false } = {}) {
  const at = { clock: 0, v, says: { ...says }, nums, n: 1, l: 'words', reads: 0, rests: 0, due: { ...then } };
  const happens = () => { for (const s of Object.keys(at.due)) if (at.clock >= Number(s) * 1000) { const f = at.due[s]; delete at.due[s]; f(at); } };
  const page = live({ pulse: async () => at.v, now: () => at.clock, stopping, rest: async ms => { at.rests++; const end = at.clock + ms; while (at.clock < end) { at.clock = Math.min(end, at.clock + 100); happens(); await null; } } });
  at.writes = (more = {}) => { Object.assign(at, more); at.v = String(Number(at.v) + 1); page.moved(); };
  at.ask = (asked = {}, wait = 20, gone = () => false) => page.open({ v, n: 1, l: 'words', day: '', shows: [['/api/tasks', 'a']], nums: {}, ...asked }, { wait, gone, mark: () => at.n, named: async () => at.l, reads: async path => { at.reads++; at.clock += took; return at.says[path]; }, counts: async () => { at.counted = (at.counted || 0) + 1; return at.nums; } });
  return at;
}

test('what somebody else writes of what the page shows is said well within a second, and says which address answers otherwise', async () => {
  const s = server({ then: { 7: s => s.writes({ says: { '/api/tasks': 'b' } }) } }), got = await s.ask(); assert.deepStrictEqual(got, { v: '11', n: 1, l: 'words', anew: ['/api/tasks'], nums: false }); assert.ok(s.clock >= 7000 && s.clock < 9200, s.clock);
});
test('whoever waits is woken by a write of this server, and what one press writes one after another is one look', async () => {
  const s = server(); let free; const real = live({ pulse: async () => s.v, now: () => s.clock, rest: ms => (ms >= 2000 ? new Promise(() => {}) : new Promise(done => { s.clock += ms; free = ms; done(0); })) });
  const how = { wait: 20, mark: () => 1, named: async () => 'words', reads: async () => { s.reads++; return s.v === '12' ? 'b' : 'a'; }, counts: async () => false }, got = real.open({ v: '10', n: 1, l: 'words', day: '', shows: [['/api/tasks', 'a']], nums: {} }, how);
  await new Promise(r => setImmediate(r)); assert.deepStrictEqual([real.waits(), s.reads], [1, 1], 'it is looked at as the question comes'); s.v = '11'; real.moved(); s.v = '12'; real.moved(); assert.strictEqual((await got).v, '12'); assert.deepStrictEqual([s.reads, free, real.waits()], [2, 120, 0]);
});
test('an import that has nothing to do with the page has nothing said, and the pulse is given as it is then', async () => {
  const s = server({ then: Object.fromEntries(Array.from({ length: 19 }, (_, i) => [i + 1, s => s.writes()])) }), got = await s.ask(); assert.deepStrictEqual(got, { v: '29', n: 1, l: 'words', anew: [], nums: false }); assert.ok(s.clock >= 20000 && s.clock < 22500, s.clock);
});
test('where nothing is written what the page shows is looked at as it asks, and at the end, for what the clock alone changes', async () => {
  const s = server(); assert.deepStrictEqual((await s.ask()).anew, []); assert.strictEqual(s.reads, 2); const t = server({ then: { 3: t => { t.says['/api/tasks'] = 'woke'; } } }); assert.deepStrictEqual((await t.ask({}, 10)).anew, ['/api/tasks']); assert.ok(t.clock >= 10000, 'a snooze that ends is no interaction');
});
test('what is made anew behind an answer after something was written is found within seconds, though nothing more is written', async () => {
  const s = server({ then: { 2: s => s.writes(), 5: s => { s.says['/api/tasks'] = 'made anew'; } } }); assert.deepStrictEqual((await s.ask()).anew, ['/api/tasks']); assert.ok(s.clock < 7500, s.clock); const quiet = server({ then: { 2: s => s.writes() } }); await quiet.ask(); assert.ok(quiet.reads <= 6, quiet.reads);
});
test('a number of the menu, what things are called, and what the member did on another device are each answered at once', async () => {
  const a = server({ then: { 2: s => s.writes({ nums: true }) } }); assert.deepStrictEqual((await a.ask({ nums: { tasks: 4 } })).nums, true); assert.ok(a.clock < 4500);
  const b = server({ then: { 2: s => s.writes({ l: 'renamed' }) } }); assert.strictEqual((await b.ask()).l, 'renamed'); assert.ok(b.clock < 4500); const c = server({ then: { 2: s => s.writes({ n: 5 }) } }); assert.strictEqual((await c.ask()).n, 5); assert.ok(c.clock < 4500);
});
test('a page that does not say what it is made of is answered once anything was written, five seconds after it asked at the soonest, and its numbers at once', async () => {
  const s = server({ then: { 1: s => s.writes() } }), got = await s.ask({ shows: [] }); assert.deepStrictEqual(got, { v: '11', n: 1, l: 'words', anew: [], nums: false }); assert.ok(s.clock >= 5000 && s.clock < 5400, s.clock); assert.strictEqual(s.reads, 0);
  const had = server({ v: '9' }); had.v = '10'; await had.ask({ shows: [], v: '9' }); assert.ok(had.clock >= 5000 && had.clock < 5400, 'it was written before the question came, and is said all the same: ' + had.clock);
  const t = server({ then: { 8: s => s.writes() } }); assert.strictEqual((await t.ask({ shows: [] })).v, '11'); assert.ok(t.clock < 10300, t.clock); const quiet = server(); assert.strictEqual((await quiet.ask({ shows: [] })).v, '10'); assert.ok(quiet.clock >= 20000);
  const n = server({ then: { 1: s => s.writes({ nums: true }) } }); assert.strictEqual((await n.ask({ shows: [], nums: { tasks: 4 } })).nums, true); assert.ok(n.clock < 3200, n.clock);
});
test('a number that takes long to count keeps what the page shows from being looked at no more than the other way round', async () => {
  const s = server({ then: { 2: s => s.writes({ says: { '/api/tasks': 'b' } }) } }); let free; const slow = new Promise(r => { free = r; }), page = live({ pulse: async () => s.v, now: () => s.clock, rest: ms => new Promise(go => { setTimeout(() => { s.clock += ms; go(0); }, 1); }) });
  const got = page.open({ v: '10', n: 1, l: 'words', day: '', shows: [['/api/tasks', 'a']], nums: { tasks: 4 } }, { wait: 20, mark: () => 1, named: async () => 'words', reads: async () => s.says['/api/tasks'], counts: () => slow }); s.v = '11'; s.says['/api/tasks'] = 'b'; page.moved(); assert.deepStrictEqual((await got).anew, ['/api/tasks']); free(true);
});
test('what is written to all the time is read no more often than it rests', async () => {
  const s = server({ took: 500, then: Object.fromEntries(Array.from({ length: 200 }, (_, i) => [i / 10, s => s.writes()])) }); await s.ask(); assert.ok(s.reads <= 6, s.reads + ' readings of half a second in twenty');
});
test('the more pages wait, the longer each rests, so that all of them together are looked at for no more than a fourth of the time', async () => {
  const spent = async pages => { let clock = 0, looked = 0, v = 1; const all = live({ pulse: async () => String(v++), now: () => clock, rest: ms => new Promise(go => { ends.push([clock + ms, go]); }) }), ends = [];
    const open = Array.from({ length: pages }, () => all.open({ v: '0', n: 1, l: 'w', day: '', shows: [['/api/tasks', 'a']], nums: {} }, { wait: 20, mark: () => 1, named: async () => 'w', reads: async () => { clock += 50; looked += 50; return 'a'; }, counts: async () => false }));
    let over = false; Promise.all(open).then(() => { over = true; }); while (!over) { await new Promise(r => setImmediate(r)); ends.sort((a, b) => a[0] - b[0]); const next = ends.shift(); if (next) { clock = Math.max(clock, next[0]); next[1](0); } } return looked / clock; };
  assert.ok(await spent(1) < 0.13); assert.ok(await spent(20) < 0.3);
});
test('no question waits longer than it asked for, twenty-five seconds at the most, nor for a page that is gone or a server that is asked to go', async () => {
  const s = server(); await s.ask({}, 4); assert.ok(s.clock >= 4000 && s.clock < 6500, s.clock); const t = server(); await t.ask({}, 900); assert.ok(t.clock >= 25000 && t.clock < 27500, t.clock); const u = server(); await u.ask({}, 'x'); assert.strictEqual(u.clock, 0);
  const g = server(); await g.ask({}, 20, () => true); assert.strictEqual(g.clock, 0); const e = server({ stopping: () => true }); await e.ask(); assert.strictEqual(e.clock, 0);
});
test('what a page says it shows is read from its header: addresses of the API alone, a few of them, and numbers', () => {
  const says = x => live.asked(encodeURIComponent(JSON.stringify(x))); assert.deepStrictEqual(says({ v: 12, n: 5, l: 'm', day: '2027-01-01', shows: [['/api/tasks', 'W/"x"'], ['https://elsewhere.com/api/x', 'y'], ['/login', ''], 'x'], nums: { tasks: 4, '/@Ana': 2, 'a b': 1, messages: 'x' } }),
    { v: '12', n: 5, l: 'm', day: '2027-01-01', shows: [['/api/tasks', 'W/"x"']], nums: { tasks: 4, '/@Ana': 2 } });
  assert.strictEqual(says({ shows: Array.from({ length: 30 }, (_, i) => ['/api/x' + i, '']) }).shows.length, 6); for (const no of ['', '%', '{}', 'null', '[]', encodeURIComponent('{"shows":1}')]) assert.strictEqual(live.asked(no), null); assert.strictEqual(says({ shows: [], day: 'today' }).day, '');
});
