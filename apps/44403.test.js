'use strict';
const test = require('node:test'), assert = require('node:assert'), { fits, writes } = require('../tools/standin');
const make = require('./44403'), rule = require('../spaces');

class Say extends Error {} class Refuse extends Error {}
const KEPT = 90, ONLY = 92, REMOVAL = 44395, INCLUDE = 4230, me = { id: 1, handle: 'Shervin' }, site = { id: 5 };
// a Mench of what is kept of one member, and what is written on it
function world(links = [], { spaces = {}, ids = { nextintentreaders: KEPT, onlythisteam: ONLY } } = {}) {
  const wrote = []; let next = 1000;
  rule.stub(Object.entries(spaces).map(([handle, id]) => ({ id, handle, people: { [me.id]: 'member' } })).concat({ id: 99, handle: 'NotMine', people: { 2: 'admin' } }));
  const q = async (sql, args) => {
    const wrote1 = writes(sql, args, ({ site: domain, by: creator, type, entity_in: from = null, entity_out: to = null, value = null, replaces = null }) => { wrote.push({ domain, creator, type, from, to, value, replaces });
      if (replaces) links.splice(links.findIndex(l => l.id === replaces), 1); if (type !== REMOVAL) links.push({ id: ++next, value }); return next; }); if (wrote1) return wrote1;
    if (/FROM mench\.active_links l/.test(sql)) return links.filter(l => fits(sql, args)({ type: INCLUDE, entity_in: KEPT, entity_out: me.id, ...l }));
    if (/FROM mench\.active_entities u/.test(sql)) return [...Object.entries(spaces), ['Shervin', 1], ['OnlyThisTeam', ONLY]].filter(([, id]) => args[0].includes(id)).map(([handle, id]) => ({ id, handle }));
    return [];
  };
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args || []) }), release() {} }) };
  return { wrote, links, ...make({ q, pool, idsOf: async () => ids, REMOVAL, Say, Refuse }) };
}

test('who read the last new intent is one private value of the member\'s', async () => {
  const at = world([], { spaces: { superhost: 12 } });
  assert.strictEqual(await at.who(me), '');
  await at.choose(site, me, '@Superhost');
  assert.deepStrictEqual(at.wrote, [{ domain: 5, creator: 1, type: INCLUDE, from: KEPT, to: 1, value: '@12', replaces: null }]);
  assert.strictEqual(await at.who(me), '@superhost');
  await at.choose(site, me, '+@Superhost');
  assert.strictEqual(await at.who(me), '+@superhost');
  assert.deepStrictEqual(at.links.map(l => l.value), ['+@12'], 'in the place of what stood');
  await at.choose(site, me, 'me');
  assert.strictEqual(await at.who(me), 'me');
  await at.choose(site, me, 'public');
  assert.strictEqual(await at.who(me), '');
  assert.strictEqual(at.links.length, 0);
});

test('several spaces stand in one value, and that an intent goes no further than them', async () => {
  const at = world([], { spaces: { canada: 12, usa: 13 } }), said = [];
  for (const to of ['@Canada @USA', '@Canada @USA !', '@USA !', '@USA', '+@Canada', '+@Canada +@USA', '+@USA +@usa', '@Canada @canada', 'me']) { await at.choose(site, me, to); said.push([await at.who(me), at.links.map(l => l.value).join('|')]); }
  assert.deepStrictEqual(said, [['@canada @usa', '@12 @13'], ['@canada @usa !', '@12 @13 @92'], ['@usa !', '@13 @92'], ['@usa', '@13'], ['+@canada', '+@12'], ['+@canada +@usa', '+@12 +@13'], ['+@usa', '+@13'], ['@canada', '@12'], ['me', '@1']]);
  const before = at.wrote.length; await at.choose(site, me, 'me'); assert.strictEqual(at.wrote.length, before);
  await assert.rejects(at.choose(site, me, '@Canada @NotMine'), Say); await assert.rejects(at.choose(site, me, '!'), Say); for (const mixed of ['+@Canada @USA', '@Canada +@USA', '+@Canada +@NotMine', '+@Canada !']) await assert.rejects(at.choose(site, me, mixed), Say, mixed);
  assert.strictEqual(await at.who(me), 'me', 'what is refused leaves what was chosen');
});

test('the same choice again writes nothing', async () => {
  const at = world([{ id: 7, value: '@1' }]);
  assert.deepStrictEqual(await at.choose(site, me, 'me'), { ok: true, interactions: 0 });
  assert.strictEqual(at.wrote.length, 0);
});

test('only everyone, themselves, or a space they stand in, and only by the member themselves', async () => {
  const at = world();
  await assert.rejects(at.choose(site, me, '@NotMine'), Say);
  await assert.rejects(at.choose(site, me, 'anyone'), Say);
  await assert.rejects(at.choose(site, null, 'me'), Refuse);
  await assert.rejects(at.choose(site, { ...me, viaKey: true }, 'me'), Refuse);
  assert.strictEqual(at.wrote.length, 0);
});

test('a Mench that does not hold its entity yet keeps nothing and breaks nothing', async () => {
  const at = world([], { ids: {} });
  assert.strictEqual(await at.who(me), '');
  assert.deepStrictEqual(await at.choose(site, me, 'me'), { ok: true, interactions: 0 });
});
