'use strict';
const test = require('node:test'), assert = require('node:assert');
const make = require('./44403');

class Say extends Error {} class Refuse extends Error {}
const KEPT = 90, FOR = 91, VOID = 44395, me = { id: 1, handle: 'Shervin' }, site = { id: 5 };
// a ledger of links between a member and whom they write for, and what is written on it
function ledger(links = [], { teams = {}, admin = false, ids = { newnotewho: KEPT, newnoteforteam: FOR } } = {}) {
  const wrote = []; let next = 1000;
  const q = async (sql, args) => {
    if (/SELECT u\.id FROM mench\.users/.test(sql)) return teams[args[0].toLowerCase()] ? [{ id: teams[args[0].toLowerCase()] }] : [];
    if (/mench\.append/.test(sql)) { const [domain, creator, type, from, to, voids] = args; wrote.push({ domain, creator, type, from, to, voids });
      if (voids) links.splice(links.findIndex(l => l.id === voids), 1); else links.push({ id: ++next, type, user_out: to, handle: (Object.entries(teams).find(([, id]) => id === to) || ['Shervin'])[0] }); return [{ id: next }]; }
    if (/FROM mench\.links l/.test(sql)) { const l = links.filter(x => args[1].includes(x.type)); return /DESC LIMIT 1/.test(sql) ? l.slice(-1) : l; }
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

test('both kinds are hidden: who a member writes for is theirs to know', () => {
  for (const h of ['NewNoteWho', 'NewNoteForTeam']) for (const under of ['Follows', 'HiddenTransaction']) assert.ok(make.SPEC.place.some(p => p[0] === under && p[1] === h), h + ' is not under @' + under);
});
