// The views a member made for themselves in Messages (apps/3541686.views.js). Run: node apps/3541686.views.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), { fits, writes } = require('../tools/standin'), views = require('./3541686.views'), { written, read, asks, MAY } = views;
class Say extends Error {}
// a stand-in Mench: links that are written, replaced and taken back, and never changed
function world(field = 1) {
  const links = []; let id = 100;
  const run = async (sql, args) => {
    if (/^BEGIN|^COMMIT|^ROLLBACK|advisory/.test(sql)) return { rows: [] };
    const wrote = writes(sql, args, c => { if (c.replaces) links.find(l => l.id === c.replaces).gone = true; if (c.entity_in) links.push({ creator: c.by, id: ++id, ...c }); return id; }); if (wrote) return { rows: wrote };
    return { rows: links.filter(l => !l.gone && fits(sql, args)(l)).map(l => ({ ...l })).sort((a, b) => a.num - b.num) };
  };
  return { ...views({ q: async (sql, args) => (await run(sql, args)).rows, pool: { connect: async () => ({ query: run, release() {} }) }, idsOf: async () => (field ? { messagesviews: field } : {}), Say }), live: () => links.filter(l => !l.gone), links };
}
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const SITE = { id: 9 }, ME = { id: 5 }, OTHER = { id: 6 }, HAS = { space: [[71, 'Canada']], source: [[72, 'Guesty']], listing: [[73, 'S01']], kind: [[74, 'GuestReviews']], assignee: [[75, 'Bo']] };
(async () => {
  await test('a view is its name, and below it every choice by the entity it is: what it says is what was chosen', () => {
    for (const w of [{ state: 'pending' }, { state: 'done', space: 'Canada', source: 'Guesty', listing: 'S01', kind: 'GuestReviews', assignee: 'Bo', mark: 'unread', date: '30', group: 'listing' }, { state: 'snoozed', source: '~people', date: 'yesterday' }, { state: 'all', listing: 'none', date: 'between', from: '2026-12-01', to: '' }])
      assert.deepStrictEqual(read(written('Canada, unread', w, HAS), HAS), { name: 'Canada, unread', w, gone: false });
    const value = written('Mine', { state: 'pending', space: '@canada', assignee: 'bo' }, HAS); assert.ok(/ @71\n.* @75$/.test(value), value); assert.ok(!/canada|bo/i.test(value.replace('Mine', '')), 'a handle was kept, which can change');
    assert.deepStrictEqual(read(value, { ...HAS, space: [[71, 'NorthAmerica']] }).w.space, 'NorthAmerica', 'a rename changes nothing');
  });
  await test('what is not there is refused as it is made, and shows nothing once it is gone', () => {
    assert.deepStrictEqual([written('x', { space: 'NoSuch' }, HAS), written('x', { source: '~requests' }, HAS), written('x', { state: 'later' }, HAS)], [{ lost: 'space' }, { lost: 'source' }, { lost: 'state' }], 'the requests are no kind of conversation, and stand in no view');
    const value = written('x', { space: 'Canada', listing: 'S01' }, HAS); assert.deepStrictEqual(read(value, { ...HAS, space: [] }), { name: 'x', w: { space: '-', listing: 'S01' }, gone: true });
    assert.deepStrictEqual(read(value, { ...HAS, listing: null }), { name: 'x', w: { space: 'Canada', listing: '-' }, gone: false }, 'what is still being read is not gone');
    assert.deepStrictEqual([asks([{ value }], 'listing'), asks([{ value }], 'assignee'), asks([], 'space')], [true, false, false]);
  });
  await test('a member\'s views are numbered as they are made, keep their numbers, and are theirs alone', async () => {
    const w = world(); assert.deepStrictEqual([await w.keep(SITE, ME, 0, 'One'), await w.keep(SITE, ME, 0, 'Two'), await w.keep(SITE, OTHER, 0, 'Theirs')], [{ ok: true, view: 1 }, { ok: true, view: 2 }, { ok: true, view: 1 }]);
    assert.deepStrictEqual([await w.of(ME), await w.of(OTHER), await w.of(null)], [[{ no: 1, value: 'One' }, { no: 2, value: 'Two' }], [{ no: 1, value: 'Theirs' }], []]);
    await w.keep(SITE, ME, 1, 'One, again'); const n = w.links.length; await w.keep(SITE, ME, 1, 'One, again'); assert.strictEqual(w.links.length, n, 'the same again writes nothing'); assert.deepStrictEqual(await w.of(ME), [{ no: 1, value: 'One, again' }, { no: 2, value: 'Two' }]);
    await w.keep(SITE, ME, 1, null); assert.deepStrictEqual(await w.of(ME), [{ no: 2, value: 'Two' }]); assert.deepStrictEqual(await w.keep(SITE, ME, 0, 'Three'), { ok: true, view: 3 }, 'no number is given twice while a later one stands');
    for (const no of [1, 9]) for (const value of ['x', null]) await assert.rejects(w.keep(SITE, ME, no, value), Say); assert.strictEqual(w.live().length, 3);
  });
  await test('there can be so many of them and no more, and none before Mench holds what they stand under', async () => {
    const w = world(); for (let i = 0; i < MAY.views; i++) await w.keep(SITE, ME, 0, 'View ' + i); await assert.rejects(w.keep(SITE, ME, 0, 'One more'), Say); await w.keep(SITE, ME, 3, 'Changed'); assert.strictEqual(w.live().length, MAY.views);
    const none = world(0); await assert.rejects(none.keep(SITE, ME, 0, 'x'), Say); assert.deepStrictEqual(await none.of(ME), []);
  });
  console.log(process.exitCode ? 'views of Messages: some tests failed' : 'views of Messages: ' + passed + ' tests passed');
})();
