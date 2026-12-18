// born.js: a user found by the handle it was born with, and a merged user's births followed to the one it became.
// No database: the chains are stood in for. Run: node born.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const born = require('./born');
let passed = 0, chain = Promise.resolve();
// one after another: what born.js keeps is shared, as it is in the server
const t = (name, fn) => { chain = chain.then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; }); };

// users 10 (born Skill, an app) and 20 (born Skills, a field); 30 is MergedInto. `merged`: 10 was merged into 20
function ledger(merged) {
  const users = new Map([[20, 'skills'], [30, 'mergedinto'], [40, 'loops'], ...(merged ? [] : [[10, 'skill']])]);
  return async (sql, args) => {
    if (/SELECT min\(u\.id\) AS id/.test(sql)) {      // the births of live users, as BORN says them
      const out = new Map();
      for (const [id, b] of users) { const as = born.heirs.get(id) || b; if (args[0].includes(as) && !out.has(as)) out.set(as, id); }
      return [...out].map(([b, id]) => ({ id, born: b }));
    }
    if (/AS line, min\(c\.id\) AS id FROM mench\.chains c/.test(sql)) return args[0].filter(l => l === '@skill' || l === '@skills').map(l => ({ line: l, id: l === '@skill' ? 10 : 20 }));
    if (/SELECT 1 FROM mench\.users WHERE id = \$1/.test(sql)) return users.has(args[0]) ? [{ 1: 1 }] : [];
    if (/SELECT m\.user_out AS into FROM mench\.chains m/.test(sql)) return merged && args[0] === 10 ? [{ into: 20 }] : [];
    if (/SELECT m\.user_in AS gone/.test(sql)) return merged ? [{ gone: 10, born: 'skill' }] : [];
    if (/AS born FROM mench\.users u WHERE u\.id = \$1/.test(sql)) return users.has(args[0]) ? [{ born: users.get(args[0]) }] : [];
    throw new Error('a query the stand-in does not know: ' + sql.slice(0, 80));
  };
}

t('a user is found by the handle it was born with', async () => {
  born.forget(); born.heirs.clear();
  assert.deepStrictEqual(await born.idsOf(ledger(false), ['Skill', '@Skills', 'Nobody']), { skill: 10, skills: 20 });
});
t('a merged user\'s handle leads to the user it was merged into, and that user answers to the app\'s birth', async () => {
  born.forget(); born.heirs.clear();
  const q = ledger(true);
  const heirs = await born.settle(q, { keys: ['skill', 'loops'], apps: ['skill', 'loops'] });
  assert.deepStrictEqual([...heirs], [[20, 'skill']], 'the field took in the app: it is the app now');
  assert.deepStrictEqual(await born.idsOf(q, ['Skill', 'Skills']), { skill: 20, skills: 20 });
  assert.ok(born.BORN('u').includes("CASE u.id WHEN 20 THEN 'skill' ELSE"), 'every query that asks a user\'s birth hears the app\'s');
  born.heirs.clear(); born.forget();
  assert.ok(!born.BORN('u').includes('CASE'), 'with no merge to follow, the birth is the user\'s own');
});
t('an app merged into another app stays the app it was merged into', async () => {
  born.forget(); born.heirs.clear();
  const heirs = await born.settle(ledger(true), { keys: ['skill'], apps: ['skill', 'skills'] });
  assert.strictEqual(heirs.size, 0);
});

chain.then(() => console.log('born: ' + passed + ' tests passed'));
