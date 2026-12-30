// The page of an intent (apps/5736771.js): where an address leads that no intent has any more. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./5736771');

// `had`: who had each name before ('@name' an entity, '#name' an intent) and what it is called now; `apps`: the entities that are apps
const page = ({ had = {}, apps = [] }) => make({ q: async (sql, args) => (/FROM mench\.entities/.test(sql) && apps.includes(args[0]) ? [{ handle: args[0] }] : []), formerly: async (sign, name) => had[sign + name.toLowerCase()] || null,
  LIMITS: [], OPEN: '$L', GRANTED: () => 'false', CARD: 'p.id', TITLE: '', T: {}, APPS_HOME: 1 }).intent({ id: 9 }, 'reports', null);

(async () => {
  assert.deepStrictEqual(await page({ had: { '@reports': 'Operations', '#reports': 'ReportsPost' }, apps: ['Operations'] }), { movedApp: 'Operations' }, 'the old address of an app leads to the app, also where an intent once had that name');
  assert.deepStrictEqual(await page({ had: { '@reports': 'SomePerson', '#reports': 'ReportsPost' } }), { moved: 'ReportsPost' }, 'else a hashtag an intent had before leads to that intent');
  assert.strictEqual(await page({ had: { '@reports': 'SomePerson' } }), null); assert.strictEqual(await page({}), null);
  console.log('intent page: 4 checks passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
