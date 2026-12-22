'use strict';
const test = require('node:test'), assert = require('node:assert');
const make = require('./44403'), rule = require('../teams');

class Say extends Error {} class Refuse extends Error {}
const KEPT = 90, FOR = 91, ONLY = 92, VOID = 44395, me = { id: 1, handle: 'Shervin' }, site = { id: 5 };
// a ledger of links between a member and whom they write for, and what is written on it
function ledger(links = [], { teams = {}, admin = false, ids = { newnotewho: KEPT, newnoteforteam: FOR, onlythisteam: ONLY } } = {}) {
  const wrote = []; let next = 1000;
  rule.stub(Object.entries(teams).map(([handle, id]) => ({ id, handle, people: { [me.id]: 'member' } })).concat({ id: 99, handle: 'NotMine', people: { 2: 'admin' } }));
  const q = async (sql, args) => {
    if (/mench\.append/.test(sql)) { const [domain, creator, type, from, to, voids] = args; wrote.push({ domain, creator, type, from, to, voids });
      if (voids) links.splice(links.findIndex(l => l.id === voids), 1); else links.push({ id: ++next, type, user_out: to, handle: to === ONLY ? 'OnlyThisTeam' : (Object.entries(teams).find(([, id]) => id === to) || ['Shervin'])[0] }); return [{ id: next }]; }
    if (/FROM mench\.links l/.test(sql)) { const l = links.filter(x => args[1].includes(x.type)); return l; }
    return [];
  };
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args || []) }), release() {} }) };
  return { wrote, links, ...make({ q, pool, idsOf: async () => ids, isAdmin: () => admin, VOID, Say, Refuse }) };
}

test('who read the last new note is one link of the member\'s, whose kind is where it was chosen', async () => {
  const at = ledger([], { teams: { superhost: 12 } });
  assert.strictEqual(await at.who(me), '');
  await at.choose(site, me, '@Superhost');
  assert.deepStrictEqual(at.wrote, [{ domain: 5, creator: 1, type: KEPT, from: 1, to: 12, voids: null }]);
  assert.strictEqual(await at.who(me), '@superhost');
  await at.choose(site, me, '+@Superhost');
  assert.strictEqual(await at.who(me), '+@superhost');
  assert.strictEqual(at.links.length, 1, 'the link before it was taken back');
  await at.choose(site, me, 'me');
  assert.strictEqual(await at.who(me), 'me');
  await at.choose(site, me, 'public');
  assert.strictEqual(await at.who(me), '');
  assert.strictEqual(at.links.length, 0);
});

// Shervin, 22 December 2026, 1:28 pm: "Whether I can choose two teams, or a team without its subteams. Today it's one team, with everything under it"
test('several teams are a link each, and a note that goes no further than them is said by one more', async () => {
  const at = ledger([], { teams: { canada: 12, usa: 13 } }), said = [];
  for (const to of ['@Canada @USA', '@Canada @USA !', '@USA !', '@USA', '+@Canada', '@Canada @canada', 'me']) { await at.choose(site, me, to); said.push([await at.who(me), at.links.length]); }
  assert.deepStrictEqual(said, [['@canada @usa', 2], ['@canada @usa !', 3], ['@usa !', 2], ['@usa', 1], ['+@canada', 1], ['@canada', 1], ['me', 1]]);
  const before = at.wrote.length; await at.choose(site, me, 'me'); assert.strictEqual(at.wrote.length, before);
  await assert.rejects(at.choose(site, me, '@Canada @NotMine'), Say); await assert.rejects(at.choose(site, me, '!'), Say); await assert.rejects(at.choose(site, me, '+@Canada @USA'), Say);
  assert.strictEqual(await at.who(me), 'me', 'what is refused leaves what was chosen');
});

test('the same choice again writes nothing', async () => {
  const at = ledger([{ id: 7, type: KEPT, user_out: 1, handle: 'Shervin' }]);
  assert.deepStrictEqual(await at.choose(site, me, 'me'), { ok: true, chains: 0 });
  assert.strictEqual(at.wrote.length, 0);
});

test('only everyone, themselves, or a team they stand in, and only by the member themselves', async () => {
  const at = ledger();
  await assert.rejects(at.choose(site, me, '@NotMine'), Say);
  await assert.rejects(at.choose(site, me, 'anyone'), Say);
  await assert.rejects(at.choose(site, null, 'me'), Refuse);
  await assert.rejects(at.choose(site, { ...me, viaKey: true }, 'me'), Refuse);
  assert.strictEqual(at.wrote.length, 0);
});

test('a ledger that does not hold the menu yet keeps nothing and breaks nothing', async () => {
  const at = ledger([], { ids: {} });
  assert.strictEqual(await at.who(me), '');
  assert.deepStrictEqual(await at.choose(site, me, 'me'), { ok: true, chains: 0 });
});
