// born.js: an entity found by the handle it was born with, and a merged entity's births followed to the one it became.
// No database: the interactions are stood in for. Run: node born.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const born = require('./born'), ID = require('./ids');
let passed = 0, line = Promise.resolve();
// one after another: what born.js keeps is shared, as it is in the server
const t = (name, fn) => { line = line.then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; }); };

// entities 10 (born Skill, an app) and 20 (born Skills, a field); 30 is MergedInto. `merged`: 10 was merged into 20
// `called`: this Mench has an entity the code calls by another name than it was born with, and it is live, or was merged into 40
function world(merged, called = '') {
  const entities = new Map([[20, 'skills'], [30, 'mergedinto'], [40, 'loops'], ...(merged ? [] : [[10, 'skill']]), ...(called === 'live' ? [[ID.CALLED.InteractionApp, 'anolderword']] : [])]);
  return async (sql, args) => {
    if (/SELECT min\(u\.id\) AS id/.test(sql)) {      // the births of live entities, as BORN says them
      const out = new Map();
      for (const [id, b] of entities) { const as = born.heirs.get(id) || b; if (args[0].includes(as) && !out.has(as)) out.set(as, id); }
      return [...out].map(([b, id]) => ({ id, born: b }));
    }
    if (/AS born, c\.id, u\.id IS NOT NULL AS live/.test(sql)) return [[10, 'skill'], [20, 'skills'], [30, 'mergedinto'], [40, 'loops']].filter(([, b]) => args[0].includes('@' + b)).map(([id, b]) => ({ id, born: b, live: entities.has(id) }));      // every interaction an entity was born in
    if (/SELECT 1 FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) return entities.has(args[0]) ? [{ 1: 1 }] : [];
    if (/SELECT c\.entity_out AS into FROM mench\.interactions c/.test(sql)) return merged && args[0] === 10 ? [{ into: 20 }] : called === 'gone' && args[0] === ID.CALLED.InteractionApp ? [{ into: 40 }] : [];
    if (/^SELECT id FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return args[0].filter(id => entities.has(id)).map(id => ({ id }));
    if (/^SELECT c\.id, EXISTS/.test(sql)) return called ? [{ id: ID.CALLED.InteractionApp, live: called === 'live' }] : [];
    if (/^WITH b AS MATERIALIZED/.test(sql)) return merged && args[0].includes('@skill') ? [{ gone: 10, born: 'skill' }] : [];
    if (/AS born FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) return entities.has(args[0]) ? [{ born: entities.get(args[0]) }] : [];
    throw new Error('a query the stand-in does not know: ' + sql.slice(0, 80));
  };
}

t('one Mench holds no entity by is looked for again as soon as the pulse says that an entity of that name was written', async () => {
  born.forget(); born.heirs.clear(); born.keep.lacks = true; let asked = 0, there = false; const q = async (sql, a) => { asked++; return there && /AS born, c\.id/.test(sql) && a[0].includes('@websitelogo') ? [{ id: 50, born: 'websitelogo', live: true }] : []; };
  assert.ok(!(await born.idOf(q, 'WebsiteLogo'))); const once = asked; there = true;
  assert.ok(!(await born.idOf(q, 'WebsiteLogo'))); assert.strictEqual(asked, once, 'it is asked for each time, though nothing was written');
  born.told([[7, 50, null], [50, null, '@SomethingElse']]); assert.ok(!(await born.idOf(q, 'WebsiteLogo')), 'another entity was written');
  born.told([[50, null, '@WebsiteLogo']]); assert.strictEqual(await born.idOf(q, 'WebsiteLogo'), 50); born.keep.lacks = false; born.forget();
});
t('a handle somebody typed is looked up by its birth too, and one nobody was born with is neither read for nor remembered', async () => {
  born.forget(); born.heirs.clear(); born.keep.lacks = true; const asked = [], l = world(true), q = async (sql, a) => { asked.push(sql); return l(sql, a); };
  assert.strictEqual(await born.typedOf(q, '@Loops'), 40); assert.strictEqual(await born.typedOf(q, 'Skill'), 20, 'one merged away leads to the one it became');
  asked.length = 0; assert.strictEqual(await born.typedOf(q, 'Nobody'), null); assert.strictEqual(asked.length, 1, 'one question, of the index');
  assert.deepStrictEqual(born.lacking(), [], 'the site does not take it for an entity of its own'); assert.ok(!born.kept('Nobody'), 'and it is free for whoever wants it');
  await born.idOf(q, 'Nobody'); assert.ok(born.kept('nobody') && born.lacking().includes('nobody'), 'unlike one the code itself looks for'); born.keep.lacks = false; born.forget();
});
t('an entity is found by the handle it was born with', async () => {
  born.forget(); born.heirs.clear();
  assert.deepStrictEqual(await born.idsOf(world(false), ['Skill', '@Skills', 'Nobody']), { skill: 10, skills: 20 });
});
t('a merged entity\'s handle leads to the entity it was merged into, and that entity answers to the app\'s birth', async () => {
  born.forget(); born.heirs.clear();
  const q = world(true);
  const heirs = await born.settle(q, { keys: ['skill', 'loops'], apps: ['skill', 'loops'] });
  assert.deepStrictEqual([...heirs], [[20, 'skill']], 'the field took in the app: it is the app now');
  assert.deepStrictEqual(await born.idsOf(q, ['Skill', 'Skills']), { skill: 20, skills: 20 });
  assert.ok(born.BORN('u').includes("CASE u.id WHEN 20 THEN 'skill' ELSE"), 'every query that asks an entity\'s birth hears the app\'s');
  born.heirs.clear(); born.forget();
  assert.ok(!born.BORN('u').includes('CASE'), 'with no merge to follow, the birth is the entity\'s own');
});
t('an entity the code calls by another name than it was born with answers to that name, or whoever it was merged into, and nobody does where this Mench has none', async () => {
  const id = ID.CALLED.InteractionApp, all = Object.entries(ID.CALLED).map(([name, x]) => [x, name.toLowerCase()]); born.forget(); born.heirs.clear(); for (const [x, b] of all) born.heirs.set(x, b);
  assert.deepStrictEqual(await born.idsOf(world(false, 'live'), ['InteractionApp', 'HiddenLinks', 'Skill']), { interactionapp: id, skill: 10 }, 'before the merges are read, as at the start');
  await born.settle(world(false, 'live'), { keys: ['skill'] }); assert.deepStrictEqual([...born.heirs], [[id, 'interactionapp']]); assert.ok(born.BORN('u').includes("WHEN " + id + " THEN 'interactionapp'"));
  await born.settle(world(false, 'gone'), { keys: ['skill'] }); assert.deepStrictEqual([...born.heirs], [[40, 'interactionapp']]); assert.deepStrictEqual(await born.idsOf(world(false, 'gone'), ['InteractionApp']), { interactionapp: 40 });
  await born.settle(world(false), { keys: ['skill'] }); assert.strictEqual(born.heirs.size, 0); born.forget();
});
t('finding an entity by its birth asks the index of names, and never reads the birth of every entity', () => {
  born.heirs.clear();
  const one = born.IS('u', 'lower($1)'), many = born.IS('u', '$1', true);
  for (const sql of [one, many]) { assert.ok(sql.includes('bc.entity_type IN (12273, 12274)') && sql.includes("lower(left(split_part(bc.value, E'\\n', 1), 130))"), 'as the index interactions_old_name is written'); assert.ok(!/WHERE bc\.id = u\.id/.test(sql)); assert.ok(/= n\.line OFFSET 0\) c WHERE c\.entity_type = 12274/.test(sql), 'nothing else is told beside the name: the database would go through every entity by it'); }
  born.heirs.set(20, 'skill');
  assert.ok(/NOT IN \(20\)/.test(born.IS('u', '$1')) && born.IS('u', '$1').includes("(20, 'skill')"), 'an entity that took in another answers to that birth, and no longer to its own');
  born.heirs.clear();
});
t('a handle the code reads as a permission, or looks for and does not find, is not given to a member', async () => {
  born.forget(); born.heirs.clear(); await born.idsOf(world(false), ['Skill', 'NotWrittenYet']);
  assert.deepStrictEqual(['SuperpowerOfBilling', '@notwrittenyet', 'Skill', 'Ana'].map(born.kept), [true, true, false, false]);
});
t('a question a merge comes in the middle of is answered whole, and what it read before the merge is not kept', async () => {
  born.forget(); born.heirs.clear(); await born.idsOf(world(false), ['Skill']);
  let asked = 0; const slow = async (sql, args) => { asked++; born.forget(); return world(false)(sql, args); };      // the merge, while Mench is still answering
  assert.deepStrictEqual(await born.idsOf(slow, ['Skill', 'Loops']), { skill: 10, loops: 40 }, 'nothing that was known is lost on the way');
  const before = asked; await born.idsOf(slow, ['Loops']); assert.ok(asked > before, 'and the next to ask reads Mench as it is after the merge');
  born.forget();
});
t('an app merged into another app stays the app it was merged into', async () => {
  born.forget(); born.heirs.clear();
  const heirs = await born.settle(world(true), { keys: ['skill'], apps: ['skill', 'skills'] });
  assert.strictEqual(heirs.size, 0);
});

// the intents the site writes once are looked for by the index of names, never by reading every intent
t('an intent the site writes once is found by the index of names, never by reading every intent', async () => {
  const seen = [], found = await born.intentsOf(async (sql, args) => { seen.push([sql, args]); return [{ line: '#supplyorderform', id: '77' }]; }, ['SupplyOrderForm', '#Other', 'other']);
  assert.deepStrictEqual([...found], [['supplyorderform', 77]]);
  assert.deepStrictEqual(seen[0][1], [['#supplyorderform', '#other']]);
  assert.ok(seen[0][0].includes('bc.entity_type IN (12273, 12274)') && seen[0][0].includes("lower(left(split_part(bc.value, E'\\n', 1), 130)) = n.line OFFSET 0)"), 'as the index interactions_old_name is written, and asked of it alone');
  assert.deepStrictEqual([...await born.intentsOf(async () => { throw new Error('asked for nothing'); }, [])], []);
  const asked = [], q = async (sql, [tags]) => { asked.push(tags.join(' ')); return tags.includes('#about') ? [{ line: '#about', id: '5' }] : []; };
  for (const tags of [['about'], ['About', 'notyet'], ['notyet'], ['about']]) await born.intentsOf(q, tags);
  assert.deepStrictEqual(asked, ['#about', '#notyet', '#notyet'], 'one that was found is not looked for again, and one that was not is'); assert.deepStrictEqual([...await born.intentsOf(q, ['notyet', 'about'])], [['about', 5]]);
  for (const f of ['apps/3467947.js', 'apps/7938657.js']) assert.ok(!/lower\(substr\(split_part\(c\.value/.test(require('fs').readFileSync(require('path').join(__dirname, f), 'utf8')), f + ' reads every intent to find one');
});

line.then(() => console.log('born: ' + passed + ' tests passed'));
