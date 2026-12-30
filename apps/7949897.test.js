// What is late, what ends soon and what asks to be looked at, by rules (apps/7949897.js). What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), warns = require('./7949897'), { MENUS } = require('./7748583'), said = require('./7949897.test.json');

const task = warns.of('tasks'), channel = warns.of('ListingChannels'), loop = warns.of('BackgroundJobs');
assert.deepStrictEqual([warns.past('2026-12-25 11:00', '2026-12-27'), warns.past('2026-12-27', '2026-12-27'), warns.past('', '2026-12-27'), warns.past('soon', '2026-12-27')], [2, 0, null, null]);
assert.deepStrictEqual([task.says({ past: 0 }), task.says({ past: 1 }), task.says({ past: null }), task.first('late', 'past'), warns.lateBefore('2026-12-27')], [[], ['late'], [], 1, '2026-12-27']);
assert.deepStrictEqual([channel.says({ idle: 31 }), channel.says({ idle: 91 }).sort(), channel.says({ idle: Infinity }).sort(), channel.says({ idle: null }), channel.says({ rating: 74.9 }), channel.says({ rating: 75 })], [['fewer'], ['fewer', 'quiet'], ['fewer', 'quiet'], [], ['reset'], []]);
assert.deepStrictEqual([channel.from('quiet'), channel.from('fewer'), channel.from('reset'), channel.from('late')], [90, 30, 75, 0]);
assert.deepStrictEqual([loop.says({ turns: 2 }), loop.says({ turns: 2.1 }), loop.says({ minutes: 31, running: 1 }), loop.says({ minutes: 31, running: 3 })], [[], ['late'], [], ['stuck']]);
assert.deepStrictEqual(warns.of('NothingOfOurs').says({ past: 9 }), []); assert.strictEqual(warns.of('NothingOfOurs').first('late', 'past'), null);

(async () => {
  // as Mench says them: one rule changed, one that says something nobody knows, and one by somebody whose rules do not hold
  const ids = {}; [warns.KIND, ...warns.ABOUT, ...Object.values(MENUS.AttentionMeasures), ...Object.values(MENUS.AttentionSays)].filter(h => h !== 'server').forEach((h, i) => { ids[h] = 100 + i; });
  const lines = [[1, 'tasks', null], [1, 'DaysPastDue', '>= 3'], [1, 'IsLate', null], [2, 'Licenses', null], [2, 'DaysUntilALicenseExpires', 'soon'], [2, 'EndsSoon', null]];
  const q = async (sql, args) => (/AS born/.test(sql) || /lower\(/.test(sql) && args.some(a => Array.isArray(a) && a.some(x => String(x).toLowerCase() === 'attentionrules')) ? Object.entries(ids).map(([h, id]) => ({ id, born: h.toLowerCase() }))
    : /p\.body/.test(sql) ? (assert.ok(args.some(a => Array.isArray(a) && a.includes(7) && a.includes(2738))), [1, 2].map(id => ({ id, hashtag: 'R' + id, body: 'A rule\n\nWhy.\n@' + ids.tasks })))
      : lines.map(([p, h, value]) => ({ intent_in: p, entity_in: ids[h], value })));
  let told = 0; await warns.start({ q, by: () => [2738, 7], changed: () => { told++; } }); await warns.look(); assert.strictEqual(told, 1, 'told once, when what they say is another');
  assert.deepStrictEqual([task.first('late', 'past'), warns.lateBefore('2026-12-27'), task.says({ past: 2 }), task.says({ past: 3 })], [3, '2026-12-25', [], ['late']]);
  assert.deepStrictEqual([warns.of('Licenses').says({ left: 5 }), warns.of('Licenses').from('renew'), channel.says({ idle: 400 })], [[], 0, []], 'a rule with a line that means nothing holds nowhere, and one that is gone says nothing');
  for (const r of said) { assert.ok(r.of.every(x => warns.ABOUT.includes(x)), r.h); assert.ok(r.when.every(c => MENUS.AttentionMeasures[c.key]) && r.does.every(d => MENUS.AttentionSays[d.key]), r.h); }
  console.log('what is late or asks to be looked at: passed');
})().catch(e => { console.error('FAILED: ' + e.message); process.exitCode = 1; });
