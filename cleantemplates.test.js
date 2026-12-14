// cleantemplates.js: each cleaning template is a task over 15 to 20 to-dos, every hashtag one the ledger takes and none
// shared with another template, and write() puts the items first and the task last, once, as Shervin.
'use strict';
const assert = require('assert');
const make = require('./cleantemplates');
const { TEMPLATES, itemPosts, taskText } = make;
const cleaning = require('./cleaning');
let n = 0;
const t = (name, fn) => { fn(); n++; };

t('every template has between 15 and 20 items, and every hashtag is one the ledger takes, used once across all templates', () => {
  const all = [...cleaning.posts().map(p => p.hashtag), cleaning.TASK];
  for (const tp of TEMPLATES) {
    assert.ok(tp.items.length >= 15 && tp.items.length <= 20, tp.task + ': ' + tp.items.length + ' items');
    for (const tag of [tp.task, ...tp.items.map(i => i[0])]) { assert.ok(/^[A-Za-z0-9]{1,55}$/.test(tag) && /[A-Za-z]/.test(tag), tag); all.push(tag); }
    for (const [, title, how] of tp.items) assert.ok(title && how && !/[@#]/.test(title + how), title);
    assert.ok(!/[@#]/.test(tp.title + tp.about));
  }
  assert.strictEqual(new Set(all.map(x => x.toLowerCase())).size, all.length);
});
t('an item is a to-do done again from every start; the template names its items in order, then its terms, workspace and person', () => {
  const tp = TEMPLATES[0];
  for (const p of itemPosts(tp)) assert.ok(p.text.endsWith('\n\n@todo\n@ViewPerStart'), p.hashtag);
  const lines = taskText(tp).split('\n');
  assert.strictEqual(lines[0], '0B/1B in Downtown');
  assert.deepStrictEqual(lines.filter(l => l.startsWith('#')), tp.items.map(i => '#' + i[0]));
  assert.deepStrictEqual(lines.slice(-3), ['@FixedPayoutCAD 90', '@EstimatedMinutes 150', '@CleanVancouver']);
  assert.ok(!lines.some(l => l.startsWith('_@')), 'its writer is its admin already: never named with _@');
});
t('the studio template covers what that unit has: the pull-out bed, the one bathroom, the kitchen and the locked storage', () => {
  const words = TEMPLATES[0].items.map(i => i[1] + ' ' + i[2]).join(' ').toLowerCase();
  for (const w of ['pull-out bed', 'toilet', 'shower', 'kitchen', 'storage area', 'lock']) assert.ok(words.includes(w), w);
});

const waits = [(async () => {
  // unselfAdmin: the writer's own _@ line taken off, as the writer; another person's _@ kept; a post without one left alone
  {
    const bodies = { 5: 'Studio Apartment Cleaning\nWords\n\n#StudioCleanArrival\n\n@CleanVancouver\n_@Shervin', 6: '0B/1B in Downtown\nWords\n\n@CleanVancouver\n_@Maria', 7: 'X\n\n@CleanVancouver' };
    const edits = [];
    const q = async sql => { if (/FROM mench\.posts p JOIN mench\.users u/.test(sql)) return [5, 6, 7].map(id => ({ id, hashtag: 'T' + id, body: bodies[id], creator: 1, handle: 'Shervin' })); throw new Error(sql); };
    const pub = { named: b => b, lookup: async () => ({}), publish: async (pool, q2, o) => { edits.push(o); return {}; } };
    const done = await make({ pool: {}, q, pub, tasks: {}, born: {} }).unselfAdmin({ id: 2738 }, ['T5', 'T6', 'T7']);
    assert.deepStrictEqual(done, ['T5']);
    assert.deepStrictEqual([edits[0].edit, edits[0].me.id, edits[0].text], [5, 1, 'Studio Apartment Cleaning\nWords\n\n#StudioCleanArrival\n\n@CleanVancouver']);
    n++;
  }
  const ledger = ({ ever = [], held = [] } = {}) => {
    const handles = { 1: 'Shervin', 10: 'todo', 11: 'ViewPerStart', 12: 'EstimatedMinutes', 13: 'FixedPayoutCAD', 14: 'CleanVancouver' };
    const published = [], created = [];
    const q = async (sql, args) => {
      if (/FROM mench\.chains c/.test(sql)) return ever.map(tag => ({ tag }));
      if (/= 'shervin'/.test(sql)) return [{ id: 1, handle: 'Shervin' }];
      if (/GROUP BY 1/.test(sql)) return [];
      if (/SELECT id, handle FROM mench\.users WHERE id = ANY/.test(sql)) return args[0].filter(id => handles[id]).map(id => ({ id, handle: handles[id] }));
      if (/SELECT lower\(hashtag\) AS tag, creator/.test(sql)) return held;
      throw new Error('not asked for here: ' + sql.slice(0, 80));
    };
    const born = { BORN: () => 'x', idsOf: async () => ({ shervin: 1, todo: 10, viewperstart: 11, estimatedminutes: 12, fixedpayoutcad: 13, cleanvancouver: 14 }) };
    const pub = { POST: 12273, publish: async (pool, q2, o) => { published.push(o); return { id: published.length }; } };
    const tasks = { create: async (site, me, body) => { created.push({ me, body }); return { hashtag: body.hashtag }; } };
    return { w: make({ pool: {}, q, pub, tasks, born }), published, created };
  };
  let l = ledger(); const done = await l.w.write({ id: 2738 });
  assert.deepStrictEqual(done, [{ task: 'Clean0B1BDowntown', title: '0B/1B in Downtown', items: 20 }]);
  assert.deepStrictEqual(l.published.map(p => p.hashtag), TEMPLATES[0].items.map(i => i[0]), 'the items, in order, before the task');
  assert.ok(l.published.every(p => p.me.id === 1 && p.language === 'en'));
  assert.deepStrictEqual([l.created.length, l.created[0].body.private, l.created[0].body.workspace, l.created[0].body.hashtag, l.created[0].body.importing], [1, true, 'CleanVancouver', 'Clean0B1BDowntown', true]);
  n++;
  l = ledger({ ever: ['clean0b1bdowntown'] }); assert.deepStrictEqual(await l.w.write({ id: 2738 }), []); assert.strictEqual(l.published.length + l.created.length, 0, 'once only'); n++;
  l = ledger({ held: [{ tag: 'downtown0b1bfridge', creator: 9 }] }); assert.deepStrictEqual(await l.w.write({ id: 2738 }), []); assert.strictEqual(l.created.length, 0, 'never over someone else\'s post'); n++;
  l = ledger({ held: [{ tag: 'downtown0b1barrive', creator: 1 }] }); assert.strictEqual((await l.w.write({ id: 2738 }))[0].items, 19, 'a start that stopped half way goes on'); n++;
})().catch(e => { console.error(e); process.exitCode = 1; })];
Promise.all(waits).then(() => console.log('cleantemplates: ' + n + ' tests passed'));
