// What fails is a task (apps/3904955.tasks.js). What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('assert'), { fits } = require('../tools/standin'), { MENTION } = require('../ids');
const HOUR = 3600000, ME = { id: 1, handle: 'MENCH' }, APP = { id: 7, handle: 'TestCases' };

// a world with the lines that reference @TestCases, and Tasks as a list of what was asked of it
const world = () => {
  const w = { t: 1e12, lines: [], did: [], state: new Map() };
  const q = async (sql, args) => { const yes = fits(sql, args); return w.lines.filter(yes).map(l => ({ value: l.value, id: l.intent_in, hashtag: 'T' + l.intent_in })); };
  const set = (id, state) => w.state.set(id, { state, by: 1, at: new Date(w.t).toISOString() });
  w.set = set;
  const tasks = { states: async ids => new Map(ids.map(id => [id, w.state.get(id) || { state: 'Pending', by: 0, at: 0 }])),
    create: async (site, me, body) => { const id = 100 + w.lines.length, line = /^@TestCases (\S+)$/m.exec(body.text); w.did.push(['create', body.text]); assert.ok(body.private); w.lines.push({ id, type: MENTION, creator: me.id, intent_in: id, entity_in: APP.id, entity_out: null, intent_out: null, value: line[1] }); return { hashtag: 'T' + id }; },
    settle: async (by, { task, state, text }) => { assert.ok(by.id === ME.id && by.site === 1 && text); w.did.push([task, state]); set(Number(task.slice(1)), state); } };
  w.f = require('./3904955.tasks')({ q, app: async () => APP, who: async () => ['Ana', 'Ben'], tasks, now: () => w.t });
  w.look = async (bad, sure = bad) => { w.did = []; await w.f.after({ id: 1 }, ME, bad.map(h => ({ handle: h })), sure.map(h => ({ handle: h, name: 'Name of ' + h, says: 'It says @this and #that', since: w.since || w.t - 300000 }))); return w.did; };
  return w;
};
test('a case that fails for sure is one task, given to whoever may run them, with what it found as words', async () => {
  const w = world();
  assert.deepStrictEqual(await w.look(['TestA'], []), [], 'not for sure yet');
  const [[what, text], ...rest] = await w.look(['TestA']); assert.strictEqual(what, 'create'); assert.deepStrictEqual(rest, []);
  const lines = text.split('\n'); assert.ok(lines[0].endsWith('Name of TestA')); assert.deepStrictEqual(lines.slice(-5), ['@TestCases TestA', '+@Ana', ';@Ana', '+@Ben', ';@Ben']); assert.ok(!/@this|#that/.test(text), 'nothing it found is a reference');
  assert.deepStrictEqual(await w.look(['TestA']), [], 'and it is made once');
});
test('it is finished by itself once the case has not failed for as long as all has to be well, and set going when it fails anew', async () => {
  const w = world(); await w.look(['TestA']);
  assert.deepStrictEqual(await w.look([]), []); w.t += HOUR / 2; assert.deepStrictEqual(await w.look(['TestA'], []), []); w.t += HOUR / 2; assert.deepStrictEqual(await w.look([]), [], 'it failed meanwhile: the hour begins again');
  w.t += HOUR; assert.deepStrictEqual(await w.look([]), [['T100', 'Finished']]);
  assert.deepStrictEqual(await w.look([]), []);
  w.t += HOUR; assert.deepStrictEqual(await w.look(['TestA']), [['T100', 'Pending']], 'the same task, and no second one');
});
test('one that somebody finished while its case still fails stays finished until it fails anew, and one they cancelled is left alone', async () => {
  const w = world(); w.since = w.t - 300000; await w.look(['TestA', 'TestB']); w.t += 60000; w.set(100, 'Finished'); w.set(101, 'Cancelled');
  assert.deepStrictEqual(await w.look(['TestA', 'TestB']), []);
  w.t += HOUR; w.since = w.t - 300000; assert.deepStrictEqual(await w.look(['TestA', 'TestB']), [['T100', 'Pending']]);
});
test('where a loop repairs what goes wrong, a case is no task before it gave it up, and the one that is there stays as it is', async () => {
  const w = world(), q = { up: false }; const make = require('./3904955.tasks'); let asked = []; w.f = make({ q: async () => [], app: async () => APP, who: async () => ['Ana'], tasks: { states: async () => new Map(), create: async (site, me, body) => { w.did.push(body.text.split('\n')[0]); return { hashtag: 'T1' }; } }, now: () => w.t, gaveUp: async h => { asked.push(h); return q.up; } });
  assert.deepStrictEqual(await w.look(['TestA']), []); assert.deepStrictEqual(asked, ['TestA']); q.up = true; assert.strictEqual((await w.look(['TestA'])).length, 1);
  q.up = false; asked = []; assert.strictEqual((await w.look(Array.from({ length: 11 }, (_, i) => 'Test' + 'ABCDEFGHIJK'[i]))).length, 1, 'many at once are somebody\'s to look at, and at once'); assert.deepStrictEqual(asked, []);
});
test('many at once are one trouble, and one task', async () => {
  const w = world(), many = Array.from({ length: 11 }, (_, i) => 'Test' + 'ABCDEFGHIJK'[i]), did = await w.look(many);
  assert.strictEqual(did.length, 1); assert.ok(did[0][1].includes('Name of TestK') && did[0][1].includes('@TestCases TestCases')); assert.deepStrictEqual(await w.look(many), []);
  w.t += HOUR; await w.look([]); w.t += HOUR; assert.deepStrictEqual(await w.look([]), [['T100', 'Finished']]);
});
